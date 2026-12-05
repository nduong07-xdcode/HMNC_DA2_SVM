# DA2 · Breast Cancer SVM Studio

DA2 gồm API FastAPI trong `backend/` và ứng dụng web tĩnh trong `frontend/`. Hai thành phần có URL độc lập. Frontend đăng nhập bằng OAuth Authorization Code với PKCE tại web quản lí. Backend xác minh chữ ký JWT qua JWKS, issuer, audience, thời hạn, role và client ID riêng của DA2.

## Đưa lên Render và đăng ký DA2

1. Trong Render, chọn **New → Blueprint**, kết nối repo `nduong07-xdcode/HMNC_DA2_SVM` và nhánh `main`. Blueprint khai báo Web Service `da2-svm-api` và Static Site `da2-svm-studio`. Ghi lại hai origin HTTPS. Nếu tên Render cấp khác tên dự kiến, cập nhật biến môi trường và callback theo URL thực tế rồi deploy lại. Có thể tạo Static Site trước để lấy URL bằng cách dùng cấu hình trong `render.yaml`.
2. Vào **Supabase của web quản lí**, chọn **Authentication → OAuth Server**. Kiểm tra đã bật OAuth Server, Site URL là origin của web quản lí và Authorization Path là `/login`. DA1 và DA2 dùng chung các giá trị này. Khóa ký của issuer phải là ES256 hoặc RS256.
3. Trong **Authentication → OAuth Apps → Add a new client**, đặt tên **DA2 – Breast Cancer SVM Studio**, loại **Public**, Redirect URI là **URL gốc của Static Site có dấu / cuối**. Ví dụ, nếu Render cấp `https://da2-svm-studio.onrender.com`, điền `https://da2-svm-studio.onrender.com/`. Sao chép Client ID của DA2.
4. Điền giá trị theo bảng và triển khai lại hai dịch vụ. Build của Static Site ghi API origin vào `dist/config.js`.
5. Trong SQL Editor của **Supabase web quản lí**, mở `supabase/02_central_history.sql`, thay `YOUR_DA2_CLIENT_ID` ở dòng khai báo biến `client text := ...` bằng ID vừa tạo, giữ nguyên dòng kiểm tra, rồi chạy. Bật Data API cho schema public nếu dự án đang tắt. Bảng mới lưu lịch sử theo UUID tài khoản trung tâm. Bảng cũ ở Supabase DA2 vẫn giữ dữ liệu gắn với tài khoản cũ.
6. Trong Table Editor của web quản lí, mở `portfolio_projects`, đặt `url` của dòng `code = DA2` thành URL của Static Site. Cổng quản lí đọc URL này khi tải trang chủ. Bản mã web quản lí cập nhật cũng hỗ trợ biến `DA2_FRONTEND_URL` khi ô URL trống.

| Dịch vụ | Biến | Giá trị |
|---|---|---|
| Static Site | API_BASE_URL | Origin HTTPS của Web Service DA2 |
| Web Service | FRONTEND_URL | Origin HTTPS của Static Site DA2 |
| Web Service | CENTRAL_AUTH_ISSUER | Project URL của Supabase web quản lí nối với /auth/v1 |
| Web Service | DA2_CLIENT_ID | Client ID công khai của DA2 |
| Web Service | PORTAL_URL | Origin HTTPS của web quản lí hiện có |
| Web Service | CENTRAL_PUBLISHABLE_KEY | Publishable key (sb_publishable_…) của Supabase web quản lí, được gửi cho trình duyệt |

## Kiểm tra sau triển khai

Mở `/health` trên Web Service. Mở thẻ DA2 trên web quản lí, đăng nhập và chấp thuận. Sau khi quay về Static Site, chọn lần lượt hai mẫu, dự đoán, tải lại trang và xem lịch sử. Đăng xuất và dùng tài khoản khác để kiểm tra lịch sử riêng. Truy cập API `/metadata` và `/predict` cần access token của client DA2.

## Chạy cục bộ

Từ `backend/`, cài `pip install -r requirements.txt` trong môi trường Python 3.12 rồi chạy `uvicorn app:app --port 8001`. Đặt các biến xác thực như bảng trên trong môi trường chạy. Dùng client thử được phép callback về `http://localhost:5501/`, với FRONTEND_URL tương ứng. Từ `frontend/`, chạy `python -m http.server 5501` rồi mở `http://localhost:5501/`. Cấu hình local gọi API ở cổng 8001.

[Tài liệu Render Blueprint](https://render.com/docs/blueprint-spec) · [Đăng ký OAuth client trong Supabase](https://supabase.com/docs/guides/auth/oauth-server/getting-started)
