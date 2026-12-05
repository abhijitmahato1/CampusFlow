
const express = require("express");
const router = express.Router();
const db = require("../config/db");

const {
    authenticateToken,
    requireAdmin,
    requireAdminOrFaculty,
    authorizeRoles
} = require("../middleware/authMiddleware");

// Helper: Find department by ID or name
const getDepartment = async (departmentId, departmentName) => {
    let query;
    let values;

    if (departmentId) {
        query = `
            SELECT department_id, department_name
            FROM departments
            WHERE department_id = ?
        `;
        values = [Number(departmentId)];
    } else {
        query = `
            SELECT department_id, department_name
            FROM departments
            WHERE department_name = ?
        `;
        values = [departmentName];
    }

    const [rows] = await db.query(query, values);
    return rows[0];
};

// GET: Fetch all students with department details
router.get("/", authenticateToken, requireAdminOrFaculty, async (req, res) => {
    try {
        const [students] = await db.query(`
            SELECT
                s.student_id AS id,
                s.full_name AS name,
                s.email,
                s.department_id AS departmentId,
                d.department_name AS department,
                s.academic_year AS year,
                s.status,
                s.created_at
            FROM students s
            INNER JOIN departments d
                ON s.department_id = d.department_id
            ORDER BY s.student_id DESC
        `);

        res.json(students);

    } catch (error) {
        console.error("Fetch students error:", error);
        res.status(500).json({
            message: "Failed to fetch students"
        });
    }
});

// GET: Fetch the logged-in student's own profile
router.get(
    "/me",
    authenticateToken,
    authorizeRoles("Student"),
    async (req, res) => {
        try {
            const userId = req.user.userId;

            const [students] = await db.query(
                `SELECT
                    s.student_id AS id,
                    s.full_name AS name,
                    s.email,
                    s.department_id AS departmentId,
                    d.department_name AS department,
                    s.academic_year AS year,
                    s.status,
                    s.created_at
                 FROM students s
                 INNER JOIN departments d
                    ON s.department_id = d.department_id
                 WHERE s.user_id = ?
                 LIMIT 1`,
                [userId]
            );

            if (students.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Student profile not linked to this account."
                });
            }

            res.json({
                success: true,
                student: students[0]
            });

        } catch (error) {
            console.error("Student profile error:", error);

            res.status(500).json({
                success: false,
                message: "Failed to fetch student profile."
            });
        }
    }
);

// PUT: Update the logged-in student's own profile
// IMPORTANT: This route must be above PUT /:id
router.put(
    "/me",
    authenticateToken,
    authorizeRoles("Student"),
    async (req, res) => {
        let connection;
        let transactionStarted = false;

        try {
            const userId = req.user.userId;
            const { name, email } = req.body;

            // Validate required fields
            if (
                typeof name !== "string" ||
                typeof email !== "string" ||
                !name.trim() ||
                !email.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Name and email are required."
                });
            }

            const cleanName = name.trim();
            const cleanEmail = email.trim().toLowerCase();

            if (cleanName.length > 100) {
                return res.status(400).json({
                    success: false,
                    message: "Name must not exceed 100 characters."
                });
            }

            const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            if (!emailPattern.test(cleanEmail)) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid email address."
                });
            }

            connection = await db.getConnection();

            await connection.beginTransaction();
            transactionStarted = true;

            // Confirm that this account has a linked student profile
            const [students] = await connection.query(
                `SELECT student_id
                 FROM students
                 WHERE user_id = ?
                 LIMIT 1
                 FOR UPDATE`,
                [userId]
            );

            if (students.length === 0) {
                await connection.rollback();
                transactionStarted = false;

                return res.status(404).json({
                    success: false,
                    message: "Student profile not found."
                });
            }

            // Update the login account
            const [userResult] = await connection.query(
                `UPDATE users
                 SET full_name = ?, email = ?
                 WHERE user_id = ? AND role = 'Student'`,
                [cleanName, cleanEmail, userId]
            );

            if (userResult.affectedRows === 0) {
                await connection.rollback();
                transactionStarted = false;

                return res.status(404).json({
                    success: false,
                    message: "Student account not found."
                });
            }

            // Update the corresponding student record
            await connection.query(
                `UPDATE students
                 SET full_name = ?, email = ?
                 WHERE user_id = ?`,
                [cleanName, cleanEmail, userId]
            );

            await connection.commit();
            transactionStarted = false;

            // Fetch the updated profile
            const [updatedStudents] = await db.query(
                `SELECT
                    s.student_id AS id,
                    s.full_name AS name,
                    s.email,
                    s.department_id AS departmentId,
                    d.department_name AS department,
                    s.academic_year AS year,
                    s.status,
                    s.created_at
                 FROM students s
                 INNER JOIN departments d
                    ON s.department_id = d.department_id
                 WHERE s.user_id = ?
                 LIMIT 1`,
                [userId]
            );

            res.json({
                success: true,
                message: "Profile updated successfully.",
                student: updatedStudents[0]
            });

        } catch (error) {
            if (connection && transactionStarted) {
                await connection.rollback();
            }

            if (error.code === "ER_DUP_ENTRY") {
                return res.status(409).json({
                    success: false,
                    message: "This email address is already in use."
                });
            }

            console.error("Update student profile error:", error);

            res.status(500).json({
                success: false,
                message: "Failed to update your profile."
            });

        } finally {
            if (connection) {
                connection.release();
            }
        }
    }
);

