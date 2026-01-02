module.exports = function(req, res, next) {
    // Check if user is super admin
    if (!req.user.isSuperAdmin) {
        return res.status(403).send('Access Denied. Super Admin access required.');
    }
    next();
}