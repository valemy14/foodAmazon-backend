require('dotenv').config();
const express = require('express');
const app = express();
const mongoose = require('mongoose')
const cors = require('cors');
const category = require('./routes/categories');
const product = require('./routes/products');
const customer = require('./routes/customers');
const user = require('./routes/users');
const auth = require('./routes/auths');
const order = require('./routes/orders');
const cart = require('./routes/carts');
const wishlist = require('./routes/wishlists')
const dashboard = require('./routes/dashboard');
const superAdminDashboard = require('./routes/superadmin-dashboard');
const notification = require('./routes/notifications')
const review = require('./routes/reviews')
const coupon = require('./routes/coupons')
const message = require('./routes/messages')
const inventory = require('./routes/inventory')
const config = require('config');




if(!config.get('jwtPrivateKey')) {
    console.error('FATAL ERROR: jwtPrivateKey is not defined');
    process.exit(1);
}






mongoose.connect("mongodb://localhost/foodDataBase")
.then(() => console.log('connected to foodDataBase...'))
.catch(err => console.log(err, 'connection failed...') )

const corsOptions = {
    origin: ['http://localhost:3001', 'http://localhost:5173', 'http://localhost:5174'], // Add your React app URLs
    credentials: true,
    optionsSuccessStatus: 200,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'x-auth-token']
};


app.use(cors(corsOptions));
app.use(express.urlencoded({ extended: true }));


app.use(express.json());
app.use('/api/foodAmazondocuments/categories', category)
app.use('/api/foodAmazondocuments/products', product)
app.use('/api/foodAmazondocuments/customers', customer)
app.use('/api/foodAmazondocuments/users', user);
app.use('/api/foodAmazondocuments/users/login', auth)
app.use('/api/foodAmazondocuments/orders', order)
app.use('/api/foodAmazondocuments/carts', cart)
app.use('/api/foodAmazondocuments/wishlists', wishlist)
app.use('/api/foodAmazondocuments/dashboard', dashboard)
app.use('/api/foodAmazondocuments/supeAdmin-dashboard', superAdminDashboard);
app.use('/api/foodAmazondocuments/notifications', notification)
app.use('/api/foodAmazondocuments/reviews', review)
app.use('/api/foodAmazondocuments/coupons', coupon)
app.use('/api/foodAmazondocuments/messages', message)
app.use('/api/foodAmazondocuments/inventory', inventory)























const port = process.env.PORT || 3000

app.listen(port, console.log(`listening on port ${port}...`))