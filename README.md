# Đắk Lắk Tourism

Ứng dụng Expo dọc, thiết kế dành riêng cho điện thoại iOS và Android. App hiển
thị điểm đến, khách sạn, tour, hoạt động, dịch vụ và bài viết; có tìm kiếm, lọc,
sắp xếp, yêu thích và luồng đặt tour qua website chính thức. Bản web trên Vercel
là bản xem trước điện thoại; màn hình rộng hơn 720 px sẽ được nhắc mở bằng điện
thoại.

## Xem trước giao diện điện thoại

```sh
npm install
npm run web
```

Expo mở bản xem trước tại địa chỉ localhost. Thu nhỏ cửa sổ trình duyệt còn
720 px hoặc ít hơn để xem giao diện mobile. Để dùng trên điện thoại, chạy
`npm run ios:device` hoặc Expo Go theo hướng dẫn bên dưới. App cần Internet để
tải dữ liệu, ảnh và mở trang đặt tour chính thức.

## Đồng bộ nội dung WordPress

Ứng dụng tải nội dung khi mở app và tự làm mới mỗi 5 phút; trong các trang danh
mục có nút **Đồng bộ** để cập nhật ngay. Bài viết đồng bộ là bài WordPress công
khai ở trạng thái **Đã xuất bản** (không phải bản nháp). Nên đặt ảnh đại diện để
app dùng đúng ảnh bài viết. Để nội dung mới/sửa trên WordPress xuất hiện trong app:

1. Tạo file ZIP có thư mục gốc `daklak-tourism-mobile-api` (trên Windows, chạy
   ở thư mục dự án):

   ```powershell
   $stage = Join-Path $env:TEMP ('daklak-tourism-' + [guid]::NewGuid())
   $plugin = Join-Path $stage 'daklak-tourism-mobile-api'
   New-Item -ItemType Directory -Path $plugin | Out-Null
   Copy-Item .\wordpress-plugin\daklak-tourism-mobile-api.php $plugin
   Compress-Archive -Path $plugin -DestinationPath .\daklak-tourism-mobile-api-v1.1.1.zip -Force
   Remove-Item -LiteralPath $stage -Recurse -Force
   ```

2. Trong trang quản trị WordPress, vào **Plugins → Add New Plugin → Upload
   Plugin**, chọn file `daklak-tourism-mobile-api-v1.1.1.zip`, cài đặt rồi
   kích hoạt. Nếu có bản cũ hoặc bản trùng, hãy tắt và xóa bản cũ trước khi cài.
3. Mở `https://testweb.daklaktourism.com/wp-json/daklak-tourism/v1/catalog`.
   Endpoint trả danh sách nội dung công khai để xác nhận plugin đã hoạt động.
4. Mở app và nhấn **Đồng bộ**. Nếu website có cache, xóa cache sau khi kích hoạt
   plugin.

Plugin chỉ đọc các bài đăng du lịch công khai, bài viết WordPress và taxonomy
công khai; không thay đổi website hoặc dữ liệu WordPress. Bài viết xuất hiện
trong mục **Bài viết** của app và được lấy từ endpoint cùng dữ liệu website.
Khi API chưa được cài/kích hoạt, app dùng danh sách dự phòng trong `catalog.ts`.
Website phải cho phép truy cập endpoint công khai để app web có thể đồng bộ.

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
