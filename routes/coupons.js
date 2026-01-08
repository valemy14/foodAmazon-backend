const { Coupon, validateCoupon } = require('../models/coupon');
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');


const checkDistributorOrSuperAdmin = (req, res, next) => {
    if (!req.user.isDistributor && !req.user.isSuperAdmin) {
        return res.status(403).send('Access denied.');
    }
    next();
};
// Get all coupons
router.get('/get-all-coupons', [auth, checkDistributorOrSuperAdmin], async (req, res) => {
    try {
        const coupons = await Coupon.find()
            .sort({ createdAt: -1 })
            .populate('createdBy', 'name email');

        res.send(coupons);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get single coupon
router.get('/get-coupon/:id',[auth, checkDistributorOrSuperAdmin], async (req, res) => {
    try {
        const coupon = await Coupon.findById(req.params.id);
        if (!coupon) return res.status(404).send('Coupon not found');

        res.send(coupon);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Validate coupon code (public - for checkout)
router.post('/validate-code',[auth, checkDistributorOrSuperAdmin], async (req, res) => {
    try {
        const { code, orderAmount } = req.body;
        
        const coupon = await Coupon.findOne({ code: code.toUpperCase() });
        if (!coupon) return res.status(404).send('Invalid coupon code');

        if (!coupon.isValid()) {
            return res.status(400).send('Coupon is not valid or has expired');
        }

        const discount = coupon.calculateDiscount(orderAmount);

        res.json({
            valid: true,
            coupon: {
                code: coupon.code,
                discountType: coupon.discountType,
                discountValue: coupon.discountValue,
                discount: discount
            }
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Create coupon
router.post('/create-coupon', [auth, checkDistributorOrSuperAdmin], async (req, res) => {
    try {
        const { error } = validateCoupon(req.body);
        if (error) return res.status(400).send(error.details[0].message);

        // Check if code already exists
        const existing = await Coupon.findOne({ code: req.body.code.toUpperCase() });
        if (existing) return res.status(400).send('Coupon code already exists');

        let coupon = new Coupon({
            code: req.body.code.toUpperCase(),
            discountType: req.body.discountType,
            discountValue: req.body.discountValue,
            minimumPurchase: req.body.minimumPurchase || 0,
            maximumDiscount: req.body.maximumDiscount,
            usageLimit: req.body.usageLimit,
            startDate: req.body.startDate,
            endDate: req.body.endDate,
            status: req.body.status || 'active',
            description: req.body.description,
            createdBy: req.user._id
        });

        coupon = await coupon.save();

        res.json({
            status: 'success',
            message: 'Coupon created successfully',
            coupon: coupon
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Update coupon
router.put('/update-coupon/:id', [auth, checkDistributorOrSuperAdmin], async (req, res) => {
    try {
        const { error } = validateCoupon(req.body);
        if (error) return res.status(400).send(error.details[0].message);

        const coupon = await Coupon.findByIdAndUpdate(
            req.params.id,
            {
                code: req.body.code.toUpperCase(),
                discountType: req.body.discountType,
                discountValue: req.body.discountValue,
                minimumPurchase: req.body.minimumPurchase,
                maximumDiscount: req.body.maximumDiscount,
                usageLimit: req.body.usageLimit,
                startDate: req.body.startDate,
                endDate: req.body.endDate,
                status: req.body.status,
                description: req.body.description
            },
            { new: true }
        );

        if (!coupon) return res.status(404).send('Coupon not found');

        res.json({
            status: 'success',
            message: 'Coupon updated successfully',
            coupon: coupon
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Delete coupon
router.delete('/delete-coupon/:id', [auth, checkDistributorOrSuperAdmin], async (req, res) => {
    try {
        const coupon = await Coupon.findByIdAndDelete(req.params.id);
        if (!coupon) return res.status(404).send('Coupon not found');

        res.json({
            status: 'success',
            message: 'Coupon deleted successfully'
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Toggle coupon status
router.put('/toggle-status/:id', [auth, checkDistributorOrSuperAdmin], async (req, res) => {
    try {
        const coupon = await Coupon.findById(req.params.id);
        if (!coupon) return res.status(404).send('Coupon not found');

        coupon.status = coupon.status === 'active' ? 'inactive' : 'active';
        await coupon.save();

        res.json({
            status: 'success',
            message: `Coupon is now ${coupon.status}`,
            coupon: coupon
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get coupon statistics
router.get('/coupon-stats', [auth, checkDistributorOrSuperAdmin], async (req, res) => {
    try {
        const total = await Coupon.countDocuments();
        const active = await Coupon.countDocuments({ status: 'active' });
        const expired = await Coupon.countDocuments({ status: 'expired' });
        const inactive = await Coupon.countDocuments({ status: 'inactive' });

        // Most used coupons
        const mostUsed = await Coupon.find()
            .sort({ usedCount: -1 })
            .limit(5);

        res.json({
            total,
            active,
            expired,
            inactive,
            mostUsed
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

module.exports = router;