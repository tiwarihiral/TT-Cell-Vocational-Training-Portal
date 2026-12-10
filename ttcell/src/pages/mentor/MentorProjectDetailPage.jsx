import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Box, Typography, Grid, Card, Button, Chip, TextField, Dialog, DialogTitle, DialogContent, DialogActions, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, IconButton, Alert, Tab, Tabs, LinearProgress } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import AddIcon from '@mui/icons-material/Add';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import PendingIcon from '@mui/icons-material/Pending';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { projectsApi } from '../../api/portalApi';

export default function MentorProjectDetailPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [trainees, setTrainees] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(0);

  // Milestone Dialog Form State
  const [openDialog, setOpenDialog] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState(null);
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formDueDate, setFormDueDate] = useState('');
  const [formStatus, setFormStatus] = useState('pending');
  const [formProgress, setFormProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  // Delete Milestone confirmation
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [milestoneToDelete, setMilestoneToDelete] = useState(null);

  const fetchProjectData = async () => {
    try {
      const pRes = await projectsApi.get(projectId);
      setProject(pRes.data);

      const tRes = await projectsApi.listAssignments(projectId);
      setTrainees(tRes.data || []);

      const mRes = await projectsApi.listMilestones(projectId);
      setMilestones(mRes.data || []);
    } catch (err) {
      console.error("Failed to load project details:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjectData();
  }, [projectId]);

  const handleOpenCreateDialog = () => {
    setEditingMilestone(null);
    setFormTitle('');
    setFormDesc('');
    setFormDueDate('');
    setFormStatus('pending');
    setFormProgress(0);
    setErrorMsg('');
    setOpenDialog(true);
  };

  const handleOpenEditDialog = (m) => {
    setEditingMilestone(m);
    setFormTitle(m.title);
    setFormDesc(m.description || '');
    setFormDueDate(m.due_date ? new Date(m.due_date).toISOString().substring(0, 16) : '');
    setFormStatus(m.status);
    setFormProgress(m.progress);
    setErrorMsg('');
    setOpenDialog(true);
  };

  const handleFormStatusChange = (newStatus) => {
    setFormStatus(newStatus);
    if (newStatus === 'pending') {
      setFormProgress(0);
    } else if (newStatus === 'completed') {
      setFormProgress(100);
    } else if (newStatus === 'in_progress') {
      if (formProgress === 0 || formProgress === 100) {
        setFormProgress(50);
      }
    } else if (newStatus === 'pending_verification') {
      setFormProgress(100);
    }
  };

  const handleFormProgressChange = (newProgress) => {
    setFormProgress(newProgress);
    if (newProgress === 0) {
      setFormStatus('pending');
    } else if (newProgress >= 1 && newProgress <= 99) {
      setFormStatus('in_progress');
    } else if (newProgress === 100) {
      setFormStatus('completed');
    }
  };

  const handleSaveMilestone = async () => {
    setErrorMsg('');
    if (!formTitle.trim()) {
      setErrorMsg('Title is required.');
      return;
    }

    const payload = {
      title: formTitle.trim(),
      description: formDesc.trim(),
      due_date: formDueDate ? new Date(formDueDate).toISOString() : null,
      status: formStatus,
      progress: formProgress
    };

    try {
      if (editingMilestone) {
        await projectsApi.updateMilestone(projectId, editingMilestone.id, payload);
      } else {
        await projectsApi.createMilestone(projectId, payload);
      }
      setOpenDialog(false);
      fetchProjectData();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to save milestone.');
    }
  };

  const handleConfirmDelete = (m) => {
    setMilestoneToDelete(m);
    setOpenDeleteDialog(true);
  };

  const handleDeleteMilestone = async () => {
    if (!milestoneToDelete) return;
    try {
      await projectsApi.deleteMilestone(projectId, milestoneToDelete.id);
      setOpenDeleteDialog(false);
      setMilestoneToDelete(null);
      fetchProjectData();
    } catch (err) {
      console.error(err);
    }
  };

  // Reject Dialog Form State
  const [openRejectDialog, setOpenRejectDialog] = useState(false);
  const [rejectMilestoneId, setRejectMilestoneId] = useState(null);
  const [rejectProgress, setRejectProgress] = useState(50);
  const [rejectFeedback, setRejectFeedback] = useState('');

  const handleVerify = async (milestoneId, action) => {
    try {
      await projectsApi.verifyMilestone(projectId, milestoneId, action);
      fetchProjectData();
    } catch (err) {
      console.error("Verification failed:", err);
    }
  };

  const handleOpenReject = (milestoneId) => {
    setRejectMilestoneId(milestoneId);
    setRejectProgress(50);
    setRejectFeedback('');
    setOpenRejectDialog(true);
  };

  const handleConfirmReject = async () => {
    try {
      await projectsApi.verifyMilestone(projectId, rejectMilestoneId, 'reject', {
        progress: rejectProgress,
        feedback: rejectFeedback
      });
      setOpenRejectDialog(false);
      fetchProjectData();
    } catch (err) {
      console.error("Rejection failed:", err);
      alert("Rejection failed: " + (err.response?.data?.message || ""));
    }
  };

  const getStatusChipColors = (status) => {
    switch (status) {
      case 'completed': return { bg: '#EEF4EC', text: '#1D401D', border: '#C4D6C4' };
      case 'pending_verification': return { bg: '#FFF9E6', text: '#B8960C', border: '#F9E79F' };
      case 'in_progress': return { bg: '#E3F2FD', text: '#0D47A1', border: '#BBDEFB' };
      case 'pending': return { bg: '#ECEFF1', text: '#37474F', border: '#CFD8DC' };
      default: return { bg: '#FFEBEE', text: '#C62828', border: '#FFCDD2' };
    }
  };

  if (loading) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography>Loading project details...</Typography>
      </Box>
    );
  }

  if (!project) {
    return (
      <Box sx={{ p: 4 }}>
        <Typography color="error">Project not found or access denied.</Typography>
      </Box>
    );
  }

  // Filter verification pending milestones
  const pendingVerifications = milestones.filter(m => m.status === 'pending_verification');

  return (
    <Box sx={{ p: 4, background: '#F4F2EC', minHeight: 'calc(100vh - 120px)' }}>
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate('/mentor/projects')}
        sx={{ mb: 3 }}
      >
        Back to projects
      </Button>

      {/* Project Banner */}
      <Card sx={{ background: '#FAF8F3', border: '1px solid #D6D0C4', borderRadius: '8px', p: 4, mb: 4 }}>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={8}>
            <Typography variant="caption" sx={{ fontFamily: '"JetBrains Mono", monospace', color: '#7D7658', display: 'block', mb: 1 }}>
              PROJECT CODE: {project.project_code}
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>{project.title}</Typography>
            <Typography variant="body2" sx={{ color: '#444444', mb: 2 }}>{project.description}</Typography>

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
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Chip label={project.domain} size="small" sx={{ background: '#FAF8F3', border: '1px solid #D6D0C4', fontWeight: 600 }} />
              {project.stack && project.stack.map(s => (
                <Chip key={s} label={s} size="small" variant="outlined" />
              ))}
            </Box>
          </Grid>
          <Grid item xs={12} sm={4} sx={{ textAlign: 'right' }}>
            <Typography variant="subtitle2" sx={{ color: '#7D7658', mb: 1 }}>PROJECT STATUS</Typography>
            <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              {project.is_overdue && (
                <Chip
                  label="overdue"
                  sx={{
                    background: '#FCECEA',
                    color: '#5E1B1B',
                    border: '1px solid #9E3A36',
                    fontWeight: 700,
                    px: 2,
                    textTransform: 'uppercase'
                  }}
                />
              )}
              <Chip
                label={(project.status || 'planning').replace('_', ' ')}
                sx={{
                  background: '#EEF4EC',
                  color: '#1D401D',
                  border: '1px solid #C4D6C4',
                  fontWeight: 700,
                  px: 2,
                  textTransform: 'uppercase'
                }}
              />
            </Box>
          </Grid>
        </Grid>
      </Card>

      {/* Tabs Menu */}
      <Box sx={{ borderBottom: 1, borderColor: '#D6D0C4', mb: 3 }}>
        <Tabs value={activeTab} onChange={(e, val) => setActiveTab(val)} textColor="primary" indicatorColor="primary">
          <Tab label={`Milestones (${milestones.length})`} />
          <Tab label={`Pending Verifications (${pendingVerifications.length})`} />
          <Tab label={`Assigned Students (${trainees.length})`} />
        </Tabs>
      </Box>

      {/* Milestones Tab */}
      {activeTab === 0 && (
        <Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>Milestone Management</Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleOpenCreateDialog}
            >
              Add Milestone
            </Button>
          </Box>

          <Card sx={{ background: '#FAF8F3', border: '1px solid #D6D0C4', borderRadius: '8px', overflow: 'hidden' }}>
            {milestones.length > 0 ? (
              <TableContainer>
                <Table>
                  <TableHead sx={{ background: '#F4F2EC' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Title</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Description</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Due Date</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Progress</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                      <TableCell sx={{ fontWeight: 700, textAlign: 'right' }}>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {milestones.map((m) => {
                      const colors = getStatusChipColors(m.status);
                      return (
                        <TableRow key={m.id} sx={{ '&:hover': { background: '#FDFBF7' } }}>
                          <TableCell sx={{ fontWeight: 600 }}>{m.title}</TableCell>
                          <TableCell sx={{ maxWidth: 300, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {m.description || '—'}
                          </TableCell>
                          <TableCell>
                            {m.due_date ? new Date(m.due_date).toLocaleString() : '—'}
                          </TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>{m.progress}%</TableCell>
                          <TableCell>
                            <Chip
                              label={(m.status || 'pending').replace('_', ' ')}
                              size="small"
                              sx={{
                                background: colors.bg,
                                color: colors.text,
                                border: `1px solid ${colors.border}`,
                                fontWeight: 600,
                                textTransform: 'capitalize'
                              }}
                            />
                          </TableCell>
                          <TableCell sx={{ textAlign: 'right' }}>
                            <IconButton onClick={() => handleOpenEditDialog(m)} size="small" color="primary" sx={{ mr: 1 }}>
                              <EditIcon />
                            </IconButton>
                            <IconButton onClick={() => handleConfirmDelete(m)} size="small" color="error">
                              <DeleteIcon />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <Box sx={{ p: 6, textAlign: 'center' }}>
                <Typography variant="body2" sx={{ color: '#7D7658', fontStyle: 'italic' }}>
                  No milestones defined yet. Click "Add Milestone" to create one.
                </Typography>
              </Box>
            )}
          </Card>
        </Box>
      )}

      {/* Pending Verifications Tab */}
      {activeTab === 1 && (
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>Pending Student Submissions</Typography>
          <Card sx={{ background: '#FAF8F3', border: '1px solid #D6D0C4', borderRadius: '8px', overflow: 'hidden' }}>
            {pendingVerifications.length > 0 ? (
              <TableContainer>
                <Table>
                  <TableHead sx={{ background: '#F4F2EC' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Milestone Title</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Description</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Due Date</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Action Required</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {pendingVerifications.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell sx={{ fontWeight: 600 }}>{m.title}</TableCell>
                        <TableCell>{m.description || '—'}</TableCell>
                        <TableCell>{m.due_date ? new Date(m.due_date).toLocaleString() : '—'}</TableCell>
                        <TableCell>
                          <Button
                            variant="contained"
                            color="success"
                            size="small"
                            startIcon={<CheckCircleIcon />}
                            onClick={() => handleVerify(m.id, 'approve')}
                            sx={{ mr: 1 }}
                          >
                            Approve
                          </Button>
                          <Button
                            variant="contained"
                            color="error"
                            size="small"
                            startIcon={<CancelIcon />}
                            onClick={() => handleOpenReject(m.id)}
                          >
                            Reject
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <Box sx={{ p: 6, textAlign: 'center' }}>
                <Typography variant="body2" sx={{ color: '#7D7658', fontStyle: 'italic' }}>
                  No pending milestone submissions to verify.
                </Typography>
              </Box>
            )}
          </Card>
        </Box>
      )}

      {/* Assigned Students Tab */}
      {activeTab === 2 && (
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>Assigned Students</Typography>
          <Card sx={{ background: '#FAF8F3', border: '1px solid #D6D0C4', borderRadius: '8px', overflow: 'hidden' }}>
            {trainees.length > 0 ? (
              <TableContainer>
                <Table>
                  <TableHead sx={{ background: '#F4F2EC' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Roll Number</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Name</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Email</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Phone</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Leader Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {trainees.map((t) => (
                      <TableRow key={t.id}>
                        <TableCell sx={{ fontFamily: '"JetBrains Mono", monospace' }}>{t.trainee?.roll_number || '-'}</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{[t.trainee?.first_name, t.trainee?.last_name].filter(Boolean).join(' ') || '-'}</TableCell>
                        <TableCell>{t.trainee?.email || '-'}</TableCell>
                        <TableCell>{t.trainee?.phone || '-'}</TableCell>
                        <TableCell>
                          {t.is_leader ? (
                            <Chip label="Leader" size="small" color="primary" />
                          ) : (
                            <Typography variant="caption" sx={{ color: '#7D7658' }}>Member</Typography>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <Box sx={{ p: 6, textAlign: 'center' }}>
                <Typography variant="body2" sx={{ color: '#7D7658', fontStyle: 'italic' }}>
                  No students assigned to this project yet.
                </Typography>
              </Box>
            )}
          </Card>
        </Box>
      )}

      {/* Add / Edit Milestone Dialog */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} fullWidth maxWidth="sm">
        <DialogTitle sx={{ fontWeight: 700 }}>
          {editingMilestone ? 'Edit Milestone' : 'Add New Milestone'}
        </DialogTitle>
        <DialogContent>
          {errorMsg && <Alert severity="error" sx={{ mb: 2 }}>{errorMsg}</Alert>}
          <TextField
            label="Milestone Title"
            fullWidth
            required
            size="small"
            value={formTitle}
            onChange={(e) => setFormTitle(e.target.value)}
            sx={{ my: 2 }}
          />
          <TextField
            label="Description"
            fullWidth
            multiline
            rows={3}
            size="small"
            value={formDesc}
            onChange={(e) => setFormDesc(e.target.value)}
            sx={{ mb: 2 }}
          />
          <TextField
            label="Due Date & Time"
            type="datetime-local"
            fullWidth
            size="small"
            value={formDueDate}
            onChange={(e) => setFormDueDate(e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{ mb: 2 }}
          />
          {editingMilestone && (
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <TextField
                  select
                  label="Status"
                  fullWidth
                  SelectProps={{ native: true }}
                  size="small"
                  value={formStatus}
                  onChange={(e) => handleFormStatusChange(e.target.value)}
                  sx={{ mb: 2 }}
                >
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="pending_verification">Pending Verification</option>
                  <option value="completed">Completed</option>
                  <option value="overdue">Overdue</option>
                </TextField>
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="Progress (%)"
                  type="number"
                  fullWidth
                  size="small"
                  value={formProgress}
                  onChange={(e) => handleFormProgressChange(Math.min(100, Math.max(0, parseInt(e.target.value) || 0)))}
                  sx={{ mb: 2 }}
                />
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
          <Button onClick={handleSaveMilestone} variant="contained">
            Save Milestone
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Milestone Dialog */}
      <Dialog open={openDeleteDialog} onClose={() => setOpenDeleteDialog(false)}>
        <DialogTitle sx={{ fontWeight: 700 }}>Delete Milestone</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete the milestone "{milestoneToDelete?.title}"? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpenDeleteDialog(false)}>Cancel</Button>
          <Button onClick={handleDeleteMilestone} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* Rejection / Request Changes Dialog */}
      <Dialog open={openRejectDialog} onClose={() => setOpenRejectDialog(false)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 700 }}>Request Changes / Reject Milestone</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 2, color: '#666' }}>
            Please specify the adjusted progress percentage and any review comments for the trainee.
          </Typography>
          <TextField
            label="Adjusted Progress (%)"
            type="number"
            fullWidth
            size="small"
            value={rejectProgress}
            onChange={(e) => setRejectProgress(Math.min(99, Math.max(0, parseInt(e.target.value) || 0)))}
            inputProps={{ min: 0, max: 99 }}
            sx={{ my: 2 }}
          />
          <TextField
            label="Mentor Comments / Feedback"
            fullWidth
            multiline
            rows={3}
            size="small"
            value={rejectFeedback}
            onChange={(e) => setRejectFeedback(e.target.value)}
            placeholder="Explain why the milestone was rejected (optional)..."
            sx={{ mb: 2 }}
          />
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpenRejectDialog(false)}>Cancel</Button>
          <Button onClick={handleConfirmReject} color="error" variant="contained">
            Submit Rejection
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
