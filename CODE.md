### Nguyên tắc khi triển khai code:

1. Trước khi code, đọc `README.md`, tìm hiểu cấu trúc, convention và các implementation tương tự trong dự án.
2. Tuân thủ kiến trúc, coding style và pattern hiện có. Không tự ý thêm thư viện hoặc thay đổi kiến trúc khi không cần thiết.
3. Luôn kiểm tra và ưu tiên tái sử dụng utility, helper, service, component và function hiện có, tránh duplicate code.
4. Áp dụng **DRY, KISS, YAGNI**. Code đơn giản, rõ ràng, dễ bảo trì, tránh over-engineering.
5. Không tự ý thay đổi database schema, API contract hoặc business rules.
6. Chỉ sửa code trong phạm vi yêu cầu, tránh refactor không liên quan và hạn chế side effects.
7. Luôn xem xét edge cases, error handling, performance và backward compatibility.
8. Sau khi code, kiểm tra lint, type check, test liên quan và đảm bảo không ảnh hưởng chức năng hiện có.
9. Nếu yêu cầu hoặc business logic chưa rõ, không tự suy đoán; cần hỏi lại trước khi triển khai.

### Nguyên tắc chỉnh sửa tài liệu/hướng dẫn/docs

1. Khi cập nhật ảnh chụp màn hình trong `README.md`, giữ nguyên phần mô tả hiện có và chỉ đổi đường dẫn ảnh nếu cần. Không thêm mô tả mới trừ khi người dùng yêu cầu.
