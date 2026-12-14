# DA2 · Breast Cancer SVM Studio

DA2 gồm API FastAPI trong `backend/` và ứng dụng web tĩnh trong `frontend/`. Có thể mở giao diện và gọi các endpoint `/health`, `/metadata` và `/predict` trực tiếp. Trình duyệt lưu tối đa 100 kết quả dự đoán gần nhất bằng `localStorage`, gồm thời điểm, mã lớp và nhãn.

## Đưa lên Render

1. Trong Render, chọn **New → Blueprint**, kết nối repo `nduong07-xdcode/HMNC_DA2_SVM` và nhánh `main`. Blueprint khai báo Web Service `da2-svm-api` và Static Site `da2-svm-studio`.
2. Điền origin HTTPS thực tế của hai dịch vụ theo bảng dưới đây rồi triển khai lại. Build của Static Site ghi API origin vào `dist/config.js`.
3. Nếu DA2 được mở từ thẻ dự án trên web quản lý, trỏ URL của thẻ đó đến Static Site DA2.

| Dịch vụ | Biến | Giá trị |
|---|---|---|
| Static Site | `API_BASE_URL` | Origin HTTPS của Web Service DA2 |
| Web Service | `FRONTEND_URL` | Origin HTTPS của Static Site DA2 |

Mở link gốc `/` của Web Service để xem trạng thái API, các model đã nạp, kernel mặc định và danh sách endpoint. Render vẫn kiểm tra trạng thái qua `/health`. Mở Static Site, dự đoán với lần lượt hai mẫu, rồi tải lại trang để kiểm tra lịch sử.

Các tệp SQL trong `supabase/` thuộc phiên bản lưu lịch sử theo tài khoản. DA2 hiện đọc và ghi lịch sử trong trình duyệt. Các lượt đã lưu trên Supabase vẫn nằm trong bảng cũ và không được chuyển sang trình duyệt.

## Dự đoán

- Chọn RBF, Linear hoặc Polynomial. RBF là lựa chọn mặc định. Độ tin cậy hiển thị xác suất đã hiệu chuẩn sigmoid của lớp do SVM dự đoán. Thời gian dự đoán đo quá trình phân loại và tính xác suất trên API.
- Có thể điền ngẫu nhiên một mẫu vào biểu mẫu hoặc chạy theo lô từ 1 đến 569 mẫu khác nhau lấy trong bộ Wisconsin.
- CSV UTF-8 hỗ trợ tối đa 1.000 dòng dữ liệu và 1 MB. Dùng đủ 30 cột đặc trưng trong tệp mẫu trên giao diện. Có thể thêm một cột nhãn `target`, `label`, `class`, `diagnosis` hoặc `nhãn`. Giá trị nhận `0`/M/Ác tính và `1`/B/Lành tính. Ô nhãn trống được xem như chưa có nhãn.
- Chạy `python train.py` trong `backend/` để tạo lại ba mô hình và kết quả đánh giá. Trang Đánh giá đọc metadata để hiển thị các chỉ số và ma trận nhầm lẫn trên cùng tập kiểm tra.

## Chạy cục bộ

Trong `backend/`, cài `pip install -r requirements.txt` trong môi trường Python 3.12, rồi chạy `uvicorn app:app --port 8001`.

Trong `frontend/`, chạy `python -m http.server 5501` rồi mở [DA2 trên máy](http://localhost:5501/). Cấu hình local gọi API ở cổng 8001.
