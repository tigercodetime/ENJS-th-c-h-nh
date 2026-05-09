/**
 * Chạy server tạm với MongoDB in-memory, gọi API và kiểm tra trang HTML.
 * Usage: npm test
 */
const { spawn } = require("child_process");
const path = require("path");
const { MongoMemoryServer } = require("mongodb-memory-server");

const ROOT = path.join(__dirname, "..");
const PORT = "3099";

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForServer(baseUrl, maxAttempts = 40) {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const res = await fetch(baseUrl + "/", { redirect: "manual" });
      if (res.ok || res.status === 200) return;
    } catch {
      /* chưa listen */
    }
    await wait(250);
  }
  throw new Error("Server không phản hồi kịp thời");
}

async function main() {
  const mem = await MongoMemoryServer.create();
  const uri = mem.getUri();

  const child = spawn(process.execPath, [path.join(ROOT, "server.js")], {
    cwd: ROOT,
    env: {
      ...process.env,
      MONGODB_URI: uri,
      DB_NAME: "product_db_smoke",
      PORT,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let stderr = "";
  child.stderr.on("data", (c) => {
    stderr += c.toString();
  });

  const base = `http://127.0.0.1:${PORT}`;

  try {
    await waitForServer(base);

    // POST /api/products
    const postRes = await fetch(`${base}/api/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ProductCode: "A12",
        ProductName: "Product 1",
        ProductDate: "22/08/2023",
        ProductOriginPrice: 5000000,
        Quantity: 1000,
        ProductStoreCode: "S10",
      }),
    });
    if (!postRes.ok) {
      throw new Error(`POST /api/products: ${postRes.status} ${await postRes.text()}`);
    }
    const created = await postRes.json();
    const id = created.insertedId;
    if (!id) throw new Error("Thiếu insertedId");

    // Thêm bản ghi thứ hai với ProductStoreCode nhỏ hơn để kiểm tra sort desc
    await fetch(`${base}/api/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ProductCode: "B99",
        ProductName: "Product 2",
        ProductStoreCode: "S05",
      }),
    });

    const home = await fetch(`${base}/`);
    const html = await home.text();
    if (!home.ok) throw new Error(`GET /: ${home.status}`);
    const tbody = html.split("<tbody>")[1]?.split("</tbody>")[0] || "";
    if (!tbody.includes("S10") || !tbody.includes("A12")) {
      throw new Error("Trang chủ không hiển thị dữ liệu mong đợi trong bảng");
    }
    // Trong bảng: S10 (string lớn hơn S05) phải đứng trước khi sort ProductStoreCode giảm dần
    const i10 = tbody.indexOf("S10");
    const i05 = tbody.indexOf("S05");
    if (i10 === -1 || i05 === -1) throw new Error("Thiếu mã kho trong tbody");
    if (i10 > i05) {
      throw new Error("Sắp xếp ProductStoreCode giảm dần: S10 nên xuất hiện trước S05 trong bảng");
    }

    const del = await fetch(`${base}/api/products/${id}`, { method: "DELETE" });
    if (!del.ok) throw new Error(`DELETE /api/products/:id: ${del.status}`);

    console.log("OK — smoke test passed (API + trang chủ + sort + xóa)");
  } finally {
    child.kill("SIGTERM");
    await wait(300);
    if (!child.killed) child.kill("SIGKILL");
    await mem.stop();
    if (stderr.trim()) {
      console.error("--- server stderr ---\n" + stderr.trim());
    }
  }
}

main().catch((e) => {
  console.error("FAIL:", e.message);
  process.exit(1);
});
