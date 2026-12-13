// Khi chạy mạng nội bộ (Wi-Fi / LAN): đổi IP bên dưới nếu IP máy đổi
// Khi đưa lên Render: đổi thành link Render (ví dụ 'https://ten-service-cua-ban.onrender.com')
export const BASE_URL = 'https://app-do-uong-mobile.onrender.com';

// Giữ tên API_BASE_URL để các file cũ import không bị báo lỗi
export const API_BASE_URL = `${BASE_URL}/api`;
export const API_URL = API_BASE_URL;