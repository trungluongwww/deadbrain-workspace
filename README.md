# Deadbrain

Mở Docker Desktop và chạy tại thư mục này.

```sh
docker compose up --build -d
```

Mở [Deadbrain](http://localhost:3000). Dừng bằng `docker compose down`. Docker lưu SQLite tại `/app/data/pebble.sqlite` trong volume `workspace`. Lệnh `docker compose down -v` sẽ xóa cả dữ liệu.

## Sử dụng

Mở **Ghi chú** tại [localhost:3000/notes](http://localhost:3000/notes). Nhập tiêu đề, soạn văn bản hoặc vẽ trực tiếp lên giấy. Chọn đoạn chữ để đổi hoa/thường. Trong chế độ **Vẽ**, giữ Shift để tạo hình tròn hoặc hình vuông. Dùng tẩy để xóa từng nét. Bấm tỷ lệ thu phóng để vừa chiều rộng.

Mỗi ghi chú lưu văn bản và tọa độ nét vẽ trong bảng SQLite `notes` sau khi chỉnh sửa. Nét vẽ cố định theo vị trí trên giấy. Khi thêm dòng làm chữ dịch chuyển, nét vẽ vẫn ở tọa độ cũ.

Dùng **Ctrl + K** để tìm và mở một trong ba tab của **Tài sản**. Chọn **Nhập Excel** để xem trước file .xlsx theo mẫu Asset snapshot. Xác nhận để thay dữ liệu của cả ba tab. Ứng dụng chỉ đọc dữ liệu khi nhập, mọi chỉnh sửa sau đó lưu ở SQLite.

- **Giao dịch** đọc A–F của Transactions. Nhập số tiền dương, chọn Thu hoặc Chi, chọn ví hoặc gõ tên ví mới. Chọn một ví trên đầu trang để lọc. Ghi hai dòng thu và chi nếu chuyển giữa hai ví.
- **Snapshot** đọc ngày, thị trường, Change và ghi chú ở A, C, F, G. Vốn là tổng thu trừ tổng chi của ví Stock đến hết ngày đó. Lãi/lỗ bằng thị trường trừ vốn. Tỷ lệ chia cho thị trường theo file và hiện dấu gạch khi thị trường bằng 0. Mỗi dòng cùng ngày được giữ riêng. Biểu đồ mặc định hiển thị tất cả các mốc. Chọn 1M, 3M, 6M, YTD (từ đầu năm) hoặc 1Y để xem khoảng thời gian tính đến ngày snapshot mới nhất.
- **Chi tiêu** đọc năm và 12 tháng ở A–M, ghi chú chung ở N1. Nhập trực tiếp số nguyên có dấu vào ô tháng, bấm Tab để ghi. Xóa trắng để bỏ giá trị.
- Bấm vào một dòng lịch sử để sửa hoặc xóa. Dữ liệu số tiền dùng VND.

## Phát triển

Next.js Pages Router nhận route từ `src/pages/**/*.page.tsx` và API từ `src/pages/api/*.page.ts`. Trang `/assets` nằm trong `src/pages/assets/index.page.tsx`. Component riêng của trang đặt trong `src/pages/assets/components`. Khi thêm trang, tạo `src/pages/{route}/index.page.tsx`, bọc nội dung bằng `<Layout title="...">` từ `@/layouts/layout` và thêm mục vào `menuItems` trong `src/config/navigation.ts`. Layout nhận `breadcrumbItems` và `headerActions` tùy chọn. Sidebar và Ctrl+K dùng chung cấu hình điều hướng. Hook `useWorkspace` điều phối lưu qua `src/repositories/workspaceRepository.ts`. Server dùng `node:sqlite` và kiểm tra phiên bản khi ghi. API lưu toàn bộ workspace dưới dạng JSON, giới hạn mặc định 1 MB mỗi lần ghi.

Chạy trực tiếp với Node 24 bằng `npm ci` rồi `npm run dev`. Dữ liệu khi chạy trực tiếp nằm tại `data/`. Kiểm tra TypeScript bằng `npm run check`.
