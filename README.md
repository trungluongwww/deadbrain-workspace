# Deadbrain

Deadbrain là ứng dụng web cá nhân để viết ghi chú, theo dõi tài sản và quản lý thu chi trên máy. Dự án hướng tới phát triển theo mô hình mã nguồn mở. Kho mã hiện chưa có tệp `LICENSE` quy định quyền sử dụng, sửa đổi và phân phối lại.

## Tính năng

- **Todo List** tại `/todos` hỗ trợ thêm, sửa, lọc và kéo thả công việc. Dùng phím ↑ ↓ khi chọn tay nắm để đổi thứ tự. Hạn hoàn thành theo giờ trên máy. Sau khi mở ứng dụng, nhấn **Bật và thử chuông** nếu trình duyệt chặn âm thanh. Khi có việc quá hạn, chuông lặp mỗi 5 giây trên mọi trang của ứng dụng đến khi bạn đánh dấu xong hoặc dời hạn tất cả các việc quá hạn. Cần giữ ứng dụng mở và thiết bị hoạt động để nghe chuông.

- **Ghi chú** tại `/notes` hỗ trợ soạn văn bản có định dạng, vẽ tay, tạo hình và xóa từng nét. Nội dung và nét vẽ được tự động lưu. Nét vẽ giữ nguyên vị trí trên trang khi văn bản dịch chuyển.
- **Giao dịch** ghi thu và chi theo ví, lọc lịch sử và sửa hoặc xóa giao dịch. Khi chuyển tiền giữa hai ví, ghi một khoản chi ở ví nguồn và một khoản thu ở ví đích.
- **Snapshot** theo dõi giá trị thị trường, vốn ròng của ví Stock và lãi/lỗ theo từng mốc. Biểu đồ hỗ trợ các khoảng 1M, 3M, 6M, YTD và 1Y tính đến ngày snapshot mới nhất.
- **Chi tiêu** ghi số tiền từng tháng theo năm và lưu ghi chú chung. Nhập trực tiếp vào ô tháng, dùng Tab để lưu hoặc xóa trống để bỏ giá trị.
- **Nhập Excel** tại `/assets` cho phép xem trước tệp `.xlsx` theo mẫu Asset snapshot. Sau khi xác nhận, ứng dụng thay dữ liệu của cả ba tab Tài sản. Các chỉnh sửa sau đó được lưu vào SQLite và tệp Excel gốc giữ nguyên.
- **Điều hướng nhanh** bằng `Ctrl+K` để tìm và mở một mục trong ứng dụng. Số tiền trong Tài sản được hiển thị bằng VND.

## Cách chạy

Chạy các lệnh từ thư mục gốc của dự án. Để dùng `note.local` trên Windows, thêm dòng `127.0.0.1 note.local` vào `C:\Windows\System32\drivers\etc\hosts` với quyền quản trị. Bạn cũng có thể mở http://127.0.0.1:3008 trực tiếp.

### Docker Compose

Mở Docker Desktop rồi chạy:

```sh
docker compose up --build -d
```

Mở [Deadbrain](http://note.local:3008). Để dừng ứng dụng, chạy `docker compose down`. Dữ liệu vẫn nằm trong thư mục `data/` của dự án.

### Node.js

Cài Node.js 24 và chạy:

```sh
npm ci
npm run dev
```

Mở [Deadbrain](http://note.local:3008). Nhấn `Ctrl+C` trong terminal để dừng. Dùng `npm run check` để kiểm tra TypeScript. Để chạy bản build, dùng `npm run build` rồi `npm start`.

## Cấu trúc dự án

Deadbrain dùng Next.js Pages Router, React, TypeScript và SQLite qua `node:sqlite`.

| Đường dẫn | Vai trò |
| --- | --- |
| `src/pages/assets/` | Trang Tài sản và các thành phần giao dịch, snapshot, chi tiêu |
| `src/pages/notes/` | Trang Ghi chú, trình soạn thảo và công cụ vẽ |
| `src/pages/api/` | API ghi chú và dữ liệu workspace |
| `src/layouts/`, `src/config/navigation.ts` | Bố cục, thanh bên và điều hướng bằng `Ctrl+K` |
| `src/hooks/`, `src/repositories/` | Quản lý trạng thái và gọi API lưu dữ liệu |
| `src/server/` | Kết nối SQLite, đọc và ghi dữ liệu |
| `src/utils/` | Kiểu dữ liệu, kiểm tra đầu vào và đọc Excel |
| `public/` | Tài nguyên tĩnh |
| `Dockerfile`, `compose.yaml` | Cấu hình build và chạy bằng Docker |

Next.js nhận route từ các tệp `*.page.tsx` và `*.page.ts` trong `src/pages/`. Khi thêm trang vào menu, bọc nội dung bằng `Layout` từ `@/layouts/layout` và cập nhật `menuItems` trong `src/config/navigation.ts`.

## Sao lưu và khôi phục dữ liệu

Docker và Node.js cùng dùng `data/pebble.sqlite` cho Ghi chú và Tài sản. Docker Compose gắn `./data` vào `/app/data` trong container. Chỉ chạy một phiên bản ứng dụng tại một thời điểm.

Lưu xong các chỉnh sửa và dừng ứng dụng trước khi sao chép. Các ví dụ PowerShell dưới đây lưu bản sao bên ngoài thư mục dự án.

### Sao lưu

Tạo thư mục riêng cho lần sao lưu:

```powershell
$backupDir = Join-Path '..\deadbrain-backups' (Get-Date -Format 'yyyyMMdd-HHmmss')
New-Item -ItemType Directory -Path $backupDir
```

Dừng ứng dụng bằng `docker compose stop deadbrain` hoặc `Ctrl+C` nếu chạy Node.js trực tiếp. Sau đó sao chép tệp và chạy lại bằng `docker compose up -d` hoặc `npm run dev`.

```powershell
Copy-Item -LiteralPath 'data/pebble.sqlite' -Destination $backupDir
```

### Khôi phục

Sao lưu dữ liệu hiện tại trước. Việc khôi phục sẽ ghi đè tệp SQLite đang dùng. Thay tên thư mục trong ví dụ bằng thư mục bản sao lưu cần khôi phục:

```powershell
$restoreDir = (Resolve-Path -LiteralPath '..\deadbrain-backups\20261214-090000').Path
```

Dừng ứng dụng bằng `docker compose stop deadbrain` hoặc `Ctrl+C` nếu chạy Node.js trực tiếp trước khi khôi phục.

```powershell
New-Item -ItemType Directory -Path 'data' -Force
Copy-Item -LiteralPath (Join-Path $restoreDir 'pebble.sqlite') -Destination 'data/pebble.sqlite' -Force
```

Sau khi sao chép thành công, chạy lại bằng `docker compose up -d` hoặc `npm run dev` rồi mở Ghi chú và Tài sản để kiểm tra dữ liệu.
