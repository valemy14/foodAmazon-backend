const {Order, validate} = require('../models/order');
const express = require('express');
const router = express.Router();
const axios = require('axios');
const auth = require('../middleware/auth');
const distributor = require('../middleware/distributor');
const admin = require('../middleware/admin');

// ==========================================
// CREATE ORDER WITH PAYSTACK
// ==========================================
//  Helper function - allows both Distributor and SuperAdmin
const checkDistributorOrSuperAdmin = (req, res, next) => {
    if (!req.user.isDistributor && !req.user.isSuperAdmin) {
        return res.status(403).send('Access denied. Distributor or Super Admin only.');
    }
    next();
};

// Get all orders (for distributors/superadmin)
router.get('/', [auth, checkDistributorOrSuperAdmin], async (req, res) => {
    try {
        const orders = await Order.find()
            .sort('-createdAt')
            .populate('customerId', 'name email')
            .limit(100);
        res.send(orders);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});


router.post('/create', async (req, res) => {
    try {
        const { error } = validate(req.body);
        if (error) return res.status(400).send(error.details[0].message);

        // Check if Paystack key exists
        if (!process.env.PAYSTACK_SECRET_KEY) {
            return res.status(500).send('Paystack secret key not configured');
        }

        const order = new Order(req.body);
        await order.save();

        try {
            // Initialize Paystack
            const response = await axios.post(
                "https://api.paystack.co/transaction/initialize",
                {
                    email: order.customerSnapshot.email,
                    amount: order.totalAmount * 100,
                    callback_url: "http://localhost:5173/verify",
                    metadata: { orderId: order._id.toString() }
                },
                {
                    headers: {
                        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
                        'Content-Type': 'application/json'
                    },
                    timeout: 10000
                }
            );

            // Check if response is successful
            if (!response.data.status) {
                throw new Error(response.data.message || 'Paystack initialization failed');
            }

            // save reference
            order.paymentReference = response.data.data.reference;
            await order.save();

            res.send({
                orderId: order._id,
                authorizationUrl: response.data.data.authorization_url,
                reference: response.data.data.reference
            });

        } catch (paystackError) {
            // If Paystack fails, delete the order
            await Order.findByIdAndDelete(order._id);
            throw paystackError;
        }

    } catch (error) {
        console.error('Order creation error:', {
            message: error.message,
            response: error.response?.data,
            status: error.response?.status
        });

        res.status(500).send({
            error: 'Failed to create order',
            message: error.response?.data?.message || error.message
        });
    }
});

// ==========================================
// CONFIRM PAYMENT
// ==========================================
router.post('/confirm', async (req, res) => {
    try {
        const { reference } = req.body;

        if (!reference) {
            return res.status(400).send({ success: false, message: "Reference is required" });
        }

        const response = await axios.get(
            `https://api.paystack.co/transaction/verify/${reference}`,
            {
                headers: {
                    Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`
                },
                timeout: 10000
            }
        );

        const data = response.data.data;
        if (data.status === "success") {
            const order = await Order.findOneAndUpdate(
                { paymentReference: reference },
                { paymentStatus: "paid", transactionId: data.id },
                { new: true }
            );

            if (!order) {
                return res.status(404).send({ success: false, message: "Order not found" });
            }

            return res.send({ success: true, order });
        } else {
            return res.status(400).send({ success: false, message: "Payment failed" });
        }

    } catch (error) {
        console.error('Payment confirmation error:', {
            message: error.message,
            response: error.response?.data
        });

        res.status(500).send({
            success: false,
            message: error.response?.data?.message || 'Failed to verify payment'
        });
    }
});

// ==========================================
// PAYSTACK WEBHOOK
// ==========================================
router.post('/webhook', express.json({ type: 'application/json' }), async (req, res) => {
    try {
        const event = req.body;

        if (event.event === "charge.success") {
            const reference = event.data.reference;
            await Order.findOneAndUpdate(
                { paymentReference: reference },
                { paymentStatus: "paid", transactionId: event.data.id }
            );
        }

        res.sendStatus(200);
    } catch (error) {
        console.error('Webhook error:', error.message);
        res.sendStatus(200);
    }
});

// ==========================================
// GET ALL ORDERS (Distributor/Admin)
// ==========================================
router.get('/get-all-orders',[auth, checkDistributorOrSuperAdmin], async (req, res) => {
    try {
        const orders = await Order.find()
            .populate('customerId', 'firstName lastName email')
            .sort({ createdAt: -1 });
        
        res.send(orders);
    } catch (error) {
        res.status(500).send('Error fetching orders: ' + error.message);
    }
});

// ==========================================
// GET SINGLE ORDER BY ID
// ==========================================
router.get('/get-order/:id', auth, async (req, res) => {
    try {
        const order = await Order.findById(req.params.id)
            .populate('customerId', 'firstName lastName email phoneNumber');
        
        if (!order) return res.status(404).send('Order not found');
        
        res.send(order);
    } catch (error) {
        res.status(500).send('Error fetching order: ' + error.message);
    }
});

// ==========================================
// GET ORDERS BY CUSTOMER ID
// ==========================================
router.get('/customer/:customerId', auth, async (req, res) => {
    try {
        const orders = await Order.find({ customerId: req.params.customerId })
            .sort({ createdAt: -1 });
        
        res.send(orders);
    } catch (error) {
        res.status(500).send('Error fetching customer orders: ' + error.message);
    }
});

// ==========================================
// UPDATE ORDER DELIVERY STATUS
// ==========================================
router.put('/update-status/:id', [auth, distributor], async (req, res) => {
    try {
        const { deliveryStatus } = req.body;
        
        if (!deliveryStatus) {
            return res.status(400).send('Delivery status is required');
        }

        const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
        if (!validStatuses.includes(deliveryStatus)) {
            return res.status(400).send('Invalid delivery status');
        }

        const order = await Order.findByIdAndUpdate(
            req.params.id,
            { deliveryStatus, updatedAt: new Date() },
            { new: true }
        );

        if (!order) return res.status(404).send('Order not found');

        res.json({
            status: 'success',
            message: 'Order status updated successfully',
            order
        });
    } catch (error) {
        res.status(500).send('Error updating order: ' + error.message);
    }
});

// ==========================================
// DELETE ORDER (Admin only)
// ==========================================
router.delete('/delete/:id', [auth, admin], async (req, res) => {
    try {
        const order = await Order.findByIdAndDelete(req.params.id);
        
        if (!order) return res.status(404).send('Order not found');
        
        res.json({
            status: 'success',
            message: 'Order deleted successfully'
        });
    } catch (error) {
        res.status(500).send('Error deleting order: ' + error.message);
    }
});

// ==========================================
// GET ORDER STATISTICS (Distributor/Admin)
// ==========================================
router.get('/statistics', [auth, distributor], async (req, res) => {
    try {
        const totalOrders = await Order.countDocuments();
        const pendingOrders = await Order.countDocuments({ deliveryStatus: 'pending' });
        const deliveredOrders = await Order.countDocuments({ deliveryStatus: 'delivered' });
        const cancelledOrders = await Order.countDocuments({ deliveryStatus: 'cancelled' });
        
        const totalRevenue = await Order.aggregate([
            { $match: { paymentStatus: 'paid' } },
            { $group: { _id: null, total: { $sum: '$totalAmount' } } }
        ]);

        res.json({
            totalOrders,
            pendingOrders,
            deliveredOrders,
            cancelledOrders,
            totalRevenue: totalRevenue[0]?.total || 0
        });
    } catch (error) {
        res.status(500).send('Error fetching statistics: ' + error.message);
    }
});

module.exports = router;