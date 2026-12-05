# CampusFlow — Student Management System

CampusFlow is a full-stack Student Management System designed to simplify academic administration through a centralized web application.

Built using React, Node.js, Express.js, and MySQL, the application provides role-based access for administrators, faculty members, and students.

## Application Screenshots

### 1. Admin Dashboard
![CampusFlow Admin Dashboard](screenshots/Dashboard.png)

### 2. Student Management
![CampusFlow Student Management](screenshots/Student.png)

### 3. Course Management
![CampusFlow Course Management](screenshots/Courses.png)

### 4. Attendance Management
![CampusFlow Attendance Management](screenshots/Attendance.png)

## Features

### Dashboard
- Overview of student, course, enrollment, and attendance statistics
- Dashboard charts and summary information
- Automatic dashboard updates after relevant operations

### Student Management
- Add, view, update, and manage student records
- Student information and profile management
- Form validation

### Department Management
- Create and manage academic departments
- Department information management

### Course Management
- Create and manage courses
- Associate courses with departments
- Course validation and management

### Enrollment Management
- Manage student course enrollments
- Prevent duplicate enrollments
- View enrollment information

### Attendance Management
- Record and manage attendance
- Track attendance by course and date
- Attendance validation

### Authentication and Authorization
- JWT-based authentication
- Role-based access control
- Admin, Faculty, and Student access levels
- Protected application routes

### Student Features
- View personal profile
- Edit profile information
- Change password
- View enrolled courses
- View attendance records

## Technology Stack

| Area | Technology |
|---|---|
| Frontend | React |
| Build Tool | Vite |
| Backend | Node.js |
| API | Express.js |
| Database | MySQL |
| Authentication | JSON Web Token (JWT) |
| Database Driver | MySQL2 |
| API Communication | Fetch API |
| Version Control | Git and GitHub |

## Project Structure

```text
CampusFlow/
│
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── routes/
│   │   ├── attendanceRoutes.js
│   │   ├── authRoutes.js
│   │   ├── courseRoutes.js
│   │   ├── departmentRoutes.js
│   │   ├── enrollmentRoutes.js
│   │   └── studentRoutes.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

Install the following before running the application:

- Node.js and npm
- MySQL Server
- Git

### 1. Clone the repository

```bash
git clone https://github.com/abhijitmahato1/CampusFlow.git
```

```bash
cd CampusFlow
```

### 2. Set up the backend

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder using `.env.example` as a reference.

Configure your local MySQL credentials and JWT secret in that file.

The required MySQL database and tables must be created before starting the backend.

Start the backend:

```bash
npm run dev
```

The backend runs on:

```text
http://localhost:5000
```

API health check:

```text
http://localhost:5000/api/health
```

### 3. Set up the frontend

Open a second terminal:

```bash
cd frontend
npm install
```

Create a `.env` file using `.env.example` as a reference.

Configure:

```env
VITE_API_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

Open the local Vite URL displayed in your terminal, usually:

```text
http://localhost:5173
```

## User Roles

| Role | Access |
|---|---|
| Admin | Full administrative access |
| Faculty | Restricted academic and management access |
| Student | Personal profile, courses, and attendance |

## Security

- Environment files containing credentials are excluded from Git.
- JWT-based authentication protects authorized routes.
- Role-based middleware restricts access to protected operations.
- Database credentials and secret keys must be configured locally.

## Project Status

**Development completed for the current feature set.**

The application has been tested for CRUD operations, form validation, role-based permissions, dashboard updates, and responsive layouts.

## Future Improvements

- Add automated testing
- Improve reporting and analytics
- Add downloadable student reports
- Improve deployment and production configuration

## Author

**Abhijit Mahato**

- GitHub: [abhijitmahato1](https://github.com/abhijitmahato1)
- Project: [CampusFlow](https://github.com/abhijitmahato1/CampusFlow)

---

*CampusFlow — Simplifying Academic Management.*
