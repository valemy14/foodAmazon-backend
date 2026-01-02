const Joi = require('joi');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const config = require('config')



const userSchema = new mongoose.Schema({
    name:{
        type: String,
        required: true,
        minlength:3,
        maxlength:50
    },

    email:{
        type: String,
        required:true,
        minlength:5,
        maxlength:50,
        unique:true      
    },

    password:{
        type: String,
        required: true,
        minlength: 5,
        maxlength:1024
    },

    isAdmin:{
        type: Boolean,
        default: false
    },

    isDistributor:{
        type: Boolean,
        default: false
    },

    isSuperAdmin:{
        type: Boolean,
        default: false
    }
})

userSchema.methods.generateAuthToken = function() {
const token = jwt.sign({ _id: this._id, name: this.name, email: this.email, password: this.password, isAdmin: this.isAdmin,isDistributor: this.isDistributor, isSuperAdmin: this.isSuperAdmin }, config.get('jwtPrivateKey'));
return token;
}


const User = mongoose.model('User', userSchema)

function validateUser(user){
    const Schema = Joi.object({
        name: Joi.string().min(3).max(50).required(),
        email: Joi.string().min(5).max(50).required().email(),
        password: Joi.string().min(5).max(255).required()
    })
    return Schema.validate(user);
}

function validateLogin(req) {
const schema = Joi.object({
email: Joi.string().min(5).max(255).required().email(),
password: Joi.string().min(5).max(255).required()
});
return schema.validate(req);
}


exports.User = User;
exports.validate = validateUser;
exports.validateLogin = validateLogin