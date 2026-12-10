# 🪖 TTC-VTP: TT-CELL Vocational Training Management Portal

A premium, secure, and modern web application designed for the **509 Army Base Workshop** to manage, track, and streamline their **Vocational Summer Training and Internship Programs** for B.Tech, M.Tech, and Diploma engineering students.

---

## 📋 Table of Contents
1. [Overview](#-overview)
2. [System Workflows](#-system-workflows)
3. [Role-Based Feature Matrix](#-role-based-feature-matrix)
4. [Technology Stack](#-technology-stack)
5. [Security & Protection Architecture](#-security--protection-architecture)
6. [Codebase Directory Structure](#-codebase-directory-structure)
7. [Getting Started & Local Development](#-getting-started--local-development)
8. [API Integrations](#-api-integrations)

---

## 🔍 Overview

The **TTC-VTP Portal** acts as the central command centre for the 509 Army Base Workshop's training office. It replaces manual spreadsheets and paper records with a unified, role-based platform that tracks student registration, domain-based project allocation, attendance logs, leave management, milestone evaluation, and performance analytics.

---

## 🔄 System Workflows

The portal manages three main business processes:

### A. Trainee Onboarding & Project Assignment
```mermaid
graph TD
    Admin[Admin / Training Office] -->|1. Configure Batch & Domains| Batches[(Batches & Domains)]
    Admin -->|2. Register Users| Users[(Trainees, Mentors, Monitors)]
    Admin -->|3. Create Project Worksheet| Projects[(Projects Workspace)]
    Admin -->|4. Allocate Trainees & Mentors| Allocation{Assign Group}
    Allocation -->|5. Access Workspaces| Workspace[Trainee / Mentor Portal]
```

### B. Milestone Submission & Grading Loop
```mermaid
sequenceDiagram
    autonumber
    Trainee->>Portal: Upload Milestone link/attachment
    Portal->>Mentor: Send dashboard notification
    Mentor->>Portal: Review, remark, and score (0-100)
    Portal->>Trainee: Update standings, score, & progress bar
    Portal->>Admin: Update Analytics & Operational logs
```

### C. Leave Request & Audit Trail
```mermaid
graph LR
    Student[Trainee] -->|1. Submit Leave Request & attachment| Leaves[Leave Database]
    Leaves -->|2. Status: Pending| Review[Admin / Mentor Notification]
    Review -->|3. Evaluate remarks & proof| Decision{Review Action}
    Decision -->|Approve| Approved[Status: Approved & Attendance Auto-Adjusted]
    Decision -->|Reject| Rejected[Status: Rejected]
```

---

## 👥 Role-Based Feature Matrix

The application supports four distinct user roles, each with a tailored workspace and dashboard:

### 1. 🔑 Administrator (Training Office)
*   **Student & Staff CRUD**: Register, update, and manage Trainees, Mentors, and Activity Monitors.
*   **Batch & Domain Allocation**: Dynamically configure internship batches (dates, years, active/completed status) and research domains (e.g., Software, Hardware, Radar, Cyber Security).
*   **Attendance Command**: Log, review, and bulk-mark daily session attendance for trainees.
*   **Leave Evaluation**: Review, approve, reject, or comment on leave applications submitted by students with attached proofs.
*   **Announcements Board**: Draft and publish notice broadcasts targeting specific branches, batches, or individual roll numbers.
*   **Reporting & Intelligence**: Generate PDF/Excel summary reports, monitor domain distribution charts, and review real-time operational logs.

### 2. 🧑‍🏫 Mentor
*   **Project Oversight**: View and manage assigned project worksheets and groups.
*   **Milestone Verification**: Track student milestone submissions, approve/reject them, and assign performance scores (out of 100).
*   **Student Tracking**: Review profiles, attendance sheets, and academic standings of trainees under their mentorship.
*   **Leave Management**: Submit personal leave requests and view notification feeds.

### 3. 🎓 Trainee (Student)
*   **Personal Dashboard**: View daily attendance statistics, active project overview, remaining weeks, and upcoming notice alerts.
*   **Project Workspace**: Submit progress updates, upload links/files for milestone evaluations, and view scoring standings relative to project standards.
*   **Leaves Panel**: Apply for Casual/Medical leaves, upload medical certificates or formal documentation, and edit or cancel pending applications.
*   **Attendance Tracking**: Monitor monthly attendance logs via a visual calendar/bar chart to ensure they stay above the mandatory threshold (typically 75%).

### 4. 🕵️‍♂️ Activity Monitor
*   **Read-Only Workspace**: A specialized oversight role to monitor active training statistics, trainee lists, mentor allocations, attendance logs, and system analytics without modification rights.

---

## 🛠 Technology Stack

*   **Build Tool & Bundler**: Vite (Fast, hot-module-replacement enabled dev environment)
*   **Frontend Core**: React 19 (Functional components, hooks, lazy loading, and suspense integration)
*   **Navigation & Routing**: React Router Dom v7 (Protected and role-based route guard pipelines)
*   **UI Framework & Styling**: 
    *   **Material UI (MUI v5)**: Used for responsive forms, modals, tables, and sidebar controls.
    *   **Tailwind CSS v3**: Powering layout alignments, margins, padding, and bespoke micro-interactions.
    *   *Note: Preflight is disabled in Tailwind config to prevent stylesheet conflicts with MUI.*
*   **Data Visualization**: Recharts (Pie charts for domain distribution, bar charts for monthly attendance logs)
*   **Animation**: Framer Motion (Smooth entrance transitions for dashboard cards and page views)

---

## 🛡 Security & Protection Architecture

Security is central to TTC-VTP. The system implements a robust security helper layer (`src/utils/security.js`) and middleware interceptors to safeguard military and trainee records:

1.  **JWT Token Rotation & Memory Storage**: 
    *   Access tokens are stored strictly **in-memory** (using Axios defaults configuration) rather than `localStorage` to mitigate Cross-Site Scripting (XSS) risks.
    *   Refresh tokens are handled via **secure HttpOnly cookies** with automatic rotation. An Axios response interceptor intercepts 401 errors, rotates expired tokens seamlessly, and replays failed queries.
2.  **Input & URL Sanitization**:
    *   User input is treated as untrusted. Output encoding is preferred, and a `sanitizeText` helper strips HTML tags from user-entered strings.
    *   `isSafeUrl` guards block protocol injection schemes (e.g., `javascript:`, `data:text/html`).
3.  **Strict File Upload Validation**:
    *   Uploaded files (such as medical certificates) are strictly checked for size limits and allowed MIME types (e.g., PDF, PNG, JPEG, CSV).
4.  **Format Constraints**:
    *   Centralized constants control character lengths for emails (254), passwords (128), and phone numbers (10 digits).
5.  **XSS Hardening Headers**:
    *   CSP meta rules block frame ancestors, disable MIME sniffing, and limit connection origins to trusted ports.

---

## 📂 Codebase Directory Structure

```text
ttcell/
├── public/                 # Static assets, logos, background frames
├── src/
│   ├── api/                # API communication layers
│   │   ├── axiosInstance.js# Axios instance with 401 token refresh interceptors
│   │   ├── authApi.js      # Login, logout, OTP validation, password changes
│   │   └── portalApi.js# CRUD APIs for Trainees, Mentors, Projects, Leaves, Settings
│   ├── components/         # Reusable dashboard wrappers and controls
│   │   ├── ui/             # Core visual elements (Cards, Avatars)
│   │   ├── Navigation.jsx  # Protected sidebar layouts, top navs, and role configurations
│   │   ├── UIComponents.jsx# Metric cards, status badges, empty/error indicators
│   │   └── ErrorBoundary.jsx# Global react error catching
│   ├── context/            # Shared React contexts
│   │   ├── AuthContext.jsx # Login session hooks and credential state
│   │   └── ProjectSidebarContext.jsx# Toggle switches for project layouts
│   ├── pages/              # Role-specific workspaces
│   │   ├── admin/          # Admin pages (Trainees, Batches, Settings, Projects)
│   │   ├── auth/           # Login, Forgot/Reset Password, OTP portals
│   │   ├── mentor/         # Mentor dashboard, scorecards, milestones
│   │   ├── monitor/        # Activity monitor profile and views
│   │   ├── public/         # Welcome Page & Vocational Training details
│   │   └── trainee/        # Trainee dashboard, leave requests, standings
│   ├── theme/              # MUI color/typography specifications
│   ├── utils/              # Security sanitizers and format validators
│   ├── App.jsx             # React routing and Suspense configuration
│   └── index.jsx           # ReactDOM entrypoint
├── tailwind.config.js      # Extended military palette definitions (green, gold)
├── vite.config.js          # Port 3000 hosting and target proxy settings
└── package.json            # Node dependency catalog
```

---

## 🚀 Getting Started & Local Development

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed (v18+ recommended) along with the package manager of your choice (`npm`, `yarn`, or `pnpm`).

### Installation
Clone the repository and install the dependencies:
```bash
# Navigate to the workspace
cd ttcell

# Install node dependencies
npm install
```

### Running Locally (Development Mode)
Start the Vite development server:
```bash
npm run dev
# OR
npm start
```
The application will launch on `http://localhost:3000` and automatically proxy backend API requests to `http://localhost:8000` (configurable in `vite.config.js`).

### Building for Production
Create an optimized production bundle:
```bash
npm run build
```
The output files will be built in the `dist` directory, ready to be hosted by a production web server.

### Running Unit Tests
Execute the JEST test suite to verify code changes:
```bash
npm test
```

---

## 🔌 API Integrations

The portal calls backend services via standard endpoints structured under `/api/v1/`:
*   **Auth**: `/auth/login/`, `/auth/logout/`, `/auth/refresh/`, `/auth/change-password/`, `/auth/forgot-password/`
*   **Trainees**: `/trainees/` (CRUD)
*   **Mentors**: `/mentors/` (CRUD)
*   **Projects**: `/projects/` (CRUD, assignment, leader promotion, milestone creations, and score validations)
*   **Leaves**: `/leaves/` (applications, reviews, cancellations, notifications)
*   **Settings & Batches**: `/dashboard/settings/`, `/batches/`
