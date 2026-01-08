const { Notification } = require('../models/notification');
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const distributor = require('../middleware/distributor');

// Get all notifications for logged-in user (ROOT ROUTE for dashboard)
router.get('/', [auth, distributor], async (req, res) => {
    try {
        const notifications = await Notification.find({ user: req.user._id })
            .sort({ createdAt: -1 })
            .limit(50);

        res.json(notifications);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get all notifications for logged-in user (ALTERNATE ROUTE)
router.get('/get-notifications', [auth, distributor], async (req, res) => {
    try {
        const notifications = await Notification.find({ user: req.user._id })
            .sort({ createdAt: -1 })
            .limit(50);

        res.json(notifications);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get unread count
router.get('/unread-count', [auth, distributor], async (req, res) => {
    try {
        const count = await Notification.countDocuments({ 
            user: req.user._id,
            isRead: false 
        });

        res.json({ count });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Mark notification as read
router.put('/mark-read/:id', [auth, distributor], async (req, res) => {
    try {
        const notification = await Notification.findOneAndUpdate(
            { _id: req.params.id, user: req.user._id },
            { isRead: true },
            { new: true }
        );

        if (!notification) {
            return res.status(404).send('Notification not found');
        }

        res.json({
            status: 'success',
            message: 'Notification marked as read'
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Mark all as read
router.put('/mark-all-read', [auth, distributor], async (req, res) => {
    try {
        await Notification.updateMany(
            { user: req.user._id, isRead: false },
            { isRead: true }
        );

        res.json({
            status: 'success',
            message: 'All notifications marked as read'
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Create notification (for system use)
router.post('/create', [auth, distributor], async (req, res) => {
    try {
        const notification = new Notification({
            user: req.body.userId || req.user._id,
            type: req.body.type,
            title: req.body.title,
            message: req.body.message,
            relatedId: req.body.relatedId
        });

        await notification.save();

        res.json({
            status: 'success',
            message: 'Notification created',
            notification
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Delete notification
router.delete('/delete/:id', [auth, distributor], async (req, res) => {
    try {
        const notification = await Notification.findOneAndDelete({
            _id: req.params.id,
            user: req.user._id
        });

        if (!notification) {
            return res.status(404).send('Notification not found');
        }

        res.json({
            status: 'success',
            message: 'Notification deleted'
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

module.exports = router;