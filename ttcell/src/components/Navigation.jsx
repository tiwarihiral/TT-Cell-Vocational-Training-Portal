import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  AppBar, Toolbar, Box, Typography, Button, IconButton,
  Drawer, List, ListItem, ListItemButton, ListItemIcon, ListItemText,
  Divider, Badge, Chip, Tooltip, InputBase, Menu, MenuItem
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PeopleIcon from '@mui/icons-material/People';
import EventNoteIcon from '@mui/icons-material/EventNote';
import NotificationsIcon from '@mui/icons-material/Notifications';

import FolderIcon from '@mui/icons-material/Folder';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import CampaignIcon from '@mui/icons-material/Campaign';
import BarChartIcon from '@mui/icons-material/BarChart';
import AssessmentIcon from '@mui/icons-material/Assessment';
import ArchiveIcon from '@mui/icons-material/Archive';
import SettingsIcon from '@mui/icons-material/Settings';
import HomeIcon from '@mui/icons-material/Home';
import PersonIcon from '@mui/icons-material/Person';
import LogoutIcon from '@mui/icons-material/Logout';

import SearchIcon from '@mui/icons-material/Search';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import { useAuth } from '../context/AuthContext';
import { dashboardApi, announcementsApi, projectsApi, leavesApi } from '../api/portalApi';
import { safeLocalStorageGet } from '../utils/security';
import { SidebarProjects } from './SidebarProjects';

// ── Logo ──────────────────────────────────────────────────────
const Logo = ({ onClick, lightText = false }) => {
  const { user } = useAuth();
  const role = user?.role;
  let rolePortalName = 'Login Page';
  if (role) {
    if (role === 'admin') rolePortalName = 'Admin Portal';
    else if (role === 'mentor') rolePortalName = 'Mentor Portal';
    else if (role === 'activity_monitor') rolePortalName = 'Monitor Portal';
    else if (role === 'trainee') rolePortalName = 'Trainee Portal';
  }

  return (
    <Box onClick={onClick} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, cursor: 'pointer', userSelect: 'none' }}>
      <Box sx={{ width: 32, height: 32, background: lightText ? 'rgba(255,255,255,0.1)' : '#4B5D3A', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: lightText ? '1px solid rgba(255,255,255,0.2)' : '1px solid #7D7658' }}>
        <svg width="20" height="20" viewBox="0 0 28 28" fill="none">
          <path d="M6 22V12l8-4.5 8 4.5V22" stroke={lightText ? "#FFFFFF" : "#FAF8F3"} strokeWidth="2.2" fill="none" strokeLinejoin="round" />
          <rect x="11" y="16" width="6" height="6" fill={lightText ? "#FFFFFF" : "#FAF8F3"} />
          <path d="M4 22h20" stroke={lightText ? "#FFFFFF" : "#FAF8F3"} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </Box>
      <Box>
        <Typography sx={{ fontWeight: 700, fontSize: '1rem', color: lightText ? '#FFFFFF' : '#222222', lineHeight: 1.2, letterSpacing: '-0.3px' }}>
          TTC-VTP <span style={{ color: lightText ? 'rgba(255,255,255,0.7)' : '#7D7658', fontWeight: 600 }}>Portal</span>
        </Typography>
        <Typography sx={{ fontSize: '0.65rem', color: lightText ? 'rgba(255,255,255,0.5)' : '#444444', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
          {rolePortalName}
        </Typography>
      </Box>
      <Chip label="GOV" size="small" sx={{ background: lightText ? 'rgba(255,255,255,0.15)' : '#7D7658', color: lightText ? '#FFFFFF' : '#FAF8F3', fontSize: '0.6rem', fontWeight: 700, height: 18, ml: 1, borderRadius: '4px' }} />
    </Box>
  );
};

