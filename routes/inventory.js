const { Inventory, validate, validateUpdate } = require('../models/inventory');
const { Product } = require('../models/product');
const { Order } = require('../models/order');
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const distributor = require('../middleware/distributor');

// Get inventory statistics for dashboard
router.get('/stats', [auth, distributor], async (req, res) => {
    try {
        // Total categories
        const categories = await Product.distinct('category.name');
        const totalCategories = categories.length;

        // Total products with inventory
        const totalProducts = await Inventory.countDocuments();
        
        // Total revenue from inventory (buying price * quantity)
        const revenueCalc = await Inventory.aggregate([
            {
                $group: {
                    _id: null,
                    totalRevenue: { 
                        $sum: { $multiply: ['$buyingPrice', '$quantity'] } 
                    }
                }
            }
        ]);
        const totalRevenue = revenueCalc[0]?.totalRevenue || 0;

        // Top selling products (from orders in last 7 days)
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const topSellingCount = await Order.aggregate([
            { $match: { orderDate: { $gte: sevenDaysAgo } } },
            { $unwind: '$orderItems' },
            { 
                $group: {
                    _id: '$orderItems.product',
                    totalSold: { $sum: '$orderItems.quantity' }
                }
            },
            { $sort: { totalSold: -1 } },
            { $limit: 5 }
        ]);

        const topSellingCost = await Order.aggregate([
            { $match: { orderDate: { $gte: sevenDaysAgo } } },
            { $unwind: '$orderItems' },
            { 
                $group: {
                    _id: null,
                    totalCost: { 
                        $sum: { 
                            $multiply: ['$orderItems.productPrice', '$orderItems.quantity'] 
                        } 
                    }
                }
            }
        ]);

        // Low stock items
        const lowStockItems = await Inventory.find({ 
            availability: 'Low stock' 
        }).countDocuments();

        const outOfStockItems = await Inventory.find({ 
            availability: 'Out of stock' 
        }).countDocuments();

        res.json({
            categories: totalCategories,
            totalProducts: {
                count: totalProducts,
                revenue: totalRevenue
            },
            topSelling: {
                count: topSellingCount.length,
                cost: topSellingCost[0]?.totalCost || 0
            },
            lowStock: {
                ordered: lowStockItems,
                notInStock: outOfStockItems
            }
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get all inventory items with product details
router.get('/', [auth, distributor], async (req, res) => {
    try {
        const { 
            page = 1, 
            limit = 14, 
            availability,
            search 
        } = req.query;

        const query = {};
        
        if (availability) {
            query.availability = availability;
        }

        const inventory = await Inventory
            .find(query)
            .populate('product', 'productName productImage category')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        // Filter by search if provided
        let filteredInventory = inventory;
        if (search) {
            filteredInventory = inventory.filter(item => 
                item.product.productName.toLowerCase().includes(search.toLowerCase())
            );
        }

        const total = await Inventory.countDocuments(query);

        res.json({
            inventory: filteredInventory,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
            totalItems: total
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get single inventory item by ID
router.get('/:id', [auth, distributor], async (req, res) => {
    try {
        const inventory = await Inventory
            .findById(req.params.id)
            .populate('product');

        if (!inventory) {
            return res.status(404).send('Inventory item not found');
        }

        res.json(inventory);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Create new inventory item
router.post('/', [auth, distributor], async (req, res) => {
    try {
        const { error } = validate(req.body);
        if (error) return res.status(400).send(error.details[0].message);

        // Check if product exists
        const product = await Product.findById(req.body.productId);
        if (!product) {
            return res.status(404).send('Product not found');
        }

        // Check if inventory already exists for this product
        const existingInventory = await Inventory.findOne({ 
            product: req.body.productId 
        });
        
        if (existingInventory) {
            return res.status(400).send('Inventory already exists for this product. Use update instead.');
        }

        const inventory = new Inventory({
            product: req.body.productId,
            buyingPrice: req.body.buyingPrice,
            quantity: req.body.quantity,
            unit: req.body.unit,
            thresholdValue: req.body.thresholdValue,
            expiryDate: req.body.expiryDate,
            supplier: req.body.supplier,
            location: req.body.location
        });

        await inventory.save();

        // Update product stock status
        product.productInStock = inventory.quantity > 0;
        await product.save();

        const populatedInventory = await Inventory
            .findById(inventory._id)
            .populate('product');

        res.status(201).json(populatedInventory);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Update inventory item
router.put('/:id', [auth, distributor], async (req, res) => {
    try {
        const { error } = validateUpdate(req.body);
        if (error) return res.status(400).send(error.details[0].message);

        const inventory = await Inventory.findById(req.params.id);
        if (!inventory) {
            return res.status(404).send('Inventory item not found');
        }

        // Update fields
        if (req.body.buyingPrice !== undefined) inventory.buyingPrice = req.body.buyingPrice;
        if (req.body.quantity !== undefined) inventory.quantity = req.body.quantity;
        if (req.body.unit) inventory.unit = req.body.unit;
        if (req.body.thresholdValue !== undefined) inventory.thresholdValue = req.body.thresholdValue;
        if (req.body.expiryDate) inventory.expiryDate = req.body.expiryDate;
        if (req.body.supplier) inventory.supplier = req.body.supplier;
        if (req.body.location) inventory.location = req.body.location;

        await inventory.save();

        // Update product stock status
        const product = await Product.findById(inventory.product);
        if (product) {
            product.productInStock = inventory.quantity > 0;
            await product.save();
        }

        const updatedInventory = await Inventory
            .findById(inventory._id)
            .populate('product');

        res.json(updatedInventory);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Delete inventory item
router.delete('/:id', [auth, distributor], async (req, res) => {
    try {
        const inventory = await Inventory.findById(req.params.id);
        if (!inventory) {
            return res.status(404).send('Inventory item not found');
        }

        // Update product stock status
        const product = await Product.findById(inventory.product);
        if (product) {
            product.productInStock = false;
            await product.save();
        }

        await Inventory.findByIdAndDelete(req.params.id);

        res.json({ message: 'Inventory item deleted successfully' });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get low stock items
router.get('/alerts/low-stock', [auth, distributor], async (req, res) => {
    try {
        const lowStockItems = await Inventory
            .find({ availability: { $in: ['Low stock', 'Out of stock'] } })
            .populate('product', 'productName category')
            .sort({ quantity: 1 });

        res.json(lowStockItems);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get expiring products (within 30 days)
router.get('/alerts/expiring', [auth, distributor], async (req, res) => {
    try {
        const thirtyDaysFromNow = new Date();
        thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

        const expiringItems = await Inventory
            .find({ 
                expiryDate: { 
                    $lte: thirtyDaysFromNow,
                    $gte: new Date()
                } 
            })
            .populate('product', 'productName category')
            .sort({ expiryDate: 1 });

        res.json(expiringItems);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

module.exports = router;