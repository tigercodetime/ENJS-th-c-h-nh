# Hệ thống quản lý sản phẩm (ENJS)

Node.js + Express + EJS + Bootstrap + MongoDB (`ProductCollection`).

## Đưa code lên GitHub

1. Trên [GitHub](https://github.com), tạo repository mới (**không** tích “Add a README” nếu máy bạn đã có sẵn commit — tránh conflict).
2. Trong thư mục dự án trên máy (đã `git init` và có commit), chạy lần lượt — **thay URL** bằng repo của bạn:

```bash
git remote add origin https://github.com/TEN_USER/TEN_REPO.git
git branch -M main
git push -u origin main
```

3. **Không** đưa file `.env` lên Git (chứa chuỗi kết nối DB). File mẫu là `.env.example` — chỉ cần file đó trên repo.

Nếu GitHub bắt đăng nhập: dùng **Personal Access Token** thay mật khẩu, hoặc cài [GitHub CLI](https://cli.github.com/) và `gh auth login`.

## Chạy dự án

1. Cài [MongoDB](https://www.mongodb.com/try/download/community) và bật dịch vụ (hoặc dùng MongoDB Atlas).
2. Sao chép `.env.example` thành `.env` và chỉnh `MONGODB_URI`, `DB_NAME` nếu cần.
3. Trong thư mục dự án:

```bash
npm install
npm start
```

4. Mở trình duyệt: [http://localhost:3000](http://localhost:3000)

**Tự kiểm tra (không cần MongoDB cài sẵn):** `npm test` — dùng MongoDB in-memory, gọi API và kiểm tra trang chủ + thứ tự sắp xếp.

## REST API

- `POST /api/products` — thêm sản phẩm (JSON).
- `DELETE /api/products/:id` — xóa theo `_id` MongoDB.

Danh sách trên web luôn sắp xếp theo `ProductStoreCode` giảm dần.
