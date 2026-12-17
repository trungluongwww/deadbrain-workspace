# Deadbrain

Deadbrain là ứng dụng web cá nhân để viết ghi chú, theo dõi tài sản và quản lý thu chi trên máy. Dự án hướng tới phát triển theo mô hình mã nguồn mở. Kho mã hiện chưa có tệp `LICENSE` quy định quyền sử dụng, sửa đổi và phân phối lại.

## Tính năng

- **Ngôn ngữ** (VI/EN) ở đầu trang, cạnh máy tính, cho phép đổi giữa Tiếng Việt (mặc định) và English. Trình duyệt ghi nhớ lựa chọn trên thiết bị này. Đổi ngôn ngữ chỉ thay đổi giao diện và định dạng hiển thị. Nội dung bạn nhập và đơn vị tiền tệ VND vẫn giữ nguyên.

- **Đồng hồ** tại `/clock` hiển thị giờ trên máy, hỗ trợ bấm giờ, ghi vòng, đặt báo thức một lần và đếm ngược. Nếu giờ báo thức đã qua, ứng dụng sẽ hẹn sang ngày mai. Các bộ đếm tiếp tục chạy khi chuyển trang và được lưu trong phiên của thẻ trình duyệt. Nhấn **Thử chuông** để kiểm tra âm thanh. Giữ thẻ mở và thiết bị hoạt động. Khi đến giờ, chuông lặp mỗi 5 giây cho đến khi bạn nhấn **Tắt chuông**.

- **YouTube** tại `/youtube` lưu video yêu thích trong SQLite. Chọn **Thêm video**, dán link YouTube, kiểm tra tiêu đề và chọn một hoặc nhiều album nếu muốn. Bấm ảnh hoặc tiêu đề để xem ngay trên trang. Khi video kết thúc, ứng dụng tự phát video kế tiếp theo album và từ khóa đang lọc. Trình phát dừng khi hết danh sách hoặc khi video đang xem không còn trong kết quả lọc. Dùng **Mở trên YouTube** nếu video bị hạn chế nhúng. Xóa album vẫn giữ video trong thư viện. Việc lấy tiêu đề, tải ảnh và phát video cần kết nối đến YouTube.

- **Todo List** tại `/todos` hỗ trợ thêm, sửa, lọc và kéo thả công việc. Dùng phím ↑ ↓ khi chọn tay nắm để đổi thứ tự. Hạn hoàn thành theo giờ trên máy. Sau khi mở ứng dụng, nhấn **Bật và thử chuông** nếu trình duyệt chặn âm thanh. Khi có việc quá hạn, chuông lặp mỗi 5 giây trên mọi trang của ứng dụng đến khi bạn đánh dấu xong hoặc dời hạn tất cả các việc quá hạn. Cần giữ ứng dụng mở và thiết bị hoạt động để nghe chuông.

- **Ghi chú** tại `/notes` hỗ trợ soạn văn bản có định dạng, vẽ tay, tạo hình và xóa từng nét. Nội dung và nét vẽ được tự động lưu. Nét vẽ giữ nguyên vị trí trên trang khi văn bản dịch chuyển.
- **Tài sản** tại `/assets` hiển thị tổng số dư và từng ví, kể cả ví đã lưu trữ. Chọn **Thêm ví**, nhập ngày bắt đầu và số dư ban đầu. Mở một ví để xem biểu đồ, số dư, vốn ròng, lãi/lỗ, lịch sử giao dịch và chốt số dư cuối ngày. Chọn **Đặt làm mặc định** để hiển thị biểu đồ của ví đó trên Tổng quan. Bỏ mặc định hoặc lưu trữ ví sẽ ẩn biểu đồ này. Dùng tab **Giao dịch** để ghi tiền vào hoặc ra và lọc lịch sử theo ví, tháng, từ khóa.
- **Biến động tài sản** trong từng ví cho phép nhập số dư cuối ngày, lý do và ghi chú. Số dư chốt đã bao gồm giao dịch cùng ngày. Sau mốc đó, ứng dụng cộng các dòng tiền phát sinh để tính số dư hiện tại. Chọn lại ngày đã chốt để chỉnh sửa. Nếu dữ liệu cũ có nhiều mốc cùng ngày, mốc cuối quyết định số dư. Lãi/lỗ bằng số dư trừ vốn ròng (số dư ban đầu cộng dòng tiền ròng). Tỷ lệ lãi/lỗ chia cho số dư như phiên bản cũ.
- **Chi phí** tại `/expenses` là sổ riêng. Nhập tổng từng tháng theo năm, dùng Tab để lưu hoặc xóa trống để bỏ giá trị. Ghi chú dùng chung cho các năm. Chi phí và dòng tiền trong ví không tự cập nhật lẫn nhau.
- **Cài đặt** tại `/settings` quản lý danh mục giao dịch và lý do biến động. Có thể đổi tên, sắp xếp, tắt hoặc bật lại lựa chọn. Chỉ xóa được lựa chọn chưa dùng.
- **Nhập Excel** tại `/assets` hỗ trợ tệp .xlsx theo mẫu cũ gồm ba sheet Transactions, Snapshot và Chi tiêu. Xem trước và chọn phần muốn thay thế (Tài sản, Chi phí hoặc cả hai). Tệp gốc giữ nguyên. Snapshot cũ được gắn với ví Stock. Hãy sao lưu SQLite trước khi nâng cấp hoặc nhập lại dữ liệu. Dữ liệu phiên bản cũ được chuyển đổi khi đọc và lưu ở định dạng mới khi chỉnh sửa.
- **Điều hướng nhanh** bằng `Ctrl+K` để tìm và mở một mục trong ứng dụng. Số tiền trong Tài sản được hiển thị bằng VND.

Khi chuyển từ YouTube sang mục khác trong ứng dụng, video tiếp tục phát trong cửa sổ nhỏ. Bấm tên video để quay lại thư viện, dùng nút **Đổi góc** để di chuyển cửa sổ hoặc **×** để dừng. Tải lại trang sẽ dừng phát.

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

Mở [Deadbrain](http://note.local:3008). Nhấn `Ctrl+C` trong terminal để dừng. Dùng `npm run check` để kiểm tra TypeScript và `node --test tests/finance.test.mjs` để kiểm tra tính số dư và chuyển đổi dữ liệu trên Node.js 24. Để chạy bản build, dùng `npm run build` rồi `npm start`.

## Cấu trúc dự án

Deadbrain dùng Next.js Pages Router, React, TypeScript và SQLite qua `node:sqlite`.

| Đường dẫn | Vai trò |
| --- | --- |
| `src/pages/assets/` | Quản lý ví, giao dịch và biến động tài sản |\n| `src/pages/expenses/`, `src/pages/settings/` | Chi phí và Cài đặt |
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
