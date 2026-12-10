import React, { useState, useEffect } from 'react';
import {
  Box, Card, Typography, Button, LinearProgress, Chip, TextField,
  MenuItem, Select, CircularProgress, Dialog, DialogTitle, DialogContent,
  DialogActions, FormControl, InputLabel, Snackbar, Alert, FormControlLabel, Switch
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { projectsApi, settingsApi, traineesApi } from '../../api/portalApi';
import { Breadcrumb, PageHeader } from '../../components/UIComponents';
import { validateLength, validateEnum, sanitizeErrorMessage } from '../../utils/security';

const statusColors = { in_progress: '#B8960C', planning: '#3D5A80', completed: '#1E3A8A' };
const statusLabels = { in_progress: 'In Progress', planning: 'Planning', completed: 'Completed' };

export function ProjectsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isReadOnly = user?.role === 'activity_monitor';
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' });
  const [showArchived, setShowArchived] = useState(false);
  const [activeBatchId, setActiveBatchId] = useState('');
  const [activeBatchStatus, setActiveBatchStatus] = useState('active');
  const [domains, setDomains] = useState([]);

  // Assignment Modal
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [trainees, setTrainees] = useState([]);
  const [assignment, setAssignment] = useState({
    projectId: '',
    traineeId: '',
    deadline: ''
  });

  // Create Project Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newProject, setNewProject] = useState({
    project_code: '',
    title: '',
    description: '',
    domain: '',
    system_domain: 'Software',
    team: 1,
    stack: ''
  });

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const params = {};
      if (showArchived) params.is_archived = 'all';
      const res = await projectsApi.list(params);
      setProjects(res.data.results || res.data || []);
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: 'Failed to load projects.', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const fetchActiveBatch = async () => {
    try {
      const res = await settingsApi.get();
      if (res && res.data) {
        setActiveBatchId(res.data.batch_identifier || '');
        setActiveBatchStatus(res.data.active_batch_status || 'active');
        setDomains(res.data.domains || []);
      }
    } catch (err) {
      console.error('Failed to load active batch settings:', err);
    }
  };

  useEffect(() => {
    fetchActiveBatch();
    fetchProjects();
  }, [showArchived]);

  const handleOpenAssign = async (projectId) => {
    setAssignment({ projectId, traineeId: '', deadline: '' });
    try {
      const res = await traineesApi.list({ unassigned: true });
      setTrainees(res.data.results || res.data || []);
      setIsAssignOpen(true);
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: 'Failed to fetch trainee list for assignment.', severity: 'error' });
    }
  };

  const handleAssignSubmit = async () => {
    if (!assignment.traineeId) {
      setToast({ open: true, message: 'Please select a trainee.', severity: 'warning' });
      return;
    }
    try {
      setLoading(true);
      await projectsApi.assign(assignment.projectId, assignment.traineeId, assignment.deadline || null);
      setToast({ open: true, message: 'Trainee assigned to project successfully.', severity: 'success' });
      setIsAssignOpen(false);
      fetchProjects();
    } catch (err) {
      console.error(err);
      const msg = err.response?.data?.message || 'Failed to assign trainee.';
      setToast({ open: true, message: msg, severity: 'error' });
      setLoading(false);
    }
  };

  const handleCreateProject = async () => {
    if (activeBatchStatus === 'completed') {
      setToast({ open: true, message: 'Cannot add a project to a completed batch.', severity: 'error' });
      return;
    }
    const { project_code, title, description, domain, system_domain, team, stack } = newProject;
    if (!project_code || !title || !description) {
      setToast({ open: true, message: 'Please fill in all required fields.', severity: 'warning' });
      return;
    }
    if (!validateLength(project_code, 1, 20) || !project_code.match(/^[a-zA-Z0-9_\-\/\\: ]{1,20}$/)) {
      setToast({ open: true, message: 'Project code must be 1-20 alphanumeric characters, spaces, hyphens, slashes, or underscores.', severity: 'warning' });
      return;
    }
    if (!validateLength(title, 1, 200)) {
      setToast({ open: true, message: 'Project title must be under 200 characters.', severity: 'warning' });
      return;
    }
    if (!validateLength(description, 1, 2000)) {
      setToast({ open: true, message: 'Description must be under 2000 characters.', severity: 'warning' });
      return;
    }
    if (!validateEnum(domain, domains)) {
      setToast({ open: true, message: `Invalid domain selection. Must be one of: ${domains.join(', ')}`, severity: 'warning' });
      return;
    }
    if (!validateEnum(system_domain, ['Hardware', 'Software'])) {
      setToast({ open: true, message: 'Invalid system domain selection.', severity: 'warning' });
      return;
    }
    const teamSize = parseInt(team, 10);
    if (isNaN(teamSize) || teamSize < 1 || teamSize > 10) {
      setToast({ open: true, message: 'Recommended team size must be between 1 and 10.', severity: 'warning' });
      return;
    }
    if (stack && !validateLength(stack, 0, 500)) {
      setToast({ open: true, message: 'Technology stack list must be under 500 characters.', severity: 'warning' });
      return;
    }

    try {
      setLoading(true);
      const stackList = (stack || '').split(',').map(s => s.trim()).filter(Boolean);
      await projectsApi.create({
        ...newProject,
        team: teamSize,
        stack: stackList
      });
      setToast({ open: true, message: 'Project created successfully.', severity: 'success' });
      setIsCreateOpen(false);
      setNewProject({
        project_code: '',
        title: '',
        description: '',
        domain: domains.length > 0 ? domains[0] : '',
        system_domain: 'Software',
        team: 1,
        stack: ''
      });
      fetchProjects();
      window.dispatchEvent(new Event('projectsUpdated'));
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: sanitizeErrorMessage(err, 'Failed to create project.'), severity: 'error' });
      setLoading(false);
    }
  };

  const handleToggleArchive = async (id, isArchived) => {
    try {
      setLoading(true);
      if (isArchived) {
        await projectsApi.unarchive(id);
        setToast({ open: true, message: 'Project unarchived.', severity: 'success' });
      } else {
        await projectsApi.archive(id);
        setToast({ open: true, message: 'Project archived.', severity: 'success' });
      }
      fetchProjects();
      window.dispatchEvent(new Event('projectsUpdated'));
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: 'Failed to update archive status.', severity: 'error' });
      setLoading(false);
    }
  };

  return (
    <Box>
      <Breadcrumb items={[{ label: 'Dashboard', onClick: () => navigate(isReadOnly ? '/monitor' : '/admin') }, { label: 'Projects' }]} />
      <PageHeader
        title="Project Management"
        subtitle={`${projects.length} capstone projects active in Batch ${activeBatchId || '...'}`}
        actions={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <FormControlLabel
              control={<Switch checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} size="small" />}
              label={<Typography variant="body2" sx={{ fontWeight: 600 }}>Show Archived</Typography>}
            />
            {!isReadOnly && (
              <Button 
                variant="contained" 
                size="small" 
                onClick={() => setIsCreateOpen(true)}
                disabled={activeBatchStatus === 'completed'}
              >
                + Add Project
              </Button>
            )}
          </Box>
        }
      />

      {loading && projects.length === 0 ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress sx={{ color: '#4B5D3A' }} /></Box>
      ) : (
        <Box sx={{ display: 'grid', gap: 2 }}>
          {projects.length > 0 ? (
            projects.map(p => (
              <Card key={p.id} 
                onClick={() => navigate(isReadOnly ? `/monitor/projects/${p.id}` : `/admin/projects/${p.id}`)}
                sx={{ 
                  background: '#ffffff',
                  borderRadius: '16px',
                  boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
                  border: '1px solid #D6D0C4',
                  p: 2.5,
                  borderLeft: `4px solid ${statusColors[p.status] || '#4B5D3A'}`,
                  cursor: 'pointer',
                  '&:hover': { background: '#EAE6DB' },
                  transition: 'background 0.2s'
                }}
              >
                <div className="flex flex-col h-full">
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.25, flexWrap: 'wrap', gap: 1 }}>
                    <Box>
                      <Typography variant="h6">{p.title}</Typography>
                      <Typography variant="caption">{p.project_code} · Team of {p.team} · {p.domain} Domain</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 0.75, alignItems: 'center' }}>
                      <Chip
                        label={statusLabels[p.status] || p.status}
                        size="small"
                        sx={{
                          background: `${statusColors[p.status]}22`,
                          color: statusColors[p.status],
                          fontWeight: 700,
                          fontSize: '0.7rem'
                        }}
                      />
                      {p.score !== undefined && p.score !== null && (
                        <Chip label={`Score: ${p.score}/100`} size="small" sx={{ background: '#EEF2E8', color: '#4B5D3A', fontWeight: 700, fontSize: '0.7rem' }} />
                      )}
                      <Button variant="contained" size="small" sx={{ fontSize: '0.65rem', py: 0.25, background: '#4B5D3A', color: 'white', '&:hover': { background: '#3D4A2F' } }} onClick={(e) => { e.stopPropagation(); navigate(isReadOnly ? `/monitor/projects/${p.id}` : `/admin/projects/${p.id}`); }}>Open</Button>
                      {!isReadOnly && (
                        <>
                          <Button variant="outlined" size="small" sx={{ fontSize: '0.65rem', py: 0.25 }} onClick={(e) => { e.stopPropagation(); handleOpenAssign(p.id); }}>Assign</Button>
                          <Button variant="outlined" size="small" color="secondary" sx={{ fontSize: '0.65rem', py: 0.25 }} onClick={(e) => { e.stopPropagation(); handleToggleArchive(p.id, p.is_archived); }}>
                            {p.is_archived ? 'Unarchive' : 'Archive'}
                          </Button>
                        </>
                      )}
                    </Box>
                  </Box>
                  <Typography variant="body2" sx={{ color: '#445566', mb: 1.75, lineHeight: 1.65 }}>{p.description}</Typography>
                  <Box sx={{ mb: 1.5 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="caption">Progress</Typography>
                      <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: statusColors[p.status] || '#4B5D3A' }}>{p.progress}%</Typography>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={p.progress}
                      sx={{
                        height: 7,
                        borderRadius: 10,
                        background: '#EBF0F5',
                        '& .MuiLinearProgress-bar': { background: statusColors[p.status] || '#4B5D3A', borderRadius: 10 }
                      }}
                    />
                  </Box>
                  <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
                    {p.stack && p.stack.map(s => <Chip key={s} label={s} size="small" sx={{ background: '#EBF0F5', color: '#445566', fontWeight: 600, fontSize: '0.68rem' }} />)}
                  </Box>
                </div>
              </Card>
            ))
          ) : (
            <Typography variant="body2" sx={{ color: '#7A8B99', textAlign: 'center', py: 4 }}>No projects available.</Typography>
          )}
        </Box>
      )}

      {/* Assign Trainee Modal */}
      <Dialog open={isAssignOpen} onClose={() => setIsAssignOpen(false)}>
        <DialogTitle sx={{ fontWeight: 800 }}>Assign Trainee to Project</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, pt: 3, minWidth: 320 }}>
          <FormControl size="small" fullWidth>
            <InputLabel>Select Trainee</InputLabel>
            <Select
              value={assignment.traineeId}
              label="Select Trainee"
              onChange={e => setAssignment({ ...assignment, traineeId: e.target.value })}
            >
              {trainees.length === 0 && (
                <MenuItem disabled value="">No unassigned trainees available</MenuItem>
              )}
              {trainees.map(t => (
                <MenuItem key={t.id} value={t.id}>{t.roll_number} - {t.full_name} ({t.domain})</MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            label="Deadline Override (Optional)"
            type="date"
            InputLabelProps={{ shrink: true }}
            size="small"
            fullWidth
            value={assignment.deadline}
            onChange={e => setAssignment({ ...assignment, deadline: e.target.value })}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsAssignOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleAssignSubmit} sx={{ background: '#4B5D3A', '&:hover': { background: '#3D4A2F' } }}>Assign Trainee</Button>
        </DialogActions>
      </Dialog>

      {/* Create Project Modal */}
      <Dialog open={isCreateOpen} onClose={() => setIsCreateOpen(false)}>
        <DialogTitle sx={{ fontWeight: 800 }}>Create New Project</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, pt: 3, minWidth: 320 }}>
           <TextField
            label="Project Code *"
            placeholder="e.g. Project-xx"
            size="small"
            fullWidth
            value={newProject.project_code}
            onChange={e => setNewProject({ ...newProject, project_code: e.target.value })}
            inputProps={{ maxLength: 20 }}
          />
          <TextField
            label="Project Title *"
            size="small"
            fullWidth
            value={newProject.title}
            onChange={e => setNewProject({ ...newProject, title: e.target.value })}
            inputProps={{ maxLength: 200 }}
          />
          <TextField
            label="Description *"
            multiline
            rows={3}
            size="small"
            fullWidth
            value={newProject.description}
            onChange={e => setNewProject({ ...newProject, description: e.target.value })}
            inputProps={{ maxLength: 2000 }}
          />
          <FormControl size="small" fullWidth>
            <InputLabel>Domain</InputLabel>
            <Select
              value={newProject.domain}
              label="Domain"
              onChange={e => setNewProject({ ...newProject, domain: e.target.value })}
            >
              {domains.map(d => <MenuItem key={d} value={d}>{d}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl size="small" fullWidth>
            <InputLabel>System Domain</InputLabel>
            <Select
              value={newProject.system_domain}
              label="System Domain"
              onChange={e => setNewProject({ ...newProject, system_domain: e.target.value })}
            >
              {['Hardware', 'Software'].map(d => <MenuItem key={d} value={d}>{d}</MenuItem>)}
            </Select>
          </FormControl>
          <TextField
            label="Recommended Team Size"
            type="number"
            size="small"
            fullWidth
            value={newProject.team}
            onChange={e => setNewProject({ ...newProject, team: parseInt(e.target.value) || 1 })}
            inputProps={{ min: 1, max: 10 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsCreateOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCreateProject} sx={{ background: '#4B5D3A', '&:hover': { background: '#3D4A2F' } }}>Create Project</Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={toast.open} autoHideDuration={4000} onClose={() => setToast({ ...toast, open: false })}>
        <Alert severity={toast.severity} onClose={() => setToast({ ...toast, open: false })}>{toast.message}</Alert>
      </Snackbar>
    </Box>
  );
}
