const { User, validateLogin} = require('../models/user');
const express = require('express');
const router = express.Router()
const _ = require('lodash')
const bcrypt = require('bcrypt')

router.post('/', async (req, res) => {
  const { error } = validateLogin(req.body); 
  if (error) return res.status(400).send(error.details[0].message);

  let user = await User.findOne({ email: req.body.email });
  if (!user) return res.status(400).send('Invalid email or password.');

  const validPassword = await bcrypt.compare(req.body.password, user.password);
  if (!validPassword) return res.status(400).send('Invalid email or password.');

  const token = user.generateAuthToken();

  // ✅ DETERMINE ROLE HERE
 let role = 'user';

if (user.isSuperAdmin) role = 'superadmin';
else if (user.isAdmin) role = 'admin';
else if (user.isDistributor) role = 'distributor';

console.log("LOGIN RESPONSE ROLE:", {
  isSuperAdmin: user.isSuperAdmin,
  isDistributor: user.isDistributor
});


res.send({
  token,
  _id: user._id,
  name: user.name,
  email: user.email,
  role,               // ✅ IMPORTANT
  isAdmin: user.isAdmin,
  isDistributor: user.isDistributor,
  isSuperAdmin: user.isSuperAdmin
});

});








module.exports = router;
