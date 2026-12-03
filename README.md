# Đắk Lắk Tourism

App Expo cho iOS, Android và web với giao diện danh mục gọn. Danh sách điểm
đến, khách sạn, tour và hoạt động trong `catalog.ts` lấy từ trang chủ công khai;
ảnh được tải từ website. Màn chi tiết và đặt chỗ mở trang tương ứng trên
website.

## Xem thử trên máy tính

```sh
npm install
npm run web
```

Expo mở bản xem trước tại địa chỉ localhost. App cần Internet để tải ảnh và
mở thông tin chi tiết trên website.

## Chạy thử trên iPhone

1. Cài Expo Go từ App Store.
2. Kết nối iPhone và máy tính vào cùng Wi-Fi.
3. Chạy `npm run ios:device` rồi quét QR trong Expo Go.

Nếu Windows Firewall hỏi quyền, cho phép Node.js trên mạng Private. Cách này
chạy app qua Expo Go; tạo app iOS cài độc lập cần EAS và tài khoản Apple
Developer. iOS Simulator/Xcode chỉ chạy trên macOS.

Android có thể chạy bằng `npm run android`. Chi tiết và đặt chỗ mở website;
điện thoại/email mở bằng ứng dụng tương ứng.

## Deploy web lên Vercel

Repo đã cấu hình build web tĩnh cho Vercel. Build command là `npm run build:web`,
thư mục output là `dist`; không cần environment variables.
