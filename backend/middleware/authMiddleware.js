
const jwt = require("jsonwebtoken");

// Verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Authentication token required."
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token."
    });
  }
};

// Allow only specified roles
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to perform this action."
      });
    }

    next();
  };
};

// Reusable permission checks
const requireAdmin = authorizeRoles("Admin");

const requireAdminOrFaculty = authorizeRoles(
  "Admin",
  "Faculty"
);

module.exports = {
  authenticateToken,
  authorizeRoles,
  requireAdmin,
  requireAdminOrFaculty
};
