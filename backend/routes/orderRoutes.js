const express = require('express');
const Order = require('../models/Order');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Phải đăng nhập mới xem được đơn hàng (admin thấy tất cả, user thường chỉ thấy đơn của mình)
router.get('/', protect, async (req, res) => {
  try {
    const isAdmin = String(req.user?.role || '').toLowerCase().trim() === 'admin';
    const filter = isAdmin ? {} : { userId: req.user._id };
    const orders = await Order.find(filter).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Phải đăng nhập mới đặt mua được
router.post('/', protect, async (req, res) => {
  try {
    const {
      items,
      totalAmount,
      estimatedTime,
      status,
      recipientName,
      phone,
      address,
      deliveryInfo,
    } = req.body;

    const cleanName = String(
      recipientName ||
        deliveryInfo?.recipientName ||
        deliveryInfo?.fullName ||
        req.user?.name ||
        ''
    ).trim();
    const cleanPhone = String(phone || deliveryInfo?.phone || '').trim();
    const cleanAddress = String(address || deliveryInfo?.address || '').trim();
    const cleanNote = String(deliveryInfo?.note || '').trim();

    if (!cleanName || !cleanPhone || !cleanAddress) {
      return res.status(400).json({
        message: 'Vui lòng nhập đầy đủ tên người nhận, số điện thoại và địa chỉ giao hàng.',
      });
    }

    const cleanCode = `MM${Math.floor(1000 + Math.random() * 9000)}`;

    const order = await Order.create({
      orderCode: cleanCode,
      userId: req.user._id,
      status: status || 'Đang xử lý',
      recipientName: cleanName,
      phone: cleanPhone,
      address: cleanAddress,
      deliveryInfo: {
        recipientName: cleanName,
        phone: cleanPhone,
        address: cleanAddress,
        note: cleanNote,
      },
      items: Array.isArray(items) ? items : [],
      totalAmount: Number(totalAmount || 0),
      estimatedTime: estimatedTime || '14:35–14:45',
    });

    res.status(201).json(order);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Admin kiểm tra xong thông tin & món -> chuyển trạng thái đơn sang "Đang giao" hoặc "Đã giao"
router.put('/:id', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    }

    const isAdmin = String(req.user?.role || '').toLowerCase().trim() === 'admin';
    if (!isAdmin) {
      return res.status(403).json({ message: 'Chỉ admin mới có quyền cập nhật trạng thái giao đơn' });
    }

    const nextStatus = String(req.body.status || '').trim();
    if (!['Đang xử lý', 'Đang giao', 'Đã giao', 'Đã hủy'].includes(nextStatus)) {
      return res.status(400).json({ message: `Trạng thái không hợp lệ: ${nextStatus}` });
    }

    if (nextStatus === 'Đang giao') {
      const nameVal = order.recipientName || order.deliveryInfo?.recipientName || '';
      const phoneVal = order.phone || order.deliveryInfo?.phone || '';
      const addrVal = order.address || order.deliveryInfo?.address || '';

      if (!nameVal.trim() || !phoneVal.trim() || !addrVal.trim()) {
        return res.status(400).json({
          message: 'Đơn cần có đầy đủ tên người nhận, SĐT và địa chỉ mới có thể chuyển sang Đang giao.',
        });
      }
    }

    if (nextStatus === 'Đã hủy') {
      const reason = String(req.body.cancelReason || '').trim();
      if (!reason) {
        return res.status(400).json({
          message: 'Vui lòng chọn hoặc nhập lời nhắn xin lỗi khi hủy đơn.',
        });
      }
      order.cancelReason = reason;
    }

    order.status = nextStatus;
    await order.save();
    return res.json(order);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
});

module.exports = router;