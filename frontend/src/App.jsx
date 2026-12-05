import Login from "./Login";
import AttendanceManagement from "./AttendanceManagement";
import EnrollmentManagement from "./EnrollmentManagement";
import CourseManagement from "./CourseManagement";
import { useState, useEffect } from "react";
import "./App.css";

const API = `${import.meta.env.VITE_API_URL}/api`;

const emptyStudentForm = {
  name: "",
  email: "",
  departmentId: "",
  year: "",
  status: "Active",
};

const emptyDepartmentForm = {
  name: "",
  code: "",
};

function App() {
  // Navigation
  const [activePage, setActivePage] = useState("dashboard");

  // Authentication
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const handleLogin = (loggedInUser) => {
    setUser(loggedInUser);
    setActivePage("dashboard");
  };

  const handleLogout = () => {
    localStorage.removeItem("campusflow-token");
    setUser(null);
    setActivePage("dashboard");
  };

  // Verify existing login session
  useEffect(() => {
    const verifySession = async () => {
      const token = localStorage.getItem("campusflow-token");

      if (!token) {
        setAuthLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API}/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Session expired");
        }

        setUser(data.user);
      } catch (error) {
        localStorage.removeItem("campusflow-token");
        setUser(null);
      } finally {
        setAuthLoading(false);
      }
    };

    verifySession();
  }, []);

  // Student states
  const [students, setStudents] = useState([]);
  const [studentLoading, setStudentLoading] = useState(true);
  const [studentSearch, setStudentSearch] = useState("");
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState(null);
  const [studentForm, setStudentForm] = useState(emptyStudentForm);
  const [studentError, setStudentError] = useState("");

  // Logged-in student profile
  const [studentProfile, setStudentProfile] = useState(null);
  const [studentProfileLoading, setStudentProfileLoading] = useState(false);


  // Student profile editing
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: "",
    email: "",
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");

  // Student password management
const [passwordForm, setPasswordForm] = useState({
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
});

