const express = require('express');
const mongoose = require('mongoose');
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
  const reviews =
    star >= 1 && star <= 5
      ? allList.filter((r) => Number(r.rating) === star)
      : allList;

  return { reviews, totalReviews, averageRating };
}

// 1. Lấy danh sách đánh giá
// - Có drinkId: trả về { reviews, totalReviews, averageRating } của món đó
// - Không có drinkId (Trang chủ gọi): trả về mảng các đánh giá mới nhất từ MongoDB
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
      const ids = String(drinkIds)
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean);
      if (ids.length > 0) filter.drinkId = { $in: ids };
    }
    if (rating && Number(rating) >= 1 && Number(rating) <= 5) {
      filter.rating = Number(rating);
    }

    const list = await Review.find(filter).sort({ createdAt: -1 }).limit(30);
    return res.json(list);
  } catch (err) {
    console.error('[REVIEWS GET ERROR]', err.message);
    return res.status(500).json({ message: 'Lỗi tải đánh giá' });
  }
});

// 2. Gửi đánh giá mới lên MongoDB
router.post('/', async (req, res) => {
  try {
    const drinkId = req.params.drinkId || req.body.drinkId;
    const { drinkName, drinkImage, userId, userName, rating, comment } = req.body;
    const numericRating = Number(rating);

    if (!drinkId || !numericRating || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: 'Thiếu mã món hoặc số sao hợp lệ (1-5)' });
    }

    await Review.create({
      drinkId: String(drinkId),
      drinkName: String(drinkName || '').trim(),
      drinkImage: String(drinkImage || '').trim(),
      userId: userId ? String(userId) : '',
      userName: String(userName || 'Khách hàng').trim() || 'Khách hàng',
      rating: numericRating,
      comment: String(comment || '').trim(),
    });

    const stats = await getRatingStats(drinkId);
    return res.status(201).json(stats);
  } catch (err) {
    console.error('[REVIEWS POST ERROR]', err.message);
    return res.status(500).json({ message: 'Không thể lưu đánh giá' });
  }
});

// 3. Sửa đánh giá đã gửi (kiểm tra chính chủ nếu có userId, hoặc admin)
router.put('/:reviewId', async (req, res) => {
  try {
    const { reviewId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({ message: 'Mã đánh giá không hợp lệ' });
    }

    const { rating, comment, userId, isAdmin } = req.body;
    const existing = await Review.findById(reviewId);
    if (!existing) {
      return res.status(404).json({ message: 'Không tìm thấy đánh giá' });
    }

    const isOwner = existing.userId && userId && String(existing.userId) === String(userId);
    if (existing.userId && !isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Bạn chỉ có thể sửa bình luận của chính mình' });
    }

    if (rating !== undefined) {
      const numericRating = Number(rating);
      if (numericRating < 1 || numericRating > 5) {
        return res.status(400).json({ message: 'Số sao phải từ 1 đến 5' });
      }
      existing.rating = numericRating;
    }

    if (comment !== undefined) {
      existing.comment = String(comment).trim();
    }

    await existing.save();

    const targetDrinkId = req.params.drinkId || existing.drinkId;
    const stats = await getRatingStats(targetDrinkId);
    return res.json(stats);
  } catch (err) {
    console.error('[REVIEWS PUT ERROR]', err.message);
    return res.status(500).json({ message: 'Không thể cập nhật đánh giá' });
  }
});

// 4. Xóa đánh giá (chính chủ hoặc admin)
router.delete('/:reviewId', async (req, res) => {
  try {
    const { reviewId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({ message: 'Mã đánh giá không hợp lệ' });
    }

    const existing = await Review.findById(reviewId);
    if (!existing) {
      return res.status(404).json({ message: 'Không tìm thấy đánh giá' });
    }

    const userId = req.body?.userId || req.query?.userId;
    const isAdmin = Boolean(req.body?.isAdmin || req.query?.isAdmin === 'true');
    const isOwner = existing.userId && userId && String(existing.userId) === String(userId);

    if (existing.userId && !isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Bạn chỉ có thể xóa bình luận của chính mình' });
    }

    const targetDrinkId = req.params.drinkId || existing.drinkId;
    await existing.deleteOne();

    const stats = await getRatingStats(targetDrinkId);
    return res.json(stats);
  } catch (err) {
    console.error('[REVIEWS DELETE ERROR]', err.message);
    return res.status(500).json({ message: 'Không thể xóa đánh giá' });
  }
});

module.exports = router;