const { Review, validateReview, validateReviewStatus } = require('../models/review');
const { Product } = require('../models/product');
const { Customer } = require('../models/customer');
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const distributor = require('../middleware/distributor');

// ROOT ROUTE - Get all reviews (for dashboard compatibility)
router.get('/', [auth, distributor], async (req, res) => {
    try {
        const { status, rating } = req.query;
        
        let filter = {};
        if (status) filter.status = status;
        if (rating) filter.rating = parseInt(rating);

        const reviews = await Review.find(filter)
            .populate('product', 'productName productImage')
            .populate('customer', 'firstName lastName email')
            .sort({ createdAt: -1 });

        res.send(reviews);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get all reviews (alternate route)
router.get('/get-all-reviews', [auth, distributor], async (req, res) => {
    try {
        const { status, rating } = req.query;
        
        let filter = {};
        if (status) filter.status = status;
        if (rating) filter.rating = parseInt(rating);

        const reviews = await Review.find(filter)
            .populate('product', 'productName productImage')
            .populate('customer', 'firstName lastName email')
            .sort({ createdAt: -1 });

        res.send(reviews);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get top rated review
router.get('/top-rated', [auth, distributor], async (req, res) => {
    try {
        const topReview = await Review.findOne({ status: 'approved' })
            .sort({ rating: -1, createdAt: -1 })
            .populate('product', 'productName productImage')
            .populate('customer', 'firstName lastName');

        res.send(topReview || null);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get worst rated review
router.get('/worst-rated', [auth, distributor], async (req, res) => {
    try {
        const worstReview = await Review.findOne({ status: 'approved' })
            .sort({ rating: 1, createdAt: -1 })
            .populate('product', 'productName productImage')
            .populate('customer', 'firstName lastName');

        res.send(worstReview || null);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get reviews for a specific product (public)
router.get('/product/:productId', async (req, res) => {
    try {
        const reviews = await Review.find({ 
            product: req.params.productId,
            status: 'approved' 
        })
        .populate('customer', 'firstName lastName')
        .sort({ createdAt: -1 });

        res.send(reviews);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Create review
router.post('/create-review', async (req, res) => {
    try {
        const { error } = validateReview(req.body);
        if (error) return res.status(400).send(error.details[0].message);

        // Verify product exists
        const product = await Product.findById(req.body.productId);
        if (!product) return res.status(400).send('Product not found');

        // Verify customer exists
        const customer = await Customer.findById(req.body.customerId);
        if (!customer) return res.status(400).send('Customer not found');

        let review = new Review({
            product: req.body.productId,
            customer: req.body.customerId,
            customerName: req.body.customerName,
            rating: req.body.rating,
            comment: req.body.comment
        });

        review = await review.save();

        // Update product rating
        await updateProductRating(req.body.productId);

        res.json({
            status: 'success',
            message: 'Review submitted successfully. It will be visible after approval.',
            review: review
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Update review status (approve/reject)
router.put('/update-status/:id', [auth, distributor], async (req, res) => {
    try {
        const { error } = validateReviewStatus(req.body);
        if (error) return res.status(400).send(error.details[0].message);

        const review = await Review.findByIdAndUpdate(
            req.params.id,
            { status: req.body.status },
            { new: true }
        );

        if (!review) return res.status(404).send('Review not found');

        // Update product rating if approved
        if (req.body.status === 'approved') {
            await updateProductRating(review.product);
        }

        res.json({
            status: 'success',
            message: `Review ${req.body.status} successfully`,
            review: review
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Delete review
router.delete('/delete-review/:id', [auth, distributor], async (req, res) => {
    try {
        const review = await Review.findByIdAndDelete(req.params.id);
        if (!review) return res.status(404).send('Review not found');

        // Update product rating
        await updateProductRating(review.product);

        res.json({
            status: 'success',
            message: 'Review deleted successfully'
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Get review statistics
router.get('/stats', [auth, distributor], async (req, res) => {
    try {
        const totalReviews = await Review.countDocuments();
        const pending = await Review.countDocuments({ status: 'pending' });
        const approved = await Review.countDocuments({ status: 'approved' });
        const rejected = await Review.countDocuments({ status: 'rejected' });

        // Average rating
        const avgRating = await Review.aggregate([
            { $match: { status: 'approved' } },
            { $group: { _id: null, avgRating: { $avg: '$rating' } } }
        ]);

        // Rating distribution
        const ratingDistribution = await Review.aggregate([
            { $match: { status: 'approved' } },
            { $group: { _id: '$rating', count: { $sum: 1 } } },
            { $sort: { _id: -1 } }
        ]);

        res.json({
            totalReviews,
            pending,
            approved,
            rejected,
            averageRating: avgRating[0]?.avgRating?.toFixed(1) || 0,
            ratingDistribution
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
});

// Helper function to update product rating
async function updateProductRating(productId) {
    try {
        const reviews = await Review.find({ 
            product: productId, 
            status: 'approved' 
        });

        if (reviews.length === 0) {
            await Product.findByIdAndUpdate(productId, { productRating: '0' });
            return;
        }

        const avgRating = reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
        await Product.findByIdAndUpdate(productId, { 
            productRating: avgRating.toFixed(1) 
        });
    } catch (error) {
        console.error('Error updating product rating:', error);
    }
}

module.exports = router;