
import { useState, useEffect } from "react";

const API = `${import.meta.env.VITE_API_URL}/api`;

const getToday = () => {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
};

const emptyForm = {
  studentId: "",
  courseId: "",
  attendanceDate: getToday(),
  status: "Present",
  remarks: "",
};

function AttendanceManagement({
    showNotification,
    user,
    refreshDashboard,
  }) {
  const [attendance, setAttendance] = useState([]);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("");

  // Current logged-in user
  const isAdmin = user?.role === "Admin";

  // Authentication headers
  const getAuthHeaders = () => {
    const token = localStorage.getItem("campusflow-token");

    return {
      Authorization: `Bearer ${token}`,
    };
  };

  // Fetch attendance records
  const fetchAttendance = async () => {
    try {
      const response = await fetch(`${API}/attendance`, {
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error("Failed to fetch attendance");
      }

      const data = await response.json();
      setAttendance(data);
    } catch (error) {
      console.error("Attendance fetching error:", error);
      showNotification(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch students and courses for dropdowns
  const fetchDropdownData = async () => {
    try {
      const headers = getAuthHeaders();

      const [studentResponse, courseResponse] = await Promise.all([
        fetch(`${API}/students`, { headers }),
        fetch(`${API}/courses`, { headers }),
      ]);

      if (!studentResponse.ok || !courseResponse.ok) {
        throw new Error("Failed to load students or courses");
      }

      const studentData = await studentResponse.json();
      const courseData = await courseResponse.json();

      setStudents(studentData);
      setCourses(courseData);
    } catch (error) {
      console.error("Dropdown fetching error:", error);
      showNotification(error.message);
    }
  };

  useEffect(() => {
    fetchAttendance();
    fetchDropdownData();
  }, []);

  // Form changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Open add modal
  const openAddModal = () => {
    setForm({ ...emptyForm });
    setEditingId(null);
    setError("");
    setShowModal(true);
  };

  // Open edit modal
  const openEditModal = (record) => {
    setForm({
      studentId: String(record.studentId),
      courseId: String(record.courseId),
      attendanceDate: String(record.attendanceDate).slice(0, 10),
      status: record.status,
      remarks: record.remarks || "",
    });

    setEditingId(record.id);
    setError("");
    setShowModal(true);
  };

  // Close modal
  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
  };

  // Add or update attendance
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !form.studentId ||
      !form.courseId ||
      !form.attendanceDate ||
      !form.status
    ) {
      setError("Please fill in all required fields.");
      return;
    }

    try {
      const isEditing = editingId !== null;

      const url = isEditing
        ? `${API}/attendance/${editingId}`
        : `${API}/attendance`;

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          studentId: Number(form.studentId),
          courseId: Number(form.courseId),
          attendanceDate: form.attendanceDate,
          status: form.status,
          remarks: form.remarks.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Attendance operation failed");
      }

      await fetchAttendance();

        if (refreshDashboard) {
          await refreshDashboard();
        }

        closeModal();

      showNotification(
        isEditing
          ? "Attendance updated successfully!"
          : "Attendance recorded successfully!"
      );
    } catch (error) {
      setError(error.message);
    }
  };

  // Delete attendance - Admin only
  const deleteAttendance = async (id) => {
    if (!isAdmin) {
      showNotification("Only Admin can delete attendance records.");
      return;
    }

    if (!window.confirm("Are you sure you want to delete this record?")) {
      return;
    }

    try {
      const response = await fetch(`${API}/attendance/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to delete attendance");
      }

      await fetchAttendance();

        if (refreshDashboard) {
          await refreshDashboard();
        }

        showNotification("Attendance deleted successfully!");
    } catch (error) {
      showNotification(error.message);
    }
  };

  // Filter attendance records
  const filteredAttendance = attendance.filter((record) => {
    const searchText =
      `${record.studentName} ${record.courseName} ${record.courseCode}`
        .toLowerCase();

    const matchesSearch = searchText.includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "All" || record.status === statusFilter;

    const matchesDate =
      !dateFilter ||
      String(record.attendanceDate).slice(0, 10) === dateFilter;

    return matchesSearch && matchesStatus && matchesDate;
  });

  // Attendance statistics
  const totalRecords = attendance.length;

  const presentCount = attendance.filter(
    (item) => item.status === "Present"
  ).length;

  const absentCount = attendance.filter(
    (item) => item.status === "Absent"
  ).length;

  const lateCount = attendance.filter(
    (item) => item.status === "Late"
  ).length;

  return (
    <section className="student-section">
      <div className="student-heading">
        <div>
          <h2>Attendance Management</h2>
          <p>Record and monitor student attendance.</p>
        </div>

        <button
          className="add-button"
          onClick={openAddModal}
          disabled={students.length === 0 || courses.length === 0}
        >
          + Mark Attendance
        </button>
      </div>

      {/* Statistics */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon purple">▤</div>
          <p>Total Records</p>
          <h2>{totalRecords}</h2>
          <small>Attendance entries</small>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">✓</div>
          <p>Present</p>
          <h2>{presentCount}</h2>
          <small>Present records</small>
        </div>

        <div className="stat-card">
          <div className="stat-icon orange">×</div>
          <p>Absent</p>
          <h2>{absentCount}</h2>
          <small>Absent records</small>
        </div>

        <div className="stat-card">
          <div className="stat-icon blue">◷</div>
          <p>Late</p>
          <h2>{lateCount}</h2>
          <small>Late records</small>
        </div>
      </div>

      {/* Filters */}
      <div className="attendance-filters">
        <div className="search-box">
          <span>⌕</span>
          <input
            type="text"
            placeholder="Search student or course..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Present">Present</option>
          <option value="Absent">Absent</option>
          <option value="Late">Late</option>
        </select>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
        />
      </div>

      {/* Attendance table */}
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>STUDENT</th>
              <th>COURSE</th>
              <th>DATE</th>
              <th>STATUS</th>
              <th>REMARKS</th>
              <th>ACTIONS</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" className="empty">
                  Loading attendance...
                </td>
              </tr>
            ) : (
              <>
                {filteredAttendance.map((record) => (
                  <tr key={record.id}>
                    <td>
                      <strong>{record.studentName}</strong>
                    </td>

                    <td>
                      <strong>{record.courseName}</strong>
                      <small className="email">{record.courseCode}</small>
                    </td>

                    <td>
                      {String(record.attendanceDate).slice(0, 10)}
                    </td>

                    <td>
                      <span className={`status ${record.status.toLowerCase()}`}>
                        {record.status}
                      </span>
                    </td>

                    <td>{record.remarks || "—"}</td>

                    <td>
                      <div className="action-buttons">
                        <button
                          className="edit-button"
                          onClick={() => openEditModal(record)}
                        >
                          Edit
                        </button>

                        {isAdmin && (
                          <button
                            className="delete-button"
                            onClick={() => deleteAttendance(record.id)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredAttendance.length === 0 && (
                  <tr>
                    <td colSpan="6" className="empty">
                      No attendance records found.
                    </td>
                  </tr>
                )}
              </>
            )}
          </tbody>
        </table>
      </div>

      {/* Add/Edit modal */}
      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div
            className="student-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2>
                  {editingId !== null
                    ? "Edit Attendance"
                    : "Mark Attendance"}
                </h2>
                <p>Enter the student's attendance information.</p>
              </div>

              <button
                type="button"
                className="close-button"
                onClick={closeModal}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Student *</label>
                <select
                  name="studentId"
                  value={form.studentId}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select student</option>

                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Course *</label>
                <select
                  name="courseId"
                  value={form.courseId}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select course</option>

                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.name} ({course.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Attendance Date *</label>
                <input
                  type="date"
                  name="attendanceDate"
                  value={form.attendanceDate}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Attendance Status *</label>
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  required
                >
                  <option value="Present">Present</option>
                  <option value="Absent">Absent</option>
                  <option value="Late">Late</option>
                </select>
              </div>

              <div className="form-group">
                <label>Remarks</label>
                <input
                  type="text"
                  name="remarks"
                  placeholder="Optional remarks"
                  value={form.remarks}
                  onChange={handleChange}
                />
              </div>

              {error && (
                <div className="error-message">{error}</div>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={closeModal}
                >
                  Cancel
                </button>

                <button type="submit" className="save-button">
                  {editingId !== null
                    ? "Update Attendance"
                    : "Save Attendance"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default AttendanceManagement;
