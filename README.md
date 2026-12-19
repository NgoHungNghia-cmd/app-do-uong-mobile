# Mát Mơ — Ứng dụng đặt đồ uống

**Mát Mơ** là ứng dụng di động đặt đồ uống trực tuyến xây dựng bằng **React Native (Expo)** ở frontend và **Node.js / Express / MongoDB** ở backend (triển khai trên Render). Ứng dụng hỗ trợ cả khách hàng đặt món, theo dõi đơn, đánh giá đồ uống lẫn tài khoản quản trị (Admin).

---

## Video hướng dẫn sử dụng

- **Demo & hướng dẫn sử dụng app:** https://youtu.be/IjSHdtoU4MI
- **Tải file APK cài đặt (Android):** https://expo.dev/accounts/hungza1990/projects/MyApp/builds/614e4bac-152e-4c03-ac31-67139b6ff3ae

---

## Giao diện ứng dụng

| Trang chủ | Thực đơn | Đơn hàng | Tài khoản |
| :---: | :---: | :---: | :---: |
| <img width="210" alt="Trang chủ" src="https://github.com/user-attachments/assets/840bc0b3-09cd-4f04-8fd1-35169904a954" /> | <img width="210" alt="Thực đơn" src="https://github.com/user-attachments/assets/55dd117d-ae48-44a4-9618-c5ce5001b2c7" /> | <img width="210" alt="Đơn hàng" src="https://github.com/user-attachments/assets/fa9c0c11-4905-4b63-a1c0-d5cf855c30af" /> | <img width="210" alt="Tài khoản" src="https://github.com/user-attachments/assets/081affe3-93e1-4d72-ad49-6d30b039d5dc" /> |

---

## Chức năng chính

### 1. Trang chủ (`Trang chủ`)
- Hiển thị banner khuyến mãi, các chương trình ưu đãi theo mùa/cuối tuần.
- **Tìm kiếm nhanh** đồ uống theo tên ngay trên đầu trang.
- **Dải đánh giá nổi bật tự chạy:** Đồng bộ bình luận và số sao thật từ MongoDB; tài khoản Admin có thể bấm **Chọn món** để lọc hiển thị đánh giá của những món mong muốn.

### 2. Thực đơn & Giỏ hàng (`Thực đơn`)
- Xem danh sách đồ uống (trà đào, trà sữa, cà phê, matcha...) kèm giá và hình ảnh.
- Mở chi tiết từng món để xem mô tả, chọn **số lượng / tùy chọn**, thêm vào giỏ hoặc đặt món trực tiếp.
- **Đánh giá & Bình luận (`DrinkReviews`):**
  - Chấm điểm 1–5 sao và gửi nhận xét cho từng món.
  - Lọc bình luận theo số sao (`Tất cả`, `5★` → `1★`).
  - Chính chủ hoặc Admin có quyền **sửa / xóa** bình luận.

### 3. Đơn hàng (`Đơn hàng`)
- Theo dõi danh sách đơn hàng đã đặt và trạng thái xử lý.
- Xác nhận thanh toán/đặt hàng nhanh qua modal kiểm tra đơn (`OrderCheckoutModal`).

### 4. Tài khoản (`Tài khoản`)
- Đăng ký / đăng nhập / đăng xuất tài khoản người dùng.
- Phân quyền giữa tài khoản **Khách hàng** và **Admin**.

---

## Công nghệ sử dụng

- **Frontend:** React Native, Expo, Expo Router, TypeScript
- **Backend:** Node.js, Express.js
- **Database:** MongoDB Atlas (Mongoose)
- **Deploy:** Render (Backend API), Expo EAS Build (file APK Android)
- **Backend API:** `https://app-do-uong-mobile.onrender.com`

---

# 1. Chạy ứng dụng (Frontend)
cd MyApp
npm install
npx expo start

# 2. Chạy Backend cục bộ (tùy chọn - cần file .env chứa MONGO_URI và PORT)
cd backend
npm install
node server.js

# 3. Build file APK mới bằng EAS (Android)
cd MyApp
npx eas-cli build -p android --profile preview
## Cấu trúc thư mục

md             # Tài liệu giới thiệu dự án
