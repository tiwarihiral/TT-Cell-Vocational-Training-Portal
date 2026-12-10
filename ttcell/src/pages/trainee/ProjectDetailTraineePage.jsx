import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Grid, Card, CardContent, Typography, Button,
  Table, TableHead, TableBody, TableRow, TableCell,
  TableContainer, LinearProgress, Chip, CircularProgress,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  Alert, Select, MenuItem, FormControl
} from '@mui/material';
import { Card as TailwindCard } from '../../components/ui';
import LaptopMacIcon from '@mui/icons-material/Laptop';
import PhoneAndroidIcon from '@mui/icons-material/PhoneAndroid';
import StarIcon from '@mui/icons-material/Star';
import SendIcon from '@mui/icons-material/Send';

import { Breadcrumb, StatusChip } from '../../components/UIComponents';
import { useAuth } from '../../context/AuthContext';
import { projectsApi, devicesApi } from '../../api/portalApi';
import { isValidId, sanitizeErrorMessage, validateLength, validateSerialNumber, validateEnum, INPUT_LIMITS } from '../../utils/security';

export default function ProjectDetailTraineePage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  // Device registration state
  const [openDeviceModal, setOpenDeviceModal] = useState(false);
  const [newDevice, setNewDevice] = useState({ device_type: 'Laptop', brand: '', model: '', serial_number: '' });
  const [deviceLoading, setDeviceLoading] = useState(false);
  const [deviceError, setDeviceError] = useState('');
  const [deviceSuccess, setDeviceSuccess] = useState(false);

  const [messageText, setMessageText] = useState('');
  const chatContainerRef = useRef(null);
  const [isMilestonesOpen, setIsMilestonesOpen] = useState(false);
  const [openTraineeMilestoneModal, setOpenTraineeMilestoneModal] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState(null);
  const [formProgress, setFormProgress] = useState(0);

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

  const handleOpenTraineeMilestone = (m) => {
    setEditingMilestone(m);
    setFormProgress(m.progress || 0);
    setOpenTraineeMilestoneModal(true);
  };

  const handleTraineeSaveProgress = async () => {
    try {
      await projectsApi.updateMilestone(projectId, editingMilestone.id, { progress: formProgress });
      setOpenTraineeMilestoneModal(false);
      await fetchMilestones();
      await fetchProject();
    } catch (err) {
      console.error("Failed to save progress:", err);
      alert("Failed to save progress. " + (err.response?.data?.message || ""));
    }
  };

  const handleTraineeSubmitMilestone = async () => {
    try {
      await projectsApi.submitMilestone(projectId, editingMilestone.id);
      setOpenTraineeMilestoneModal(false);
      await fetchMilestones();
      await fetchProject();
    } catch (err) {
      console.error("Failed to submit milestone:", err);
      alert("Failed to submit milestone. " + (err.response?.data?.message || ""));
    }
  };


  const handleStatusChange = async (event) => {
    const newStatus = event.target.value;
    try {
      await projectsApi.updateStatus(projectId, newStatus);
      await fetchProject();
    } catch (err) {
      console.error("Failed to update project status:", err);
      alert("Failed to update project status. " + (err.response?.data?.error || ""));
    }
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
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // XSS Hardening: Validate URL parameter before using in API calls
    if (!isValidId(projectId)) {
      setLoading(false);
      return;
    }
    setLoading(true);
    loadAll();
  }, [projectId]);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    const interval = setInterval(() => {
      fetchMessages().catch(console.error);
    }, 15000);
    return () => clearInterval(interval);
  }, [projectId]);

  const handleDeviceRegister = async () => {
    setDeviceError('');
    const { device_type, brand, model, serial_number } = newDevice;
    if (!brand.trim() || !model.trim() || !serial_number.trim()) {
      setDeviceError("All fields are required according to schema");
      return;
    }
    if (!validateEnum(device_type, ['Laptop', 'Mobile'])) {
      setDeviceError("Invalid device type selected.");
      return;
    }
    if (!validateLength(brand, 1, INPUT_LIMITS.NAME) || !validateLength(model, 1, INPUT_LIMITS.SHORT_TEXT)) {
      setDeviceError(`Brand (max ${INPUT_LIMITS.NAME} chars) and Model (max ${INPUT_LIMITS.SHORT_TEXT} chars) must be valid lengths.`);
      return;
    }
    if (!validateSerialNumber(serial_number)) {
      setDeviceError("Invalid serial number format. Use 3-50 alphanumeric characters, hyphens, slashes, or colons.");
      return;
    }
    setDeviceLoading(true);
    try {
      await devicesApi.register({
        device_type,
        brand: brand.trim(),
        model: model.trim(),
        serial_number: serial_number.trim()
      });
      setDeviceSuccess(true);
      await fetchAssignments();
      setTimeout(() => {
        setOpenDeviceModal(false);
        setDeviceSuccess(false);
        setNewDevice({ device_type: 'Laptop', brand: '', model: '', serial_number: '' });
      }, 2000);
    } catch (err) {
      setDeviceError(sanitizeErrorMessage(err, 'Failed to register device. Verify unique serial number.'));
    } finally {
      setDeviceLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!messageText.trim()) return;
    if (!validateLength(messageText, 1, INPUT_LIMITS.LONG_TEXT)) return;
    try {
      await projectsApi.sendMessage(projectId, messageText.trim());
      setMessageText('');
      await fetchMessages();
    } catch (err) {
      console.error('Failed to send message', err);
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
        <Typography variant="h6" color="error">Project not found or you don't have access.</Typography>
        <Button onClick={() => navigate('/trainee/projects')} variant="contained" sx={{ mt: 2, background: '#4B5D3A' }}>
          Back to Projects
        </Button>
      </Box>
    );
  }

  const completedMilestones = milestones.filter(m => m.status === 'completed').length;
  const totalMilestones = milestones.length;

  const isLeader = assignments.some(ass => ass.trainee.roll_number === user?.trainee_id && ass.is_leader);
  const myAssignment = assignments.find(ass => ass.trainee.roll_number === user?.trainee_id);

  return (
    <Box>
      <Breadcrumb
        items={[
          { label: 'Dashboard', onClick: () => navigate('/trainee') },
          { label: 'Projects', onClick: () => navigate('/trainee/projects') },
          { label: project.project_code }
        ]}
      />

      <TailwindCard style={{ marginBottom: '36px', padding: '16px' }}>
        <div className="flex flex-col h-full">
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2, flexWrap: 'wrap', gap: 1 }}>
            <Box>
              <Typography
                sx={{
                  fontFamily: 'JetBrains Mono, monospace', fontSize: '0.875rem', color: '#7D7658', fontWeight: 700, letterSpacing: '1px'
                }}
              >
                {project.project_code}
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: '#222222', mt: 0.5, mb: 1.5 }}>
                {project.title}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              {project.is_overdue && <StatusChip status="overdue" />}
              {isLeader ? (
                <FormControl size="small">
                  <Select
                    value={project.status || 'planning'}
                    onChange={handleStatusChange}
                    sx={{
                      height: 32,
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      textTransform: 'capitalize',
                      background: '#F4F2EC',
                      color: '#222',
                      '.MuiOutlinedInput-notchedOutline': { borderColor: '#D6D0C4' },
                      '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#B8960C' },
                      '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#4B5D3A' }
                    }}
                  >
                    <MenuItem value="planning" sx={{ fontSize: '0.85rem' }}>Planning</MenuItem>
                    <MenuItem value="in_progress" sx={{ fontSize: '0.85rem' }}>In Progress</MenuItem>
                    <MenuItem value="completed" sx={{ fontSize: '0.85rem' }}>Completed</MenuItem>
                  </Select>
                </FormControl>
              ) : (
                <StatusChip status={project.status} />
              )}
              {project.is_archived && <Chip label="ARCHIVED" size="small" sx={{ background: '#FAF5DC', color: '#5C4410', fontWeight: 700 }} />}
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

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 4, mb: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#222222' }}>Device Permissions</Typography>
            <Button variant="contained" size="small" onClick={() => setOpenDeviceModal(true)} sx={{ background: '#4B5D3A', '&:hover': { background: '#3D4A2F' } }}>
              + Register Device
            </Button>
          </Box>

          <Grid container spacing={2}>
            {/* Display Milestones Read Only summary here, full list below */}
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

            {/* Laptop Permission Status */}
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
                <Typography variant="subtitle2" sx={{ color: '#222222', fontWeight: 700, fontSize: '0.85rem' }}>Laptop Permission</Typography>
                <Typography variant="caption" sx={{ color: '#666666', textTransform: 'capitalize' }}>
                  {myAssignment ? (myAssignment.laptop_permission || 'Not Allowed').replace('_', ' ') : 'Not Allowed'}
                </Typography>
              </Card>
            </Grid>

            {/* Mobile Permission Status */}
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
                <Typography variant="subtitle2" sx={{ color: '#222222', fontWeight: 700, fontSize: '0.85rem' }}>Phone Permission</Typography>
                <Typography variant="caption" sx={{ color: '#666666', textTransform: 'capitalize' }}>
                  {myAssignment ? (myAssignment.mobile_permission || 'Not Allowed').replace('_', ' ') : 'Not Allowed'}
                </Typography>
              </Card>
            </Grid>
          </Grid>
        </div>
      </TailwindCard>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={5}>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5, color: '#222222' }}>Project Group</Typography>
          <TableContainer component={Card} sx={{ minHeight: 420, overflowX: 'auto', mb: 3, display: 'flex', flexDirection: 'column' }}>
            <Table size="small" sx={{ flex: 1 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell align="center">Leader</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {assignments.map((ass) => (
                  <TableRow key={ass.id}>
                    <TableCell sx={{ fontWeight: 600 }}>
                      {ass.trainee.full_name}
                      <Typography variant="caption" sx={{ display: 'block', color: '#7D7658' }}>{ass.trainee.roll_number}</Typography>
                    </TableCell>
                    <TableCell align="center">
                      {ass.is_leader && <StarIcon sx={{ color: '#C17B2E', fontSize: '1.2rem' }} />}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Grid>

        <Grid item xs={12} md={7}>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5, color: '#222222' }}>Communication Feed</Typography>
          <TailwindCard>
            <div className="flex flex-col h-full" style={{ p: 0 }}>
              <Box ref={chatContainerRef} sx={{ height: 320, overflowY: 'auto', p: 3, background: '#FAF8F3', borderBottom: '1px solid #D6D0C4' }}>
                {messages.length > 0 ? (
                  messages.map((msg) => {
                    const isAdmin = msg.sender_role === 'admin';
                    const isMe = msg.sender_id === user?.trainee_id;
                    return (
                      <Box key={msg.id} sx={{ mb: 2, pl: 1.5, borderLeft: `3px solid ${isAdmin ? '#4B5D3A' : (isMe ? '#3D5A80' : '#7D7658')}` }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                          <Chip label={isAdmin ? 'Admin' : (isMe ? 'You' : 'Trainee')} size="small" sx={{ background: isAdmin ? '#4B5D3A' : (isMe ? '#3D5A80' : '#7D7658'), color: '#FAF8F3', fontSize: '0.65rem', fontWeight: 700, height: 18, borderRadius: '4px' }} />
                          <Typography sx={{ fontWeight: 700, fontSize: '0.8125rem', color: '#222222' }}>{msg.sender_name}</Typography>
                          <Typography sx={{ fontSize: '0.7rem', color: '#888888', fontFamily: 'JetBrains Mono, monospace' }}>
                            {new Date(msg.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                          </Typography>
                        </Box>
                        <Typography sx={{ fontSize: '0.875rem', color: '#444444', lineHeight: 1.5 }}>{msg.message}</Typography>
                      </Box>
                    );
                  })
                ) : (
                  <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                    <Typography variant="body2" sx={{ color: '#7D7658', fontStyle: 'italic' }}>No messages sent yet. Say hi!</Typography>
                  </Box>
                )}
              </Box>
              {isLeader ? (
                <Box sx={{ p: 2, display: 'flex', gap: 1.5, background: '#F4F2EC' }}>
                  <TextField
                    placeholder="Type a message..."
                    fullWidth size="small" value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleSendMessage(); }}
                    inputProps={{ maxLength: INPUT_LIMITS.LONG_TEXT }}
                  />
                  <Button variant="contained" onClick={handleSendMessage} sx={{ background: '#4B5D3A', minWidth: 50, px: 2, '&:hover': { background: '#3D4A2F' } }}>
                    <SendIcon fontSize="small" />
                  </Button>
                </Box>
              ) : (
                <Box sx={{ p: 2, background: '#F4F2EC', textAlign: 'center' }}>
                  <Typography variant="body2" sx={{ color: '#7D7658', fontStyle: 'italic' }}>
                    Only the project leader can send messages in this project.
                  </Typography>
                </Box>
              )}
            </div>
          </TailwindCard>
        </Grid>
      </Grid>

      {/* Milestones Dialog */}
      <Dialog open={isMilestonesOpen} onClose={() => setIsMilestonesOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Project Milestones — {project.project_code}</DialogTitle>
        <DialogContent dividers>
          {milestones.length > 0 ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {milestones.map((m) => (
                <TailwindCard key={m.id} className="border border-gray-200 shadow-none" style={{ p: 2, background: '#FAF8F3', borderColor: '#D6D0C4' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                    <Box>
                      <Typography sx={{ fontWeight: 700, color: '#222222' }}>{m.title}</Typography>
                      <Typography variant="caption" sx={{ color: '#7D7658', display: 'block', mt: 0.5, fontFamily: 'JetBrains Mono, monospace' }}>
                        Due: {m.due_date ? new Date(m.due_date).toLocaleDateString('en-GB') : 'N/A'}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                      {['pending', 'in_progress'].includes(m.status) && (
                        <Button
                          variant="outlined"
                          size="small"
                          onClick={() => handleOpenTraineeMilestone(m)}
                          sx={{ fontSize: '0.7rem', py: 0.25, px: 1, height: 24, textTransform: 'none' }}
                        >
                          Update Progress
                        </Button>
                      )}
                      <Chip label={(m.status || 'pending').replace('_', ' ').toUpperCase()} size="small" sx={{ fontWeight: 700, fontSize: '0.65rem' }} />
                    </Box>
                  </Box>
                  {m.description && (
                    <Typography variant="body2" sx={{ color: '#444444', mb: 2 }}>{m.description}</Typography>
                  )}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Box sx={{ flex: 1 }}>
                      <LinearProgress variant="determinate" value={m.progress} sx={{ height: 6, borderRadius: 3, background: '#EAE6DB', '& .MuiLinearProgress-bar': { background: '#4B5D3A' } }} />
                    </Box>
                    <Typography sx={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.8rem', fontWeight: 700 }}>
                      {m.progress}%
                    </Typography>
                  </Box>
                  {m.feedback && (
                    <Box sx={{ mt: 1.5, p: 1, background: '#FCECEA', borderLeft: '3px solid #C0392B', borderRadius: '4px' }}>
                      <Typography variant="caption" sx={{ fontWeight: 700, color: '#C0392B', display: 'block' }}>Mentor Feedback:</Typography>
                      <Typography variant="body2" sx={{ color: '#555' }}>{m.feedback}</Typography>
                    </Box>
                  )}
                </TailwindCard>
              ))}
            </Box>
          ) : (
            <Typography variant="body2" sx={{ color: '#7D7658' }}>No milestones created for this project yet.</Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsMilestonesOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Trainee Update Milestone Progress Dialog */}
      <Dialog open={openTraineeMilestoneModal} onClose={() => setOpenTraineeMilestoneModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Update Milestone Progress</DialogTitle>
        <DialogContent dividers>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1, color: '#222' }}>
            {editingMilestone?.title}
          </Typography>
          <Typography variant="body2" sx={{ color: '#666', mb: 2 }}>
            {editingMilestone?.description || "No description provided."}
          </Typography>
          {editingMilestone?.feedback && (
            <Box sx={{ p: 1.5, background: '#FCECEA', borderLeft: '4px solid #C0392B', borderRadius: '4px', mb: 3 }}>
              <Typography variant="caption" sx={{ fontWeight: 800, color: '#C0392B', display: 'block', mb: 0.5 }}>Mentor Feedback:</Typography>
              <Typography variant="body2" sx={{ color: '#5E1B1B' }}>{editingMilestone.feedback}</Typography>
            </Box>
          )}
          
          <TextField
            label="Progress (%)"
            type="number"
            fullWidth
            size="small"
            value={formProgress}
            onChange={(e) => setFormProgress(Math.min(100, Math.max(0, parseInt(e.target.value) || 0)))}
            inputProps={{ min: 0, max: 100 }}
            helperText="Enter milestone completion percentage (0 - 100). Saving at 100% will automatically submit the milestone for verification."
            sx={{ my: 1 }}
          />
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpenTraineeMilestoneModal(false)}>Cancel</Button>
          <Button 
            onClick={handleTraineeSaveProgress} 
            variant="contained" 
            sx={{ background: '#4B5D3A', '&:hover': { background: '#3D4A2F' } }}
          >
            Save Progress
          </Button>
        </DialogActions>
      </Dialog>

      {/* Register Device Dialog */}
      <Dialog open={openDeviceModal} onClose={() => !deviceLoading && setOpenDeviceModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Register Device for Permission</DialogTitle>
        <DialogContent>
          {deviceSuccess ? (
            <Alert severity="success" sx={{ mt: 2 }}>Device registered successfully! Awaiting admin approval.</Alert>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1.5 }}>
              {deviceError && <Alert severity="error">{deviceError}</Alert>}
              <TextField
                select
                label="Device Type"
                fullWidth size="small"
                value={newDevice.device_type}
                onChange={(e) => setNewDevice({ ...newDevice, device_type: e.target.value })}
                SelectProps={{ native: true }}
                helperText="Must match schema choices: Laptop or Mobile"
              >
                <option value="Laptop">Laptop</option>
                <option value="Mobile">Mobile</option>
              </TextField>
              <TextField
                label="Brand" placeholder="e.g. HP, Apple, Dell, Samsung"
                fullWidth size="small" value={newDevice.brand}
                onChange={(e) => setNewDevice({ ...newDevice, brand: e.target.value })}
                inputProps={{ maxLength: INPUT_LIMITS.NAME }}
              />
              <TextField
                label="Model" placeholder="e.g. Pavilion 15, MacBook Pro"
                fullWidth size="small" value={newDevice.model}
                onChange={(e) => setNewDevice({ ...newDevice, model: e.target.value })}
                inputProps={{ maxLength: INPUT_LIMITS.SHORT_TEXT }}
              />
              <TextField
                label="Serial Number (Unique)" placeholder="Enter hardware serial number"
                fullWidth size="small" value={newDevice.serial_number}
                onChange={(e) => setNewDevice({ ...newDevice, serial_number: e.target.value })}
                inputProps={{ maxLength: INPUT_LIMITS.SERIAL }}
              />
            </Box>
          )}
        </DialogContent>
        {!deviceSuccess && (
          <DialogActions>
            <Button onClick={() => setOpenDeviceModal(false)} disabled={deviceLoading}>Cancel</Button>
            <Button onClick={handleDeviceRegister} variant="contained" disabled={deviceLoading} sx={{ background: '#4B5D3A', '&:hover': { background: '#3D4A2F' } }}>
              {deviceLoading ? <CircularProgress size={24} /> : 'Register Device'}
            </Button>
          </DialogActions>
        )}
      </Dialog>
    </Box>
  );
}
