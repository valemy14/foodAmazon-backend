const Joi = require('joi');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const config = require('config');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        minlength: 3,
        maxlength: 50
    },

    email: {
        type: String,
        required: true,
        minlength: 5,
        maxlength: 50,
        unique: true      
    },

    password: {
        type: String,
        required: true,
        minlength: 5,
        maxlength: 1024
    },

    displayName: {
        type: String,
        maxlength: 50
    },

    phone: {
        type: String,
        maxlength: 20
    },

    country: {
        type: String,
        maxlength: 50
    },

    location: {
        type: String,
        maxlength: 100
    },

    bio: {
        type: String,
        maxlength: 500
    },

    avatar: {
        type: String,
        default: 'default-avatar.jpg'
    },

    notificationPreferences: {
        newsUpdates: {
            type: Boolean,
            default: true
        },
        tipsTutorials: {
            type: Boolean,
            default: true
        },
        userResearch: {
            type: Boolean,
            default: false
        },
        commentsOption: {
            type: String,
            enum: ['none', 'mentions', 'all'],
            default: 'all'
        }
    },

    isAdmin: {
        type: Boolean,
        default: false
    },

    isDistributor: {
        type: Boolean,
        default: false
    },

    isSuperAdmin: {
        type: Boolean,
        default: false
    }
}, { timestamps: true });

userSchema.methods.generateAuthToken = function() {
    const token = jwt.sign({ 
        _id: this._id, 
        name: this.name, 
        email: this.email, 
        isAdmin: this.isAdmin,
        isDistributor: this.isDistributor, 
        isSuperAdmin: this.isSuperAdmin 
    }, config.get('jwtPrivateKey'));
    return token;
};

const User = mongoose.model('User', userSchema);

function validateUser(user) {
    const Schema = Joi.object({
        name: Joi.string().min(3).max(50).required(),
        email: Joi.string().min(5).max(50).required().email(),
        password: Joi.string().min(5).max(255).required()
    });
    return Schema.validate(user);
}

function validateLogin(req) {
    const schema = Joi.object({
        email: Joi.string().min(5).max(255).required().email(),
        password: Joi.string().min(5).max(255).required()
    });
    return schema.validate(req);
}

function validateProfileUpdate(profile) {
    const schema = Joi.object({
        name: Joi.string().min(3).max(50).optional(),
        displayName: Joi.string().max(50).optional().allow(''),
        phone: Joi.string().max(20).optional().allow(''),
        country: Joi.string().max(50).optional().allow(''),
        location: Joi.string().max(100).optional().allow(''),
        bio: Joi.string().max(500).optional().allow('')
    });
    return schema.validate(profile);
}

function validatePasswordChange(data) {
    const schema = Joi.object({
        currentPassword: Joi.string().min(5).max(255).required(),
        newPassword: Joi.string().min(5).max(255).required(),
        confirmPassword: Joi.string().min(5).max(255).required().valid(Joi.ref('newPassword'))
    });
    return schema.validate(data);
}

function validateNotificationPreferences(prefs) {
    const schema = Joi.object({
        newsUpdates: Joi.boolean().optional(),
        tipsTutorials: Joi.boolean().optional(),
        userResearch: Joi.boolean().optional(),
        commentsOption: Joi.string().valid('none', 'mentions', 'all').optional()
    });
    return schema.validate(prefs);
}

exports.User = User;
exports.validate = validateUser;
exports.validateLogin = validateLogin;
exports.validateProfileUpdate = validateProfileUpdate;
exports.validatePasswordChange = validatePasswordChange;
exports.validateNotificationPreferences = validateNotificationPreferences;