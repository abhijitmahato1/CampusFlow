
const express = require("express");
const router = express.Router();
const db = require("../config/db");

const {
  authenticateToken,
  authorizeRoles,
  requireAdmin,
  requireAdminOrFaculty
} = require("../middleware/authMiddleware");

// GET: Admin and Faculty can view enrollments
router.get("/", authenticateToken, requireAdminOrFaculty, async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        e.enrollment_id AS id,
        e.student_id AS studentId,
        s.full_name AS studentName,
        e.course_id AS courseId,
        c.course_name AS courseName,
        c.course_code AS courseCode,
        e.enrollment_date AS enrollmentDate,
        e.semester,
        e.academic_year AS academicYear,
        e.status
      FROM enrollments e
      INNER JOIN students s
        ON e.student_id = s.student_id
      INNER JOIN courses c
        ON e.course_id = c.course_id
      ORDER BY e.enrollment_id DESC
    `);

    res.json(rows);
  } catch (error) {
    console.error("Fetch enrollments error:", error.message);
    res.status(500).json({
      message: "Failed to fetch enrollments."
    });
  }
});

// GET: Student can view their own enrolled courses
router.get(
  "/me",
  authenticateToken,
  authorizeRoles("Student"),
  async (req, res) => {
    try {
      const [rows] = await db.query(
        `
        SELECT
          e.enrollment_id AS enrollmentId,
          e.enrollment_date AS enrollmentDate,
          e.semester,
          e.academic_year AS academicYear,
          e.status AS enrollmentStatus,
          c.course_id AS courseId,
          c.course_name AS courseName,
          c.course_code AS courseCode
        FROM students s
        INNER JOIN enrollments e
          ON s.student_id = e.student_id
        INNER JOIN courses c
          ON e.course_id = c.course_id
        WHERE s.user_id = ?
        ORDER BY e.enrollment_id DESC
        `,
        [req.user.userId]
      );

      res.json({
        success: true,
        courses: rows
      });

    } catch (error) {
      console.error("Fetch student courses error:", error.message);

      res.status(500).json({
        success: false,
        message: "Failed to fetch your courses."
      });
    }
  }
);

// POST: Only Admin can add an enrollment
router.post("/", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const {
      studentId,
      courseId,
      enrollmentDate,
      semester,
      academicYear,
      status
    } = req.body;

    if (
      !studentId ||
      !courseId ||
      !enrollmentDate ||
      !semester?.trim() ||
      !academicYear?.trim()
    ) {
      return res.status(400).json({
        message: "Please fill in all required fields."
      });
    }

    const validStatuses = ["Enrolled", "Completed", "Dropped"];

    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid enrollment status."
      });
    }

    const [result] = await db.query(
      `INSERT INTO enrollments
       (student_id, course_id, enrollment_date, semester, academic_year, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        Number(studentId),
        Number(courseId),
        enrollmentDate,
        semester.trim(),
        academicYear.trim(),
        status || "Enrolled"
      ]
    );

    res.status(201).json({
      message: "Enrollment created successfully!",
      enrollmentId: result.insertId
    });

  } catch (error) {
    console.error("Create enrollment error:", error.message);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "This student is already enrolled in this course for this semester and academic year."
      });
    }

    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        message: "Selected student or course does not exist."
      });
    }

    res.status(500).json({
      message: "Failed to create enrollment."
    });
  }
});

// PUT: Only Admin can update an enrollment
router.put("/:id", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const enrollmentId = Number(req.params.id);

    if (!Number.isInteger(enrollmentId) || enrollmentId <= 0) {
      return res.status(400).json({
        message: "Invalid enrollment ID."
      });
    }

    const {
      studentId,
      courseId,
      enrollmentDate,
      semester,
      academicYear,
      status
    } = req.body;

    if (
      !studentId ||
      !courseId ||
      !enrollmentDate ||
      !semester?.trim() ||
      !academicYear?.trim()
    ) {
      return res.status(400).json({
        message: "Please fill in all required fields."
      });
    }

    const validStatuses = ["Enrolled", "Completed", "Dropped"];

    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid enrollment status."
      });
    }

    const [result] = await db.query(
      `UPDATE enrollments
       SET student_id = ?,
           course_id = ?,
           enrollment_date = ?,
           semester = ?,
           academic_year = ?,
           status = ?
       WHERE enrollment_id = ?`,
      [
        Number(studentId),
        Number(courseId),
        enrollmentDate,
        semester.trim(),
        academicYear.trim(),
        status || "Enrolled",
        enrollmentId
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Enrollment not found."
      });
    }

    res.json({
      message: "Enrollment updated successfully!"
    });

  } catch (error) {
    console.error("Update enrollment error:", error.message);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "This student is already enrolled in this course for this semester and academic year."
      });
    }

    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        message: "Selected student or course does not exist."
      });
    }

    res.status(500).json({
      message: "Failed to update enrollment."
    });
  }
});

// DELETE: Only Admin can delete an enrollment
router.delete("/:id", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const enrollmentId = Number(req.params.id);

    if (!Number.isInteger(enrollmentId) || enrollmentId <= 0) {
      return res.status(400).json({
        message: "Invalid enrollment ID."
      });
    }

    const [result] = await db.query(
      "DELETE FROM enrollments WHERE enrollment_id = ?",
      [enrollmentId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Enrollment not found."
      });
    }

    res.json({
      message: "Enrollment deleted successfully!"
    });

  } catch (error) {
    console.error("Delete enrollment error:", error.message);

    res.status(500).json({
      message: "Failed to delete enrollment."
    });
  }
});

module.exports = router;
