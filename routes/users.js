const { User, validate, validateProfileUpdate, validatePasswordChange, validateNotificationPreferences } = require('../models/user');
const express = require('express');
const router = express.Router();
const _ = require('lodash');
const bcrypt = require('bcrypt');
const auth = require('../middleware/auth');
const distributor = require('../middleware/distributor');


 router.post('/register', async(req, res) => {
    const { error } = validate(req.body); 
    if (error) return res.status(400).send(error.details[0].message);

    let user = await User.findOne({ email: req.body.email });
    if (user) return res.status(400).send('User already registered.');

    user = new User({
        name: req.body.name,
        email: req.body.email,
        password: req.body.password,
        isAdmin: req.body.isAdmin || false,
        isDistributor: req.body.isDistributor || false,
        isSuperAdmin: req.body.isSuperAdmin || false
    });

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(user.password, salt);
    
    await user.save();

    const token = user.generateAuthToken();
    
    // Send token in BOTH header AND body for compatibility
    res.header('x-auth-token', token).send({
        token: token,
        _id: user._id,
        name: user.name,
        email: user.email,
        isAdmin: user.isAdmin,
        isDistributor: user.isDistributor,
        isSuperAdmin: user.isSuperAdmin
    });
});


// Get current user profile
router.get('/profile', [auth], async(req, res) => {
    try {
        const user = await User.findById(req.user._id).select('-password');
        if (!user) return res.status(404).send('User not found');
        
        res.send(user);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Update user profile
router.put('/profile', [auth], async(req, res) => {
    try {
        const { error } = validateProfileUpdate(req.body);
        if (error) return res.status(400).send(error.details[0].message);

        const user = await User.findById(req.user._id);
        if (!user) return res.status(404).send('User not found');

        // Update fields
        if (req.body.name) user.name = req.body.name;
        if (req.body.displayName !== undefined) user.displayName = req.body.displayName;
        if (req.body.phone !== undefined) user.phone = req.body.phone;
        if (req.body.country !== undefined) user.country = req.body.country;
        if (req.body.location !== undefined) user.location = req.body.location;
        if (req.body.bio !== undefined) user.bio = req.body.bio;

        await user.save();

        // Update localStorage name if changed
        const updatedUser = _.pick(user, ['_id', 'name', 'displayName', 'email', 'phone', 'country', 'location', 'bio', 'avatar']);
        
        res.json({
            status: 'success',
            message: 'Profile updated successfully',
            user: updatedUser
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Change password
router.put('/change-password', [auth], async(req, res) => {
    try {
        const { error } = validatePasswordChange(req.body);
        if (error) return res.status(400).send(error.details[0].message);

        const user = await User.findById(req.user._id);
        if (!user) return res.status(404).send('User not found');

        // Verify current password
        const validPassword = await bcrypt.compare(req.body.currentPassword, user.password);
        if (!validPassword) return res.status(400).send('Current password is incorrect');

        // Hash new password
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(req.body.newPassword, salt);

        await user.save();

        res.json({
            status: 'success',
            message: 'Password changed successfully'
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get notification preferences
router.get('/notification-preferences', [auth], async(req, res) => {
    try {
        const user = await User.findById(req.user._id).select('notificationPreferences');
        if (!user) return res.status(404).send('User not found');
        
        res.send(user.notificationPreferences || {
            newsUpdates: true,
            tipsTutorials: true,
            userResearch: false,
            commentsOption: 'all'
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Update notification preferences
router.put('/notification-preferences', [auth], async(req, res) => {
    try {
        const { error } = validateNotificationPreferences(req.body);
        if (error) return res.status(400).send(error.details[0].message);

        const user = await User.findById(req.user._id);
        if (!user) return res.status(404).send('User not found');

        // Initialize notificationPreferences if it doesn't exist
        if (!user.notificationPreferences) {
            user.notificationPreferences = {};
        }

        // Update preferences
        if (req.body.newsUpdates !== undefined) {
            user.notificationPreferences.newsUpdates = req.body.newsUpdates;
        }
        if (req.body.tipsTutorials !== undefined) {
            user.notificationPreferences.tipsTutorials = req.body.tipsTutorials;
        }
        if (req.body.userResearch !== undefined) {
            user.notificationPreferences.userResearch = req.body.userResearch;
        }
        if (req.body.commentsOption) {
            user.notificationPreferences.commentsOption = req.body.commentsOption;
        }

        await user.save();

        res.json({
            status: 'success',
            message: 'Notification preferences updated successfully',
            preferences: user.notificationPreferences
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Upload avatar (placeholder - you'll need multer for actual file upload)
router.post('/upload-avatar', [auth], async(req, res) => {
    try {
        // TODO: Implement file upload with multer
        // For now, just return success
        res.json({
            status: 'success',
            message: 'Avatar upload endpoint - implement with multer',
            avatarUrl: 'default-avatar.jpg'
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Delete avatar
router.delete('/delete-avatar', [auth], async(req, res) => {
    try {
        const user = await User.findById(req.user._id);
        if (!user) return res.status(404).send('User not found');

        user.avatar = 'default-avatar.jpg';
        await user.save();

        res.json({
            status: 'success',
            message: 'Avatar deleted successfully'
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

module.exports = router;