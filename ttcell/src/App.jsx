import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, CssBaseline, Box, CircularProgress } from '@mui/material';
import '@fontsource/source-sans-3/400.css';
import '@fontsource/source-sans-3/600.css';
import '@fontsource/source-sans-3/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/600.css';
import theme from './theme/theme';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProjectSidebarProvider } from './context/ProjectSidebarContext';
import ErrorBoundary from './components/ErrorBoundary';
// Public pages
import { PublicNav } from './components/Navigation';
import HomePage from './pages/public/HomePage';
// Auth pages
import { LoginPage, ForgotPasswordPage, ResetPasswordPage } from './pages/auth/AuthPages';
// Portal layout
import { PortalLayout } from './components/Navigation';

// Admin pages
import AdminDashboard from './pages/admin/AdminDashboard';
const TraineesPage = React.lazy(() => import('./pages/admin/TraineesPage').then(m => ({ default: m.TraineesPage })));
const ProjectsPage = React.lazy(() => import('./pages/admin/ProjectsPage').then(m => ({ default: m.ProjectsPage })));
const AttendancePage = React.lazy(() => import('./pages/admin/AttendancePage').then(m => ({ default: m.AttendancePage })));
const AnnouncementsPage = React.lazy(() => import('./pages/admin/AnnouncementsPage').then(m => ({ default: m.AnnouncementsPage })));

const AnalyticsPage = React.lazy(() => import('./pages/admin/AnalyticsPage').then(m => ({ default: m.AnalyticsPage })));
const ReportsPage = React.lazy(() => import('./pages/admin/ReportsPage').then(m => ({ default: m.ReportsPage })));
const RepositoryPage = React.lazy(() => import('./pages/admin/RepositoryPage').then(m => ({ default: m.RepositoryPage })));
const SettingsPage = React.lazy(() => import('./pages/admin/SettingsPage').then(m => ({ default: m.SettingsPage })));

import ProjectDetailPage from './pages/admin/ProjectDetailPage';
import MentorsPage from './pages/admin/MentorsPage';
import ActivityMonitorsPage from './pages/admin/ActivityMonitorsPage';

// Mentor pages
import MentorDashboard from './pages/mentor/MentorDashboard';
import MentorProjectsPage from './pages/mentor/MentorProjectsPage';
import MentorProjectDetailPage from './pages/mentor/MentorProjectDetailPage';
import MentorProfilePage from './pages/mentor/MentorProfilePage';

// Activity Monitor pages
const MonitorProfilePage = React.lazy(() => import('./pages/monitor/MonitorProfilePage'));

// Global modal
import MustChangePasswordModal from './components/MustChangePasswordModal';

// Trainee pages
const TraineeDashboard = React.lazy(() => import('./pages/trainee/TraineeDashboard').then(m => ({ default: m.TraineeDashboard })));
const TraineeProfile = React.lazy(() => import('./pages/trainee/TraineeProfile').then(m => ({ default: m.TraineeProfile })));
const TraineeAttendance = React.lazy(() => import('./pages/trainee/TraineeAttendance').then(m => ({ default: m.TraineeAttendance })));
const TraineeProjects = React.lazy(() => import('./pages/trainee/TraineeProjects').then(m => ({ default: m.TraineeProjects })));
const TraineeAnnouncements = React.lazy(() => import('./pages/trainee/TraineeAnnouncements').then(m => ({ default: m.TraineeAnnouncements })));

import ProjectDetailTraineePage from './pages/trainee/ProjectDetailTraineePage';
import TraineeLeaves from './pages/trainee/TraineeLeaves';
import AdminLeaves from './pages/admin/AdminLeaves';
import MentorLeaves from './pages/mentor/MentorLeaves';