// POST: Add a new student
router.post("/", authenticateToken, requireAdmin, async (req, res) => {
    try {
        const {
            name,
            email,
            departmentId,
            department,
            year,
            status
        } = req.body;

        if (
            !name?.trim() ||
            !email?.trim() ||
            (!departmentId && !department) ||
            !year?.trim()
        ) {
            return res.status(400).json({
                message: "All required fields must be provided"
            });
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email.trim())) {
            return res.status(400).json({
                message: "Please provide a valid email"
            });
        }

        const selectedDepartment = await getDepartment(
            departmentId,
            department
        );

        if (!selectedDepartment) {
            return res.status(400).json({
                message: "Selected department does not exist"
            });
        }

        const studentStatus = status || "Active";

        if (!["Active", "Inactive"].includes(studentStatus)) {
            return res.status(400).json({
                message: "Invalid student status"
            });
        }

        const [result] = await db.query(
            `INSERT INTO students
                (full_name, email, department, department_id, academic_year, status)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                name.trim(),
                email.trim(),
                selectedDepartment.department_name,
                selectedDepartment.department_id,
                year.trim(),
                studentStatus
            ]
        );

        res.status(201).json({
            message: "Student added successfully",
            id: result.insertId
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "This email already exists"
            });
        }

        console.error("Add student error:", error);
        res.status(500).json({
            message: "Failed to add student"
        });
    }
});

// PUT: Update a student (Admin only)
router.put("/:id", authenticateToken, requireAdmin, async (req, res) => {
    try {
        const {
            name,
            email,
            departmentId,
            department,
            year,
            status
        } = req.body;

        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id < 1) {
            return res.status(400).json({
                message: "Invalid student ID"
            });
        }

        if (
            !name?.trim() ||
            !email?.trim() ||
            (!departmentId && !department) ||
            !year?.trim() ||
            !status
        ) {
            return res.status(400).json({
                message: "All student fields are required"
            });
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email.trim())) {
            return res.status(400).json({
                message: "Please provide a valid email"
            });
        }

        if (!["Active", "Inactive"].includes(status)) {
            return res.status(400).json({
                message: "Invalid student status"
            });
        }

        const [existingStudent] = await db.query(
            "SELECT student_id FROM students WHERE student_id = ?",
            [id]
        );

        if (existingStudent.length === 0) {
            return res.status(404).json({
                message: "Student not found"
            });
        }

        const selectedDepartment = await getDepartment(
            departmentId,
            department
        );

        if (!selectedDepartment) {
            return res.status(400).json({
                message: "Selected department does not exist"
            });
        }

        await db.query(
            `UPDATE students
             SET full_name = ?,
                 email = ?,
                 department = ?,
                 department_id = ?,
                 academic_year = ?,
                 status = ?
             WHERE student_id = ?`,
            [
                name.trim(),
                email.trim(),
                selectedDepartment.department_name,
                selectedDepartment.department_id,
                year.trim(),
                status,
                id
            ]
        );

        res.json({
            message: "Student updated successfully"
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "This email already exists"
            });
        }

        console.error("Update student error:", error);
        res.status(500).json({
            message: "Failed to update student"
        });
    }
});

// DELETE: Remove a student (Admin only)
router.delete("/:id", authenticateToken, requireAdmin, async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id < 1) {
            return res.status(400).json({
                message: "Invalid student ID"
            });
        }

        const [result] = await db.query(
            "DELETE FROM students WHERE student_id = ?",
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Student not found"
            });
        }

        res.json({
            message: "Student deleted successfully"
        });

    } catch (error) {
        console.error("Delete student error:", error);
        res.status(500).json({
            message: "Failed to delete student"
        });
    }
});

module.exports = router;
