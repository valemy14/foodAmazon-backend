const {Customer, validate} = require('../models/customer')
const express = require('express')
const router = express.Router()
const auth = require('../middleware/auth')
const admin = require('../middleware/admin')
const distributor = require('../middleware/distributor')


// Helper function - allows both Distributor and SuperAdmin
const checkDistributorOrSuperAdmin = (req, res, next) => {
    if (!req.user.isDistributor && !req.user.isSuperAdmin) {
        return res.status(403).send('Access denied. Distributor or Super Admin only.');
    }
    next();
};

router.get('/get-all-customers', [auth, checkDistributorOrSuperAdmin], async(req, res) =>{
    const customer = await Customer.find().sort('firstName')
    res.send(customer)
})

router.get('/get-customer-details/:id', [auth, checkDistributorOrSuperAdmin], async(req, res) =>{
    try {
        const customer = await Customer.findById(req.params.id)
        if (!customer) return res.status(404).send('Customer not found');

        // Get customer's order history
        const orders = await Order.find({ customer: req.params.id })
            .sort({ orderDate: -1 })
            .limit(10);

        // Calculate customer statistics
        const totalOrders = await Order.countDocuments({ customer: req.params.id });
        const totalSpent = await Order.aggregate([
            { $match: { customer: customer._id, orderStatus: 'Delivered' } },
            { $group: { _id: null, total: { $sum: '$totalAmount' } } }
        ]);

        res.json({
            customer,
            orders,
            statistics: {
                totalOrders,
                totalSpent: totalSpent[0]?.total || 0
            }
        });
    } catch (error) {
        res.status(500).send('Something went wrong: ' + error.message);
    }
})


router.post('/create-all-customers',[auth, checkDistributorOrSuperAdmin], async(req, res) =>{
    const {error} = validate(req.body)
    if (error) return res.status(400).send(error.details[0].message);

    let customer = new Customer({
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        email:req.body.email,
        address:req.body.address,
        country:req.body.country,
        city:req.body.city,
        state:req.body.state,
        zipCode:req.body.zipCode,
        phoneNumber: req.body.phoneNumber,
        orderNote: req.body.orderNote
    })

    customer = await customer.save()
    res.json({
        status:'success',
        message: 'customer created successfully'
    })
})

 
router.put('/update-customers/:id', [auth, checkDistributorOrSuperAdmin], async(req, res) => {
    const {error} = validate(req.body)
    if (error) return res.status(400).send(error.details[0].message);

    if (req.user._id !== req.params.id && !req.user.isAdmin)
    return res.status(403).send('Access denied.');

    const customer = await Customer.findByIdAndUpdate(
        req.params.id, 
        {
            firstName: req.body.firstName,
            lastName: req.body.lastName,
            email:req.body.email,
            address:req.body.address,
            country:req.body.country,
            city:req.body.city,
            state:req.body.state,
            zipCode:req.body.zipCode,
            phoneNumber: req.body.phoneNumber,
            orderNote: req.body.orderNote
        }, 
        {new: true})

    if (!customer) return res.status(404).send('the customer with the given id not found');

    res.json({
        status: 'success',
        message:'customer updated successfully'
    })  

})

router.delete('/delete-customer/:id',[auth, admin], async(req, res) => {
    const customer = await Customer.findByIdAndDelete(req.params.id)
   if (!customer) return res.status(404).send('the customer with the given id not found');

   res.json({
        status: 'success',
        message:'customer deleted successfully'
    })
})

router.get('/get-single-customer/:id',  [auth, checkDistributorOrSuperAdmin], async(req, res) =>{
    const customer = await Customer.findById(req.params.id)
    if (!customer) return res.status(404).send('the customer with the given id not found');

    if (req.user._id !== req.params.id && !req.user.isAdmin)
        return res.status(403).send('Access denied.');

    res.send(customer)

})










module.exports = router;