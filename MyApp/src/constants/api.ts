// Chỉ sửa số IP bên trong dấu nháy đơn của LAN_IP
const LAN_IP = '192.168.1.4';

// Dòng này giữ nguyên, nó sẽ tự ghép thành: http://192.168.1.25:5000/api
export const API_BASE_URL = `http://${LAN_IP}:5000/api`;