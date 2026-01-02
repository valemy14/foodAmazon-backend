const { Cart, validateCartItem, validateUpdateQuantity } = require('../models/cart');
const { Product } = require('../models/product');
const { User } = require('../models/user');
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');

// Get user's cart by userId
router.get('/get-cart/:userId', async (req, res) => {
    try {
        let cart = await Cart.findOne({ user: req.params.userId })
            .populate('user')
            .populate('items.product');

        if (!cart) {
            // Return empty cart if doesn't exist
            return res.send({
                user: req.params.userId,
                items: [],
                totalAmount: 0,
                totalItems: 0,
                message: 'Cart is empty'
            });
        }

        res.send(cart);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Add item to cart
router.post('/add-item', async (req, res) => {
    try {
        const { error } = validateCartItem(req.body);
        if (error) return res.status(400).send(error.details[0].message);

        // Verify user exists
        const user = await User.findById(req.body.userId);
        if (!user) return res.status(400).send('User not found');

        // Verify product exists
        const product = await Product.findById(req.body.productId);
        if (!product) return res.status(400).send('Product not found');
        if (!product.productInStock) return res.status(400).send('Product is out of stock');

        // Find or create cart for this user
        let cart = await Cart.findOne({ user: req.body.userId });
        
        if (!cart) {
            cart = new Cart({
                user: req.body.userId,
                items: []
            });
        }

        // Check if item already exists in cart (same product and variety)
        const existingItemIndex = cart.items.findIndex(
            item => item.product.toString() === req.body.productId && 
                    item.variety === req.body.variety
        );

        if (existingItemIndex > -1) {
            // Item exists, just increase quantity
            cart.items[existingItemIndex].quantity += req.body.quantity;
        } else {
            // Add new item
            cart.items.push({
                product: req.body.productId,
                productName: req.body.productName,
                productPrice: req.body.productPrice,
                productImage: req.body.productImage || '',
                quantity: req.body.quantity,
                variety: req.body.variety || ''
            });
        }

        // Calculate totals
        cart.calculateTotals();
        await cart.save();

        res.json({
            status: 'success',
            message: 'Item added to cart successfully',
            cart: cart
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Update item quantity
router.put('/update-item/:userId/:productId', async (req, res) => {
    try {
        const { error } = validateUpdateQuantity(req.body);
        if (error) return res.status(400).send(error.details[0].message);

        const cart = await Cart.findOne({ user: req.params.userId });
        if (!cart) return res.status(404).send('Cart not found');

        const itemIndex = cart.items.findIndex(
            item => item.product.toString() === req.params.productId
        );

        if (itemIndex === -1) {
            return res.status(404).send('Item not found in cart');
        }

        // Update quantity
        cart.items[itemIndex].quantity = req.body.quantity;

        // Calculate totals
        cart.calculateTotals();
        await cart.save();

        res.json({
            status: 'success',
            message: 'Cart updated successfully',
            cart: cart
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Remove item from cart
router.delete('/remove-item/:userId/:productId', async (req, res) => {
    try {
        const cart = await Cart.findOne({ user: req.params.userId });
        if (!cart) return res.status(404).send('Cart not found');

        // Remove item (filter OUT the item with matching ID)
        cart.items = cart.items.filter(
            item => item.product.toString() !== req.params.productId
        );

        // Calculate totals
        cart.calculateTotals();
        await cart.save();

        res.json({
            status: 'success',
            message: 'Item removed from cart',
            cart: cart
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Clear entire cart
router.delete('/clear-cart/:userId', async (req, res) => {
    try {
        const cart = await Cart.findOne({ user: req.params.userId });
        if (!cart) return res.status(404).send('Cart not found');

        cart.items = [];
        cart.totalAmount = 0;
        cart.totalItems = 0;
        await cart.save();

        res.json({
            status: 'success',
            message: 'Cart cleared successfully',
            cart: cart
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

module.exports = router;