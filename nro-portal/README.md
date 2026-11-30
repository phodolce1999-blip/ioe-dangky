# NRO Portal

Cổng đăng nhập và chọn máy chủ game cộng đồng, giao diện tối, tiếng Việt. Dự án dùng Next.js (App Router), SQLite và phiên đăng nhập bằng cookie httpOnly đã ký.

Đây là cổng generic độc lập. Không sử dụng logo, hình nhân vật hay tên thương hiệu của bên thứ ba.

## Chạy local

```bash
cd nro-portal
npm install
cp .env.example .env.local
```

Sửa `SESSION_SECRET` trong `.env.local` thành một chuỗi ngẫu nhiên dài ít nhất 32 ký tự:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Cơ sở dữ liệu SQLite được tạo tự động từ `db/schema.sql` (mặc định `data/nro.db`) khi ứng dụng chạy lần đầu, kèm 4 máy chủ mẫu. Không commit file `.db` và không bật `CAPTCHA_DEBUG` nơi công khai.

```bash
npm run dev
```

Mở http://localhost:3000. Lệnh production local: `npm run build` rồi `npm start`.

## Deploy trên Render

- Web Service, runtime Node, lệnh build: `npm install && npm run build`, lệnh start: `npm start`.
- Nếu mã nằm trong thư mục con `nro-portal/` của monorepo, dùng Root Directory `nro-portal` hoặc `cd nro-portal && ...`.
- Biến môi trường: `SESSION_SECRET` (bắt buộc, chuỗi ngẫu nhiên dài, không commit), `NODE_ENV=production`, `NODE_VERSION=22`. Không đặt `CAPTCHA_DEBUG=1`.
- Plan Free: ổ đĩa tạm, **file SQLite sẽ mất khi máy restart hoặc redeploy** (tài khoản người chơi cũng mất). Muốn giữ dữ liệu, gắn Persistent Disk và đặt `DATABASE_PATH` vào đường dẫn trên disk đó.
- Vercel serverless không phù hợp với SQLite.

## Giới hạn đã biết

- Nút «Vào game» chỉ là giữ chỗ, chưa mở client.
- Captcha và rate limit lưu trong bộ nhớ một tiến trình.
- Trên Render, IP khách lấy từ `cf-connecting-ip` / `true-client-ip` (không tin phần tử đầu của `x-forwarded-for` vì có thể bị giả mạo).
