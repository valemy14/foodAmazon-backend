const Joi = require('joi');
const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema({
    firstName:{
        type: String,
        required: true,
        minlength: 3,
        maxlength: 50,
    },

    lastName:{
        type: String,
        required: true,
        minlength: 3,
        maxlength:50
    },
    
    email:{
        type: String,
        required: true,
        minlength:5,
        maxlength:250,
        unique: true
    },

    address:{
       type: String,
       required: true,
       trim: true 
    },

    country:{
        type:String,
        required: true,
        trim: true
    },

    city:{
        type:String,
        required: true,
        trim: true
    },

    state:{
        type:String,
        required: true,
        trim: true
    },

    zipCode:{
        type:String,
        required:true,
        trim:true
    },

    phoneNumber:{
        type:String,
        required: true,
        minlength: 5,
        maxlength: 50
    },

    orderNote:{
        type: String,
        trim:true,
        default:''
    }
})

const Customer = mongoose.model('Customer', customerSchema);

function validateCustomer(customer){
    const Schema = Joi.object({
        firstName: Joi.string().min(3).max(50).required(),
        lastName: Joi.string().min(3).max(50).required(),
        email: Joi.string().min(5).max(255).required().email(),
        address: Joi.string().required(),
        country: Joi.string().required(),
        city: Joi.string().required(),
        state: Joi.string().required(),
        zipCode: Joi.string().required(),
        phoneNumber: Joi.string().min(5).max(50).required(),
        orderNote:Joi.string().allow('').optional()   
    })

    return Schema.validate(customer)
}


exports.Customer = Customer 
exports.validate = validateCustomer