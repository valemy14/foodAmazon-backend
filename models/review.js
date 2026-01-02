const Joi = require('joi');
const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true
    },

    customer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Customer',
        required: true
    },

    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },

    customerName: {
        type: String,
        required: true
    },

    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5
    },

    comment: {
        type: String,
        required: true,
        maxlength: 1000
    },

    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
    },

    createdAt: {
        type: Date,
        default: Date.now
    }
});

const Review = mongoose.model('Review', reviewSchema);

function validateReview(review) {
    const schema = Joi.object({
        productId: Joi.string().required(),
        customerId: Joi.string().required(),
        customerName: Joi.string().required(),
        rating: Joi.number().min(1).max(5).required(),
        comment: Joi.string().max(1000).required()
    });

    return schema.validate(review);
}

function validateReviewStatus(data) {
    const schema = Joi.object({
        status: Joi.string().valid('pending', 'approved', 'rejected').required()
    });

    return schema.validate(data);
}

exports.Review = Review;
exports.validateReview = validateReview;
exports.validateReviewStatus = validateReviewStatus;