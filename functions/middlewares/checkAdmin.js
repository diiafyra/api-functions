const checkAdmin = (req, res, next) => {
  if (req.user?.admin === true) {
    return next();
  }
  return res.status(403).json({ message: 'Admin access required' });
};

module.exports = checkAdmin;
