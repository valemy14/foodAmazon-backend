const Joi = require('joi');
const mongoose = require('mongoose');

const cartSchema = new mongoose.Schema({
    user: {  
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true  // Each user has only one cart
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
            required: true,
            min: 0
        },
        productImage: {
            type: String
        },
        quantity: {
            type: Number,
            required: true,
            min: 1,
            default: 1
        },
        variety: {
            type: String
        }
    }],

    totalAmount: {
        type: Number,
        default: 0,
        min: 0
    },

    totalItems: {
        type: Number,
        default: 0,
        min: 0
    }
}, {
    timestamps: true
});

// Method to calculate cart totals
cartSchema.methods.calculateTotals = function() {
    this.totalItems = this.items.reduce((total, item) => total + item.quantity, 0);
    this.totalAmount = this.items.reduce((total, item) => total + (item.productPrice * item.quantity), 0);
};

const Cart = mongoose.model('Cart', cartSchema);

function validateCartItem(item) {
    const schema = Joi.object({
        userId: Joi.string().required(),  // Changed from customerId
        productId: Joi.string().required(),
        quantity: Joi.number().min(1).required(),
        productPrice: Joi.number().required(),
        productName: Joi.string().required(),
        productImage: Joi.string().allow('').optional(),
        variety: Joi.string().allow('').optional()
    });

    return schema.validate(item);
}

function validateUpdateQuantity(data) {
    const schema = Joi.object({
        quantity: Joi.number().min(1).required()
    });

    return schema.validate(data);
}

exports.Cart = Cart;
exports.validateCartItem = validateCartItem;
exports.validateUpdateQuantity = validateUpdateQuantity;