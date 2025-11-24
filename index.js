const express = require('express');
const app = express();
const mongoose = require('mongoose')
const category = require('./routes/categories')
const product = require('./routes/products')
const customer = require('./routes/customers')
const user = require('./routes/users')
const auth = require('./routes/auths')
const config = require('config')

if(!config.get('jwtPrivateKey')) {
    console.error('FATAL ERROR: jwtPrivateKey is not defined');
    process.exit(1);
}






mongoose.connect("mongodb://localhost/foodDataBase")
.then(() => console.log('connected to foodDataBase...'))
.catch(err => console.log(err, 'connection failed...') )


app.use(express.json());
app.use('/api/foodAmazondocuments/categories', category)
app.use('/api/foodAmazondocuments/products', product)
app.use('/api/foodAmazondocuments/customers', customer)
app.use('/api/foodAmazondocuments/users/register', user)
app.use('/api/foodAmazondocuments/users/login', auth)















const port = process.env.PORT || 3000

app.listen(port, console.log(`listening on port ${port}...`))