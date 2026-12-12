const mongoose = require('mongoose');

const deliveryInfoSchema = new mongoose.Schema(
  {
    recipientName: { type: String, default: '' },
    phone: { type: String, default: '' },
    address: { type: String, default: '' },
    note: { type: String, default: '' },
  },
  { _id: false }
);

const orderItemSchema = new mongoose.Schema(
  {
    drinkId: { type: mongoose.Schema.Types.ObjectId, ref: 'Drink' },
    drinkName: { type: String, default: '' },
    image: { type: String, default: '' },
    quantity: { type: Number, default: 1 },
    price: { type: Number, default: 0 },
    options: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderCode: { type: String, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    recipientName: { type: String, default: '' },
    phone: { type: String, default: '' },
    address: { type: String, default: '' },
    deliveryInfo: { type: deliveryInfoSchema, default: () => ({}) },
    items: { type: [orderItemSchema], default: [] },
    totalAmount: { type: Number, required: true },
    status: {
      type: String,
      enum: ['Đang xử lý', 'Đang giao', 'Đã giao', 'Đã hủy'],
      default: 'Đang xử lý',
    },
    cancelReason: { type: String, default: '' },
    estimatedTime: { type: String, default: '14:35–14:45' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);