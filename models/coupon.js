const Joi = require('joi');
const mongoose = require('mongoose');

const couponSchema = new mongoose.Schema({
    code: {
        type: String,
        required: true,
        unique: true,
        uppercase: true,
        trim: true
    },

    discountType: {
        type: String,
        enum: ['percentage', 'fixed'],
        required: true
    },

    discountValue: {
        type: Number,
        required: true,
        min: 0
    },

    minimumPurchase: {
        type: Number,
        default: 0,
        min: 0
    },

    maximumDiscount: {
        type: Number,
        min: 0
    },

    usageLimit: {
        type: Number,
        default: null // null means unlimited
    },

    usedCount: {
        type: Number,
        default: 0
    },

    startDate: {
        type: Date,
        required: true
    },

    endDate: {
        type: Date,
        required: true
    },

    status: {
        type: String,
        enum: ['active', 'inactive', 'expired'],
        default: 'active'
    },

    description: {
        type: String,
        maxlength: 500
    },

    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, {
    timestamps: true
});

// Method to check if coupon is valid
couponSchema.methods.isValid = function() {
    const now = new Date();
    
    if (this.status !== 'active') return false;
    if (now < this.startDate || now > this.endDate) return false;
    if (this.usageLimit && this.usedCount >= this.usageLimit) return false;
    
    return true;
};

// Method to calculate discount
couponSchema.methods.calculateDiscount = function(orderAmount) {
    if (!this.isValid()) return 0;
    if (orderAmount < this.minimumPurchase) return 0;

    let discount = 0;
    
    if (this.discountType === 'percentage') {
        discount = (orderAmount * this.discountValue) / 100;
        if (this.maximumDiscount && discount > this.maximumDiscount) {
            discount = this.maximumDiscount;
        }
    } else {
        discount = this.discountValue;
    }

    return Math.min(discount, orderAmount);
};

const Coupon = mongoose.model('Coupon', couponSchema);

function validateCoupon(coupon) {
    const schema = Joi.object({
        code: Joi.string().min(3).max(50).required(),
        discountType: Joi.string().valid('percentage', 'fixed').required(),
        discountValue: Joi.number().min(0).required(),
        minimumPurchase: Joi.number().min(0).optional(),
        maximumDiscount: Joi.number().min(0).optional(),
        usageLimit: Joi.number().min(1).optional(),
        startDate: Joi.date().required(),
        endDate: Joi.date().greater(Joi.ref('startDate')).required(),
        status: Joi.string().valid('active', 'inactive', 'expired').optional(),
        description: Joi.string().max(500).optional()
    });

    return schema.validate(coupon);
}

exports.Coupon = Coupon;
exports.validateCoupon = validateCoupon;