function RequireRole({ role, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to="/" replace />;
  return children;
}

function PublicLayout({ children }) {
  return (
    <>
      <PublicNav />
      {/* Spacer to push content below the fixed PublicNav (72px height) */}
      <Box sx={{ pt: '72px' }}>
        {children}
      </Box>
    </>
  );
}

function AdminRoutes() {
  return (
    <RequireRole role="admin">
      <PortalLayout>
        <Routes>
          <Route index element={<AdminDashboard />} />
          <Route path="trainees" element={<TraineesPage />} />
          <Route path="mentors" element={<MentorsPage />} />
          <Route path="activity-monitors" element={<ActivityMonitorsPage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="projects/:projectId" element={<ProjectDetailPage />} />
          <Route path="attendance" element={<AttendancePage />} />
          <Route path="leaves" element={<AdminLeaves />} />
          <Route path="announcements" element={<AnnouncementsPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="repository" element={<RepositoryPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Routes>
      </PortalLayout>
    </RequireRole>
  );
}

function MentorRoutes() {
  return (
    <RequireRole role="mentor">
      <PortalLayout>
        <Routes>
          <Route index element={<MentorDashboard />} />
          <Route path="profile" element={<MentorProfilePage />} />
          <Route path="projects" element={<MentorProjectsPage />} />
          <Route path="projects/:projectId" element={<MentorProjectDetailPage />} />
          <Route path="leaves" element={<MentorLeaves />} />
        </Routes>
      </PortalLayout>
    </RequireRole>
  );
}

function TraineeRoutes() {
  return (
    <RequireRole role="trainee">
      <PortalLayout>
        <Routes>
          <Route index element={<TraineeDashboard />} />
          <Route path="profile" element={<TraineeProfile />} />
          <Route path="attendance" element={<TraineeAttendance />} />
          <Route path="leaves" element={<TraineeLeaves />} />
          <Route path="projects" element={<TraineeProjects />} />
          <Route path="projects/:projectId" element={<ProjectDetailTraineePage />} />
          <Route path="announcements" element={<TraineeAnnouncements />} />
        </Routes>
      </PortalLayout>
    </RequireRole>
  );
}

function MonitorRoutes() {
  return (
    <RequireRole role="activity_monitor">
      <PortalLayout>
        <Routes>
          <Route index element={<AdminDashboard />} />
          <Route path="profile" element={<MonitorProfilePage />} />
          <Route path="trainees" element={<TraineesPage />} />
          <Route path="mentors" element={<MentorsPage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="projects/:projectId" element={<ProjectDetailPage />} />
          <Route path="attendance" element={<AttendancePage />} />
          <Route path="leaves" element={<AdminLeaves />} />
          <Route path="announcements" element={<AnnouncementsPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
        </Routes>
      </PortalLayout>
    </RequireRole>
  );
}

function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={user ? <Navigate to={user.role === 'admin' ? '/admin' : user.role === 'mentor' ? '/mentor' : user.role === 'trainee' ? '/trainee' : user.role === 'activity_monitor' ? '/monitor' : '/'} replace /> : <PublicLayout><LoginPage /></PublicLayout>} />
      <Route path="/forgot-password" element={<PublicLayout><ForgotPasswordPage /></PublicLayout>} />
      <Route path="/reset-password" element={<PublicLayout><ResetPasswordPage /></PublicLayout>} />
      <Route path="/admin/*" element={<AdminRoutes />} />
      <Route path="/mentor/*" element={<MentorRoutes />} />
      <Route path="/trainee/*" element={<TraineeRoutes />} />
      <Route path="/monitor/*" element={<MonitorRoutes />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

const PageLoader = () => (
  <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
    <CircularProgress sx={{ color: '#4B5D3A' }} />
  </Box>
);

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <ProjectSidebarProvider>
          <BrowserRouter>
            <MustChangePasswordModal />
            <ErrorBoundary>
              <React.Suspense fallback={<PageLoader />}>
                <AppRoutes />
              </React.Suspense>
            </ErrorBoundary>
          </BrowserRouter>
        </ProjectSidebarProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
