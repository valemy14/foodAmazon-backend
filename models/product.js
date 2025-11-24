const Joi = require('joi');
const mongoose = require('mongoose');
const { categorySchema } = require('./category');

const productSchema = new mongoose.Schema({
    productName:{
       type: String,
       required: true,
       minlength: 5,
       maxlength: 50 
    },

    productPrice:{
        type: Number,
        required: true,
        min:0
    },

    productVariety:{
        type:[String],
        required:true,
        min:1,
        max:3
    },

    productDescription:{
        type:String,
        maxlength:500
    },

    productInStock:{
        type: Boolean,
        required: true
    },

    productRating:{
        type: String,
        default: 0
    },

    category:{
        type: categorySchema,
        require: true
    }
})

const Product = mongoose.model('Product', productSchema);

function validateProduct(product){
    const Schema = Joi.object({
        productName:Joi.string().min(5).max(50).required(),
        productPrice: Joi.number().min(0).required(),
        productVariety: Joi.array().items(Joi.string()).min(1).max(3).required(),
        productDescription: Joi.string().max(500),
        productInStock: Joi.boolean(),
        productRating: Joi.string(),
        categoryId:Joi.required()    
    })
    return Schema.validate(product)
}

exports.Product = Product
exports.validate = validateProduct