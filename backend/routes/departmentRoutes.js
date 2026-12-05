
const express = require("express");
const router = express.Router();
const db = require("../config/db");

const {
  authenticateToken,
  requireAdmin,
  requireAdminOrFaculty
} = require("../middleware/authMiddleware");

// GET: Admin and Faculty can view departments
router.get("/", authenticateToken, requireAdminOrFaculty, async (req, res) => {
  try {
    const [departments] = await db.query(`
      SELECT
        department_id AS id,
        department_name AS name,
        department_code AS code,
        created_at
      FROM departments
      ORDER BY department_id DESC
    `);

    res.json(departments);
  } catch (error) {
    console.error("Fetch departments error:", error);
    res.status(500).json({
      message: "Failed to fetch departments"
    });
  }
});

// POST: Only Admin can add a department
router.post("/", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { name, code } = req.body;

    if (!name || !name.trim() || !code || !code.trim()) {
      return res.status(400).json({
        message: "Department name and code are required"
      });
    }

    const [result] = await db.query(
      `INSERT INTO departments
       (department_name, department_code)
       VALUES (?, ?)`,
      [name.trim(), code.trim().toUpperCase()]
    );

    res.status(201).json({
      message: "Department added successfully",
      id: result.insertId
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "Department name or code already exists"
      });
    }

    console.error("Add department error:", error);
    res.status(500).json({
      message: "Failed to add department"
    });
  }
});

// PUT: Only Admin can update a department
router.put("/:id", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { name, code } = req.body;
    const { id } = req.params;

    if (!name || !name.trim() || !code || !code.trim()) {
      return res.status(400).json({
        message: "Department name and code are required"
      });
    }

    const [result] = await db.query(
      `UPDATE departments
       SET department_name = ?, department_code = ?
       WHERE department_id = ?`,
      [name.trim(), code.trim().toUpperCase(), id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Department not found"
      });
    }

    res.json({
      message: "Department updated successfully"
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "Department name or code already exists"
      });
    }

    console.error("Update department error:", error);
    res.status(500).json({
      message: "Failed to update department"
    });
  }
});

// DELETE: Only Admin can delete a department
router.delete("/:id", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const [result] = await db.query(
      "DELETE FROM departments WHERE department_id = ?",
      [req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Department not found"
      });
    }

    res.json({
      message: "Department deleted successfully"
    });
  } catch (error) {
    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({
        message: "Cannot delete this department because courses are linked to it."
      });
    }

    console.error("Delete department error:", error);
    res.status(500).json({
      message: "Failed to delete department"
    });
  }
});

module.exports = router;
