const {Product, validate} = require('../models/product');
const express = require('express')
const router = express.Router()
const {Category} = require('../models/category')
const auth = require('../middleware/auth')
const admin = require('../middleware/admin')
const distributor = require('../middleware/distributor')

// Get all products
router.get('/get-all-products', async(req,res) =>{
    const product = await Product.find().sort('productName');
    res.send(product)
})

// Get popular products (highest rated, limit to 3)
router.get('/popular-products', async(req,res) =>{
    try {
        const products = await Product.find({ productInStock: true })
            .sort({ productRating: -1, _id: 1 })
            .limit(3);
        res.send(products);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
})

// Get new products (most recent, excluding popular)
router.get('/new-products', async(req,res) =>{
    try {
        // Get popular product IDs first
        const popularProducts = await Product.find({ productInStock: true })
            .sort({ productRating: -1, _id: 1 })
            .limit(3)
            .select('_id');
        
        const popularIds = popularProducts.map(p => p._id);
        console.log('POPULAR IDs:', popularIds);
        
        // Get new products excluding popular ones
        const products = await Product.find({ 
            _id: { $nin: popularIds },
            productInStock: true 
        })
            .sort({ _id: -1 })
            .limit(3);
        res.send(products);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
})

// Get frequently bought products (different from popular and new)

// Get frequently bought products (different from popular and new)
router.get('/frequently-bought', async(req,res) =>{
    try {
        // Get popular product IDs
        const popularProducts = await Product.find({ productInStock: true })
            .sort({ productRating: -1, _id: 1 })
            .limit(3)
            .select('_id');
        
        // Get new product IDs
        const newProducts = await Product.find({ 
            _id: { $nin: popularProducts.map(p => p._id) },
            productInStock: true 
        })
            .sort({ _id: -1 })
            .limit(3)
            .select('_id');
        
        // Combine IDs to exclude
        const excludeIds = [...popularProducts.map(p => p._id), ...newProducts.map(p => p._id)];
        
        // Get different products (frequently bought)
        const products = await Product.find({ 
            _id: { $nin: excludeIds },
            productInStock: true 
        })
            .sort({ _id: 1 })
            .limit(3);
        
        // Send response ONCE
        res.send(products);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
})

// Get products on sale (limit to 3)
router.get('/sale-products', async(req,res) =>{
    try {
        let products = await Product.find({ onSale: true })
            .sort({ discount: -1 })
            .limit(3);
        
        // If no sale products, get random 3 products (skip first 6)
        if (products.length === 0) {
            products = await Product.find()
                .sort({ _id: -1 })
                .skip(6)
                .limit(3);
        }
        
        res.send(products);
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
})

router.get('/inventory-stats', [auth, distributor], async(req, res) => {
    try {
        const totalProducts = await Product.countDocuments();
        const inStock = await Product.countDocuments({ productInStock: true });
        const outOfStock = await Product.countDocuments({ productInStock: false });
        
        // Products by category
        const byCategory = await Product.aggregate([
            { $group: { _id: '$category.name', count: { $sum: 1 } } }
        ]);

        res.json({
            totalProducts,
            inStock,
            outOfStock,
            byCategory
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
})

router.post('/create-all-products',[auth, admin], async(req, res) =>{
    const {error} = validate(req.body)
    if (error) return res.status(400).send(error.details[0].message);

    const category = await Category.findById(req.body.categoryId)
    if (!category) return res.status(400).send('the category with the given id was not found')

    let product = new Product({
        productName:req.body.productName,
        productPrice: req.body.productPrice,
        productVariety:req.body.productVariety,
        productDescription:req.body.productDescription,
        productInStock:req.body.productInStock,
        productRating:req.body.productRating,
        onSale: req.body.onSale || false,
        discount: req.body.discount || 0,
        category:{
            _id:category._id,
            name: category.name
        },
        productImage:req.body.productImage
        
    })  
    
    product = await product.save()
    res.json({
        status:'success',
        message: 'product created successfully'
    })
})

router.put('/update-product/:id',[auth, admin], async(req, res) =>{
    const {error} = validate(req.body)
    if (error) return res.status(400).send(error.details[0].message);

    const category = await Category.findById(req.body.categoryId)
    if (!category) return res.status(400).send('the category with the given id was not found' )

    const product = await Product.findByIdAndUpdate(
        req.params.id, 
        {
          productName:req.body.productName,
          productPrice: req.body.productPrice,
          productVariety:req.body.productVariety,
          productDescription:req.body.productDescription,
          productInStock:req.body.productInStock,
          productRating:req.body.productRating,
          onSale: req.body.onSale,
          discount: req.body.discount,
          category:{
            _id:category._id,
            name: category.name
          }
          
       }, 
        {new: true})

    if (!product) return res.status(404).send('the product with the given id not found');
    
    res.json({
        status: 'success',
        message:'product updated successfully'
    })  
})

router.delete('/delete-products/:id',[auth, admin], async(req, res) => {
    const product = await Product.findByIdAndDelete(req.params.id)
   if (!product) return res.status(404).send('the product with the given id not found');

   res.json({
        status: 'success',
        message:'product deleted successfully'
    })
})

router.get('/get-single-product/:id', async(req, res) =>{
    const product = await Product.findById(req.params.id)
    if (!product) return res.status(404).send('the product with the given id not found');

    res.send(product)

})

module.exports = router;