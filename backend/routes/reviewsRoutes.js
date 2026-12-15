const express = require('express');
const router = express.Router({ mergeParams: true });
const Review = require('../models/Reviews');

// Hàm lấy danh sách & tính điểm trung bình của 1 món
async function getRatingStats(drinkId) {
  const list = await Review.find({ drinkId: String(drinkId) }).sort({ createdAt: -1 });
  const totalReviews = list.length;
  const averageRating =
    totalReviews > 0
      ? Number((list.reduce((sum, r) => sum + Number(r.rating || 0), 0) / totalReviews).toFixed(1))
      : 5.0;

  return { reviews: list, totalReviews, averageRating };
}

// 1. Lấy danh sách đánh giá + điểm trung bình
router.get('/', async (req, res) => {
  try {
    const drinkId = req.params.drinkId || req.query.drinkId;
    const stats = await getRatingStats(drinkId);
    res.json(stats);
  } catch (err) {
    res.status(500).json({ message: 'Lỗi tải đánh giá' });
  }
});

// 2. Gửi đánh giá mới lên MongoDB
router.post('/', async (req, res) => {
  try {
    const drinkId = req.params.drinkId || req.body.drinkId;
    const { drinkName, userId, userName, rating, comment } = req.body;

    if (!drinkId || !rating) {
      return res.status(400).json({ message: 'Thiếu mã món hoặc số sao' });
    }

    await Review.create({
      drinkId: String(drinkId),
      drinkName: drinkName || '',
      userId: userId || '',
      userName: userName || 'Khách hàng',
      rating: Number(rating),
      comment: (comment || '').trim(),
    });

    const stats = await getRatingStats(drinkId);
    res.status(201).json(stats);
  } catch (err) {
    res.status(500).json({ message: 'Không thể lưu đánh giá' });
  }
});

// 3. Sửa đánh giá đã gửi
router.put('/:reviewId', async (req, res) => {
  try {
    const { reviewId, drinkId } = req.params;
    const { rating, comment } = req.body;

    await Review.findByIdAndUpdate(
      reviewId,
      { rating: Number(rating), comment: (comment || '').trim() },
      { new: true }
    );

    const stats = await getRatingStats(drinkId);
    res.json(stats);
  } catch (err) {
    res.status(500).json({ message: 'Không thể cập nhật đánh giá' });
  }
});

module.exports = router;