const { Notification } = require('../models/notification');
const { User } = require('../models/user');

// Create notification for all distributors/admins
const notifyDistributors = async (type, title, message, relatedId = null) => {
    try {
        // Find all distributors and admins
        const distributors = await User.find({ 
            $or: [{ isDistributor: true }, { isAdmin: true }] 
        });

        // Create notification for each
        const notifications = distributors.map(distributor => ({
            user: distributor._id,
            type,
            title,
            message,
            relatedId
        }));

        await Notification.insertMany(notifications);
        return true;
    } catch (error) {
        console.error('Error creating notifications:', error);
        return false;
    }
};

// Create notification for specific user
const notifyUser = async (userId, type, title, message, relatedId = null) => {
    try {
        const notification = new Notification({
            user: userId,
            type,
            title,
            message,
            relatedId
        });

        await notification.save();
        return true;
    } catch (error) {
        console.error('Error creating notification:', error);
        return false;
    }
};

// Notification types helper
const NotificationTypes = {
    NEW_ORDER: 'order',
    ORDER_UPDATE: 'order',
    NEW_COMMENT: 'comment',
    NEW_REVIEW: 'review',
    NEW_PRODUCT: 'product',
    NEW_CUSTOMER: 'customer',
    SYSTEM: 'system'
};

module.exports = {
    notifyDistributors,
    notifyUser,
    NotificationTypes
};