const [passwordSaving, setPasswordSaving] = useState(false);
const [passwordError, setPasswordError] = useState("");
const [passwordSuccess, setPasswordSuccess] = useState("");
const [showPasswords, setShowPasswords] = useState(false);


  // Student courses
  const [myCourses, setMyCourses] = useState([]);
  const [myCoursesLoading, setMyCoursesLoading] = useState(false);
  const [myCoursesError, setMyCoursesError] = useState("");

  // Student attendance
  const [myAttendance, setMyAttendance] = useState([]);
  const [myAttendanceSummary, setMyAttendanceSummary] = useState({
    total: 0,
    present: 0,
    absent: 0,
    late: 0,
    attendancePercentage: 0,
  });
  const [myAttendanceLoading, setMyAttendanceLoading] = useState(false);
  const [myAttendanceError, setMyAttendanceError] = useState("");

  // Department states
  const [departments, setDepartments] = useState([]);
  const [departmentLoading, setDepartmentLoading] = useState(true);
  const [departmentSearch, setDepartmentSearch] = useState("");
  const [showDepartmentModal, setShowDepartmentModal] = useState(false);
  const [editingDepartmentId, setEditingDepartmentId] = useState(null);
  const [departmentForm, setDepartmentForm] = useState(
    emptyDepartmentForm
  );
  const [departmentError, setDepartmentError] = useState("");

  // Dashboard data
  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [dashboardLoading, setDashboardLoading] = useState(true);

  // General notification
  const [message, setMessage] = useState("");

  const showNotification = (text) => {
    setMessage(text);
    setTimeout(() => setMessage(""), 3000);
  };

  // Fetch logged-in student's profile
  const fetchStudentProfile = async () => {
    setStudentProfileLoading(true);

    try {
      const token = localStorage.getItem("campusflow-token");

      const response = await fetch(`${API}/students/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to fetch student profile."
        );
      }

      setStudentProfile(data.student);
    } catch (error) {
      console.error("Student profile error:", error);
      showNotification(error.message);
    } finally {
      setStudentProfileLoading(false);
    }
  };


  // Open the profile editor
  const openProfileEditor = () => {
    if (!studentProfile) return;

    setProfileForm({
      name: studentProfile.name || "",
      email: studentProfile.email || "",
    });

    setProfileError("");
    setProfileSuccess("");
    setIsEditingProfile(true);
  };

  // Cancel profile editing
  const cancelProfileEdit = () => {
    setIsEditingProfile(false);
    setProfileError("");
    setProfileSuccess("");
  };

  // Handle profile form changes
  const handleProfileChange = (e) => {
    const { name, value } = e.target;

    setProfileForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Save updated student profile
  const handleProfileSubmit = async (e) => {
    e.preventDefault();

    const cleanName = profileForm.name.trim();
    const cleanEmail = profileForm.email.trim().toLowerCase();

    if (!cleanName || !cleanEmail) {
      setProfileError("Please fill in both fields.");
      return;
    }

    if (cleanName.length > 100) {
      setProfileError("Name must not exceed 100 characters.");
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(cleanEmail)) {
      setProfileError("Please enter a valid email address.");
      return;
    }

    setProfileSaving(true);
    setProfileError("");
    setProfileSuccess("");

    try {
      const token = localStorage.getItem("campusflow-token");

      const response = await fetch(`${API}/students/me`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to update your profile."
        );
      }

      setStudentProfile(data.student);

      // Update the displayed account name and email
      setUser((previous) => ({
        ...previous,
        fullName: data.student.name,
        email: data.student.email,
      }));

      setIsEditingProfile(false);
      setProfileSuccess("Your profile was updated successfully!");
    } catch (error) {
      console.error("Profile update error:", error);
      setProfileError(error.message);
    } finally {
      setProfileSaving(false);
    }
  };


const handlePasswordChange = (e) => {
  const { name, value } = e.target;

  setPasswordForm((previous) => ({
    ...previous,
    [name]: value,
  }));
};

const handlePasswordSubmit = async (e) => {
  e.preventDefault();

  setPasswordError("");
  setPasswordSuccess("");

  if (
    !passwordForm.currentPassword ||
    !passwordForm.newPassword ||
    !passwordForm.confirmPassword
  ) {
    setPasswordError("Please fill in all password fields.");
    return;
  }

  if (passwordForm.newPassword.length < 8) {
    setPasswordError("New password must contain at least 8 characters.");
    return;
  }

  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
    setPasswordError("New password and confirmation do not match.");
    return;
  }

  setPasswordSaving(true);

  try {
    const token = localStorage.getItem("campusflow-token");

    const response = await fetch(`${API}/auth/change-password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(passwordForm),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to change password.");
    }

    setPasswordSuccess(data.message || "Password changed successfully!");

    setPasswordForm({
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });

    setShowPasswords(false);

  } catch (error) {
    console.error("Change password error:", error);
    setPasswordError(error.message);

  } finally {
    setPasswordSaving(false);
  }
};



  // Fetch courses belonging to the logged-in student
  const fetchMyCourses = async () => {
    setMyCoursesLoading(true);
    setMyCoursesError("");

    try {
      const token = localStorage.getItem("campusflow-token");

      const response = await fetch(`${API}/enrollments/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to fetch your courses."
        );
      }

      setMyCourses(data.courses || []);
    } catch (error) {
      console.error("My courses error:", error);
      setMyCoursesError(error.message);
    } finally {
      setMyCoursesLoading(false);
    }
  };

  // Fetch attendance belonging to the logged-in student
  const fetchMyAttendance = async () => {
    setMyAttendanceLoading(true);
    setMyAttendanceError("");

    try {
      const token = localStorage.getItem("campusflow-token");

      const response = await fetch(`${API}/attendance/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to fetch your attendance records."
        );
      }

      setMyAttendance(data.attendance || []);

      setMyAttendanceSummary(
        data.summary || {
          total: 0,
          present: 0,
          absent: 0,
          late: 0,
          attendancePercentage: 0,
        }
      );
    } catch (error) {
      console.error("My attendance error:", error);
      setMyAttendanceError(error.message);
    } finally {
      setMyAttendanceLoading(false);
    }
  };

  // Fetch students
  const fetchStudents = async () => {
    try {
      const token = localStorage.getItem("campusflow-token");

      const response = await fetch(`${API}/students`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch students");
      }

      const data = await response.json();
      setStudents(data);
    } catch (error) {
      console.error("Student fetching error:", error);
      setMessage(error.message);
    } finally {
      setStudentLoading(false);
    }
  };

  // Fetch departments
  const fetchDepartments = async () => {
    try {
      const token = localStorage.getItem("campusflow-token");

      const response = await fetch(`${API}/departments`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch departments");
      }

      const data = await response.json();
      setDepartments(data);
    } catch (error) {
      console.error("Department fetching error:", error);
      setMessage(error.message);
    } finally {
      setDepartmentLoading(false);
    }
  };

  // Fetch dashboard data
  const fetchDashboardData = async () => {
    const token = localStorage.getItem("campusflow-token");

    const headers = {
      Authorization: `Bearer ${token}`,
    };

    try {
      const [
        courseResponse,
        enrollmentResponse,
        attendanceResponse,
      ] = await Promise.all([
        fetch(`${API}/courses`, { headers }),
        fetch(`${API}/enrollments`, { headers }),
        fetch(`${API}/attendance`, { headers }),
      ]);

      if (
        !courseResponse.ok ||
        !enrollmentResponse.ok ||
        !attendanceResponse.ok
      ) {
        throw new Error("Failed to load dashboard information.");
      }

      const [
        courseData,
        enrollmentData,
        attendanceData,
      ] = await Promise.all([
        courseResponse.json(),
        enrollmentResponse.json(),
        attendanceResponse.json(),
      ]);

      setCourses(courseData);
      setEnrollments(enrollmentData);
      setAttendance(attendanceData);
    } catch (error) {
      console.error("Dashboard fetching error:", error);
      showNotification(error.message);
    } finally {
      setDashboardLoading(false);
    }
  };

  // Load data according to logged-in user's role
  useEffect(() => {
    if (!user) return;

    if (user.role === "Student") {
      fetchStudentProfile();
      fetchMyCourses();
      fetchMyAttendance();
      return;
    }

    fetchStudents();
    fetchDepartments();
    fetchDashboardData();
  }, [user]);

  // Dashboard calculations
  const activeStudents = students.filter(
    (student) => student.status === "Active"
  ).length;

  const inactiveStudents = students.length - activeStudents;

  const totalCourses = courses.length;
  const totalEnrollments = enrollments.length;

  const activeEnrollments = enrollments.filter(
    (item) => item.status === "Enrolled"
  ).length;

  // Attendance statistics
  const totalAttendance = attendance.length;

  const presentAttendance = attendance.filter(
    (item) => item.status === "Present"
  ).length;

  const absentAttendance = attendance.filter(
    (item) => item.status === "Absent"
  ).length;

  const lateAttendance = attendance.filter(
    (item) => item.status === "Late"
  ).length;

  const attendancePercentage =
    totalAttendance > 0
      ? Math.round((presentAttendance / totalAttendance) * 100)
      : 0;

  // Department-wise student distribution
  const departmentDistribution = students.reduce(
    (result, student) => {
      const departmentName = student.department || "Unassigned";
      result[departmentName] = (result[departmentName] || 0) + 1;
      return result;
    },
    {}
  );

  const maxDepartmentStudents = Math.max(
    1,
    ...Object.values(departmentDistribution)
  );

  // Search students
  const filteredStudents = students.filter((student) =>
    `${student.name} ${student.email} ${student.department}`
      .toLowerCase()
      .includes(studentSearch.toLowerCase())
  );

  // Search departments
  const filteredDepartments = departments.filter((department) =>
    `${department.name} ${department.code}`
      .toLowerCase()
      .includes(departmentSearch.toLowerCase())
  );

  // STUDENT MANAGEMENT

  const openAddStudent = () => {
    setStudentForm(emptyStudentForm);
    setEditingStudentId(null);
    setStudentError("");
    setShowStudentModal(true);
  };

  const openEditStudent = (student) => {
    setStudentForm({
      name: student.name,
      email: student.email,
      departmentId: String(student.departmentId),
      year: student.year,
      status: student.status,
    });

    setEditingStudentId(student.id);
    setStudentError("");
    setShowStudentModal(true);
  };

  const closeStudentModal = () => {
    setShowStudentModal(false);
    setEditingStudentId(null);
    setStudentForm(emptyStudentForm);
    setStudentError("");
  };

  const handleStudentChange = (e) => {
    const { name, value } = e.target;

    setStudentForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleStudentSubmit = async (e) => {
    e.preventDefault();

    if (
      !studentForm.name.trim() ||
      !studentForm.email.trim() ||
      !studentForm.departmentId ||
      !studentForm.year
    ) {
      setStudentError("Please fill in all required fields.");
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(studentForm.email.trim())) {
      setStudentError("Please enter a valid email address.");
      return;
    }

    const duplicateEmail = students.some(
      (student) =>
        student.email.toLowerCase() ===
          studentForm.email.trim().toLowerCase() &&
        student.id !== editingStudentId
    );

    if (duplicateEmail) {
      setStudentError("This email address is already registered.");
      return;
    }

    try {
      const token = localStorage.getItem("campusflow-token");

      const url =
        editingStudentId !== null
          ? `${API}/students/${editingStudentId}`
          : `${API}/students`;

      const response = await fetch(url, {
        method: editingStudentId !== null ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: studentForm.name.trim(),
          email: studentForm.email.trim(),
          departmentId: Number(studentForm.departmentId),
          year: studentForm.year,
          status: studentForm.status,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Student operation failed"
        );
      }

      await fetchStudents();
      closeStudentModal();

      showNotification(
        editingStudentId !== null
          ? "Student updated successfully!"
          : "Student added successfully!"
      );
    } catch (error) {
      setStudentError(error.message);
    }
  };

  const deleteStudent = async (id) => {
    const student = students.find((item) => item.id === id);

    if (!student) return;

    if (
      !window.confirm(
        `Are you sure you want to delete ${student.name}?`
      )
    ) {
      return;
    }

    try {
      const token = localStorage.getItem("campusflow-token");

      const response = await fetch(`${API}/students/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to delete student"
        );
      }

      await fetchStudents();
      showNotification("Student deleted successfully!");
    } catch (error) {
      showNotification(error.message);
    }
  };

  // DEPARTMENT MANAGEMENT

  const openAddDepartment = () => {
    setDepartmentForm(emptyDepartmentForm);
    setEditingDepartmentId(null);
    setDepartmentError("");
    setShowDepartmentModal(true);
  };

  const openEditDepartment = (department) => {
    setDepartmentForm({
      name: department.name,
      code: department.code,
    });

    setEditingDepartmentId(department.id);
    setDepartmentError("");
    setShowDepartmentModal(true);
  };

  const closeDepartmentModal = () => {
    setShowDepartmentModal(false);
    setEditingDepartmentId(null);
    setDepartmentForm(emptyDepartmentForm);
    setDepartmentError("");
  };

  const handleDepartmentChange = (e) => {
    const { name, value } = e.target;

    setDepartmentForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleDepartmentSubmit = async (e) => {
    e.preventDefault();

    if (
      !departmentForm.name.trim() ||
      !departmentForm.code.trim()
    ) {
      setDepartmentError(
        "Please enter department name and code."
      );
      return;
    }

    const duplicateDepartment = departments.some(
      (department) =>
        (
          department.name.toLowerCase() ===
            departmentForm.name.trim().toLowerCase() ||
          department.code.toLowerCase() ===
            departmentForm.code.trim().toLowerCase()
        ) &&
        department.id !== editingDepartmentId
    );

    if (duplicateDepartment) {
      setDepartmentError(
        "Department name or code already exists."
      );
      return;
    }

    try {
      const url =
        editingDepartmentId !== null
          ? `${API}/departments/${editingDepartmentId}`
          : `${API}/departments`;

      const response = await fetch(url, {
        method: editingDepartmentId !== null ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem(
            "campusflow-token"
          )}`,
        },
        body: JSON.stringify({
          name: departmentForm.name.trim(),
          code: departmentForm.code.trim().toUpperCase(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Department operation failed"
        );
      }

      await fetchDepartments();
      closeDepartmentModal();

      showNotification(
        editingDepartmentId !== null
          ? "Department updated successfully!"
          : "Department added successfully!"
      );
    } catch (error) {
      setDepartmentError(error.message);
    }
  };

  const deleteDepartment = async (id) => {
    const department = departments.find(
      (item) => item.id === id
    );

    if (!department) return;

    if (
      !window.confirm(
        `Are you sure you want to delete ${department.name}?`
      )
    ) {
      return;
    }

    try {
      const token = localStorage.getItem("campusflow-token");

      const response = await fetch(`${API}/departments/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to delete department"
        );
      }

      await fetchDepartments();
      showNotification("Department deleted successfully!");
    } catch (error) {
      showNotification(error.message);
    }
  };

  // Authentication loading
  if (authLoading) {
    return (
      <div className="auth-loading">
        Checking session...
      </div>
    );
  }

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  // Page title
  const pageTitle =
    activePage === "dashboard"
      ? `${user.role} Dashboard`
      : activePage === "my-courses"
      ? "My Courses"
      : activePage === "my-attendance"
      ? "My Attendance"
      : activePage === "students"
      ? "Students"
      : activePage === "departments"
      ? "Departments"
      : activePage === "courses"
      ? "Courses"
      : activePage === "enrollments"
      ? "Enrollments"
      : activePage === "attendance"
      ? "Attendance"
      : "Settings";

  // Format attendance date without unwanted timezone shifting
  const formatAttendanceDate = (dateValue) => {
    if (!dateValue) return "—";

    const dateString = String(dateValue).slice(0, 10);
    const parts = dateString.split("-");

    if (parts.length !== 3) return dateString;

    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <h2 className="logo">
          Campus<span>Flow.</span>
        </h2>

        <p className="menu-title">MAIN MENU</p>

        <nav>
          <a
            href="#dashboard"
            className={activePage === "dashboard" ? "active" : ""}
            onClick={() => setActivePage("dashboard")}
          >
            ▦ Dashboard
          </a>

          {user.role === "Student" && (
            <>
              <a
                href="#my-courses"
                className={
                  activePage === "my-courses" ? "active" : ""
                }
                onClick={() => setActivePage("my-courses")}
              >
                ▣ My Courses
              </a>

              <a
                href="#my-attendance"
                className={
                  activePage === "my-attendance" ? "active" : ""
                }
                onClick={() => setActivePage("my-attendance")}
              >
                ◷ My Attendance
              </a>
            </>
          )}

          {user.role !== "Student" && (
            <>
              <a
                href="#students"
                className={activePage === "students" ? "active" : ""}
                onClick={() => setActivePage("students")}
              >
                ♙ Students
              </a>

              <a
                href="#departments"
                className={
                  activePage === "departments" ? "active" : ""
                }
                onClick={() => setActivePage("departments")}
              >
                ▤ Departments
              </a>

              <a
                href="#courses"
                className={activePage === "courses" ? "active" : ""}
                onClick={() => setActivePage("courses")}
              >
                ▣ Courses
              </a>

              <a
                href="#enrollments"
                className={
                  activePage === "enrollments" ? "active" : ""
                }
                onClick={() => setActivePage("enrollments")}
              >
                ◷ Enrollments
              </a>

              <a
                href="#attendance"
                className={
                  activePage === "attendance" ? "active" : ""
                }
                onClick={() => setActivePage("attendance")}
              >
                ◷ Attendance
              </a>
            </>
          )}

          <a
            href="#settings"
            className={activePage === "settings" ? "active" : ""}
            onClick={() => setActivePage("settings")}
          >
            ⚙ Settings
          </a>
        </nav>

        <div className="sidebar-bottom">
          <div className="admin-avatar">
            {user.fullName?.charAt(0).toUpperCase()}
          </div>

          <div className="account-details">
            <strong>{user.fullName}</strong>
            <small>{user.role}</small>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h2>{pageTitle}</h2>

            <p>
              {user.role === "Student"
                ? "Welcome to your student dashboard."
                : "Welcome back! Here's what's happening today."}
            </p>
          </div>

          <div className="topbar-right">
            <span className="notification">♧</span>

            <div className="profile">
              {user.fullName?.charAt(0).toUpperCase()}
            </div>

            <button
              className="logout-button"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </header>

        {message && (
          <div className="success-message">
            ✓ {message}
          </div>
        )}

        {/* DASHBOARD PAGE */}

        {activePage === "dashboard" && (
          <section className="dashboard" id="dashboard">
            {user.role === "Student" ? (
              <div>
                <div className="section-heading">
                  <div>
                    <h1>Student Dashboard</h1>
                      <p>
                        Welcome back, {user.fullName}. Here's your academic overview.
                      </p>
                  </div>

                  <span className="date-label">
                    Academic Session 2026–27
                  </span>
                </div>

                {studentProfileLoading ? (
                  <p>Loading your profile...</p>
                ) : studentProfile ? (
                  <div className="dashboard-panel">
                    <h2>Student Profile</h2>
                    <p>
                      Your registered academic information.
                    </p>

                    <div className="attendance-detail">
                      <span>Full Name</span>
                      <strong>{studentProfile.name}</strong>
                    </div>

                    <div className="attendance-detail">
                      <span>Email Address</span>
                      <strong>{studentProfile.email}</strong>
                    </div>

                    <div className="attendance-detail">
                      <span>Department</span>
                      <strong>{studentProfile.department}</strong>
                    </div>

                    <div className="attendance-detail">
                      <span>Academic Year</span>
                      <strong>{studentProfile.year}</strong>
                    </div>

                    <div className="attendance-detail">
                      <span>Student Status</span>
                      <strong>{studentProfile.status}</strong>
                    </div>
                  </div>
                ) : (
                  <div className="dashboard-panel">
                    <h2>Profile unavailable</h2>
                    <p>
                      We could not load your student profile.
                      Please contact the administrator.
                    </p>

                    <button
                      className="add-button"
                      onClick={fetchStudentProfile}
                    >
                      Try Again
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="section-heading">
                  <div>
                    <h1>
                      {user.role === "Admin" ? "Admin Dashboard" : "Faculty Dashboard"}
                    </h1>
                    <p>
                      {user.role === "Admin"
                        ? "Manage your institution and monitor overall performance."
                        : "Monitor students, courses and academic performance."}
                    </p>
                  </div>

                  <span className="date-label">
                    Academic Session 2026–27
                  </span>
                </div>

                

                {dashboardLoading ? (
                  <p>Loading dashboard statistics...</p>
                ) : (
                  <>
                    <div className="stats-grid">
                      <div className="stat-card">
                        <div className="stat-icon purple">♙</div>
                        <p>Total Students</p>
                        <h2>{students.length}</h2>
                        <small>Registered students</small>
                      </div>

                      <div className="stat-card">
                        <div className="stat-icon blue">▤</div>
                        <p>Departments</p>
                        <h2>{departments.length}</h2>
                        <small>Academic departments</small>
                      </div>

                      <div className="stat-card">
                        <div className="stat-icon green">▣</div>
                        <p>Total Courses</p>
                        <h2>{totalCourses}</h2>
                        <small>Available courses</small>
                      </div>

                      <div className="stat-card">
                        <div className="stat-icon orange">◷</div>
                        <p>Total Enrollments</p>
                        <h2>{totalEnrollments}</h2>
                        <small>
                          {activeEnrollments} currently enrolled
                        </small>
                      </div>

                      <div className="stat-card">
                        <div className="stat-icon green">✓</div>
                        <p>Active Students</p>
                        <h2>{activeStudents}</h2>
                        <small>Currently active</small>
                      </div>

                      <div className="stat-card">
                        <div className="stat-icon orange">!</div>
                        <p>Inactive Students</p>
                        <h2>{inactiveStudents}</h2>
                        <small>Currently inactive</small>
                      </div>

                      <div className="stat-card">
                        <div className="stat-icon blue">◉</div>
                        <p>Attendance Rate</p>
                        <h2>{attendancePercentage}%</h2>
                        <small>
                          {presentAttendance} present records
                        </small>
                      </div>

                      <div className="stat-card">
                        <div className="stat-icon purple">▥</div>
                        <p>Attendance Records</p>
                        <h2>{totalAttendance}</h2>
                        <small>
                          {absentAttendance} absent ·{" "}
                          {lateAttendance} late
                        </small>
                      </div>
                    </div>

                    <div className="dashboard-bottom">
                      <div className="dashboard-panel">
                        <h2>Department-wise Students</h2>
                        <p>
                          Student distribution across departments.
                        </p>

                        {Object.entries(departmentDistribution)
                          .length === 0 ? (
                          <p>No department data available.</p>
                        ) : (
                          Object.entries(departmentDistribution).map(
                            ([name, count]) => (
                              <div
                                className="department-bar-item"
                                key={name}
                              >
                                <div className="department-bar-info">
                                  <strong>{name}</strong>
                                  <span>{count} students</span>
                                </div>

                                <div className="department-bar-track">
                                  <div
                                    className="department-bar-fill"
                                    style={{
                                      width: `${
                                        (count /
                                          maxDepartmentStudents) *
                                        100
                                      }%`,
                                    }}
                                  />
                                </div>
                              </div>
                            )
                          )
                        )}
                      </div>

                      <div className="dashboard-panel">
                        <h2>Attendance Overview</h2>
                        <p>
                          Current attendance record distribution.
                        </p>

                        <div className="attendance-overview">
                          <h1>{attendancePercentage}%</h1>
                          <span>Present attendance rate</span>
                        </div>

                        <div className="attendance-detail">
                          <span>Present</span>
                          <strong>{presentAttendance}</strong>
                        </div>

                        <div className="attendance-detail">
                          <span>Absent</span>
                          <strong>{absentAttendance}</strong>
                        </div>

                        <div className="attendance-detail">
                          <span>Late</span>
                          <strong>{lateAttendance}</strong>
                        </div>

                        <div className="attendance-detail">
                          <span>Total Records</span>
                          <strong>{totalAttendance}</strong>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </>
            )}
          </section>
        )}

        {/* MY COURSES PAGE */}

        {activePage === "my-courses" &&
          user.role === "Student" && (
            <section className="student-section" id="my-courses">
              <div className="student-heading">
                <div>
                  <h2>My Courses</h2>
                  <p>
                    View all your enrolled courses and academic details.
                  </p>
                </div>

                <button
                  className="add-button"
                  onClick={fetchMyCourses}
                  disabled={myCoursesLoading}
                >
                  {myCoursesLoading ? "Loading..." : "Refresh"}
                </button>
              </div>

              {myCoursesLoading ? (
                <p>Loading your courses...</p>
              ) : myCoursesError ? (
                <div className="dashboard-panel">
                  <p>{myCoursesError}</p>
                  <button
                    className="add-button"
                    onClick={fetchMyCourses}
                  >
                    Try Again
                  </button>
                </div>
              ) : myCourses.length === 0 ? (
                <div className="dashboard-panel">
                  <h2>No courses found</h2>
                  <p>
                    You are not enrolled in any courses yet.
                  </p>
                </div>
              ) : (
                <div className="stats-grid">
                  {myCourses.map((course) => (
                    <div
                      className="stat-card"
                      key={course.enrollmentId}
                    >
                      <div className="stat-icon blue">▣</div>
                      <p>{course.courseCode}</p>
                      <h3>{course.courseName}</h3>

                      <div className="attendance-detail">
                        <span>Semester</span>
                        <strong>{course.semester}</strong>
                      </div>

                      <div className="attendance-detail">
                        <span>Academic Year</span>
                        <strong>{course.academicYear}</strong>
                      </div>

                      <div className="attendance-detail">
                        <span>Enrollment Status</span>
                        <strong>{course.enrollmentStatus}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

        {/* MY ATTENDANCE PAGE */}

        {activePage === "my-attendance" &&
          user.role === "Student" && (
            <section
              className="student-section"
              id="my-attendance"
            >
              <div className="student-heading">
                <div>
                  <h2>My Attendance</h2>
                  <p>
                    Track your attendance records and overall
                    performance.
                  </p>
                </div>

                <button
                  className="add-button"
                  onClick={fetchMyAttendance}
                  disabled={myAttendanceLoading}
                >
                  {myAttendanceLoading ? "Loading..." : "Refresh"}
                </button>
              </div>

              {myAttendanceLoading ? (
                <div className="dashboard-panel">
                  <p>Loading your attendance records...</p>
                </div>
              ) : myAttendanceError ? (
                <div className="dashboard-panel">
                  <h2>Unable to load attendance</h2>
                  <p>{myAttendanceError}</p>

                  <button
                    className="add-button"
                    onClick={fetchMyAttendance}
                  >
                    Try Again
                  </button>
                </div>
              ) : (
                <>
                  <div className="stats-grid">
                    <div className="stat-card">
                      <div className="stat-icon blue">◉</div>
                      <p>Attendance Percentage</p>
                      <h2>
                        {myAttendanceSummary.attendancePercentage}%
                      </h2>
                      <small>Overall attendance rate</small>
                    </div>

                    <div className="stat-card">
                      <div className="stat-icon green">✓</div>
                      <p>Present</p>
                      <h2>{myAttendanceSummary.present}</h2>
                      <small>Days present</small>
                    </div>

                    <div className="stat-card">
                      <div className="stat-icon orange">!</div>
                      <p>Absent</p>
                      <h2>{myAttendanceSummary.absent}</h2>
                      <small>Days absent</small>
                    </div>

                    <div className="stat-card">
                      <div className="stat-icon purple">◷</div>
                      <p>Late</p>
                      <h2>{myAttendanceSummary.late}</h2>
                      <small>Late records</small>
                    </div>

                    <div className="stat-card">
                      <div className="stat-icon blue">▥</div>
                      <p>Total Records</p>
                      <h2>{myAttendanceSummary.total}</h2>
                      <small>Total attendance entries</small>
                    </div>
                  </div>

                  <div
                    className="dashboard-panel"
                    style={{ marginTop: "24px" }}
                  >
                    <h2>Attendance History</h2>
                    <p>
                      Your course-wise attendance records.
                    </p>

                    {myAttendance.length === 0 ? (
                      <p>No attendance records found yet.</p>
                    ) : (
                      <div className="table-wrapper">
                        <table>
                          <thead>
                            <tr>
                              <th>COURSE</th>
                              <th>COURSE CODE</th>
                              <th>DATE</th>
                              <th>STATUS</th>
                              <th>REMARKS</th>
                            </tr>
                          </thead>

                          <tbody>
                            {myAttendance.map((record) => (
                              <tr key={record.id}>
                                <td>
                                  <strong>{record.courseName}</strong>
                                </td>

                                <td>{record.courseCode}</td>

                                <td>
                                  {formatAttendanceDate(
                                    record.attendanceDate
                                  )}
                                </td>

                                <td>
                                  <span
                                    className={`status ${
                                      record.status?.toLowerCase() || ""
                                    }`}
                                  >
                                    {record.status}
                                  </span>
                                </td>

                                <td>{record.remarks || "—"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </>
              )}
            </section>
          )}

        {/* STUDENT MANAGEMENT PAGE */}

        {activePage === "students" &&
          user.role !== "Student" && (
            <section className="student-section" id="students">
              <div className="student-heading">
                <div>
                  <h2>Student Management</h2>
                  <p>
                    Manage and monitor student information.
                  </p>
                </div>

                <button
                  className="add-button"
                  onClick={openAddStudent}
                >
                  + Add Student
                </button>
              </div>

              <div className="search-box">
                <span>⌕</span>
                <input
                  type="text"
                  placeholder="Search by name, email or department..."
                  value={studentSearch}
                  onChange={(e) =>
                    setStudentSearch(e.target.value)
                  }
                />
              </div>

              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>STUDENT</th>
                      <th>DEPARTMENT</th>
                      <th>YEAR</th>
                      <th>STATUS</th>
                      <th>ACTIONS</th>
                    </tr>
                  </thead>

                  <tbody>
                    {studentLoading ? (
                      <tr>
                        <td colSpan="5" className="empty">
                          Loading students...
                        </td>
                      </tr>
                    ) : (
                      <>
                        {filteredStudents.map((student) => (
                          <tr key={student.id}>
                            <td>
                              <strong>{student.name}</strong>
                              <small className="email">
                                {student.email}
                              </small>
                            </td>

                            <td>{student.department}</td>
                            <td>{student.year}</td>

                            <td>
                              <span
                                className={`status ${student.status.toLowerCase()}`}
                              >
                                {student.status}
                              </span>
                            </td>

                            <td>
                              <div className="action-buttons">
                                <button
                                  className="edit-button"
                                  onClick={() =>
                                    openEditStudent(student)
                                  }
                                >
                                  Edit
                                </button>

                                <button
                                  className="delete-button"
                                  onClick={() =>
                                    deleteStudent(student.id)
                                  }
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}

                        {filteredStudents.length === 0 && (
                          <tr>
                            <td colSpan="5" className="empty">
                              No students found.
                            </td>
                          </tr>
                        )}
                      </>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

        {/* DEPARTMENT MANAGEMENT PAGE */}

        {activePage === "departments" &&
          user.role !== "Student" && (
            <section
              className="student-section"
              id="departments"
            >
              <div className="student-heading">
                <div>
                  <h2>Department Management</h2>
                  <p>
                    Manage your institution's academic departments.
                  </p>
                </div>

                <button
                  className="add-button"
                  onClick={openAddDepartment}
                >
                  + Add Department
                </button>
              </div>

              <div className="search-box">
                <span>⌕</span>
                <input
                  type="text"
                  placeholder="Search department name or code..."
                  value={departmentSearch}
                  onChange={(e) =>
                    setDepartmentSearch(e.target.value)
                  }
                />
              </div>

              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>DEPARTMENT NAME</th>
                      <th>DEPARTMENT CODE</th>
                      <th>ACTIONS</th>
                    </tr>
                  </thead>

                  <tbody>
                    {departmentLoading ? (
                      <tr>
                        <td colSpan="3" className="empty">
                          Loading departments...
                        </td>
                      </tr>
                    ) : (
                      <>
                        {filteredDepartments.map((department) => (
                          <tr key={department.id}>
                            <td>
                              <strong>{department.name}</strong>
                            </td>

                            <td>{department.code}</td>

                            <td>
                              <div className="action-buttons">
                                <button
                                  className="edit-button"
                                  onClick={() =>
                                    openEditDepartment(department)
                                  }
                                >
                                  Edit
                                </button>

                                <button
                                  className="delete-button"
                                  onClick={() =>
                                    deleteDepartment(department.id)
                                  }
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}

                        {filteredDepartments.length === 0 && (
                          <tr>
                            <td colSpan="3" className="empty">
                              No departments found.
                            </td>
                          </tr>
                        )}
                      </>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

        {/* COURSE MANAGEMENT PAGE */}

        {activePage === "courses" && user.role !== "Student" && (
            <CourseManagement
              departments={departments}
              showNotification={showNotification}
              refreshDashboard={fetchDashboardData}
            />
          )}

        {/* ENROLLMENT MANAGEMENT PAGE */}

        {activePage === "enrollments" && user.role !== "Student" && (
          <EnrollmentManagement
            showNotification={showNotification}
            refreshDashboard={fetchDashboardData}
          />
        )}

        {/* ATTENDANCE MANAGEMENT PAGE */}

        {activePage === "attendance" && user.role !== "Student" && (
          <AttendanceManagement
            showNotification={showNotification}
            user={user}
            refreshDashboard={fetchDashboardData}
          />
        )}


        
        {/* STUDENT SETTINGS PAGE */}

        {activePage === "settings" &&
          user.role === "Student" && (
            <section className="student-section" id="settings">
              <div className="student-heading">
                <div>
                  <h2>My Profile Settings</h2>
                  <p>
                    View and manage your personal account information.
                  </p>
                </div>

                {!isEditingProfile && studentProfile && (
                  <button
                    className="add-button"
                    onClick={openProfileEditor}
                  >
                    Edit Profile
                  </button>
                )}
              </div>

              {studentProfileLoading ? (
                <div className="dashboard-panel">
                  <p>Loading your profile...</p>
                </div>
              ) : !studentProfile ? (
                <div className="dashboard-panel">
                  <h2>Profile unavailable</h2>
                  <p>We could not load your profile information.</p>

                  <button
                    className="add-button"
                    onClick={fetchStudentProfile}
                  >
                    Try Again
                  </button>
                </div>
              ) : (
                <div className="dashboard-panel">
                  {isEditingProfile ? (
                    <>
                      <div className="modal-header">
                        <div>
                          <h2>Edit Personal Information</h2>
                          <p>
                            Update your name and registered email address.
                          </p>
                        </div>
                      </div>

                      <form onSubmit={handleProfileSubmit}>
                        <div className="form-group">
                          <label htmlFor="profileName">
                            Full Name
                          </label>

                          <input
                            id="profileName"
                            name="name"
                            type="text"
                            placeholder="Enter your full name"
                            value={profileForm.name}
                            onChange={handleProfileChange}
                            maxLength={100}
                            required
                          />
                        </div>

                        <div className="form-group">
                          <label htmlFor="profileEmail">
                            Email Address
                          </label>

                          <input
                            id="profileEmail"
                            name="email"
                            type="email"
                            placeholder="Enter your email address"
                            value={profileForm.email}
                            onChange={handleProfileChange}
                            required
                          />
                        </div>

                        {profileError && (
                          <div className="error-message">
                            {profileError}
                          </div>
                        )}

                        <div className="modal-actions">
                          <button
                            type="button"
                            className="cancel-button"
                            onClick={cancelProfileEdit}
                            disabled={profileSaving}
                          >
                            Cancel
                          </button>

                          <button
                            type="submit"
                            className="save-button"
                            disabled={profileSaving}
                          >
                            {profileSaving
                              ? "Saving..."
                              : "Save Changes"}
                          </button>
                        </div>
                      </form>
                    </>
                  ) : (
                    <>
                      <h2>Personal Information</h2>
                      <p>
                        Your registered student information.
                      </p>

                      {profileSuccess && (
                        <div className="success-message">
                          ✓ {profileSuccess}
                        </div>
                      )}

                      <div className="attendance-detail">
                        <span>Student ID</span>
                        <strong>{studentProfile.id}</strong>
                      </div>

                      <div className="attendance-detail">
                        <span>Full Name</span>
                        <strong>{studentProfile.name}</strong>
                      </div>

                      <div className="attendance-detail">
                        <span>Email Address</span>
                        <strong>{studentProfile.email}</strong>
                      </div>

                      <div className="attendance-detail">
                        <span>Department</span>
                        <strong>{studentProfile.department}</strong>
                      </div>

                      <div className="attendance-detail">
                        <span>Academic Year</span>
                        <strong>{studentProfile.year}</strong>
                      </div>

                      <div className="attendance-detail">
                        <span>Student Status</span>
                        <strong>{studentProfile.status}</strong>
                      </div>

                      <div className="attendance-detail">
                        <span>Account Role</span>
                        <strong>{user.role}</strong>
                      </div>

                      <div className="attendance-detail">
                        <span>Account Email</span>
                        <strong>{user.email || studentProfile.email}</strong>
                      </div>
                    </>
                  )}
                </div>
              )}


            {/* CHANGE PASSWORD SECTION */}

            <div className="dashboard-panel password-panel">
              <div className="modal-header">
                <div>
                  <h2>Change Password</h2>
                  <p>Keep your CampusFlow account secure.</p>
                </div>
              </div>

              <form onSubmit={handlePasswordSubmit}>

                <div className="form-group">
                  <label htmlFor="currentPassword">
                    Current Password
                  </label>

                  <input
                    id="currentPassword"
                    name="currentPassword"
                    type={showPasswords ? "text" : "password"}
                    placeholder="Enter current password"
                    value={passwordForm.currentPassword}
                    onChange={handlePasswordChange}
                    autoComplete="current-password"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="newPassword">
                    New Password
                  </label>

                  <input
                    id="newPassword"
                    name="newPassword"
                    type={showPasswords ? "text" : "password"}
                    placeholder="Enter new password"
                    value={passwordForm.newPassword}
                    onChange={handlePasswordChange}
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="confirmPassword">
                    Confirm New Password
                  </label>

                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showPasswords ? "text" : "password"}
                    placeholder="Confirm new password"
                    value={passwordForm.confirmPassword}
                    onChange={handlePasswordChange}
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                </div>

                <label className="password-toggle">
                  <input
                    type="checkbox"
                    checked={showPasswords}
                    onChange={(e) => setShowPasswords(e.target.checked)}
                  />
                  Show passwords
                </label>

                {passwordError && (
                  <div className="error-message">
                    {passwordError}
                  </div>
                )}

                {passwordSuccess && (
                  <div className="success-message">
                    ✓ {passwordSuccess}
                  </div>
                )}

                <div className="modal-actions">
                  <button
                    type="submit"
                    className="save-button"
                    disabled={passwordSaving}
                  >
                    {passwordSaving ? "Updating..." : "Update Password"}
                  </button>
                </div>

              </form>
            </div>


            </section>
          )}


        {/* STUDENT MODAL */}

        {showStudentModal && (
          <div
            className="modal-overlay"
            onClick={closeStudentModal}
          >
            <div
              className="student-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <div>
                  <h2>
                    {editingStudentId !== null
                      ? "Edit Student"
                      : "Add New Student"}
                  </h2>

                  <p>
                    {editingStudentId !== null
                      ? "Update student information."
                      : "Enter the details to register a new student."}
                  </p>
                </div>

                <button
                  className="close-button"
                  onClick={closeStudentModal}
                  type="button"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleStudentSubmit}>
                <div className="form-group">
                  <label htmlFor="studentName">
                    Student Name *
                  </label>

                  <input
                    id="studentName"
                    name="name"
                    type="text"
                    placeholder="Enter full name"
                    value={studentForm.name}
                    onChange={handleStudentChange}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="studentEmail">
                    Email Address *
                  </label>

                  <input
                    id="studentEmail"
                    name="email"
                    type="email"
                    placeholder="example@gmail.com"
                    value={studentForm.email}
                    onChange={handleStudentChange}
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="studentDepartment">
                      Department *
                    </label>

                    <select
                      id="studentDepartment"
                      name="departmentId"
                      value={studentForm.departmentId}
                      onChange={handleStudentChange}
                      required
                      disabled={
                        departmentLoading ||
                        departments.length === 0
                      }
                    >
                      <option value="">
                        {departmentLoading
                          ? "Loading departments..."
                          : departments.length === 0
                          ? "No departments available"
                          : "Select department"}
                      </option>

                      {departments.map((department) => (
                        <option
                          key={department.id}
                          value={String(department.id)}
                        >
                          {department.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="studentYear">
                      Academic Year *
                    </label>

                    <select
                      id="studentYear"
                      name="year"
                      value={studentForm.year}
                      onChange={handleStudentChange}
                    >
                      <option value="">Select year</option>
                      <option value="1st Year">1st Year</option>
                      <option value="2nd Year">2nd Year</option>
                      <option value="3rd Year">3rd Year</option>
                      <option value="4th Year">4th Year</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="studentStatus">
                    Student Status *
                  </label>

                  <select
                    id="studentStatus"
                    name="status"
                    value={studentForm.status}
                    onChange={handleStudentChange}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

                {studentError && (
                  <div className="error-message">
                    {studentError}
                  </div>
                )}

                <div className="modal-actions">
                  <button
                    type="button"
                    className="cancel-button"
                    onClick={closeStudentModal}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="save-button"
                  >
                    {editingStudentId !== null
                      ? "Update Student"
                      : "Save Student"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* DEPARTMENT MODAL */}

        {showDepartmentModal && (
          <div
            className="modal-overlay"
            onClick={closeDepartmentModal}
          >
            <div
              className="student-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <div>
                  <h2>
                    {editingDepartmentId !== null
                      ? "Edit Department"
                      : "Add New Department"}
                  </h2>

                  <p>
                    Enter the department name and unique department
                    code.
                  </p>
                </div>

                <button
                  className="close-button"
                  onClick={closeDepartmentModal}
                  type="button"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleDepartmentSubmit}>
                <div className="form-group">
                  <label htmlFor="departmentName">
                    Department Name *
                  </label>

                  <input
                    id="departmentName"
                    name="name"
                    type="text"
                    placeholder="e.g. Computer Science"
                    value={departmentForm.name}
                    onChange={handleDepartmentChange}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="departmentCode">
                    Department Code *
                  </label>

                  <input
                    id="departmentCode"
                    name="code"
                    type="text"
                    placeholder="e.g. CSE"
                    value={departmentForm.code}
                    onChange={handleDepartmentChange}
                  />
                </div>

                {departmentError && (
                  <div className="error-message">
                    {departmentError}
                  </div>
                )}

                <div className="modal-actions">
                  <button
                    type="button"
                    className="cancel-button"
                    onClick={closeDepartmentModal}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="save-button"
                  >
                    {editingDepartmentId !== null
                      ? "Update Department"
                      : "Save Department"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;