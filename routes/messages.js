const { Message, validateMessage } = require('../models/message');
const { User } = require('../models/user');
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');

// Get all conversations (list of users you've chatted with)
router.get('/conversations', auth, async (req, res) => {
    try {
        // Find all messages where user is sender or recipient
        const messages = await Message.find({
            $or: [
                { sender: req.user._id },
                { recipient: req.user._id }
            ]
        })
        .sort({ createdAt: -1 })
        .populate('sender', 'name email')
        .populate('recipient', 'name email');

        // Get unique users
        const userMap = new Map();
        
        messages.forEach(msg => {
            const otherUser = msg.sender._id.toString() === req.user._id 
                ? msg.recipient 
                : msg.sender;
            
            const userId = otherUser._id.toString();
            
            if (!userMap.has(userId)) {
                userMap.set(userId, {
                    user: otherUser,
                    lastMessage: msg.content,
                    lastMessageTime: msg.createdAt,
                    unreadCount: 0
                });
            }
        });

        // Count unread messages for each conversation
        for (let [userId, data] of userMap) {
            const unreadCount = await Message.countDocuments({
                sender: userId,
                recipient: req.user._id,
                isRead: false
            });
            data.unreadCount = unreadCount;
        }

        const conversations = Array.from(userMap.values());
        res.send(conversations);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get messages with specific user
router.get('/conversation/:userId', auth, async (req, res) => {
    try {
        const messages = await Message.find({
            $or: [
                { sender: req.user._id, recipient: req.params.userId },
                { sender: req.params.userId, recipient: req.user._id }
            ]
        })
        .sort({ createdAt: 1 })
        .populate('sender', 'name email')
        .populate('recipient', 'name email');

        // Mark messages as read
        await Message.updateMany(
            {
                sender: req.params.userId,
                recipient: req.user._id,
                isRead: false
            },
            {
                isRead: true,
                readAt: Date.now()
            }
        );

        res.send(messages);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Send message
router.post('/send', auth, async (req, res) => {
    try {
        const { error } = validateMessage(req.body);
        if (error) return res.status(400).send(error.details[0].message);

        // Verify recipient exists
        const recipient = await User.findById(req.body.recipientId);
        if (!recipient) return res.status(404).send('Recipient not found');

        let message = new Message({
            sender: req.user._id,
            recipient: req.body.recipientId,
            content: req.body.content,
            attachments: req.body.attachments || []
        });

        message = await message.save();
        
        // Populate sender and recipient details
        await message.populate('sender', 'name email');
        await message.populate('recipient', 'name email');

        res.json({
            status: 'success',
            message: 'Message sent successfully',
            data: message
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Mark message as read
router.put('/mark-read/:id', auth, async (req, res) => {
    try {
        const message = await Message.findOneAndUpdate(
            { 
                _id: req.params.id,
                recipient: req.user._id 
            },
            { 
                isRead: true,
                readAt: Date.now()
            },
            { new: true }
        );

        if (!message) return res.status(404).send('Message not found');

        res.json({
            status: 'success',
            message: 'Message marked as read'
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get unread count
router.get('/unread-count', auth, async (req, res) => {
    try {
        const count = await Message.countDocuments({
            recipient: req.user._id,
            isRead: false
        });

        res.json({ count });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Delete message
router.delete('/delete/:id', auth, async (req, res) => {
    try {
        const message = await Message.findOneAndDelete({
            _id: req.params.id,
            $or: [
                { sender: req.user._id },
                { recipient: req.user._id }
            ]
        });

        if (!message) return res.status(404).send('Message not found');

        res.json({
            status: 'success',
            message: 'Message deleted successfully'
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

module.exports = router;