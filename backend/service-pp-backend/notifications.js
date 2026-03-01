import express from 'express';
import mongoose from 'mongoose';

const router = express.Router();

// ==================== SCHEMA ====================
const notificationSchema = new mongoose.Schema({
  providerId: {
    type: String,
    default: null,
  },
  providerEmail: {
    type: String,
    default: null,
  },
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
  isRead: {
    type: Boolean,
    default: false,
  },
  sentDate: {
    type: Date,
    default: Date.now,
  },
  status: {
    type: String,
    enum: ['pending', 'sent', 'delivered'],
    default: 'delivered',
  },
}, {
  timestamps: true,
});

const Notification = mongoose.model('ServiceProviderNotification', notificationSchema);

// ==================== ROUTES ====================

// Get all notifications for a provider
router.get('/provider/:email', async (req, res) => {
  try {
    const { email } = req.params;
    const notifications = await Notification.find({
      $or: [
        { providerEmail: email },
        { audience: 'providers' },
        { audience: 'all' }
      ]
    }).sort({ sentDate: -1 });

    res.json(notifications);
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ message: 'Error fetching notifications', error: error.message });
  }
});

// Get unread notifications for a provider
router.get('/provider/:email/unread', async (req, res) => {
  try {
    const { email } = req.params;
    const notifications = await Notification.find({
      $or: [
        { providerEmail: email },
        { audience: 'providers' },
        { audience: 'all' }
      ],
      isRead: false
    }).sort({ sentDate: -1 });

    res.json(notifications);
  } catch (error) {
    console.error('Error fetching unread notifications:', error);
    res.status(500).json({ message: 'Error fetching notifications', error: error.message });
  }
});

// Mark notification as read
router.put('/:id/read', async (req, res) => {
  try {
    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    res.json({
      message: 'Notification marked as read',
      notification,
    });
  } catch (error) {
    console.error('Error updating notification:', error);
    res.status(500).json({ message: 'Error updating notification', error: error.message });
  }
});

// Create notification (from admin)
router.post('/', async (req, res) => {
  try {
    const { title, content, audience, providerEmail, providerId } = req.body;

    if (!title || !content) {
      return res.status(400).json({ message: 'Title and content are required' });
    }

    // If it's for providers, create notifications for all providers or specific ones
    if (audience === 'providers' || audience === 'all') {
      const notification = new Notification({
        title,
        content,
        audience,
        providerEmail: providerEmail || null,
        providerId: providerId || null,
        status: 'delivered',
      });

      await notification.save();

      res.status(201).json({
        message: 'Notification created successfully',
        notification,
      });
    } else {
      return res.status(400).json({ message: 'Invalid audience for service provider notifications' });
    }
  } catch (error) {
    console.error('Error creating notification:', error);
    res.status(500).json({ message: 'Error creating notification', error: error.message });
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
    console.error('Error deleting notification:', error);
    res.status(500).json({ message: 'Error deleting notification', error: error.message });
  }
});

export default router;
