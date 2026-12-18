const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    drinkId: { type: String, required: true, index: true },
    drinkName: { type: String, default: '' },
    drinkImage: { type: String, default: '' },
    userId: { type: String, default: '', index: true }, // Bổ sung để kiểm tra chính chủ sửa comment
    userName: { type: String, default: 'Khách hàng' },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '' },
    featured: { type: Boolean, default: false }, // Tùy chọn nếu admin muốn ghim lên Trang chủ
  },
  { timestamps: true }
);

module.exports = mongoose.model('Review', reviewSchema);