const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

// ==================== SCHEMA ====================
const notificationSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },
  content: {
    type: String,
    required: true,
    trim: true,
  },
  audience: {
    type: String,
    enum: ['all', 'seekers', 'providers', 'shops', 'specific'],
    required: true,
  },
  recipientIds: {
    type: [String],
    default: [],
  },
  sentDate: {
    type: Date,
    default: Date.now,
  },
  recipients: {
    type: Number,
    default: 0,
  },
  delivered: {
    type: Number,
    default: 0,
  },
  opened: {
    type: Number,
    default: 0,
  },
  status: {
    type: String,
    enum: ['pending', 'sent', 'delivered'],
    default: 'sent',
  },
}, {
  timestamps: true,
});

const Notification = mongoose.model('Notification', notificationSchema);

// ==================== ROUTES ====================

// Get all notifications
router.get('/', async (req, res) => {
  try {
    const notifications = await Notification.find().sort({ sentDate: -1 });
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching notifications', error: error.message });
  }
});

// Get notification by ID
router.get('/:id', async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    res.json(notification);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching notification', error: error.message });
  }
});

// Send new notification
router.post('/', async (req, res) => {
  try {
    const { title, content, audience, recipientIds, recipients, delivered, opened } = req.body;

    if (!title || !content || !audience) {
      return res.status(400).json({ message: 'Title, content, and audience are required' });
    }

    const notification = new Notification({
      title,
      content,
      audience,
      recipientIds: recipientIds || [],
      recipients: recipients || 0,
      delivered: delivered || 0,
      opened: opened || 0,
      status: 'sent',
    });

    await notification.save();
    res.status(201).json({ 
      message: 'Notification sent successfully',
      notification 
    });
  } catch (error) {
    res.status(500).json({ message: 'Error sending notification', error: error.message });
  }
});

// Update notification (for tracking opened, delivered, etc.)
router.put('/:id', async (req, res) => {
  try {
    const { delivered, opened, status } = req.body;
    
    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      { delivered, opened, status },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    res.json({
      message: 'Notification updated successfully',
      notification,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error updating notification', error: error.message });
  }
});

// Delete notification
router.delete('/:id', async (req, res) => {
  try {
    const notification = await Notification.findByIdAndDelete(req.params.id);
    
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    res.json({ message: 'Notification deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting notification', error: error.message });
  }
});

// Get notifications by audience
router.get('/audience/:audience', async (req, res) => {
  try {
    const { audience } = req.params;
    const notifications = await Notification.find({ audience }).sort({ sentDate: -1 });
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching notifications', error: error.message });
  }
});

module.exports = Notification;
module.exports.router = router;
