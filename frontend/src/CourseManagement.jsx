
import { useEffect, useState } from "react";

const API = `${import.meta.env.VITE_API_URL}/api`;

const emptyCourseForm = {
  name: "",
  code: "",
  departmentId: "",
  credits: "3",
};

function CourseManagement({
  departments,
  showNotification,
  refreshDashboard,
}) {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState(null);
  const [courseForm, setCourseForm] = useState(emptyCourseForm);
  const [error, setError] = useState("");

  // Fetch courses from MySQL
  const fetchCourses = async () => {
    try {
      const token = localStorage.getItem("campusflow-token");

      const response = await fetch(`${API}/courses`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch courses");
      }

      const data = await response.json();
      setCourses(data);
    } catch (err) {
      console.error("Course fetching error:", err);
      showNotification(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  // Search courses
  const filteredCourses = courses.filter((course) =>
    `${course.name} ${course.code} ${course.department}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // Open Add Course modal
  const openAddCourse = () => {
    setCourseForm(emptyCourseForm);
    setEditingCourseId(null);
    setError("");
    setShowModal(true);
  };

  // Open Edit Course modal
  const openEditCourse = (course) => {
    setCourseForm({
      name: course.name,
      code: course.code,
      departmentId: String(course.departmentId),
      credits: String(course.credits),
    });

    setEditingCourseId(course.id);
    setError("");
    setShowModal(true);
  };

  // Close modal
  const closeModal = () => {
    setShowModal(false);
    setEditingCourseId(null);
    setCourseForm(emptyCourseForm);
    setError("");
  };

  // Handle form input
  const handleChange = (e) => {
    const { name, value } = e.target;

    setCourseForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Add or update course
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !courseForm.name.trim() ||
      !courseForm.code.trim() ||
      !courseForm.departmentId ||
      !courseForm.credits
    ) {
      setError("Please fill in all required fields.");
      return;
    }

    const credits = Number(courseForm.credits);

    if (!Number.isInteger(credits) || credits < 1) {
      setError("Credits must be a whole number greater than zero.");
      return;
    }

    const duplicateCode = courses.some(
      (course) =>
        course.code.toLowerCase() ===
          courseForm.code.trim().toLowerCase() &&
        course.id !== editingCourseId
    );

    if (duplicateCode) {
      setError("This course code already exists.");
      return;
    }

    const isEditing = editingCourseId !== null;

    try {
      const token = localStorage.getItem("campusflow-token");

      const url = isEditing
        ? `${API}/courses/${editingCourseId}`
        : `${API}/courses`;

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: courseForm.name.trim(),
          code: courseForm.code.trim().toUpperCase(),
          departmentId: Number(courseForm.departmentId),
          credits,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Course operation failed");
      }

      await fetchCourses();

      if (refreshDashboard) {
        await refreshDashboard();
      }

      closeModal();

      showNotification(
        isEditing
          ? "Course updated successfully!"
          : "Course added successfully!"
      );
    } catch (err) {
      setError(err.message);
    }
  };

  // Delete course
  const deleteCourse = async (id) => {
    const course = courses.find((item) => item.id === id);

    if (!course) return;

    if (
      !window.confirm(
        `Are you sure you want to delete ${course.name}?`
      )
    ) {
      return;
    }

    try {
      const token = localStorage.getItem("campusflow-token");

      const response = await fetch(`${API}/courses/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to delete course");
      }

      await fetchCourses();

      if (refreshDashboard) {
        await refreshDashboard();
      }

      showNotification("Course deleted successfully!");
    } catch (err) {
      showNotification(err.message);
    }
  };

  return (
    <>
      <section className="student-section" id="courses">
        <div className="student-heading">
          <div>
            <h2>Course Management</h2>
            <p>Manage courses, departments and academic credits.</p>
          </div>

          <button className="add-button" onClick={openAddCourse}>
            + Add Course
          </button>
        </div>

        <div className="search-box">
          <span>⌕</span>
          <input
            type="text"
            placeholder="Search by course name, code or department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>COURSE NAME</th>
                <th>COURSE CODE</th>
                <th>DEPARTMENT</th>
                <th>CREDITS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="empty">
                    Loading courses...
                  </td>
                </tr>
              ) : (
                <>
                  {filteredCourses.map((course) => (
                    <tr key={course.id}>
                      <td>
                        <strong>{course.name}</strong>
                      </td>

                      <td>{course.code}</td>
                      <td>{course.department}</td>
                      <td>{course.credits}</td>

                      <td>
                        <div className="action-buttons">
                          <button
                            className="edit-button"
                            onClick={() => openEditCourse(course)}
                          >
                            Edit
                          </button>

                          <button
                            className="delete-button"
                            onClick={() => deleteCourse(course.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredCourses.length === 0 && (
                    <tr>
                      <td colSpan="5" className="empty">
                        No courses found.
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* COURSE MODAL */}

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div
            className="student-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2>
                  {editingCourseId !== null
                    ? "Edit Course"
                    : "Add New Course"}
                </h2>

                <p>Enter the course information below.</p>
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
                <label htmlFor="courseName">Course Name *</label>
                <input
                  id="courseName"
                  name="name"
                  type="text"
                  placeholder="e.g. Database Management Systems"
                  value={courseForm.name}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="courseCode">Course Code *</label>
                <input
                  id="courseCode"
                  name="code"
                  type="text"
                  placeholder="e.g. CSE301"
                  value={courseForm.code}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="courseDepartment">
                  Department *
                </label>

                <select
                  id="courseDepartment"
                  name="departmentId"
                  value={courseForm.departmentId}
                  onChange={handleChange}
                >
                  <option value="">Select department</option>

                  {departments.map((department) => (
                    <option
                      key={department.id}
                      value={department.id}
                    >
                      {department.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="courseCredits">Credits *</label>
                <input
                  id="courseCredits"
                  name="credits"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="e.g. 4"
                  value={courseForm.credits}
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
                  {editingCourseId !== null
                    ? "Update Course"
                    : "Save Course"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default CourseManagement;
