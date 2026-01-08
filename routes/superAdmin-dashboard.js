const { Order } = require('../models/order');
const { Product } = require('../models/product');
const { Customer } = require('../models/customer');
const { User } = require('../models/user');
const { Category } = require('../models/category');
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const superadmin = require('../middleware/superAdmin');

// Get SuperAdmin dashboard statistics
router.get('/stats', [auth, superadmin], async (req, res) => {
    try {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay()));
        const startOfDay = new Date(now.setHours(0, 0, 0, 0));

        // Total counts
        const totalOrders = await Order.countDocuments();
        const totalProducts = await Product.countDocuments();
        const totalCustomers = await Customer.countDocuments();
        const totalCategories = await Category.countDocuments();

        // Revenue calculations
        const totalRevenue = await Order.aggregate([
            { $match: { orderStatus: { $ne: 'Cancelled' } } },
            { $group: { _id: null, total: { $sum: '$totalAmount' } } }
        ]);

        const monthlyRevenue = await Order.aggregate([
            { 
                $match: { 
                    orderDate: { $gte: startOfMonth },
                    orderStatus: { $ne: 'Cancelled' }
                } 
            },
            { $group: { _id: null, total: { $sum: '$totalAmount' } } }
        ]);

        const weeklyRevenue = await Order.aggregate([
            { 
                $match: { 
                    orderDate: { $gte: startOfWeek },
                    orderStatus: { $ne: 'Cancelled' }
                } 
            },
            { $group: { _id: null, total: { $sum: '$totalAmount' } } }
        ]);

        const todayRevenue = await Order.aggregate([
            { 
                $match: { 
                    orderDate: { $gte: startOfDay },
                    orderStatus: { $ne: 'Cancelled' }
                } 
            },
            { $group: { _id: null, total: { $sum: '$totalAmount' } } }
        ]);

        // Order status breakdown
        const ordersByStatus = await Order.aggregate([
            { $group: { _id: '$orderStatus', count: { $sum: 1 } } }
        ]);

        // Products by stock status
        const productsInStock = await Product.countDocuments({ productInStock: true });
        const productsOutOfStock = await Product.countDocuments({ productInStock: false });

        // Low stock products (quantity < 10)
        const lowStockProducts = await Product.countDocuments({ 
            productInStock: true,
            productQuantity: { $lt: 10 }
        });

        res.json({
            overview: {
                totalOrders,
                totalProducts,
                totalCustomers,
                totalCategories,
                totalRevenue: totalRevenue[0]?.total || 0,
                productsInStock,
                productsOutOfStock,
                lowStockProducts
            },
            revenue: {
                total: totalRevenue[0]?.total || 0,
                monthly: monthlyRevenue[0]?.total || 0,
                weekly: weeklyRevenue[0]?.total || 0,
                today: todayRevenue[0]?.total || 0
            },
            ordersByStatus: ordersByStatus.reduce((acc, item) => {
                acc[item._id] = item.count;
                return acc;
            }, {})
        });
    } catch (error) {
        console.error('Dashboard stats error:', error);
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get recent orders for dashboard
router.get('/recent-orders', [auth, superadmin], async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;
        
        const orders = await Order.find()
            .populate('customer', 'firstName lastName email')
            .sort({ orderDate: -1 })
            .limit(limit)
            .select('_id orderDate totalAmount orderStatus customer');

        res.json(orders);
    } catch (error) {
        console.error('Recent orders error:', error);
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get top selling products
router.get('/top-products', [auth, superadmin], async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;
        
        const topProducts = await Order.aggregate([
            { $unwind: '$orderItems' },
            { 
                $group: {
                    _id: '$orderItems.product',
                    productName: { $first: '$orderItems.productName' },
                    totalQuantity: { $sum: '$orderItems.quantity' },
                    totalRevenue: { 
                        $sum: { 
                            $multiply: ['$orderItems.productPrice', '$orderItems.quantity'] 
                        } 
                    }
                }
            },
            { $sort: { totalQuantity: -1 } },
            { $limit: limit }
        ]);

        // Enrich with product details
        const enrichedProducts = await Promise.all(
            topProducts.map(async (item) => {
                const product = await Product.findById(item._id)
                    .select('productImage productInStock productQuantity');
                
                return {
                    _id: item._id,
                    name: item.productName,
                    totalSold: item.totalQuantity,
                    revenue: item.totalRevenue,
                    image: product?.productImage || '',
                    inStock: product?.productInStock || false,
                    quantity: product?.productQuantity || 0
                };
            })
        );

        res.json(enrichedProducts);
    } catch (error) {
        console.error('Top products error:', error);
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get revenue chart data (last 12 months)
router.get('/revenue-chart', [auth, superadmin], async (req, res) => {
    try {
        const months = [];
        const now = new Date();

        for (let i = 11; i >= 0; i--) {
            const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const nextMonth = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);

            const revenue = await Order.aggregate([
                { 
                    $match: { 
                        orderDate: { $gte: date, $lt: nextMonth },
                        orderStatus: { $ne: 'Cancelled' }
                    } 
                },
                { $group: { _id: null, total: { $sum: '$totalAmount' } } }
            ]);

            const orderCount = await Order.countDocuments({
                orderDate: { $gte: date, $lt: nextMonth }
            });

            months.push({
                month: date.toLocaleString('default', { month: 'short', year: 'numeric' }),
                revenue: revenue[0]?.total || 0,
                orders: orderCount
            });
        }

        res.json(months);
    } catch (error) {
        console.error('Revenue chart error:', error);
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get new customers
router.get('/new-customers', [auth, superadmin], async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;
        
        const customers = await Customer.find()
            .sort({ createdAt: -1 })
            .limit(limit)
            .select('firstName lastName email phoneNumber createdAt');

        res.json(customers);
    } catch (error) {
        console.error('New customers error:', error);
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get low stock alerts
router.get('/low-stock-alerts', [auth, superadmin], async (req, res) => {
    try {
        const threshold = parseInt(req.query.threshold) || 10;
        
        const lowStockProducts = await Product.find({
            productInStock: true,
            productQuantity: { $lt: threshold }
        })
        .select('productName productQuantity productPrice category')
        .sort({ productQuantity: 1 })
        .limit(20);

        res.json(lowStockProducts);
    } catch (error) {
        console.error('Low stock alerts error:', error);
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

module.exports = router;