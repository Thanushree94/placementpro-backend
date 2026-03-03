const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/verifyToken');

// In-memory notifications store
const notificationsStore = {};

// Get notifications for a user
router.get('/', verifyToken, async (req, res) => {
  try {
    const userNotifications = notificationsStore[req.user.id] || [];
    res.json(userNotifications.reverse());
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Send notification to a user (TPO use)
router.post('/send', verifyToken, async (req, res) => {
  try {
    const { userId, message, type } = req.body;
    if (!notificationsStore[userId]) {
      notificationsStore[userId] = [];
    }
    const notification = {
      id: Date.now(),
      message,
      type: type || 'info',
      read: false,
      createdAt: new Date().toISOString()
    };
    notificationsStore[userId].push(notification);

    // Send via socket instantly
    const io = req.app.get('io');
    if (io) {
      io.to(userId).emit('notification', notification);
    }

    res.json({ message: 'Notification sent!' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Mark all as read
router.put('/read-all', verifyToken, async (req, res) => {
  try {
    if (notificationsStore[req.user.id]) {
      notificationsStore[req.user.id] = notificationsStore[req.user.id].map(n => ({
        ...n, read: true
      }));
    }
    res.json({ message: 'All marked as read' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;