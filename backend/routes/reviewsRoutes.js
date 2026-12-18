const express = require('express');
const router = express.Router({ mergeParams: true });
const Review = require('../models/Reviews');

// Hàm lấy danh sách & tính điểm trung bình của 1 món (có hỗ trợ lọc theo số sao)
async function getRatingStats(drinkId, ratingFilter) {
  const query = { drinkId: String(drinkId) };
  const allList = await Review.find(query).sort({ createdAt: -1 });

  const totalReviews = allList.length;
  const averageRating =
    totalReviews > 0
      ? Number((allList.reduce((sum, r) => sum + Number(r.rating || 0), 0) / totalReviews).toFixed(1))
      : 5.0;

  const star = Number(ratingFilter);
  const reviews = star >= 1 && star <= 5
    ? allList.filter((r) => Number(r.rating) === star)
    : allList;

  return { reviews, totalReviews, averageRating };
}

// 1. Lấy danh sách đánh giá
// - Nếu có drinkId: trả về { reviews, totalReviews, averageRating } của món đó (có thể lọc ?rating=1..5)
// - Nếu KHÔNG có drinkId (Trang chủ gọi): trả về mảng các đánh giá mới nhất từ MongoDB
router.get('/', async (req, res) => {
  try {
    const drinkId = req.params.drinkId || req.query.drinkId;
    const { rating, drinkIds, featured } = req.query;

    if (drinkId) {
      const stats = await getRatingStats(drinkId, rating);
      return res.json(stats);
    }

    const filter = {};
    if (featured === 'true') filter.featured = true;
    if (drinkIds) {
      const ids = String(drinkIds).split(',').map((id) => id.trim()).filter(Boolean);
      if (ids.length > 0) filter.drinkId = { $in: ids };
    }
    if (rating && Number(rating) >= 1 && Number(rating) <= 5) {
      filter.rating = Number(rating);
    }

    const list = await Review.find(filter).sort({ createdAt: -1 }).limit(30);
    return res.json(list);
  } catch (err) {
    res.status(500).json({ message: 'Lỗi tải đánh giá' });
  }
});

// 2. Gửi đánh giá mới lên MongoDB
router.post('/', async (req, res) => {
  try {
    const drinkId = req.params.drinkId || req.body.drinkId;
    const { drinkName, drinkImage, userId, userName, rating, comment } = req.body;

    if (!drinkId || !rating) {
      return res.status(400).json({ message: 'Thiếu mã món hoặc số sao' });
    }

    await Review.create({
      drinkId: String(drinkId),
      drinkName: drinkName || '',
      drinkImage: drinkImage || '',
      userId: userId ? String(userId) : '',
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

// 3. Sửa đánh giá đã gửi (kiểm tra chính chủ nếu có truyền userId)
router.put('/:reviewId', async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { rating, comment, userId, isAdmin } = req.body;

    const existing = await Review.findById(reviewId);
    if (!existing) {
      return res.status(404).json({ message: 'Không tìm thấy đánh giá' });
    }

    // Nếu comment có lưu userId thì chỉ cho chính chủ hoặc admin sửa
    if (existing.userId && userId && String(existing.userId) !== String(userId) && !isAdmin) {
      return res.status(403).json({ message: 'Bạn chỉ có thể sửa bình luận của chính mình' });
    }

    existing.rating = Number(rating || existing.rating);
    existing.comment = (comment ?? existing.comment).trim();
    await existing.save();

    const targetDrinkId = req.params.drinkId || existing.drinkId;
    const stats = await getRatingStats(targetDrinkId);
    res.json(stats);
  } catch (err) {
    res.status(500).json({ message: 'Không thể cập nhật đánh giá' });
  }
});

module.exports = router;