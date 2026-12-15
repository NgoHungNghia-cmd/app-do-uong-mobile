// models/Review.js
const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    drinkId: { type: String, required: true, index: true },
    drinkName: { type: String, default: '' },
    userName: { type: String, default: 'Khách hàng' },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Review', reviewSchema);