// ── Public Top Nav ─────────────────────────────────────────────
export const PublicNav = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const links = [
    { label: 'Home', path: '/' },
    { label: 'Vocational Training', path: '/training' },
    { label: 'Training Domains', path: '/domains' },
  ];

  return (
    <AppBar position="fixed" elevation={0} sx={{
      background: 'rgba(10, 15, 25, 0.95)',
      backdropFilter: 'blur(16px)',
      WebkitBackdropFilter: 'blur(16px)',
      borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
      zIndex: 1300
    }}>
      <Toolbar sx={{ gap: 0, px: { xs: 2, md: 4 }, minHeight: '72px !important' }}>
        <Logo onClick={() => navigate('/')} lightText={true} />
        <Box sx={{ display: { xs: 'none', md: 'flex' }, ml: 6, flex: 1, gap: 3 }}>
          {links.map(link => (
            <Button key={link.path} onClick={() => navigate(link.path)}
              sx={{
                color: location.pathname === link.path ? '#FFFFFF' : 'rgba(255,255,255,0.6)',
                fontWeight: location.pathname === link.path ? 700 : 500,
                fontSize: '0.875rem',
                letterSpacing: '0.5px',
                '&:hover': { color: '#FFFFFF', background: 'transparent' },
                position: 'relative',
                '&::after': location.pathname === link.path ? {
                  content: '""', position: 'absolute', bottom: 4, left: '50%', transform: 'translateX(-50%)',
                  width: '20px', height: '2px', background: '#FFFFFF', borderRadius: '2px'
                } : {}
              }}>{link.label}</Button>
          ))}
        </Box>
        <Box sx={{ ml: 'auto', display: 'flex', gap: 1.5 }}>
          {location.pathname !== '/login' && (
            <Button variant="contained" onClick={() => navigate('/login')}
              sx={{
                fontWeight: 600, letterSpacing: '0.5px',
                background: 'rgba(255, 255, 255, 0.1)',
                color: '#FFFFFF',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                backdropFilter: 'blur(8px)',
                '&:hover': { background: 'rgba(255, 255, 255, 0.2)' }
              }}>
              Sign In
            </Button>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  );
};

// ── Sidebar Nav Configuration ──────────────────────────────────
const adminNav = [
  { section: 'Overview' },
  { label: 'Dashboard', icon: <DashboardIcon fontSize="small" />, path: '/admin' },
  { section: 'Monitoring' },
  { label: 'Trainees', icon: <PeopleIcon fontSize="small" />, path: '/admin/trainees' },
  { label: 'Mentors', icon: <PeopleIcon fontSize="small" />, path: '/admin/mentors' },
  { label: 'Activity Monitors', icon: <PeopleIcon fontSize="small" />, path: '/admin/activity-monitors' },
  { label: 'Projects', icon: <FolderIcon fontSize="small" />, path: '/admin/projects' },
  { label: 'Attendance', icon: <CalendarTodayIcon fontSize="small" />, path: '/admin/attendance' },
  { label: 'Leave Requests', icon: <EventNoteIcon fontSize="small" />, path: '/admin/leaves' },
  { section: 'Communications' },
  { label: 'Alerts & Notices', icon: <CampaignIcon fontSize="small" />, path: '/admin/announcements' },
  { section: 'Intelligence' },
  { label: 'Analytics', icon: <BarChartIcon fontSize="small" />, path: '/admin/analytics' },
  { label: 'Reports', icon: <AssessmentIcon fontSize="small" />, path: '/admin/reports' },
  { label: 'System', icon: <SettingsIcon fontSize="small" />, path: '/admin/settings' },
];

const traineeNav = [
  { section: 'Command Centre' },
  { label: 'My Dashboard', icon: <HomeIcon fontSize="small" />, path: '/trainee' },
  { label: 'My Profile', icon: <PersonIcon fontSize="small" />, path: '/trainee/profile' },
  { section: 'Tracking' },
  { label: 'Assigned Projects', icon: <FolderIcon fontSize="small" />, path: '/trainee/projects' },
  { label: 'My Leaves', icon: <EventNoteIcon fontSize="small" />, path: '/trainee/leaves' },
  { section: 'Communications' },
  { label: 'Notices', icon: <CampaignIcon fontSize="small" />, path: '/trainee/announcements' },
];

const mentorNav = [
  { section: 'Command Centre' },
  { label: 'Dashboard', icon: <DashboardIcon fontSize="small" />, path: '/mentor' },
  { label: 'My Profile', icon: <PersonIcon fontSize="small" />, path: '/mentor/profile' },
  { section: 'Monitoring' },
  { label: 'Projects', icon: <FolderIcon fontSize="small" />, path: '/mentor/projects' },
  { label: 'Leave Requests', icon: <EventNoteIcon fontSize="small" />, path: '/mentor/leaves' },
];

const monitorNav = [
  { section: 'Overview' },
  { label: 'Dashboard', icon: <DashboardIcon fontSize="small" />, path: '/monitor' },
  { label: 'My Profile', icon: <PersonIcon fontSize="small" />, path: '/monitor/profile' },
  { section: 'Monitoring' },
  { label: 'Trainees', icon: <PeopleIcon fontSize="small" />, path: '/monitor/trainees' },
  { label: 'Mentors', icon: <PeopleIcon fontSize="small" />, path: '/monitor/mentors' },
  { label: 'Projects', icon: <FolderIcon fontSize="small" />, path: '/monitor/projects' },
  { label: 'Attendance', icon: <CalendarTodayIcon fontSize="small" />, path: '/monitor/attendance' },
  { label: 'Leave Requests', icon: <EventNoteIcon fontSize="small" />, path: '/monitor/leaves' },
  { section: 'Communications' },
  { label: 'Alerts & Notices', icon: <CampaignIcon fontSize="small" />, path: '/monitor/announcements' },
  { section: 'Intelligence' },
  { label: 'Analytics', icon: <BarChartIcon fontSize="small" />, path: '/monitor/analytics' },
];

const SidebarContent = ({ navItems, user, onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const isAdmin = user?.role === 'admin';

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#FAF8F3' }}>
      <Box sx={{ px: 3, py: 2, borderBottom: '1px solid #D6D0C4', display: 'flex', alignItems: 'center' }}>
        <Logo onClick={() => navigate(isAdmin ? '/admin' : user?.role === 'activity_monitor' ? '/monitor' : user?.role === 'mentor' ? '/mentor' : '/trainee')} />
      </Box>

      <Box sx={{ flex: 1, overflowY: 'auto', py: 2 }}>
        {navItems.map((item, i) => {
          if (item.section) {
            return (
              <Typography key={i} sx={{ px: 3, pt: 2, pb: 1, fontSize: '0.7rem', fontWeight: 700, letterSpacing: '1px', color: '#7D7658', textTransform: 'uppercase' }}>
                {item.section}
              </Typography>
            );
          }
          if (item.label === 'Projects' || item.label === 'Assigned Projects') {
            return (
              <SidebarProjects
                key={item.label}
                user={user}
                label={item.label}
                icon={item.icon}
              />
            );
          }
          const active = location.pathname === item.path;
          return (
            <List dense disablePadding key={item.path} sx={{ px: 1.5 }}>
              <ListItem disablePadding sx={{ mb: 0.5 }}>
                <ListItemButton selected={active} onClick={() => navigate(item.path)}
                  sx={{
                    borderRadius: '4px',
                    pl: item.subItem ? 5 : undefined,
                    '&.Mui-selected': { background: '#EAE6DB', color: '#4B5D3A', '& .MuiListItemIcon-root': { color: '#4B5D3A' } },
                    '&:hover': { background: active ? '#EAE6DB' : '#F4F2EC' }
                  }}>
                  {item.icon && <ListItemIcon sx={{ minWidth: 32, color: active ? '#4B5D3A' : '#444444' }}>{item.icon}</ListItemIcon>}
                  <ListItemText primary={item.label} primaryTypographyProps={{
                    fontSize: item.subItem ? '0.75rem' : '0.875rem',
                    fontWeight: active ? 700 : (item.subItem ? 500 : 600),
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }} />
                  {item.badge && (
                    <Chip label={item.badge} size="small" sx={{ background: '#9E3A36', color: '#FAF8F3', fontSize: '0.65rem', fontWeight: 700, height: 20, ml: 1, borderRadius: '4px' }} />
                  )}
                </ListItemButton>
              </ListItem>
            </List>
          );
        })}
      </Box>

      <Divider sx={{ borderColor: '#D6D0C4' }} />
      <Box sx={{ p: 2, background: '#F4F2EC' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
          <AccountCircleIcon sx={{ color: '#7D7658', fontSize: 32 }} />
          <Box>
            <Typography sx={{ fontSize: '0.875rem', fontWeight: 700, color: '#222222' }}>{user?.name || 'User'}</Typography>
            <Typography sx={{ fontSize: '0.75rem', color: '#444444' }}>
              {user?.role === 'admin' ? 'Administrator' : user?.role === 'activity_monitor' ? (user?.designation || 'Activity Monitor') : user?.role === 'mentor' ? 'Mentor' : 'Student'}
            </Typography>
          </Box>
        </Box>
        <Button fullWidth variant="outlined" size="small" startIcon={<LogoutIcon />} onClick={onLogout}
          sx={{ fontSize: '0.8125rem', borderColor: '#D6D0C4', color: '#444444', justifyContent: 'center' }}>
          Sign Out
        </Button>
      </Box>
    </Box>
  );
};

const formatNotificationTime = (createdAt) => {
  if (!createdAt) return '';
  const createdDate = new Date(createdAt);
  if (isNaN(createdDate.getTime())) return '';

  const now = new Date();
  const diffMs = now - createdDate;

  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);

  if (diffHours >= 24) {
    const day = String(createdDate.getDate()).padStart(2, '0');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[createdDate.getMonth()];
    const year = createdDate.getFullYear();
    const hours = String(createdDate.getHours()).padStart(2, '0');
    const minutes = String(createdDate.getMinutes()).padStart(2, '0');
    return `${day} ${month} ${year}, ${hours}:${minutes}`;
  }

  if (diffHours >= 1) {
    return `${diffHours} ${diffHours === 1 ? 'hr' : 'hrs'} ago`;
  }

  if (diffMinutes >= 1) {
    return `${diffMinutes} ${diffMinutes === 1 ? 'min' : 'mins'} ago`;
  }

  return 'Just now';
};

// ── Top Command Bar ────────────────────────────────────────────
export const PortalLayout = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isAdmin = user?.role === 'admin';
  const isMentor = user?.role === 'mentor';
  const [badgeStats, setBadgeStats] = useState({ trainees: 0, announcements: 0 });
  const [notifications, setNotifications] = useState([]);
  const [notificationsAnchor, setNotificationsAnchor] = useState(null);

  const fetchNotifications = async () => {
    try {
      const res = await leavesApi.getUnreadNotifications();
      setNotifications(res.data || []);
    } catch (err) {
      console.error("Failed to fetch notifications:", err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleNotificationsClick = (event) => {
    setNotificationsAnchor(event.currentTarget);
  };

  const handleNotificationsClose = () => {
    setNotificationsAnchor(null);
  };

  const handleMarkAllRead = async () => {
    try {
      await leavesApi.markAllNotificationsRead();
      setNotifications([]);
      handleNotificationsClose();
    } catch (err) {
      console.error("Failed to mark notifications read:", err);
    }
  };

  useEffect(() => {
    const fetchAnnouncementCount = async () => {
      try {
        const res = await announcementsApi.list();
        const list = res.data || [];
        const published = list.filter(a => !a.is_draft);
        const readIds = safeLocalStorageGet('read_announcements', []);
        const unreadCount = Array.isArray(readIds) ? published.filter(a => !readIds.includes(a.id)).length : published.length;
        setBadgeStats(prev => ({ ...prev, announcements: unreadCount }));
      } catch (err) {
        console.error('Failed to fetch announcement count:', err);
      }
    };

    fetchAnnouncementCount();

    const handler = () => {
      fetchAnnouncementCount();
    };

    const instantReadHandler = () => {
      setBadgeStats(prev => ({ ...prev, announcements: Math.max(0, prev.announcements - 1) }));
    };

    window.addEventListener('dashboardStatsUpdated', handler);
    window.addEventListener('announcementRead', instantReadHandler);
    return () => {
      window.removeEventListener('dashboardStatsUpdated', handler);
      window.removeEventListener('announcementRead', instantReadHandler);
    };
  }, [isAdmin, user?.trainee_id]);

  const isMonitor = user?.role === 'activity_monitor';
  let navItems = (isAdmin ? adminNav : isMonitor ? monitorNav : isMentor ? mentorNav : traineeNav).map(item => {
    if ((item.label === 'Alerts & Notices' || item.label === 'Notices') && badgeStats.announcements > 0) return { ...item, badge: badgeStats.announcements };
    return item;
  });

  const handleLogout = () => { logout(); navigate('/'); };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', background: '#F4F2EC' }}>

      {/* Desktop Sidebar */}
      <Drawer variant="permanent" sx={{ display: { xs: 'none', md: 'block' }, width: 260, flexShrink: 0, '& .MuiDrawer-paper': { width: 260, boxSizing: 'border-box' } }}>
        <SidebarContent navItems={navItems} user={user} onLogout={handleLogout} />
      </Drawer>

      {/* Mobile Sidebar */}
      <Drawer variant="temporary" open={mobileOpen} onClose={() => setMobileOpen(false)} sx={{ display: { md: 'none' }, '& .MuiDrawer-paper': { width: 260 } }}>
        <SidebarContent navItems={navItems} user={user} onLogout={handleLogout} />
      </Drawer>

      {/* Main Content Area */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>

        {/* Top Command Bar */}
        <AppBar position="sticky" elevation={0} sx={{ background: '#FAF8F3', borderBottom: '1px solid #D6D0C4', zIndex: 10 }}>
          <Toolbar sx={{ minHeight: '64px !important', px: { xs: 2, md: 4 }, gap: 2 }}>
            <IconButton color="inherit" sx={{ display: { md: 'none' }, color: '#444444' }} onClick={() => setMobileOpen(true)}>
              <MenuIcon />
            </IconButton>

            {/* Global Search */}
            <Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', background: '#F4F2EC', borderRadius: '4px', px: 2, py: 0.5, border: '1px solid #D6D0C4', flex: 1, maxWidth: 400 }}>
              <SearchIcon sx={{ color: '#7D7658', fontSize: 20, mr: 1 }} />
              <InputBase placeholder="Search trainees, projects, or ID..." sx={{ ml: 1, flex: 1, fontSize: '0.875rem', fontFamily: '"JetBrains Mono", monospace' }} />
              <Typography sx={{ fontSize: '0.7rem', color: '#888888', border: '1px solid #D6D0C4', borderRadius: '4px', px: 0.5 }}>Ctrl+K</Typography>
            </Box>

            <Box sx={{ flex: 1 }} />

            {/* Notifications Bell */}
            <Box>
              <IconButton color="inherit" onClick={handleNotificationsClick} sx={{ color: '#444444' }}>
                <Badge badgeContent={notifications.length} color="error">
                  <NotificationsIcon />
                </Badge>
              </IconButton>
              <Menu
                anchorEl={notificationsAnchor}
                open={Boolean(notificationsAnchor)}
                onClose={handleNotificationsClose}
                PaperProps={{
                  sx: {
                    maxHeight: 400,
                    width: 320,
                    mt: 1.5,
                    border: '1px solid #D6D0C4',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                    borderRadius: '8px',
                    '& .MuiList-root': { py: 0 }
                  }
                }}
              >
                <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #EAE6DB', background: '#FAF8F3' }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#222' }}>Notifications</Typography>
                  {notifications.length > 0 && (
                    <Button size="small" onClick={handleMarkAllRead} sx={{ textTransform: 'none', color: '#4B5D3A', fontWeight: 700, p: 0, minWidth: 0, '&:hover': { background: 'transparent' } }}>
                      Mark all as read
                    </Button>
                  )}
                </Box>
                {notifications.length === 0 ? (
                  <Box sx={{ py: 3, px: 2, textAlign: 'center' }}>
                    <Typography variant="body2" sx={{ color: '#777' }}>No new notifications</Typography>
                  </Box>
                ) : (
                  notifications.map((notif) => (
                    <MenuItem key={notif.id} sx={{ py: 1.5, px: 2, borderBottom: '1px solid #FAF8F3', whiteSpace: 'normal', flexDirection: 'column', alignItems: 'flex-start', '&:hover': { background: '#F4F2EC' } }}>
                      <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.8125rem', color: '#222' }}>{notif.title}</Typography>
                      <Typography variant="caption" sx={{ color: '#444', mt: 0.5, lineHeight: 1.3 }}>{notif.message}</Typography>
                      <Typography variant="caption" sx={{ color: '#888', fontSize: '0.65rem', mt: 0.75 }}>
                        {formatNotificationTime(notif.created_at)}
                      </Typography>
                    </MenuItem>
                  ))
                )}
              </Menu>
            </Box>




          </Toolbar>
        </AppBar>

        {/* Page Content */}
        <Box component="main" sx={{ flex: 1, p: { xs: 2, md: 4 }, overflowX: 'hidden' }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
};
