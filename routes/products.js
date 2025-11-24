const {Product, validate} = require('../models/product');
const express = require('express')
const router = express.Router()
const {Category} = require('../models/category')
const auth = require('../middleware/auth')
const admin = require('../middleware/admin')





router.get('/get-all-products', async(req,res) =>{
    const product = await Product.find().sort('productName');
    res.send(product)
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
        category:{
            _id:category._id,
            name: category.name
        }
        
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