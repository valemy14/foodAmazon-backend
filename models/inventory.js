const Joi = require('joi');
const mongoose = require('mongoose');

const inventorySchema = new mongoose.Schema(
{
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true
    },

    buyingPrice: {
        type: Number,
        required: true,
        min: 0
    },

    quantity: {
        type: Number,
        required: true,
        min: 0,
        default: 0
    },

    unit: {
        type: String,
        required: true,
        enum: ['Packets', 'Boxes', 'Pieces', 'Kg', 'Liters', 'Units'],
        default: 'Packets'
    },

    thresholdValue: {
        type: Number,
        required: true,
        min: 0,
        default: 10
    },

    expiryDate: {
        type: Date,
        required: true
    },

    lastRestocked: {
        type: Date,
        default: Date.now
    },

    supplier: {
        type: String,
        maxlength: 100
    },

    location: {
        type: String,
        maxlength: 100
    },

    availability: {
        type: String,
        enum: ['In-stock', 'Out of stock', 'Low stock'],
        default: 'In-stock'
    }
},
{ timestamps: true }
);

// Virtual to auto-calculate availability based on quantity and threshold
inventorySchema.pre('save', function(next) {
    if (this.quantity === 0) {
        this.availability = 'Out of stock';
    } else if (this.quantity <= this.thresholdValue) {
        this.availability = 'Low stock';
    } else {
        this.availability = 'In-stock';
    }
    next();
});

// Index for faster queries
inventorySchema.index({ product: 1 });
inventorySchema.index({ availability: 1 });

const Inventory = mongoose.model('Inventory', inventorySchema);

function validateInventory(inventory) {
    const Schema = Joi.object({
        productId: Joi.string().required(),
        buyingPrice: Joi.number().min(0).required(),
        quantity: Joi.number().min(0).required(),
        unit: Joi.string().valid('Packets', 'Boxes', 'Pieces', 'Kg', 'Liters', 'Units').required(),
        thresholdValue: Joi.number().min(0).required(),
        expiryDate: Joi.date().required(),
        supplier: Joi.string().max(100).optional(),
        location: Joi.string().max(100).optional()
    });

    return Schema.validate(inventory);
}

function validateInventoryUpdate(inventory) {
    const Schema = Joi.object({
        buyingPrice: Joi.number().min(0).optional(),
        quantity: Joi.number().min(0).optional(),
        unit: Joi.string().valid('Packets', 'Boxes', 'Pieces', 'Kg', 'Liters', 'Units').optional(),
        thresholdValue: Joi.number().min(0).optional(),
        expiryDate: Joi.date().optional(),
        supplier: Joi.string().max(100).optional(),
        location: Joi.string().max(100).optional()
    });

    return Schema.validate(inventory);
}

exports.Inventory = Inventory;
exports.validate = validateInventory;
exports.validateUpdate = validateInventoryUpdate;