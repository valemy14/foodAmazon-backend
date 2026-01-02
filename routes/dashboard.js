const { Order } = require('../models/order');
const { Product } = require('../models/product');
const { Customer } = require('../models/customer');
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const distributor = require('../middleware/distributor');

// Get dashboard statistics
router.get('/stats', [auth, distributor], async (req, res) => {
    try {
        // Total Distribution Stats
        const now = new Date();
        const startOfYear = new Date(now.getFullYear(), 0, 1);
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay()));
        const startOfDay = new Date(now.setHours(0, 0, 0, 0));

        // Yearly
        const yearlyOrders = await Order.aggregate([
            { $match: { orderDate: { $gte: startOfYear }, orderStatus: 'Delivered' } },
            { $group: { _id: null, total: { $sum: '$totalAmount' }, count: { $sum: 1 } } }
        ]);

        // Monthly
        const monthlyOrders = await Order.aggregate([
            { $match: { orderDate: { $gte: startOfMonth }, orderStatus: 'Delivered' } },
            { $group: { _id: null, total: { $sum: '$totalAmount' }, count: { $sum: 1 } } }
        ]);

        // Weekly
        const weeklyOrders = await Order.aggregate([
            { $match: { orderDate: { $gte: startOfWeek }, orderStatus: 'Delivered' } },
            { $group: { _id: null, total: { $sum: '$totalAmount' }, count: { $sum: 1 } } }
        ]);

        // Daily
        const dailyOrders = await Order.aggregate([
            { $match: { orderDate: { $gte: startOfDay }, orderStatus: 'Delivered' } },
            { $group: { _id: null, total: { $sum: '$totalAmount' }, count: { $sum: 1 } } }
        ]);

        res.json({
            yearly: {
                revenue: yearlyOrders[0]?.total || 0,
                orders: yearlyOrders[0]?.count || 0
            },
            monthly: {
                revenue: monthlyOrders[0]?.total || 0,
                orders: monthlyOrders[0]?.count || 0
            },
            weekly: {
                revenue: weeklyOrders[0]?.total || 0,
                orders: weeklyOrders[0]?.count || 0
            },
            daily: {
                revenue: dailyOrders[0]?.total || 0,
                orders: dailyOrders[0]?.count || 0
            }
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get best-selling products
router.get('/best-selling-products', [auth, distributor], async (req, res) => {
    try {
        const bestSelling = await Order.aggregate([
            { $unwind: '$orderItems' },
            { 
                $group: {
                    _id: '$orderItems.product',
                    productName: { $first: '$orderItems.productName' },
                    totalQuantity: { $sum: '$orderItems.quantity' },
                    totalRevenue: { $sum: { $multiply: ['$orderItems.productPrice', '$orderItems.quantity'] } },
                    averagePrice: { $avg: '$orderItems.productPrice' }
                }
            },
            { $sort: { totalQuantity: -1 } },
            { $limit: 10 }
        ]);

        // Get product details
        const enrichedProducts = await Promise.all(
            bestSelling.map(async (item) => {
                const product = await Product.findById(item._id);
                return {
                    name: item.productName,
                    totalSold: item.totalQuantity,
                    orders: Math.floor(item.totalQuantity / 2), // Estimate
                    revenue: item.totalRevenue,
                    inStock: product?.productInStock || false
                };
            })
        );

        res.json(enrichedProducts);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get distribution trends (last 12 months)
router.get('/distribution-trends', [auth, distributor], async (req, res) => {
    try {
        const months = [];
        const now = new Date();

        // Get last 12 months data
        for (let i = 11; i >= 0; i--) {
            const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const nextMonth = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);

            const orders = await Order.aggregate([
                { 
                    $match: { 
                        orderDate: { $gte: date, $lt: nextMonth },
                        orderStatus: 'Delivered'
                    } 
                },
                { $group: { _id: null, total: { $sum: '$totalAmount' } } }
            ]);

            months.push({
                month: date.toLocaleString('default', { month: 'short' }),
                value: orders[0]?.total || 0
            });
        }

        res.json(months);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get new customers (last 10)
router.get('/new-customers', [auth, distributor], async (req, res) => {
    try {
        const customers = await Customer.find()
            .sort({ createdAt: -1 })
            .limit(10)
            .select('firstName lastName email phoneNumber createdAt');

        res.json(customers);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get recent orders
router.get('/recent-orders', [auth, distributor], async (req, res) => {
    try {
        const orders = await Order.find()
            .populate('customer', 'firstName lastName')
            .sort({ orderDate: -1 })
            .limit(10);

        const formattedOrders = orders.map(order => ({
            orderId: order._id,
            customer: `${order.customer.firstName} ${order.customer.lastName}`,
            date: order.orderDate,
            amount: order.totalAmount,
            status: order.orderStatus
        }));

        res.json(formattedOrders);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get total selling products count
router.get('/total-products', [auth, distributor], async (req, res) => {
    try {
        const totalProducts = await Product.countDocuments({ productInStock: true });
        
        // Products by category
        const byCategory = await Product.aggregate([
            { $match: { productInStock: true } },
            { $group: { _id: '$category.name', count: { $sum: 1 } } }
        ]);

        res.json({
            total: totalProducts,
            byCategory: byCategory
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

module.exports = router;