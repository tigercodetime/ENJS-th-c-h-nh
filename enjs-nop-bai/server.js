require("dotenv").config();
const express = require("express");
const path = require("path");
const { MongoClient, ObjectId } = require("mongodb");

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017";
const DB_NAME = process.env.DB_NAME || "product_db";
const COLLECTION = "ProductCollection";

let db;
let client;

async function connectDb() {
  client = new MongoClient(MONGODB_URI);
  await client.connect();
  db = client.db(DB_NAME);
  console.log("Đã kết nối MongoDB:", DB_NAME);
}

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function productSort() {
  return { ProductStoreCode: -1 };
}

async function getProductsCollection() {
  return db.collection(COLLECTION);
}

// --- REST API ---
app.post("/api/products", async (req, res) => {
  try {
    const {
      ProductCode,
      ProductName,
      ProductDate,
      ProductOriginPrice,
      Quantity,
      ProductStoreCode,
    } = req.body;

    if (!ProductCode || !ProductName) {
      return res.status(400).json({ error: "Thiếu ProductCode hoặc ProductName" });
    }

    const doc = {
      ProductCode: String(ProductCode),
      ProductName: String(ProductName),
      ProductDate: ProductDate != null ? String(ProductDate) : "",
      ProductOriginPrice: Number(ProductOriginPrice) || 0,
      Quantity: Number(Quantity) || 0,
      ProductStoreCode: ProductStoreCode != null ? String(ProductStoreCode) : "",
    };

    const col = await getProductsCollection();
    const result = await col.insertOne(doc);
    res.status(201).json({ insertedId: result.insertedId, product: doc });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Không thể thêm sản phẩm" });
  }
});

app.delete("/api/products/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ error: "ID không hợp lệ" });
    }
    const col = await getProductsCollection();
    const result = await col.deleteOne({ _id: new ObjectId(id) });
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: "Không tìm thấy sản phẩm" });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Không thể xóa sản phẩm" });
  }
});

// --- Giao diện web ---
app.get("/", async (req, res) => {
  try {
    const col = await getProductsCollection();
    const products = await col.find({}).sort(productSort()).toArray();
    res.render("index", { products, error: null, success: null });
  } catch (err) {
    console.error(err);
    res.status(500).render("index", {
      products: [],
      error: "Lỗi kết nối hoặc truy vấn cơ sở dữ liệu.",
      success: null,
    });
  }
});

app.post("/products", async (req, res) => {
  try {
    const {
      ProductCode,
      ProductName,
      ProductDate,
      ProductOriginPrice,
      Quantity,
      ProductStoreCode,
    } = req.body;

    const col = await getProductsCollection();
    await col.insertOne({
      ProductCode: String(ProductCode || ""),
      ProductName: String(ProductName || ""),
      ProductDate: String(ProductDate || ""),
      ProductOriginPrice: Number(ProductOriginPrice) || 0,
      Quantity: Number(Quantity) || 0,
      ProductStoreCode: String(ProductStoreCode || ""),
    });

    const products = await col.find({}).sort(productSort()).toArray();
    res.render("index", {
      products,
      error: null,
      success: "Đã thêm sản phẩm thành công.",
    });
  } catch (err) {
    console.error(err);
    const col = await getProductsCollection();
    const products = await col.find({}).sort(productSort()).toArray();
    res.render("index", {
      products,
      error: "Không thể thêm sản phẩm.",
      success: null,
    });
  }
});

app.post("/products/delete/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      const col = await getProductsCollection();
      const products = await col.find({}).sort(productSort()).toArray();
      return res.render("index", {
        products,
        error: "ID không hợp lệ.",
        success: null,
      });
    }
    const col = await getProductsCollection();
    await col.deleteOne({ _id: new ObjectId(id) });
    const products = await col.find({}).sort(productSort()).toArray();
    res.render("index", {
      products,
      error: null,
      success: "Đã xóa sản phẩm.",
    });
  } catch (err) {
    console.error(err);
    const col = await getProductsCollection();
    const products = await col.find({}).sort(productSort()).toArray();
    res.render("index", {
      products,
      error: "Không thể xóa sản phẩm.",
      success: null,
    });
  }
});

async function main() {
  await connectDb();
  app.listen(PORT, () => {
    console.log(`Server: http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

process.on("SIGINT", async () => {
  if (client) await client.close();
  process.exit(0);
});
