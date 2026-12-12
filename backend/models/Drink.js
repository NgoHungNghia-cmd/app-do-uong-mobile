const mongoose = require('mongoose');

const drinkSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    subtitle: { type: String, required: true, trim: true },
    price: { type: Number, required: true },
    category: { type: String, required: true }, // 'Cà phê' | 'Trà trái cây' | 'Matcha'
    badge: { type: String, default: '' }, // 'BÁN CHẠY' | 'MÓN MÙA HÈ' | ''
    image: {
      type: String,
      default: 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?w=400',
    },
    gallery: {
      type: [String],
      default: [],
    },
    isFeatured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Drink', drinkSchema);