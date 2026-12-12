const express = require('express');
const Drink = require('../models/Drink');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

function normalizeGallery(rawGallery) {
  if (!Array.isArray(rawGallery)) return [];
  return rawGallery
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean);
}

// Khách chưa đăng nhập vẫn xem được đồ uống
router.get('/', async (req, res) => {
  try {
    const drinks = await Drink.find().sort({ createdAt: -1 });
    res.json(drinks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Chỉ admin mới thêm, sửa, xóa
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const payload = {
      ...req.body,
      gallery: normalizeGallery(req.body.gallery),
    };
    const drink = await Drink.create(payload);
    res.status(201).json(drink);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const updateData = { ...req.body };
    if (Object.prototype.hasOwnProperty.call(req.body, 'gallery')) {
      updateData.gallery = normalizeGallery(req.body.gallery);
    }

    const updated = await Drink.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });
    if (!updated) return res.status(404).json({ message: 'Không tìm thấy món' });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const deleted = await Drink.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Không tìm thấy món' });
    res.json({ message: 'Đã xóa món' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;