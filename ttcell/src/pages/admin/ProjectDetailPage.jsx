import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Grid, Card, CardContent, Typography, Button,
  Table, TableHead, TableBody, TableRow, TableCell,
  TableContainer, LinearProgress, Chip, CircularProgress,
  Snackbar, Alert, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, IconButton, Select, MenuItem,
  FormControl, InputLabel, Tooltip
} from '@mui/material';
import { Card as TailwindCard } from '../../components/ui';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import LaptopMacIcon from '@mui/icons-material/Laptop';
import PhoneAndroidIcon from '@mui/icons-material/PhoneAndroid';
import StarIcon from '@mui/icons-material/Star';
import StarBorderIcon from '@mui/icons-material/StarBorder';
import DeleteIcon from '@mui/icons-material/Delete';

import {
  Breadcrumb, PageHeader, StatusChip, EmptyState
} from '../../components/UIComponents';
import { useAuth } from '../../context/AuthContext';
import { projectsApi, traineesApi, mentorsApi } from '../../api/portalApi';
import { isValidId, sanitizeErrorMessage, validateLength, validateEnum, INPUT_LIMITS } from '../../utils/security';

export default function ProjectDetailPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isReadOnly = user?.role === 'activity_monitor';

  // Core states
  const [project, setProject] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  // Dialog open states
  const [isMilestonesOpen, setIsMilestonesOpen] = useState(false);
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [isAssignMentorOpen, setIsAssignMentorOpen] = useState(false);

  // Assign dialog state
  const [allTrainees, setAllTrainees] = useState([]);
  const [selectedTrainees, setSelectedTrainees] = useState([]); // staging list
  const [assignSearch, setAssignSearch] = useState('');

  // Mentor assign state
  const [allMentors, setAllMentors] = useState([]);
  const [mentorSearch, setMentorSearch] = useState('');

  // Milestone form state
  const [newMilestone, setNewMilestone] = useState({ title: '', description: '', due_date: '', status: 'pending', progress: 0 });
  const [showMilestoneForm, setShowMilestoneForm] = useState(false);

  // Message state
  const [messageText, setMessageText] = useState('');
  const chatContainerRef = useRef(null);

  // Toast
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' });

  // Data fetching
  const fetchProject = async () => {
    const res = await projectsApi.get(projectId);
    setProject(res.data);
  };

  const fetchAssignments = async () => {
    const res = await projectsApi.listAssignments(projectId);
    setAssignments(res.data || []);
  };

  const fetchMilestones = async () => {
    const res = await projectsApi.listMilestones(projectId);
    setMilestones(res.data || []);
  };

  const fetchMessages = async () => {
    const res = await projectsApi.listMessages(projectId);
    setMessages(res.data || []);
  };

  const loadAll = async () => {
    try {
      await Promise.all([fetchProject(), fetchAssignments(), fetchMilestones(), fetchMessages()]);
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: 'Failed to load project details.', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // XSS Hardening: Validate URL parameter before using in API calls
    if (!isValidId(projectId)) {
      setToast({ open: true, message: 'Invalid project identifier.', severity: 'error' });
      setLoading(false);
      return;
    }
    setLoading(true);
    loadAll();
  }, [projectId]);

  // Message scroll & polling
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    const interval = setInterval(() => {
      fetchMessages().catch(console.error);
    }, 15000); // Poll every 15s
    return () => clearInterval(interval);
  }, []);

  // Recalculate derived statistics
  const laptopsAllowed = assignments.filter(a => a.laptop_permission === 'allowed').length;
  const phonesAllowed = assignments.filter(a => a.mobile_permission === 'allowed').length;
  const totalAssigned = assignments.length;
  const completedMilestones = milestones.filter(m => m.status === 'completed').length;
  const totalMilestones = milestones.length;

  // Toggle project archive
  const handleToggleArchive = async () => {
    if (!project) return;
    try {
      if (project.is_archived) {
        await projectsApi.unarchive(project.id);
        setToast({ open: true, message: 'Project unarchived successfully.', severity: 'success' });
      } else {
        await projectsApi.archive(project.id);
        setToast({ open: true, message: 'Project archived successfully.', severity: 'success' });
      }
      await fetchProject();
      window.dispatchEvent(new Event('projectsUpdated'));
    } catch (err) {
      setToast({ open: true, message: 'Failed to toggle archive status.', severity: 'error' });
    }
  };

  // Toggling permission status
  const handlePermissionChange = async (traineeId, deviceType, value) => {
    try {
      const payload = {};
      if (deviceType === 'Laptop') {
        payload.laptop_permission = value === 'allowed' ? 'allowed' : 'not_allowed';
      } else {
        payload.mobile_permission = value === 'allowed' ? 'allowed' : 'not_allowed';
      }

      await projectsApi.updatePermissions(projectId, traineeId, payload);
      setToast({ open: true, message: 'Permissions updated successfully.', severity: 'success' });
      await fetchAssignments();
    } catch (err) {
      setToast({ open: true, message: 'Failed to update permissions.', severity: 'error' });
    }
  };

  // Toggle Leader Status
  const handleLeaderToggle = async (traineeId, currentIsLeader) => {
    try {
      await projectsApi.setLeader(projectId, traineeId, !currentIsLeader);
      setToast({ open: true, message: 'Project leader status updated.', severity: 'success' });
      await fetchAssignments();
    } catch (err) {
      setToast({ open: true, message: 'Failed to update leader status.', severity: 'error' });
    }
  };

  // Remove student from project
  const handleRemoveAssignment = async (traineeId, name) => {
    if (window.confirm(`Are you sure you want to remove ${name} from this project?`)) {
      try {
        await projectsApi.removeAssignment(projectId, traineeId);
        setToast({ open: true, message: 'Trainee removed from project.', severity: 'success' });
        await fetchAssignments();
      } catch (err) {
        setToast({ open: true, message: 'Failed to remove trainee.', severity: 'error' });
      }
    }
  };

  // Open Assign Trainees Modal & Load Options
  const handleOpenAssign = async () => {
    try {
      const res = await traineesApi.list({ is_active: true });
      const list = res.data.results || res.data || [];
      // Filter out already assigned trainees
      const assignedIds = assignments.map(a => a.trainee.id);
      const unassigned = list.filter(t => !assignedIds.includes(t.id));
      setAllTrainees(unassigned);
      setSelectedTrainees([]);
      setAssignSearch('');
      setIsAssignOpen(true);
    } catch (err) {
      setToast({ open: true, message: 'Failed to load trainees.', severity: 'error' });
    }
  };

  // Submit assignments
  const handleAssignSubmit = async () => {
    if (selectedTrainees.length === 0) {
      setToast({ open: true, message: 'Please select at least one trainee.', severity: 'warning' });
      return;
    }
    try {
      const ids = selectedTrainees.map(t => t.id);
      await projectsApi.assignMultiple(projectId, ids);
      setToast({ open: true, message: 'Trainees assigned successfully.', severity: 'success' });
      setIsAssignOpen(false);
      await fetchAssignments();
    } catch (err) {
      setToast({ open: true, message: 'Failed to assign trainees.', severity: 'error' });
    }
  };

  // Open Assign Mentor Dialog
  const handleOpenAssignMentor = async () => {
    try {
      const res = await mentorsApi.list();
      setAllMentors(res.data || []);
      setMentorSearch('');
      setIsAssignMentorOpen(true);
    } catch (err) {
      setToast({ open: true, message: 'Failed to load mentors.', severity: 'error' });
    }
  };

  // Submit Mentor Assignment
  const handleAssignMentor = async (mentorId) => {
    try {
      await projectsApi.assignMentor(projectId, mentorId);
      setToast({ open: true, message: 'Mentor assigned successfully.', severity: 'success' });
      setIsAssignMentorOpen(false);
      await fetchProject();
    } catch (err) {
      setToast({ open: true, message: 'Failed to assign mentor.', severity: 'error' });
    }
  };

  // Add Milestone
  const handleCreateMilestoneSubmit = async () => {
    const { title, description } = newMilestone;
    if (!title.trim()) {
      setToast({ open: true, message: 'Milestone title is required.', severity: 'warning' });
      return;
    }
    if (!validateLength(title.trim(), 1, 200)) {
      setToast({ open: true, message: 'Milestone title must be under 200 characters.', severity: 'warning' });
      return;
    }
    if (description && !validateLength(description.trim(), 0, 2000)) {
      setToast({ open: true, message: 'Description must be under 2000 characters.', severity: 'warning' });
      return;
    }
    try {
      await projectsApi.createMilestone(projectId, {
        ...newMilestone,
        title: title.trim(),
        description: (description || '').trim()
      });
      setToast({ open: true, message: 'Milestone created successfully.', severity: 'success' });
      setNewMilestone({ title: '', description: '', due_date: '', status: 'pending', progress: 0 });
      setShowMilestoneForm(false);
      await fetchMilestones();
    } catch (err) {
      setToast({ open: true, message: sanitizeErrorMessage(err, 'Failed to create milestone.'), severity: 'error' });
    }
  };

  // Update Milestone Status
  const handleMilestoneStatusChange = async (milestoneId, field, val) => {
    if (!validateEnum(field, ['status', 'progress', 'title', 'description'])) {
      setToast({ open: true, message: 'Invalid field update.', severity: 'error' });
      return;
    }
    if (field === 'status' && !validateEnum(val, ['pending', 'in_progress', 'completed', 'overdue'])) {
      setToast({ open: true, message: 'Invalid status value.', severity: 'error' });
      return;
    }
    try {
      const payload = { [field]: val };
      if (field === 'status' && val === 'completed') {
        payload.progress = 100;
      }
      await projectsApi.updateMilestone(projectId, milestoneId, payload);
      await fetchMilestones();
    } catch (err) {
      setToast({ open: true, message: sanitizeErrorMessage(err, 'Failed to update milestone.'), severity: 'error' });
    }
  };

  // Delete Milestone
  const handleDeleteMilestone = async (milestoneId) => {
    if (window.confirm("Are you sure you want to delete this milestone?")) {
      try {
        await projectsApi.deleteMilestone(projectId, milestoneId);
        setToast({ open: true, message: 'Milestone deleted.', severity: 'success' });
        await fetchMilestones();
      } catch (err) {
        setToast({ open: true, message: 'Failed to delete milestone.', severity: 'error' });
      }
    }
  };

  // Send communication message
  const handleSendMessage = async () => {
    if (!messageText.trim()) return;
    if (!validateLength(messageText, 1, INPUT_LIMITS.LONG_TEXT)) return;
    try {
      await projectsApi.sendMessage(projectId, messageText.trim());
      setMessageText('');
      await fetchMessages();
    } catch (err) {
      setToast({ open: true, message: sanitizeErrorMessage(err, 'Failed to send message.'), severity: 'error' });
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress sx={{ color: '#4B5D3A' }} />
      </Box>
    );
  }

  if (!project) {
    return (
      <Box sx={{ p: 4 }}>
        <Typography variant="h6" color="error">Project not found.</Typography>
        <Button onClick={() => navigate('/admin/projects')} variant="contained" sx={{ mt: 2, background: '#4B5D3A' }}>
          Back to Projects
        </Button>
      </Box>
    );
  }

  return (
    <Box>
      <Breadcrumb
        items={[
          { label: 'Dashboard', onClick: () => navigate(isReadOnly ? '/monitor' : '/admin') },
          { label: 'Projects', onClick: () => navigate(isReadOnly ? '/monitor/projects' : '/admin/projects') },
          { label: project.project_code }
        ]}
      />

      {/* Project Meta Card */}
      <TailwindCard style={{ marginBottom: '36px', padding: '16px' }}>
        <div className="flex flex-col h-full">
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2, flexWrap: 'wrap', gap: 1 }}>
            <Box>
              <Typography 
                sx={{ 
                  fontFamily: 'JetBrains Mono, monospace', 
                  fontSize: '0.875rem', 
                  color: '#7D7658', 
                  fontWeight: 700,
                  letterSpacing: '1px',
                  textTransform: 'uppercase'
                }}
              >
                {project.project_code}
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: '#222222', mt: 0.5, mb: 1.5 }}>
                {project.title}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <StatusChip status={project.status} />
              {project.is_archived && (
                <Chip label="ARCHIVED" size="small" sx={{ background: '#FAF5DC', color: '#5C4410', fontWeight: 700 }} />
              )}
            </Box>
          </Box>
          <Typography variant="body2" sx={{ color: '#444444', lineHeight: 1.65, mb: 3, maxWidth: 800 }}>
            {project.description}
          </Typography>

          {/* Overall Project Progress Bar synced with milestone logic */}
          <Box sx={{ mb: 4, maxWidth: 500 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1, alignItems: 'center' }}>
              <Typography variant="caption" sx={{ fontWeight: 700, color: '#444', letterSpacing: '0.5px' }}>OVERALL PROGRESS</Typography>
              <Typography variant="caption" sx={{ fontWeight: 800, color: '#4B5D3A' }}>{project.progress}%</Typography>
            </Box>
            <LinearProgress 
              variant="determinate" 
              value={project.progress || 0} 
              sx={{ 
                height: 8, 
                borderRadius: 10, 
                background: '#EAE6DB', 
                '& .MuiLinearProgress-bar': { background: '#4B5D3A', borderRadius: 10 } 
              }} 
            />
          </Box>

          {/* Single-row 6-column Grid Layout */}
          <Grid container spacing={2}>
            {/* Milestones trigger */}
            <Grid item xs={6} sm={4} md={2}>
              <Card onClick={() => setIsMilestonesOpen(true)}
                sx={{ 
                  cursor: 'pointer', 
                  border: '1px solid #D6D0C4', 
                  borderRadius: '12px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                  '&:hover': { background: '#EAE6DB', boxShadow: '0 6px 16px rgba(0,0,0,0.12)' },
                  transition: 'all 0.2s',
                  height: '100%',
                  p: 2,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center'
                }}
              >
                <Box sx={{ fontSize: 28, mb: 1 }}>📋</Box>
                <Typography variant="subtitle2" sx={{ color: '#222222', fontWeight: 700, fontSize: '0.85rem' }}>Milestones</Typography>
                <Typography variant="caption" sx={{ color: '#666666' }}>
                  {completedMilestones} / {totalMilestones} Completed
                </Typography>
              </Card>
            </Grid>

            {/* Laptop permissions count */}
            <Grid item xs={6} sm={4} md={2}>
              <Card 
                sx={{ 
                  border: '1px solid #D6D0C4', 
                  borderRadius: '12px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                  height: '100%',
                  p: 2,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center'
                }}
              >
                <LaptopMacIcon sx={{ color: '#4B5D3A', fontSize: 32, mb: 1 }} />
                <Typography variant="subtitle2" sx={{ color: '#222222', fontWeight: 700, fontSize: '0.85rem' }}>Laptops Allowed</Typography>
                <Typography variant="caption" sx={{ color: '#666666' }}>
                  {laptopsAllowed} / {totalAssigned} Students
                </Typography>
              </Card>
            </Grid>

            {/* Mobile permissions count */}
            <Grid item xs={6} sm={4} md={2}>
              <Card 
                sx={{ 
                  border: '1px solid #D6D0C4', 
                  borderRadius: '12px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                  height: '100%',
                  p: 2,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center'
                }}
              >
                <PhoneAndroidIcon sx={{ color: '#4B5D3A', fontSize: 32, mb: 1 }} />
                <Typography variant="subtitle2" sx={{ color: '#222222', fontWeight: 700, fontSize: '0.85rem' }}>Phones Allowed</Typography>
                <Typography variant="caption" sx={{ color: '#666666' }}>
                  {phonesAllowed} / {totalAssigned} Students
                </Typography>
              </Card>
            </Grid>

            {/* Project Mentor Card */}
            <Grid item xs={6} sm={4} md={2}>
              <Card onClick={() => !isReadOnly && handleOpenAssignMentor()}
                sx={{ 
                  cursor: isReadOnly ? 'default' : 'pointer', 
                  border: '1px solid #D6D0C4', 
                  borderRadius: '12px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                  '&:hover': isReadOnly ? {} : { background: '#EAE6DB', boxShadow: '0 6px 16px rgba(0,0,0,0.12)' },
                  transition: 'all 0.2s',
                  height: '100%',
                  p: 2,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center'
                }}
              >
                <Box sx={{ fontSize: 28, mb: 1 }}>👨‍🏫</Box>
                <Typography variant="subtitle2" sx={{ color: '#222222', fontWeight: 700, fontSize: '0.85rem' }}>Project Mentor</Typography>
                <Typography variant="caption" sx={{ color: '#666666', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {project.mentor ? `${project.mentor.full_name} (${project.mentor.department})` : 'Assign Mentor'}
                </Typography>
              </Card>
            </Grid>

            {/* Assign project */}
            {!isReadOnly && (
              <Grid item xs={6} sm={4} md={2}>
                <Card onClick={() => !isReadOnly && handleOpenAssign()}
                  sx={{ 
                    cursor: isReadOnly ? 'default' : 'pointer', 
                    border: '1px solid #D6D0C4', 
                    borderRadius: '12px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                    '&:hover': isReadOnly ? {} : { background: '#EAE6DB', boxShadow: '0 6px 16px rgba(0,0,0,0.12)' },
                    transition: 'all 0.2s',
                    height: '100%',
                    p: 2,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center'
                  }}
                >
                  <Box sx={{ fontSize: 28, mb: 1 }}>👥</Box>
                  <Typography variant="subtitle2" sx={{ color: '#222222', fontWeight: 700, fontSize: '0.85rem' }}>Assign Trainees</Typography>
                  <Typography variant="caption" sx={{ color: '#666666' }}>Add Students</Typography>
                </Card>
              </Grid>
            )}

            {/* Archive project */}
            {!isReadOnly && (
              <Grid item xs={6} sm={4} md={2}>
                <Card onClick={() => !isReadOnly && handleToggleArchive()}
                  sx={{ 
                    cursor: isReadOnly ? 'default' : 'pointer', 
                    border: '1px solid #D6D0C4', 
                    borderRadius: '12px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                    '&:hover': isReadOnly ? {} : { background: '#EAE6DB', boxShadow: '0 6px 16px rgba(0,0,0,0.12)' },
                    transition: 'all 0.2s',
                    height: '100%',
                    p: 2,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center'
                  }}
                >
                  <Box sx={{ fontSize: 28, mb: 1 }}>📦</Box>
                  <Typography variant="subtitle2" sx={{ color: '#222222', fontWeight: 700, fontSize: '0.85rem' }}>
                    {project.is_archived ? 'Unarchive' : 'Archive'}
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#666666' }}>
                    {project.is_archived ? 'Activate' : 'Close Project'}
                  </Typography>
                </Card>
              </Grid>
            )}
          </Grid>
        </div>
      </TailwindCard>

      {/* Trainees List Table */}
      <Box sx={{ mt: 4, mb: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5, color: '#222222' }}>Assigned Trainees</Typography>
        {assignments.length > 0 ? (
          <TableContainer component={Card} sx={{ overflowX: 'auto' }}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ width: 120 }}>Roll Number</TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell sx={{ width: 220 }}>Laptop Permission</TableCell>
                  <TableCell sx={{ width: 220 }}>Mobile Permission</TableCell>
                  <TableCell sx={{ width: 100 }} align="center">Leader</TableCell>
                  {!isReadOnly && <TableCell sx={{ width: 80 }} align="center">Action</TableCell>}
                </TableRow>
              </TableHead>
              <TableBody>
                {assignments.map((ass) => {
                  const laptopDevice = ass.devices?.find(d => d.device_type === 'Laptop');
                  const mobileDevice = ass.devices?.find(d => d.device_type === 'Mobile');

                  return (
                    <TableRow key={ass.id}>
                      <TableCell sx={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.875rem' }}>
                        {ass.trainee.roll_number}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{ass.trainee.full_name}</TableCell>
                      
                      {/* Laptop Dropdown */}
                      <TableCell>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                          <Select
                            size="small"
                            value={ass.laptop_permission}
                            onChange={(e) => handlePermissionChange(ass.trainee.id, 'Laptop', e.target.value)}
                            disabled={isReadOnly}
                            sx={{ fontSize: '0.875rem' }}
                          >
                            <MenuItem value="allowed">Allowed</MenuItem>
                            <MenuItem value="not_allowed">Not Allowed</MenuItem>
                            <MenuItem value="pending" disabled>Pending</MenuItem>
                          </Select>
                          {laptopDevice ? (
                            <Typography variant="caption" sx={{ color: '#7D7658', display: 'block' }}>
                              {laptopDevice.brand} {laptopDevice.model} ({laptopDevice.serial_number}) · Status: {laptopDevice.permission_status}
                            </Typography>
                          ) : (
                            <Typography variant="caption" sx={{ color: '#888888', display: 'block', fontStyle: 'italic' }}>
                              No Laptop registered
                            </Typography>
                          )}
                        </Box>
                      </TableCell>

                      {/* Mobile Dropdown */}
                      <TableCell>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                          <Select
                            size="small"
                            value={ass.mobile_permission}
                            onChange={(e) => handlePermissionChange(ass.trainee.id, 'Mobile', e.target.value)}
                            disabled={isReadOnly}
                            sx={{ fontSize: '0.875rem' }}
                          >
                            <MenuItem value="allowed">Allowed</MenuItem>
                            <MenuItem value="not_allowed">Not Allowed</MenuItem>
                            <MenuItem value="pending" disabled>Pending</MenuItem>
                          </Select>
                          {mobileDevice ? (
                            <Typography variant="caption" sx={{ color: '#7D7658', display: 'block' }}>
                              {mobileDevice.brand} {mobileDevice.model} ({mobileDevice.serial_number}) · Status: {mobileDevice.permission_status}
                            </Typography>
                          ) : (
                            <Typography variant="caption" sx={{ color: '#888888', display: 'block', fontStyle: 'italic' }}>
                              No Mobile registered
                            </Typography>
                          )}
                        </Box>
                      </TableCell>

                      {/* Leader Indicator */}
                      <TableCell align="center">
                        <IconButton 
                          onClick={() => handleLeaderToggle(ass.trainee.id, ass.is_leader)} 
                          disabled={isReadOnly}
                          sx={{ color: '#C17B2E' }}
                        >
                          {ass.is_leader ? <StarIcon /> : <StarBorderIcon />}
                        </IconButton>
                      </TableCell>

                      {/* Remove Button */}
                      {!isReadOnly && (
                        <TableCell align="center">
                          <IconButton 
                            onClick={() => handleRemoveAssignment(ass.trainee.id, ass.trainee.full_name)}
                            sx={{ 
                              color: '#444444', 
                              '&:hover': { color: '#9E3A36' } 
                            }}
                          >
                            <CloseIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        ) : (
          <EmptyState 
            title="No Trainees Assigned" 
            description="Assign trainees to monitor their progress, hardware permissions and communication." 
            actionText={isReadOnly ? null : "Assign Trainees"}
            onAction={isReadOnly ? null : handleOpenAssign}
          />
        )}
      </Box>

      {/* Communication Feed Section */}
      <Box sx={{ mt: 5 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5, color: '#222222' }}>Project Group Communication</Typography>
        <TailwindCard>
          <div className="flex flex-col h-full" style={{ p: 0 }}>
            {/* Message Area */}
            <Box 
              ref={chatContainerRef}
              sx={{ 
                height: 320, 
                overflowY: 'auto', 
                p: 3, 
                background: '#FAF8F3', 
                borderBottom: '1px solid #D6D0C4' 
              }}
            >
              {messages.length > 0 ? (
                messages.map((msg) => {
                  const isAdmin = msg.sender_role === 'admin';
                  return (
                    <Box 
                      key={msg.id} 
                      sx={{ 
                        mb: 2, 
                        pl: 1.5,
                        borderLeft: `3px solid ${isAdmin ? '#4B5D3A' : '#7D7658'}`
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                        <Chip 
                          label={isAdmin ? 'Admin' : 'Trainee'} 
                          size="small" 
                          sx={{ 
                            background: isAdmin ? '#4B5D3A' : '#7D7658', 
                            color: '#FAF8F3', 
                            fontSize: '0.65rem',
                            fontWeight: 700,
                            height: 18,
                            borderRadius: '4px'
                          }} 
                        />
                        <Typography sx={{ fontWeight: 700, fontSize: '0.8125rem', color: '#222222' }}>
                          {msg.sender_name}
                        </Typography>
                        <Typography sx={{ fontSize: '0.7rem', color: '#888888', fontFamily: 'JetBrains Mono, monospace' }}>
                          {new Date(msg.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                        </Typography>
                      </Box>
                      <Typography sx={{ fontSize: '0.875rem', color: '#444444', lineHeight: 1.5 }}>
                        {msg.message}
                      </Typography>
                    </Box>
                  );
                })
              ) : (
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                  <Typography variant="body2" sx={{ color: '#7D7658', fontStyle: 'italic' }}>
                    No messages sent yet. Start the communication with the trainees.
                  </Typography>
                </Box>
              )}
            </Box>

            {/* Input Form */}
            <Box sx={{ p: 2, display: 'flex', gap: 1.5, background: '#F4F2EC' }}>
              <TextField
                placeholder={isReadOnly ? "Read-only: message sending disabled" : "Type a message to the project group..."}
                fullWidth
                size="small"
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSendMessage();
                  }
                }}
                disabled={isReadOnly}
                inputProps={{ maxLength: INPUT_LIMITS.LONG_TEXT }}
              />
              <Button 
                variant="contained" 
                onClick={handleSendMessage}
                disabled={isReadOnly}
                sx={{ 
                  background: '#4B5D3A', 
                  minWidth: 50,
                  px: 2,
                  '&:hover': { background: '#3D4A2F' } 
                }}
              >
                <SendIcon fontSize="small" />
              </Button>
            </Box>
          </div>
        </TailwindCard>
      </Box>

      {/* Milestones Dialog */}
      <Dialog open={isMilestonesOpen} onClose={() => setIsMilestonesOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Project Milestones — {project.project_code}</DialogTitle>
        <DialogContent dividers>
          {milestones.length > 0 ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, mb: 3 }}>
              {milestones.map((m) => (
                <TailwindCard key={m.id} className="border border-gray-200 shadow-none" style={{ p: 2, background: '#FAF8F3', borderColor: '#D6D0C4' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
                    <Box>
                      <Typography sx={{ fontWeight: 700, color: '#222222' }}>{m.title}</Typography>
                      <Typography variant="caption" sx={{ color: '#7D7658', display: 'block', mt: 0.5, fontFamily: 'JetBrains Mono, monospace' }}>
                        Due: {m.due_date ? new Date(m.due_date).toLocaleDateString('en-GB') : 'N/A'}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                      <StatusChip status={m.status} />
                    </Box>
                  </Box>
                  {m.description && (
                    <Typography variant="body2" sx={{ color: '#444444', mb: 2 }}>{m.description}</Typography>
                  )}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Box sx={{ flex: 1 }}>
                      <LinearProgress 
                        variant="determinate" 
                        value={m.progress} 
                        sx={{ height: 6, borderRadius: 3, background: '#EAE6DB', '& .MuiLinearProgress-bar': { background: '#4B5D3A' } }}
                      />
                    </Box>
                    <Typography sx={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.8rem', fontWeight: 700 }}>
                      {m.progress}%
                    </Typography>
                  </Box>
                </TailwindCard>
              ))}
            </Box>
          ) : (
            <Typography variant="body2" sx={{ py: 3, textAlign: 'center', color: '#7D7658' }}>
              No milestones created for this project yet.
            </Typography>
          )}

          {/* Milestones are read-only for Admin */}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsMilestonesOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Assign Trainees Dialog */}
      <Dialog open={isAssignOpen} onClose={() => setIsAssignOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Assign Trainees — {project.project_code}</DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Select Trainee</InputLabel>
              <Select
                value=""
                label="Select Trainee"
                onChange={(e) => {
                  const val = e.target.value;
                  const item = allTrainees.find(t => t.id === val);
                  if (item) {
                    setSelectedTrainees([...selectedTrainees, item]);
                    setAllTrainees(allTrainees.filter(t => t.id !== val));
                  }
                }}
              >
                {allTrainees.map((t) => (
                  <MenuItem key={t.id} value={t.id}>
                    {t.full_name} ({t.roll_number}) — {t.domain}
                  </MenuItem>
                ))}
                {allTrainees.length === 0 && (
                  <MenuItem disabled value="">No unassigned trainees available</MenuItem>
                )}
              </Select>
            </FormControl>

            {/* Staging List */}
            {selectedTrainees.length > 0 && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>Selected Trainees</Typography>
                <TableContainer component={Card} variant="outlined">
                  <Table size="small">
                    <TableBody>
                      {selectedTrainees.map((t) => (
                        <TableRow key={t.id}>
                          <TableCell sx={{ fontWeight: 600 }}>{t.full_name} ({t.roll_number})</TableCell>
                          <TableCell align="right">
                            <IconButton 
                              size="small" 
                              onClick={() => {
                                setAllTrainees([...allTrainees, t]);
                                setSelectedTrainees(selectedTrainees.filter(item => item.id !== t.id));
                              }}
                            >
                              <CloseIcon fontSize="small" />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsAssignOpen(false)}>Cancel</Button>
          <Button 
            variant="contained" 
            onClick={handleAssignSubmit}
            sx={{ background: '#4B5D3A', '&:hover': { background: '#3D4A2F' } }}
          >
            Assign Trainees
          </Button>
        </DialogActions>
      </Dialog>

      {/* Assign Mentor Dialog */}
      <Dialog open={isAssignMentorOpen} onClose={() => setIsAssignMentorOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Assign Project Mentor</DialogTitle>
        <DialogContent dividers>
          <TextField
            label="Search Mentors..."
            fullWidth
            size="small"
            value={mentorSearch}
            onChange={(e) => setMentorSearch(e.target.value)}
            sx={{ mb: 3 }}
          />
          <TableContainer>
            <Table size="small">
              <TableHead sx={{ background: '#F4F2EC' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Name</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Department</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Expertise Domains</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Email</TableCell>
                  <TableCell sx={{ fontWeight: 700, textAlign: 'center' }}>Assigned Projects</TableCell>
                  <TableCell sx={{ fontWeight: 700, textAlign: 'right' }}>Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {allMentors
                  .filter(m => 
                    m.full_name.toLowerCase().includes(mentorSearch.toLowerCase()) ||
                    m.department.toLowerCase().includes(mentorSearch.toLowerCase()) ||
                    m.email.toLowerCase().includes(mentorSearch.toLowerCase())
                  )
                  .map((m) => (
                    <TableRow key={m.m_id}>
                      <TableCell sx={{ fontWeight: 600 }}>{m.full_name}</TableCell>
                      <TableCell>{m.department}</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                          {m.expertise_domains && m.expertise_domains.map(d => (
                            <Chip key={d} label={d} size="small" sx={{ fontSize: '0.7rem' }} />
                          ))}
                        </Box>
                      </TableCell>
                      <TableCell>{m.email}</TableCell>
                      <TableCell sx={{ textAlign: 'center', fontWeight: 700 }}>{m.assigned_projects_count}</TableCell>
                      <TableCell sx={{ textAlign: 'right' }}>
                        <Button
                          variant={project.mentor?.m_id === m.m_id ? "contained" : "outlined"}
                          color="primary"
                          size="small"
                          disabled={project.mentor?.m_id === m.m_id}
                          onClick={() => handleAssignMentor(m.m_id)}
                        >
                          {project.mentor?.m_id === m.m_id ? "Assigned" : "Assign"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </TableContainer>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsAssignMentorOpen(false)}>Cancel</Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={toast.open} autoHideDuration={4000} onClose={() => setToast({ ...toast, open: false })}>
        <Alert severity={toast.severity} onClose={() => setToast({ ...toast, open: false })}>{toast.message}</Alert>
      </Snackbar>
    </Box>
  );
}
