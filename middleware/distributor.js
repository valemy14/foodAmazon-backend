module.exports = function(req, res, next) {
    // Check if user is admin OR distributor
    if (!req.user.isAdmin && !req.user.isDistributor) {
        return res.status(403).send('Access Denied. Distributor access required.');
    }
    next();
}