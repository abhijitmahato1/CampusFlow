
const express = require("express");
const router = express.Router();
const db = require("../config/db");

const {
    authenticateToken,
    authorizeRoles,
    requireAdmin,
    requireAdminOrFaculty
} = require("../middleware/authMiddleware");

// Allowed attendance statuses
const allowedStatuses = ["Present", "Absent", "Late"];

// GET: Admin and Faculty can view attendance
router.get("/", authenticateToken, requireAdminOrFaculty, async (req, res) => {
    try {
        const { studentId, courseId, date } = req.query;

        let sql = `
            SELECT
                a.attendance_id AS id,
                a.student_id AS studentId,
                s.full_name AS studentName,
                a.course_id AS courseId,
                c.course_name AS courseName,
                c.course_code AS courseCode,
                a.attendance_date AS attendanceDate,
                a.attendance_status AS status,
                a.remarks
            FROM attendance a
            JOIN students s ON a.student_id = s.student_id
            JOIN courses c ON a.course_id = c.course_id
            WHERE 1 = 1
        `;

        const values = [];

        if (studentId) {
            sql += " AND a.student_id = ?";
            values.push(studentId);
        }

        if (courseId) {
            sql += " AND a.course_id = ?";
            values.push(courseId);
        }

        if (date) {
            sql += " AND a.attendance_date = ?";
            values.push(date);
        }

        sql += " ORDER BY a.attendance_date DESC, a.attendance_id DESC";

        const [rows] = await db.query(sql, values);

        res.status(200).json(rows);

    } catch (error) {
        console.error("Fetch attendance error:", error);
        res.status(500).json({
            message: "Failed to fetch attendance records"
        });
    }
});

// GET: Student can view their own attendance records
router.get(
    "/me",
    authenticateToken,
    authorizeRoles("Student"),
    async (req, res) => {
        try {
            const [rows] = await db.query(
                `
                SELECT
                    a.attendance_id AS id,
                    a.course_id AS courseId,
                    c.course_name AS courseName,
                    c.course_code AS courseCode,
                    a.attendance_date AS attendanceDate,
                    a.attendance_status AS status,
                    a.remarks
                FROM students s
                INNER JOIN attendance a
                    ON s.student_id = a.student_id
                INNER JOIN courses c
                    ON a.course_id = c.course_id
                WHERE s.user_id = ?
                ORDER BY a.attendance_date DESC, a.attendance_id DESC
                `,
                [req.user.userId]
            );

            const total = rows.length;

            const present = rows.filter(
                (record) => record.status === "Present"
            ).length;

            const absent = rows.filter(
                (record) => record.status === "Absent"
            ).length;

            const late = rows.filter(
                (record) => record.status === "Late"
            ).length;

            const attendancePercentage =
                total > 0
                    ? Math.round((present / total) * 100)
                    : 0;

            res.status(200).json({
                success: true,
                summary: {
                    total,
                    present,
                    absent,
                    late,
                    attendancePercentage
                },
                attendance: rows
            });

        } catch (error) {
            console.error("Fetch student attendance error:", error);

            res.status(500).json({
                success: false,
                message: "Failed to fetch your attendance records."
            });
        }
    }
);


// POST: Admin and Faculty can add attendance
router.post("/", authenticateToken, requireAdminOrFaculty, async (req, res) => {
    try {
        const {
            studentId,
            courseId,
            attendanceDate,
            status,
            remarks
        } = req.body;

        if (!studentId || !courseId || !attendanceDate || !status) {
            return res.status(400).json({
                message: "Student, course, date and status are required"
            });
        }

        if (
            !Number.isInteger(Number(studentId)) ||
            !Number.isInteger(Number(courseId))
        ) {
            return res.status(400).json({
                message: "Invalid student or course ID"
            });
        }

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid attendance status"
            });
        }

        const [result] = await db.query(
            `INSERT INTO attendance
            (student_id, course_id, attendance_date, attendance_status, remarks)
            VALUES (?, ?, ?, ?, ?)`,
            [
                Number(studentId),
                Number(courseId),
                attendanceDate,
                status,
                remarks || null
            ]
        );

        res.status(201).json({
            message: "Attendance recorded successfully",
            id: result.insertId
        });

    } catch (error) {
        console.error("Add attendance error:", error);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Attendance already exists for this student, course and date"
            });
        }

        if (error.code === "ER_NO_REFERENCED_ROW_2") {
            return res.status(400).json({
                message: "Selected student or course does not exist"
            });
        }

        res.status(500).json({
            message: "Failed to record attendance"
        });
    }
});


// PUT: Admin and Faculty can update attendance
router.put("/:id", authenticateToken, requireAdminOrFaculty, async (req, res) => {
    try {
        const { id } = req.params;

        const {
            studentId,
            courseId,
            attendanceDate,
            status,
            remarks
        } = req.body;

        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({
                message: "Invalid attendance ID"
            });
        }

        if (!studentId || !courseId || !attendanceDate || !status) {
            return res.status(400).json({
                message: "Student, course, date and status are required"
            });
        }

        if (
            !Number.isInteger(Number(studentId)) ||
            !Number.isInteger(Number(courseId))
        ) {
            return res.status(400).json({
                message: "Invalid student or course ID"
            });
        }

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid attendance status"
            });
        }

        const [result] = await db.query(
            `UPDATE attendance
            SET student_id = ?,
                course_id = ?,
                attendance_date = ?,
                attendance_status = ?,
                remarks = ?
            WHERE attendance_id = ?`,
            [
                Number(studentId),
                Number(courseId),
                attendanceDate,
                status,
                remarks || null,
                Number(id)
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Attendance record not found"
            });
        }

        res.status(200).json({
            message: "Attendance updated successfully"
        });

    } catch (error) {
        console.error("Update attendance error:", error);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Attendance already exists for this student, course and date"
            });
        }

        if (error.code === "ER_NO_REFERENCED_ROW_2") {
            return res.status(400).json({
                message: "Selected student or course does not exist"
            });
        }

        res.status(500).json({
            message: "Failed to update attendance"
        });
    }
});


// DELETE: Only Admin can delete attendance
router.delete("/:id", authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({
                message: "Invalid attendance ID"
            });
        }

        const [result] = await db.query(
            "DELETE FROM attendance WHERE attendance_id = ?",
            [Number(id)]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Attendance record not found"
            });
        }

        res.status(200).json({
            message: "Attendance deleted successfully"
        });

    } catch (error) {
        console.error("Delete attendance error:", error);

        res.status(500).json({
            message: "Failed to delete attendance"
        });
    }
});

module.exports = router;
