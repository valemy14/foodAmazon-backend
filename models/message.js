const Joi = require('joi');
const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    recipient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    content: {
        type: String,
        required: true,
        maxlength: 5000
    },

    attachments: [{
        filename: String,
        url: String,
        fileType: String
    }],

    isRead: {
        type: Boolean,
        default: false
    },

    readAt: {
        type: Date
    },

    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Create conversation ID from two user IDs (always same order)
messageSchema.statics.getConversationId = function(userId1, userId2) {
    return [userId1, userId2].sort().join('-');
};

const Message = mongoose.model('Message', messageSchema);

function validateMessage(message) {
    const schema = Joi.object({
        recipientId: Joi.string().required(),
        content: Joi.string().max(5000).required(),
        attachments: Joi.array().items(
            Joi.object({
                filename: Joi.string(),
                url: Joi.string(),
                fileType: Joi.string()
            })
        ).optional()
    });

    return schema.validate(message);
}

exports.Message = Message;
exports.validateMessage = validateMessage;