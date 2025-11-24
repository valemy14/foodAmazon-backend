const Joi = require('joi');
const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
    name:{
        type: String,
        required: true,
        minlength: 5,
        maxlength: 50
    }
})

const Category = mongoose.model('Category', categorySchema);

function validateCategory(category){
    const Schema = Joi.object({
        name:Joi.string().min(5).max(50).required()
    })
    return Schema.validate(category)
}

exports.Category = Category
exports.validate = validateCategory
exports.categorySchema = categorySchema