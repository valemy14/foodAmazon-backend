const { Wishlist, validateWishlistItem } = require('../models/wishlist');
const { Product } = require('../models/product');
const { User } = require('../models/user');
const express = require('express');
const router = express.Router();

// Get user's wishlist
router.get('/get-wishlist/:userId', async (req, res) => {
    try {
        let wishlist = await Wishlist.findOne({ user: req.params.userId })
            .populate('user')
            .populate('items.product');

        if (!wishlist) {
            return res.send({
                user: req.params.userId,
                items: [],
                message: 'Wishlist is empty'
            });
        }

        res.send(wishlist);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Add item to wishlist
router.post('/add-item', async (req, res) => {
    try {
        const { error } = validateWishlistItem(req.body);
        if (error) return res.status(400).send(error.details[0].message);

        // Verify user exists
        const user = await User.findById(req.body.userId);
        if (!user) return res.status(400).send('User not found');

        // Verify product exists
        const product = await Product.findById(req.body.productId);
        if (!product) return res.status(400).send('Product not found');

        // Find or create wishlist
        let wishlist = await Wishlist.findOne({ user: req.body.userId });
        
        if (!wishlist) {
            wishlist = new Wishlist({
                user: req.body.userId,
                items: []
            });
        }

        // Check if item already exists
        const existingItem = wishlist.items.find(
            item => item.product.toString() === req.body.productId
        );

        if (existingItem) {
            return res.status(400).send('Item already in wishlist');
        }

        // Add new item
        wishlist.items.push({
            product: req.body.productId,
            productName: req.body.productName,
            productPrice: req.body.productPrice,
            productImage: req.body.productImage || ''
        });

        await wishlist.save();

        res.json({
            status: 'success',
            message: 'Item added to wishlist',
            wishlist: wishlist
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Remove item from wishlist
router.delete('/remove-item/:userId/:productId', async (req, res) => {
    try {
        const wishlist = await Wishlist.findOne({ user: req.params.userId });
        if (!wishlist) return res.status(404).send('Wishlist not found');

        // Remove item
        wishlist.items = wishlist.items.filter(
            item => item.product.toString() !== req.params.productId
        );

        await wishlist.save();

        res.json({
            status: 'success',
            message: 'Item removed from wishlist',
            wishlist: wishlist
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Clear entire wishlist
router.delete('/clear-wishlist/:userId', async (req, res) => {
    try {
        const wishlist = await Wishlist.findOne({ user: req.params.userId });
        if (!wishlist) return res.status(404).send('Wishlist not found');

        wishlist.items = [];
        await wishlist.save();

        res.json({
            status: 'success',
            message: 'Wishlist cleared',
            wishlist: wishlist
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

module.exports = router;