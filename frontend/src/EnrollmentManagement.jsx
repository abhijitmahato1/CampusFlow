
import { useEffect, useState } from "react";

const API = `${import.meta.env.VITE_API_URL}/api`;

const emptyEnrollmentForm = {
  studentId: "",
  courseId: "",
  enrollmentDate: new Date().toLocaleDateString("en-CA"),
  semester: "",
  academicYear: "2026-27",
  status: "Enrolled",
};

function EnrollmentManagement({
    showNotification,
    refreshDashboard,
  }) {
  const [enrollments, setEnrollments] = useState([]);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingEnrollmentId, setEditingEnrollmentId] = useState(null);

  const [enrollmentForm, setEnrollmentForm] = useState(
    emptyEnrollmentForm
  );

  const [error, setError] = useState("");

  // Get authentication token
  const getAuthHeaders = () => {
    const token = localStorage.getItem("campusflow-token");

    return {
      Authorization: `Bearer ${token}`,
    };
  };

  // Fetch enrollments, students and courses
  const fetchData = async () => {
    try {
      const headers = getAuthHeaders();

      const [enrollmentResponse, studentResponse, courseResponse] =
        await Promise.all([
          fetch(`${API}/enrollments`, { headers }),
          fetch(`${API}/students`, { headers }),
          fetch(`${API}/courses`, { headers }),
        ]);

      if (
        !enrollmentResponse.ok ||
        !studentResponse.ok ||
        !courseResponse.ok
      ) {
        throw new Error("Failed to load enrollment data.");
      }

      const [enrollmentData, studentData, courseData] =
        await Promise.all([
          enrollmentResponse.json(),
          studentResponse.json(),
          courseResponse.json(),
        ]);

      setEnrollments(enrollmentData);
      setStudents(studentData);
      setCourses(courseData);
    } catch (err) {
      console.error("Enrollment fetching error:", err);
      showNotification(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Search enrollments
  const filteredEnrollments = enrollments.filter((enrollment) =>
    `${enrollment.studentName} ${enrollment.courseName} ${
      enrollment.courseCode
    } ${enrollment.semester} ${enrollment.academicYear} ${
      enrollment.status
    }`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // Dashboard calculations
  const totalEnrollments = enrollments.length;

  const activeEnrollments = enrollments.filter(
    (item) => item.status === "Enrolled"
  ).length;

  const completedEnrollments = enrollments.filter(
    (item) => item.status === "Completed"
  ).length;

  const droppedEnrollments = enrollments.filter(
    (item) => item.status === "Dropped"
  ).length;

  // Open Add Enrollment modal
  const openAddEnrollment = () => {
    setEnrollmentForm({ ...emptyEnrollmentForm });
    setEditingEnrollmentId(null);
    setError("");
    setShowModal(true);
  };

  // Open Edit Enrollment modal
  const openEditEnrollment = (enrollment) => {
    setEnrollmentForm({
      studentId: String(enrollment.studentId),
      courseId: String(enrollment.courseId),
      enrollmentDate: enrollment.enrollmentDate?.slice(0, 10) || "",
      semester: enrollment.semester,
      academicYear: enrollment.academicYear,
      status: enrollment.status,
    });

    setEditingEnrollmentId(enrollment.id);
    setError("");
    setShowModal(true);
  };

  // Close modal
  const closeModal = () => {
    setShowModal(false);
    setEditingEnrollmentId(null);
    setEnrollmentForm({ ...emptyEnrollmentForm });
    setError("");
  };

  // Handle form input
  const handleChange = (e) => {
    const { name, value } = e.target;

    setEnrollmentForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Add or update enrollment
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !enrollmentForm.studentId ||
      !enrollmentForm.courseId ||
      !enrollmentForm.enrollmentDate ||
      !enrollmentForm.semester.trim() ||
      !enrollmentForm.academicYear.trim()
    ) {
      setError("Please fill in all required fields.");
      return;
    }

    // Check for duplicate enrollment
    const duplicateEnrollment = enrollments.some(
      (item) =>
        Number(item.studentId) === Number(enrollmentForm.studentId) &&
        Number(item.courseId) === Number(enrollmentForm.courseId) &&
        item.semester.toLowerCase() ===
          enrollmentForm.semester.trim().toLowerCase() &&
        item.academicYear.toLowerCase() ===
          enrollmentForm.academicYear.trim().toLowerCase() &&
        item.id !== editingEnrollmentId
    );

    if (duplicateEnrollment) {
      setError(
        "This student is already enrolled in this course for the selected semester and academic year."
      );
      return;
    }

    const isEditing = editingEnrollmentId !== null;

    try {
      const url = isEditing
        ? `${API}/enrollments/${editingEnrollmentId}`
        : `${API}/enrollments`;

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          studentId: Number(enrollmentForm.studentId),
          courseId: Number(enrollmentForm.courseId),
          enrollmentDate: enrollmentForm.enrollmentDate,
          semester: enrollmentForm.semester.trim(),
          academicYear: enrollmentForm.academicYear.trim(),
          status: enrollmentForm.status,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Enrollment operation failed.");
      }

      await fetchData();

        if (refreshDashboard) {
          await refreshDashboard();
        }

        closeModal();

      showNotification(
        isEditing
          ? "Enrollment updated successfully!"
          : "Student enrolled successfully!"
      );
    } catch (err) {
      setError(err.message);
    }
  };

  // Delete enrollment
  const deleteEnrollment = async (id) => {
    const enrollment = enrollments.find((item) => item.id === id);

    if (!enrollment) return;

    if (
      !window.confirm(
        `Delete ${enrollment.studentName}'s enrollment in ${enrollment.courseName}?`
      )
    ) {
      return;
    }

    try {
      const response = await fetch(`${API}/enrollments/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to delete enrollment.");
      }

      await fetchData();

      if (refreshDashboard) {
        await refreshDashboard();
      }

      showNotification("Enrollment deleted successfully!");
    } catch (err) {
      showNotification(err.message);
    }
  };

  return (
    <>
      <section className="student-section" id="enrollments">

        <div className="student-heading">
          <div>
            <h2>Enrollment Management</h2>
            <p>Manage student course registrations and academic records.</p>
          </div>

          <button
            className="add-button"
            onClick={openAddEnrollment}
            disabled={students.length === 0 || courses.length === 0}
          >
            + Add Enrollment
          </button>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon purple">▣</div>
            <p>Total Enrollments</p>
            <h2>{totalEnrollments}</h2>
            <small>All registrations</small>
          </div>

          <div className="stat-card">
            <div className="stat-icon green">✓</div>
            <p>Active Enrollments</p>
            <h2>{activeEnrollments}</h2>
            <small>Currently enrolled</small>
          </div>

          <div className="stat-card">
            <div className="stat-icon blue">✓</div>
            <p>Completed</p>
            <h2>{completedEnrollments}</h2>
            <small>Completed courses</small>
          </div>

          <div className="stat-card">
            <div className="stat-icon orange">!</div>
            <p>Dropped</p>
            <h2>{droppedEnrollments}</h2>
            <small>Dropped enrollments</small>
          </div>
        </div>

        <div className="search-box">
          <span>⌕</span>
          <input
            type="text"
            placeholder="Search student, course, semester or status..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>STUDENT</th>
                <th>COURSE</th>
                <th>SEMESTER</th>
                <th>ACADEMIC YEAR</th>
                <th>ENROLLMENT DATE</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="empty">
                    Loading enrollments...
                  </td>
                </tr>
              ) : (
                <>
                  {filteredEnrollments.map((enrollment) => (
                    <tr key={enrollment.id}>
                      <td>
                        <strong>{enrollment.studentName}</strong>
                      </td>

                      <td>
                        <strong>{enrollment.courseName}</strong>
                        <small className="email">
                          {enrollment.courseCode}
                        </small>
                      </td>

                      <td>{enrollment.semester}</td>
                      <td>{enrollment.academicYear}</td>

                      <td>
                        {enrollment.enrollmentDate?.slice(0, 10)}
                      </td>

                      <td>
                        <span
                          className={`status ${
                            enrollment.status === "Enrolled"
                              ? "active"
                              : enrollment.status === "Completed"
                              ? "completed"
                              : "inactive"
                          }`}
                        >
                          {enrollment.status}
                        </span>
                      </td>

                      <td>
                        <div className="action-buttons">
                          <button
                            className="edit-button"
                            onClick={() => openEditEnrollment(enrollment)}
                          >
                            Edit
                          </button>

                          <button
                            className="delete-button"
                            onClick={() => deleteEnrollment(enrollment.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredEnrollments.length === 0 && (
                    <tr>
                      <td colSpan="7" className="empty">
                        {search
                          ? "No matching enrollments found."
                          : "No enrollments available. Add your first enrollment."}
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div
            className="student-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2>
                  {editingEnrollmentId !== null
                    ? "Edit Enrollment"
                    : "New Enrollment"}
                </h2>
                <p>
                  Enter the student and course registration details.
                </p>
              </div>

              <button
                className="close-button"
                onClick={closeModal}
                type="button"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="enrollmentStudent">
                  Select Student *
                </label>

                <select
                  id="enrollmentStudent"
                  name="studentId"
                  value={enrollmentForm.studentId}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select student</option>

                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.name} ({student.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="enrollmentCourse">
                  Select Course *
                </label>

                <select
                  id="enrollmentCourse"
                  name="courseId"
                  value={enrollmentForm.courseId}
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
                <label htmlFor="enrollmentDate">
                  Enrollment Date *
                </label>

                <input
                  id="enrollmentDate"
                  name="enrollmentDate"
                  type="date"
                  value={enrollmentForm.enrollmentDate}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="enrollmentSemester">
                    Semester *
                  </label>

                  <select
                    id="enrollmentSemester"
                    name="semester"
                    value={enrollmentForm.semester}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select semester</option>

                    {Array.from({ length: 8 }, (_, index) => (
                      <option
                        key={index + 1}
                        value={`Semester ${index + 1}`}
                      >
                        Semester {index + 1}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="enrollmentAcademicYear">
                    Academic Year *
                  </label>

                  <input
                    id="enrollmentAcademicYear"
                    name="academicYear"
                    type="text"
                    placeholder="e.g. 2026-27"
                    value={enrollmentForm.academicYear}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="enrollmentStatus">
                  Enrollment Status *
                </label>

                <select
                  id="enrollmentStatus"
                  name="status"
                  value={enrollmentForm.status}
                  onChange={handleChange}
                >
                  <option value="Enrolled">Enrolled</option>
                  <option value="Completed">Completed</option>
                  <option value="Dropped">Dropped</option>
                </select>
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
                  {editingEnrollmentId !== null
                    ? "Update Enrollment"
                    : "Save Enrollment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default EnrollmentManagement;
