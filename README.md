# Đắk Lắk Tourism

Ứng dụng Expo dọc, thiết kế dành riêng cho điện thoại iOS và Android. App hiển
thị điểm đến, khách sạn, tour, hoạt động, dịch vụ và bài viết; có tìm kiếm, lọc,
sắp xếp, yêu thích và luồng đặt tour, khách sạn, homestay, thuê xe/đưa đón qua
website chính thức. Bản web trên Vercel là bản xem trước điện thoại; màn hình
rộng hơn 720 px sẽ được nhắc mở bằng điện thoại.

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

Ứng dụng tải nội dung khi mở và tự làm mới mỗi 5 phút khi app đang mở; không
hiển thị thẻ trạng thái hay nút đồng bộ. Khi API catalog hoạt động, app thay
toàn bộ danh sách bằng dữ liệu mới từ WordPress, nên nội dung đã xóa cũng biến
mất ở lần đồng bộ kế tiếp.

Bài viết được lấy từ REST API công khai `/wp-json/wp/v2/posts`. Tour, khách sạn,
điểm đến và dịch vụ dạng custom post type cần cài và kích hoạt plugin
**Dak Lak Tourism Mobile Catalog API**. Mã plugin nằm tại
`wordpress-plugin/daklak-tourism-mobile-api.php`. Plugin cung cấp endpoint
`/wp-json/daklak-tourism/v1/catalog`; endpoint phải trả JSON có `items` và
`locations`. Có thể mở URL này trên trình duyệt để kiểm tra. Nếu endpoint trả
404, plugin chưa hoạt động trên website và các danh mục đó sẽ tiếp tục dùng dữ
liệu dự phòng, nên thay đổi trên web chưa thể phản ánh trong app.

Chỉ nội dung ở trạng thái **Đã xuất bản** được đồng bộ. App lấy ảnh đại diện
hoặc ảnh đầu tiên trong nội dung nếu chưa có ảnh đại diện.

## Đặt dịch vụ qua Traveler

App mở các trang đặt chỗ Traveler đang có trên WordPress: khách sạn, homestay,
thuê ô tô/xe máy và đưa đón. Khách tiếp tục chọn dịch vụ, ngày và hoàn tất đặt
chỗ trên website; app không giả lập booking hay thanh toán qua một REST API riêng.
Vé xe và vé máy bay sẽ được nối sau khi các trang đặt vé tương ứng được bật và
có URL trên website.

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
