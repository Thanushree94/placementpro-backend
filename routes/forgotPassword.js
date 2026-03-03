const express = require('express');
const router = express.Router();
const nodemailer = require('nodemailer');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

// Store OTPs temporarily in memory
const otpStore = {};

// Create email transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// SEND OTP
router.post('/send-otp', async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'No account found with this email' });

    // Generate 6 digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    
    // Store OTP with 10 min expiry
    otpStore[email] = {
      otp,
      expiry: Date.now() + 10 * 60 * 1000
    };

    // Send email
    await transporter.sendMail({
      from: `"PlacementPro" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'PlacementPro - Password Reset OTP',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; background: #050A14; color: #E2EAF4; padding: 2rem; border-radius: 12px;">
          <div style="text-align: center; margin-bottom: 2rem;">
            <h1 style="color: #0EA5E9; font-size: 1.8rem;">⚡ PlacementPro</h1>
          </div>
          <h2 style="color: #E2EAF4;">Password Reset Request</h2>
          <p style="color: #94A3B8;">Hi ${user.name},</p>
          <p style="color: #94A3B8;">Your OTP for password reset is:</p>
          <div style="background: #0D1826; border: 2px solid #0EA5E9; border-radius: 12px; padding: 1.5rem; text-align: center; margin: 1.5rem 0;">
            <h1 style="color: #0EA5E9; font-size: 2.5rem; letter-spacing: 0.5rem; margin: 0;">${otp}</h1>
          </div>
          <p style="color: #94A3B8;">This OTP expires in <strong style="color: #EF4444;">10 minutes</strong>.</p>
          <p style="color: #94A3B8;">If you did not request this, please ignore this email.</p>
          <hr style="border-color: #1E3A5F; margin: 1.5rem 0;">
          <p style="color: #64748B; font-size: 0.8rem; text-align: center;">PlacementPro — Your Campus Career Platform</p>
        </div>
      `
    });

    res.json({ message: 'OTP sent successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to send OTP', error: err.message });
  }
});

// VERIFY OTP
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    const stored = otpStore[email];
    if (!stored) return res.status(400).json({ message: 'OTP not found. Please request again.' });
    if (Date.now() > stored.expiry) {
      delete otpStore[email];
      return res.status(400).json({ message: 'OTP expired. Please request again.' });
    }
    if (stored.otp !== otp) return res.status(400).json({ message: 'Invalid OTP' });
    res.json({ message: 'OTP verified successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// RESET PASSWORD
router.post('/reset-password', async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    const stored = otpStore[email];
    if (!stored) return res.status(400).json({ message: 'OTP not found. Please request again.' });
    if (Date.now() > stored.expiry) {
      delete otpStore[email];
      return res.status(400).json({ message: 'OTP expired. Please request again.' });
    }
    if (stored.otp !== otp) return res.status(400).json({ message: 'Invalid OTP' });
    if (newPassword.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });

    const user = await User.findOne({ email });
    user.password = newPassword;
    await user.save();

    delete otpStore[email];
    res.json({ message: 'Password reset successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;