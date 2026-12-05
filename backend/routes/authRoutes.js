
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const db = require("../config/db");
const {
  authenticateToken,
  requireAdmin,
  authorizeRoles
} = require("../middleware/authMiddleware");

const router = express.Router();

// Generate JWT
const generateToken = (user) => {
  return jwt.sign(
    {
      userId: user.user_id,
      email: user.email,
      role: user.role
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
  );
};

// REGISTER - Public registration always creates Student accounts
router.post("/register", async (req, res) => {
  try {
    const { full_name, email, password } = req.body;

    if (!full_name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const [existingUsers] = await db.query(
      "SELECT user_id FROM users WHERE email = ?",
      [normalizedEmail]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered."
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const [result] = await db.query(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES (?, ?, ?, 'Student')`,
      [full_name.trim(), normalizedEmail, passwordHash]
    );

    res.status(201).json({
      success: true,
      message: "Registration successful.",
      userId: result.insertId
    });
  } catch (error) {
    console.error("Registration error:", error.message);

    res.status(500).json({
      success: false,
      message: "Registration failed."
    });
  }
});

// LOGIN
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required."
      });
    }

    const [users] = await db.query(
      `SELECT user_id, full_name, email, password_hash, role, is_active
       FROM users
       WHERE email = ?`,
      [email.trim().toLowerCase()]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const user = users[0];

    if (Number(user.is_active) !== 1) {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive. Contact the administrator."
      });
    }

    const passwordMatch = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const token = generateToken(user);

    res.json({
      success: true,
      message: "Login successful.",
      token,
      user: {
        id: user.user_id,
        fullName: user.full_name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error("Login error:", error.message);

    res.status(500).json({
      success: false,
      message: "Login failed."
    });
  }
});

// GET CURRENT LOGGED-IN USER
router.get("/me", authenticateToken, async (req, res) => {
  try {
    const [users] = await db.query(
      `SELECT user_id, full_name, email, role, is_active
       FROM users
       WHERE user_id = ?`,
      [req.user.userId]
    );

    if (users.length === 0 || Number(users[0].is_active) !== 1) {
      return res.status(401).json({
        success: false,
        message: "User account not found or inactive."
      });
    }

    const user = users[0];

    res.json({
      success: true,
      user: {
        id: user.user_id,
        fullName: user.full_name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error("User profile error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch user profile."
    });
  }
});

// ADMIN ONLY - CREATE USERS WITH SPECIFIED ROLES
router.post(
  "/users",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const { full_name, email, password, role } = req.body;

      const allowedRoles = ["Admin", "Faculty", "Student"];

      if (!full_name || !email || !password || !role) {
        return res.status(400).json({
          success: false,
          message: "All fields are required."
        });
      }

      if (password.length < 8) {
        return res.status(400).json({
          success: false,
          message: "Password must contain at least 8 characters."
        });
      }

      if (!allowedRoles.includes(role)) {
        return res.status(400).json({
          success: false,
          message: "Invalid user role."
        });
      }

      const normalizedEmail = email.trim().toLowerCase();

      const [existingUsers] = await db.query(
        "SELECT user_id FROM users WHERE email = ?",
        [normalizedEmail]
      );

      if (existingUsers.length > 0) {
        return res.status(409).json({
          success: false,
          message: "Email is already registered."
        });
      }

      const passwordHash = await bcrypt.hash(password, 12);

      const [result] = await db.query(
        `INSERT INTO users (full_name, email, password_hash, role)
         VALUES (?, ?, ?, ?)`,
        [full_name.trim(), normalizedEmail, passwordHash, role]
      );

      res.status(201).json({
        success: true,
        message: "User created successfully.",
        userId: result.insertId
      });
    } catch (error) {
      console.error("Create user error:", error.message);

      res.status(500).json({
        success: false,
        message: "Unable to create user."
      });
    }
  }
);


// CHANGE PASSWORD - Student
router.post(
  "/change-password",
  authenticateToken,
  authorizeRoles("Student"),
  async (req, res) => {
    try {
      const userId = req.user.userId;
      const { currentPassword, newPassword, confirmPassword } = req.body;

      // Validate required fields
      if (!currentPassword || !newPassword || !confirmPassword) {
        return res.status(400).json({
          success: false,
          message: "All password fields are required."
        });
      }

      // Validate new password length
      if (newPassword.length < 8) {
        return res.status(400).json({
          success: false,
          message: "New password must contain at least 8 characters."
        });
      }

      // Confirm new password
      if (newPassword !== confirmPassword) {
        return res.status(400).json({
          success: false,
          message: "New password and confirmation do not match."
        });
      }

      // Get current password hash
      const [users] = await db.query(
        `SELECT password_hash
         FROM users
         WHERE user_id = ? AND role = 'Student'
         LIMIT 1`,
        [userId]
      );

      if (users.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Student account not found."
        });
      }

      // Verify current password
      const isPasswordValid = await bcrypt.compare(
        currentPassword,
        users[0].password_hash
      );

      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          message: "Your current password is incorrect."
        });
      }

      // Prevent using the same password
      const isSamePassword = await bcrypt.compare(
        newPassword,
        users[0].password_hash
      );

      if (isSamePassword) {
        return res.status(400).json({
          success: false,
          message: "New password must be different from your current password."
        });
      }

      // Hash the new password
      const newPasswordHash = await bcrypt.hash(newPassword, 12);

      // Update password in database
      await db.query(
        `UPDATE users
         SET password_hash = ?
         WHERE user_id = ? AND role = 'Student'`,
        [newPasswordHash, userId]
      );

      res.json({
        success: true,
        message: "Password changed successfully."
      });

    } catch (error) {
      console.error("Change password error:", error);

      res.status(500).json({
        success: false,
        message: "Failed to change password."
      });
    }
  }
);


module.exports = router;
