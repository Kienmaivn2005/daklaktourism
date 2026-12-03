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
mục có nút **Đồng bộ** để cập nhật ngay. Bài viết WordPress được lấy từ REST API
công khai `/wp-json/wp/v2/posts`; vì vậy không cần cài plugin riêng chỉ để đồng
bộ bài viết. Bài phải ở trạng thái **Đã xuất bản**. App lấy ảnh đại diện, hoặc
ảnh đầu tiên trong nội dung nếu chưa có ảnh đại diện.

Plugin **Dak Lak Tourism Mobile Catalog API** vẫn cung cấp tour, khách sạn,
điểm đến và dịch vụ dạng custom post type. Nếu plugin chưa hoạt động, app vẫn
lấy bài viết trực tiếp; các danh mục còn lại sẽ dùng dữ liệu dự phòng cho tới
khi plugin hoạt động. Nếu catalog chưa trả bài viết, app cũng tự lấy bài từ REST
API mặc định của WordPress. API bài viết phải cho phép truy cập công khai từ
ứng dụng.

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
