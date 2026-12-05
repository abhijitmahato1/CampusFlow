
const express = require("express");
const router = express.Router();
const db = require("../config/db");

const {
  authenticateToken,
  requireAdmin,
  requireAdminOrFaculty
} = require("../middleware/authMiddleware");

// GET: Admin and Faculty can view courses
router.get("/", authenticateToken, requireAdminOrFaculty, async (req, res) => {
  try {
    const [courses] = await db.query(`
      SELECT
        c.course_id AS id,
        c.course_name AS name,
        c.course_code AS code,
        c.department_id AS departmentId,
        d.department_name AS department,
        c.credits,
        c.created_at
      FROM courses c
      INNER JOIN departments d
        ON c.department_id = d.department_id
      ORDER BY c.course_id DESC
    `);

    res.json(courses);
  } catch (error) {
    console.error("Fetch courses error:", error);
    res.status(500).json({
      message: "Failed to fetch courses"
    });
  }
});

// POST: Only Admin can add a course
router.post("/", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { name, code, departmentId, credits } = req.body;

    if (
      !name || !name.trim() ||
      !code || !code.trim() ||
      !departmentId ||
      !Number.isInteger(Number(credits)) ||
      Number(credits) < 1
    ) {
      return res.status(400).json({
        message: "Valid course name, code, department and credits are required"
      });
    }

    const [result] = await db.query(
      `INSERT INTO courses
       (course_name, course_code, department_id, credits)
       VALUES (?, ?, ?, ?)`,
      [
        name.trim(),
        code.trim().toUpperCase(),
        Number(departmentId),
        Number(credits)
      ]
    );

    res.status(201).json({
      message: "Course added successfully",
      id: result.insertId
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "This course code already exists"
      });
    }

    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        message: "Selected department does not exist"
      });
    }

    console.error("Add course error:", error);
    res.status(500).json({
      message: "Failed to add course"
    });
  }
});

// PUT: Only Admin can update a course
router.put("/:id", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { name, code, departmentId, credits } = req.body;
    const { id } = req.params;

    if (
      !name || !name.trim() ||
      !code || !code.trim() ||
      !departmentId ||
      !Number.isInteger(Number(credits)) ||
      Number(credits) < 1
    ) {
      return res.status(400).json({
        message: "Valid course name, code, department and credits are required"
      });
    }

    const [existing] = await db.query(
      "SELECT course_id FROM courses WHERE course_id = ?",
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        message: "Course not found"
      });
    }

    await db.query(
      `UPDATE courses
       SET course_name = ?,
           course_code = ?,
           department_id = ?,
           credits = ?
       WHERE course_id = ?`,
      [
        name.trim(),
        code.trim().toUpperCase(),
        Number(departmentId),
        Number(credits),
        id
      ]
    );

    res.json({
      message: "Course updated successfully"
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "This course code already exists"
      });
    }

    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        message: "Selected department does not exist"
      });
    }

    console.error("Update course error:", error);
    res.status(500).json({
      message: "Failed to update course"
    });
  }
});

// DELETE: Only Admin can delete a course
router.delete("/:id", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const [result] = await db.query(
      "DELETE FROM courses WHERE course_id = ?",
      [req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Course not found"
      });
    }

    res.json({
      message: "Course deleted successfully"
    });
  } catch (error) {
    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({
        message: "Cannot delete this course because enrollments or attendance records are linked to it."
      });
    }

    console.error("Delete course error:", error);
    res.status(500).json({
      message: "Failed to delete course"
    });
  }
});

module.exports = router;
