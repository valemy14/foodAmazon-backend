const Joi = require('joi');
const mongoose = require('mongoose');

const wishlistSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true  // Each user has one wishlist
    },

    items: [{
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Product',
            required: true
        },
        productName: {
            type: String,
            required: true
        },
        productPrice: {
            type: Number,
            required: true
        },
        productImage: {
            type: String
        },
        addedAt: {
            type: Date,
            default: Date.now
        }
    }]
}, {
    timestamps: true
});

const Wishlist = mongoose.model('Wishlist', wishlistSchema);

function validateWishlistItem(item) {
    const schema = Joi.object({
        userId: Joi.string().required(),
        productId: Joi.string().required(),
        productName: Joi.string().required(),
        productPrice: Joi.number().required(),
        productImage: Joi.string().allow('', null).optional()
    });

    return schema.validate(item);
}

exports.Wishlist = Wishlist;
exports.validateWishlistItem = validateWishlistItem;