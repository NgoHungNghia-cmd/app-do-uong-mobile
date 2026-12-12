const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();
const signToken = (id, role) =>
  jwt.sign({ id, role }, process.env.JWT_SECRET || 'matmo_secret_key_2026', { expiresIn: '7d' });

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, address } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Vui lòng nhập đủ tên, email và mật khẩu' });
    }
    const existed = await User.findOne({ email: email.toLowerCase() });
    if (existed) return res.status(400).json({ message: 'Email đã tồn tại' });

    const user = await User.create({ name, email, password, address, role: 'customer' });
    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      address: user.address,
      token: signToken(user._id, user.role),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: (email || '').toLowerCase() });
    if (!user || !(await user.matchPassword(password || ''))) {
      return res.status(401).json({ message: 'Sai email hoặc mật khẩu' });
    }
    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      address: user.address,
      token: signToken(user._id, user.role),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;