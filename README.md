# Đắk Lắk Tourism

Ứng dụng Expo cho iOS, Android và web. Giao diện hiển thị danh mục điểm đến,
khách sạn, tour, hoạt động và dịch vụ; có tìm kiếm, lọc theo dữ liệu website,
sắp xếp, yêu thích và luồng tìm kiếm/đặt chỗ dẫn tới website chính thức.

## Chạy thử trên máy tính

```sh
npm install
npm run web
```

Expo mở bản xem trước tại địa chỉ localhost. App cần Internet để tải ảnh và
mở thông tin chi tiết trên website.

## Đồng bộ nội dung WordPress

Ứng dụng tự làm mới dữ liệu mỗi 5 phút và có nút **Đồng bộ** để cập nhật ngay.
Để nội dung mới/sửa trên WordPress xuất hiện trong app:

1. Tạo file ZIP từ thư mục `wordpress-plugin` (trên Windows có thể chạy ở thư
   mục dự án):

   ```powershell
   Compress-Archive -Path .\wordpress-plugin -DestinationPath .\daklak-tourism-mobile-api.zip -Force
   ```

2. Trong trang quản trị WordPress, vào **Plugins → Add New Plugin → Upload
   Plugin**, chọn file `daklak-tourism-mobile-api.zip`, cài đặt rồi kích hoạt.
   Nếu đang dùng plugin v1.0, hãy thay bằng bản v1.1 để đồng bộ thêm bài viết.
3. Mở `https://testweb.daklaktourism.com/wp-json/daklak-tourism/v1/catalog`.
   Endpoint trả danh sách nội dung công khai để xác nhận plugin đã hoạt động.
4. Mở app và nhấn **Đồng bộ**. Nếu website có cache, xóa cache sau khi kích hoạt
   plugin.

Plugin chỉ đọc các bài đăng du lịch công khai, bài viết WordPress và taxonomy
công khai; không thay đổi website hoặc dữ liệu WordPress. Bài viết xuất hiện
trong mục **Bài viết** của app. Khi API chưa được cài/kích hoạt, app dùng danh
sách dự phòng trong `catalog.ts`. Website phải cho phép truy cập endpoint công
khai để app web có thể đồng bộ.

## Chạy thử trên iPhone

1. Cài Expo Go từ App Store.
2. Kết nối iPhone và máy tính vào cùng Wi-Fi.
3. Chạy `npm run ios:device` rồi quét QR trong Expo Go.

Nếu Windows Firewall hỏi quyền, cho phép Node.js trên mạng Private. Cách này
chạy app qua Expo Go; tạo app iOS cài độc lập cần EAS và tài khoản Apple
Developer. iOS Simulator/Xcode chỉ chạy trên macOS.

Android có thể chạy bằng `npm run android`. Điện thoại/email mở bằng ứng dụng
tương ứng.

## Deploy web lên Vercel

Repo đã cấu hình build web tĩnh cho Vercel. Build command là
`npm run build:web`, thư mục output là `dist`; không cần environment variables.
