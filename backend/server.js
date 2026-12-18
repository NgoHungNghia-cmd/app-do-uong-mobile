require('dotenv').config();
const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const authRoutes = require('./routes/authRoutes');
const drinkRoutes = require('./routes/drinkRoutes');
const orderRoutes = require('./routes/orderRoutes');
const reviewsRoutes = require('./routes/reviewsRoutes');

const app = express();
app.use(cors());
app.use(express.json());

// Log kiểm tra request đánh giá đi qua server (giúp dễ xem lỗi khi test trên app)
app.use('/api/drinks/:drinkId/reviews', (req, res, next) => {
  console.log(`[REVIEWS] ${req.method} drinkId=${req.params.drinkId}`, req.body || '');
  next();
}, reviewsRoutes);

app.use('/api/reviews', reviewsRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/drinks', drinkRoutes);
app.use('/api/orders', orderRoutes);

// Route kiểm tra nhanh server còn sống không
app.get('/', (req, res) => {
  res.json({ status: 'OK', message: 'Mát Mơ Backend đang chạy' });
});

const PORT = process.env.PORT || 5000;
const MONGO_URI =
  process.env.MONGO_URI ||
  'mongodb+srv://HUNGZA:HUNGZA27@cluster0.w6stq2h.mongodb.net/appdouong?retryWrites=true&w=majority';

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('Đã kết nối MongoDB:', MONGO_URI);
    app.listen(PORT, '0.0.0.0', () =>
      console.log(`Server chạy tại http://0.0.0.0:${PORT}`)
    );
  })
  .catch((err) => console.error('Lỗi kết nối MongoDB:', err.message));