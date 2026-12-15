const mongoose = require('mongoose');

const drinkSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    subtitle: { type: String, default: '', trim: true },
    price: { type: Number, required: true },
    category: { type: String, required: true, trim: true },
    badge: { type: String, default: '' },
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