import React, { useState, useEffect } from 'react';
import {
  Box, Grid, Card, CardContent, Typography, Button, Table,
  TableHead, TableBody, TableRow, TableCell, TableContainer,
  Chip, CircularProgress, TextField, MenuItem, Select,
  Snackbar, Alert, Dialog, DialogTitle, DialogContent,
  DialogActions, IconButton, FormControl, InputLabel
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import { useNavigate } from 'react-router-dom';
import { settingsApi, batchesApi } from '../../api/portalApi';
import { Breadcrumb, PageHeader, DomainChip } from '../../components/UIComponents';
import { validateLength, sanitizeErrorMessage, validatePassword, INPUT_LIMITS } from '../../utils/security';
import { authApi } from '../../api/authApi';
import LockIcon from '@mui/icons-material/Lock';



export function SettingsPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' });

  // Password change state
  const [pwdData, setPwdData] = useState({ old_password: '', new_password: '', confirm_password: '' });
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState(false);
  const [settings, setSettings] = useState({
    org_name: 'TT Cell — Army Base Workshop',
    batch_identifier: 'Batch 2024-B',
    min_attendance_threshold: 75,
    academic_year: '2024–2025',
    email_at_risk_alerts: true,
    daily_attendance_summary: true,
    project_deadline_reminders: true,
    new_trainee_registration_alerts: false,
    branches: [],
  });

  const [batches, setBatches] = useState([]);
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [newBatch, setNewBatch] = useState({ batch_id: '', batch_year: new Date().getFullYear(), batch_status: 'active', batch_startdate: '', batch_enddate: '' });
  const [addBatchFormOpen, setAddBatchFormOpen] = useState(false);
  const [editingBatchId, setEditingBatchId] = useState(null);
  const [editingBatchData, setEditingBatchData] = useState({ batch_year: '', batch_status: 'active', batch_startdate: '', batch_enddate: '' });
  const [branchModalOpen, setBranchModalOpen] = useState(false);
  const [newBranch, setNewBranch] = useState('');

  const handleAddBranch = async () => {
    if (!newBranch.trim()) return;
    if (!validateLength(newBranch.trim(), 1, 100)) {
      setToast({ open: true, message: 'Branch name must be under 100 characters.', severity: 'warning' });
      return;
    }
    if ((settings.branches || []).includes(newBranch.trim())) {
      setToast({ open: true, message: 'Branch already exists.', severity: 'warning' });
      return;
    }
    const updatedBranches = [...(settings.branches || []), newBranch.trim()];
    const newSettings = { ...settings, branches: updatedBranches };
    setSettings(newSettings);
    setNewBranch('');
    try {
      await settingsApi.update(newSettings);
      setToast({ open: true, message: 'Branch added successfully.', severity: 'success' });
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: 'Failed to save branch.', severity: 'error' });
    }
  };

  const handleRemoveBranch = async (branchToRemove) => {
    const updatedBranches = (settings.branches || []).filter(b => b !== branchToRemove);
    const newSettings = { ...settings, branches: updatedBranches };
    setSettings(newSettings);
    try {
      await settingsApi.update(newSettings);
      setToast({ open: true, message: 'Branch removed successfully.', severity: 'success' });
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: 'Failed to remove branch.', severity: 'error' });
    }
  };

  const [domainModalOpen, setDomainModalOpen] = useState(false);
  const [newDomain, setNewDomain] = useState('');

  const handleAddDomain = async () => {
    if (!newDomain.trim()) return;
    if (!validateLength(newDomain.trim(), 1, 100)) {
      setToast({ open: true, message: 'Domain name must be under 100 characters.', severity: 'warning' });
      return;
    }
    if ((settings.domains || []).includes(newDomain.trim())) {
      setToast({ open: true, message: 'Domain already exists.', severity: 'warning' });
      return;
    }
    const updatedDomains = [...(settings.domains || []), newDomain.trim()];
    const newSettings = { ...settings, domains: updatedDomains };
    setSettings(newSettings);
    setNewDomain('');
    try {
      await settingsApi.update(newSettings);
      setToast({ open: true, message: 'Domain added successfully.', severity: 'success' });
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: 'Failed to save domain.', severity: 'error' });
    }
  };

  const handleRemoveDomain = async (domainToRemove) => {
    const updatedDomains = (settings.domains || []).filter(d => d !== domainToRemove);
    const newSettings = { ...settings, domains: updatedDomains };
    setSettings(newSettings);
    try {
      await settingsApi.update(newSettings);
      setToast({ open: true, message: 'Domain removed successfully.', severity: 'success' });
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: 'Failed to remove domain.', severity: 'error' });
    }
  };

  const [departmentModalOpen, setDepartmentModalOpen] = useState(false);
  const [newDepartment, setNewDepartment] = useState('');

  const handleAddDepartment = async () => {
    if (!newDepartment.trim()) return;
    if (!validateLength(newDepartment.trim(), 1, 100)) {
      setToast({ open: true, message: 'Department name must be under 100 characters.', severity: 'warning' });
      return;
    }
    if ((settings.departments || []).includes(newDepartment.trim())) {
      setToast({ open: true, message: 'Department already exists.', severity: 'warning' });
      return;
    }
    const updatedDepartments = [...(settings.departments || []), newDepartment.trim()];
    const newSettings = { ...settings, departments: updatedDepartments };
    setSettings(newSettings);
    setNewDepartment('');
    try {
      await settingsApi.update(newSettings);
      setToast({ open: true, message: 'Department added successfully.', severity: 'success' });
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: 'Failed to save department.', severity: 'error' });
    }
  };

  const handleRemoveDepartment = async (deptToRemove) => {
    const updatedDepartments = (settings.departments || []).filter(d => d !== deptToRemove);
    const newSettings = { ...settings, departments: updatedDepartments };
    setSettings(newSettings);
    try {
      await settingsApi.update(newSettings);
      setToast({ open: true, message: 'Department removed successfully.', severity: 'success' });
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: 'Failed to remove department.', severity: 'error' });
    }
  };

  async function loadBatches() {
    try {
      const bRes = await batchesApi.list();
      setBatches(bRes.data || []);
    } catch (err) {
      console.error('Failed to load batches:', err);
    }
  }

  useEffect(() => {
    async function load() {
      try {
        const res = await settingsApi.get();
        setSettings(res.data);
        await loadBatches();
      } catch (err) {
        console.error('Failed to load settings:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleSave = async () => {
    const threshold = parseInt(settings.min_attendance_threshold, 10);
    if (isNaN(threshold) || threshold < 0 || threshold > 100) {
      setToast({ open: true, message: 'Min attendance threshold must be between 0 and 100.', severity: 'warning' });
      return;
    }
    if (!validateLength(settings.org_name || '', 1, 200)) {
      setToast({ open: true, message: 'Organisation name must be 1 to 200 characters.', severity: 'warning' });
      return;
    }
    if (settings.academic_year && !settings.academic_year.match(/^\d{4}[-–\/]\d{4}$/)) {
      setToast({ open: true, message: 'Academic year must be in format YYYY-YYYY (e.g. 2024-2025).', severity: 'warning' });
      return;
    }
    setSaving(true);
    try {
      const updateRes = await settingsApi.update({
        ...settings,
        min_attendance_threshold: threshold,
        org_name: (settings.org_name || '').trim(),
        academic_year: (settings.academic_year || '').trim(),
      });
      if (updateRes && updateRes.data) setSettings(updateRes.data);
      setToast({ open: true, message: 'Settings saved successfully.', severity: 'success' });
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: 'Failed to save settings.', severity: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleAddBatch = async () => {
    if (!newBatch.batch_id.trim()) {
      setToast({ open: true, message: 'Batch ID is required.', severity: 'warning' });
      return;
    }
    if (!newBatch.batch_id.match(/^B_\d+$/)) {
      setToast({ open: true, message: 'Batch ID must match pattern B_ followed by digits (e.g. B_2025).', severity: 'warning' });
      return;
    }
    const year = parseInt(newBatch.batch_year, 10);
    if (isNaN(year) || year < 2000 || year > 2100) {
      setToast({ open: true, message: 'Batch year must be between 2000 and 2100.', severity: 'warning' });
      return;
    }
    if (newBatch.batch_startdate && newBatch.batch_enddate && newBatch.batch_startdate > newBatch.batch_enddate) {
      setToast({ open: true, message: 'Start date cannot be after end date.', severity: 'warning' });
      return;
    }
    try {
      const payload = { ...newBatch, batch_year: year };
      if (!payload.batch_startdate) payload.batch_startdate = null;
      if (!payload.batch_enddate) payload.batch_enddate = null;
      await batchesApi.create(payload);
      setToast({ open: true, message: 'Batch created successfully.', severity: 'success' });
      await loadBatches();
      try {
        const res = await settingsApi.get();
        setSettings(res.data);
      } catch (e) { console.error('Failed to refresh settings after batch create:', e); }
      setNewBatch({ batch_id: '', batch_year: new Date().getFullYear(), batch_status: 'active', batch_startdate: '', batch_enddate: '' });
      setAddBatchFormOpen(false);
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: sanitizeErrorMessage(err, 'Failed to create batch.'), severity: 'error' });
    }
  };

  const handleUpdateBatch = async (batchId) => {
    const year = parseInt(editingBatchData.batch_year, 10);
    if (isNaN(year) || year < 2000 || year > 2100) {
      setToast({ open: true, message: 'Batch year must be between 2000 and 2100.', severity: 'warning' });
      return;
    }
    if (editingBatchData.batch_startdate && editingBatchData.batch_enddate && editingBatchData.batch_startdate > editingBatchData.batch_enddate) {
      setToast({ open: true, message: 'Start date cannot be after end date.', severity: 'warning' });
      return;
    }
    try {
      const payload = { ...editingBatchData, batch_year: year };
      if (!payload.batch_startdate) payload.batch_startdate = null;
      if (!payload.batch_enddate) payload.batch_enddate = null;
      await batchesApi.update(batchId, payload);
      setToast({ open: true, message: 'Batch updated successfully.', severity: 'success' });
      await loadBatches();
      try {
        const res = await settingsApi.get();
        setSettings(res.data);
      } catch (e) { console.error('Failed to refresh settings after batch update:', e); }
      setEditingBatchId(null);
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: sanitizeErrorMessage(err, 'Failed to update batch.'), severity: 'error' });
    }
  };

  const handleDeleteBatch = async (batchId) => {
    if (!window.confirm("Are you sure you want to delete this batch? This may affect trainees assigned to it.")) return;
    try {
      await batchesApi.delete(batchId);
      setToast({ open: true, message: 'Batch deleted successfully.', severity: 'success' });
      await loadBatches();
      try {
        const res = await settingsApi.get();
        setSettings(res.data);
      } catch (e) { console.error('Failed to refresh settings after batch delete:', e); }
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: sanitizeErrorMessage(err, 'Failed to delete batch.'), severity: 'error' });
    }
  };

  const handleBatchIdentifierChange = (e) => {
    const selectedBatchId = e.target.value;
    const batch = batches.find(b => b.batch_id === selectedBatchId);
    let newAcademicYear = settings.academic_year;
    
    if (batch && batch.batch_year) {
      newAcademicYear = `${batch.batch_year}-${batch.batch_year + 1}`;
    }
    
    setSettings({ 
      ...settings, 
      batch_identifier: selectedBatchId,
      academic_year: newAcademicYear,
      min_attendance_threshold: batch?.min_attendance_threshold ?? 75
    });
  };

  const handlePwdChange = async (e) => {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess(false);

    if (!pwdData.old_password || !pwdData.new_password || !pwdData.confirm_password) {
      setPwdError("All fields are required");
      return;
    }
    if (!validateLength(pwdData.old_password, 8, INPUT_LIMITS.PASSWORD) || !validateLength(pwdData.new_password, 8, INPUT_LIMITS.PASSWORD)) {
      setPwdError(`Passwords must be between 8 and ${INPUT_LIMITS.PASSWORD} characters.`);
      return;
    }
    if (!validatePassword(pwdData.new_password)) {
      setPwdError("New password must contain at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character.");
      return;
    }
    if (pwdData.new_password !== pwdData.confirm_password) {
      setPwdError("Passwords do not match");
      return;
    }

    setPwdLoading(true);
    try {
      await authApi.changePassword(pwdData.old_password, pwdData.new_password, pwdData.confirm_password);
      setPwdSuccess(true);
      setPwdData({ old_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      setPwdError(err.response?.data?.message || 'Failed to change password. Make sure complexity requirements are met.');
    } finally {
      setPwdLoading(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress sx={{ color: '#4B5D3A' }} />
      </Box>
    );
  }

  return (
    <Box>
      <Breadcrumb items={[{ label: 'Dashboard', onClick: () => navigate('/admin') }, { label: 'Settings' }]} />
      <PageHeader title="Portal Settings" subtitle="Configure system-wide parameters and access controls" />
      <Grid container spacing={2.5}>
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2.5 }}>General Configuration</Typography>
              
              <Box sx={{ mb: 2 }}>
                <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, mb: 0.75 }}>Organisation Name</Typography>
                <TextField
                  size="small"
                  fullWidth
                  value={settings.org_name || ''}
                  onChange={e => setSettings({ ...settings, org_name: e.target.value })}
                  inputProps={{ maxLength: 200 }}
                />
              </Box>

              <Box sx={{ mb: 2 }}>
                <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, mb: 0.75 }}>Current Batch Identifier</Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Select
                    size="small"
                    fullWidth
                    value={settings.batch_identifier || ''}
                    onChange={handleBatchIdentifierChange}
                  >
                    {batches.map(b => (
                      <MenuItem key={b.batch_id} value={b.batch_id}>
                        {b.batch_id} ({b.batch_status})
                      </MenuItem>
                    ))}
                  </Select>
                  <Button
                    variant="outlined"
                    onClick={() => setBatchModalOpen(true)}
                    sx={{ borderColor: '#4B5D3A', color: '#4B5D3A', '&:hover': { borderColor: '#3D4A2F', background: 'rgba(75, 93, 58, 0.04)' } }}
                  >
                    Manage
                  </Button>
                </Box>
                <Typography variant="caption" sx={{ mt: 0.5, display: 'block' }}>
                  Used across all reports, dashboards, and trainee-facing views.
                </Typography>
              </Box>

              <Box sx={{ mb: 2 }}>
                <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, mb: 0.75 }}>Min. Attendance Threshold (%)</Typography>
                <TextField
                  size="small"
                  fullWidth
                  type="number"
                  value={settings.min_attendance_threshold || ''}
                  onChange={e => setSettings({ ...settings, min_attendance_threshold: parseInt(e.target.value) || 0 })}
                  inputProps={{ min: 0, max: 100 }}
                />
                <Typography variant="caption" sx={{ mt: 0.5, display: 'block' }}>
                  Trainees below this trigger an automatic at-risk flag.
                </Typography>
              </Box>

              <Box sx={{ mb: 2 }}>
                <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, mb: 0.75 }}>Academic Year</Typography>
                <TextField
                  size="small"
                  fullWidth
                  value={settings.academic_year || ''}
                  onChange={e => setSettings({ ...settings, academic_year: e.target.value })}
                  inputProps={{ maxLength: 20 }}
                />
              </Box>

              <Button
                variant="contained"
                onClick={handleSave}
                disabled={saving}
                sx={{ background: '#4B5D3A', '&:hover': { background: '#3D4A2F' } }}
              >
                {saving ? 'Saving…' : 'Save Configuration'}
              </Button>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card sx={{ mb: 2.5 }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                <Typography variant="h6">Branch Configuration</Typography>
                <Button variant="outlined" size="small" onClick={() => setBranchModalOpen(true)} sx={{ borderColor: '#4B5D3A', color: '#4B5D3A', '&:hover': { background: 'rgba(75,93,58,0.04)' } }}>Manage Branches</Button>
              </Box>
              <Typography variant="body2" sx={{ color: '#7A8B99', mb: 2 }}>
                Configure the list of available branches for trainees.
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {(settings.branches || []).length > 0 ? (
                  settings.branches.map(b => (
                    <Chip key={b} label={b} size="small" sx={{ background: '#EBF0F5', fontWeight: 600, color: '#445566' }} />
                  ))
                ) : (
                  <Typography variant="caption" sx={{ color: '#A0B0B9' }}>No branches configured.</Typography>
                )}
              </Box>
            </CardContent>
          </Card>

          <Card sx={{ mb: 2.5 }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                <Typography variant="h6">Domain Configuration</Typography>
                <Button variant="outlined" size="small" onClick={() => setDomainModalOpen(true)} sx={{ borderColor: '#4B5D3A', color: '#4B5D3A', '&:hover': { background: 'rgba(75,93,58,0.04)' } }}>Manage Domains</Button>
              </Box>
              <Typography variant="body2" sx={{ color: '#7A8B99', mb: 2 }}>
                Configure the list of available domains for projects and trainees.
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {(settings.domains || []).length > 0 ? (
                  settings.domains.map(d => (
                    <Chip key={d} label={d} size="small" sx={{ background: '#EBF0F5', fontWeight: 600, color: '#445566' }} />
                  ))
                ) : (
                  <Typography variant="caption" sx={{ color: '#A0B0B9' }}>No domains configured.</Typography>
                )}
              </Box>
            </CardContent>
          </Card>

          <Card sx={{ mb: 0 }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                <Typography variant="h6">Department Configuration</Typography>
                <Button variant="outlined" size="small" onClick={() => setDepartmentModalOpen(true)} sx={{ borderColor: '#4B5D3A', color: '#4B5D3A', '&:hover': { background: 'rgba(75,93,58,0.04)' } }}>Manage Departments</Button>
              </Box>
              <Typography variant="body2" sx={{ color: '#7A8B99', mb: 2 }}>
                Configure the list of available departments for mentors.
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {(settings.departments || []).length > 0 ? (
                  settings.departments.map(d => (
                    <Chip key={d} label={d} size="small" sx={{ background: '#EBF0F5', fontWeight: 600, color: '#445566' }} />
                  ))
                ) : (
                  <Typography variant="caption" sx={{ color: '#A0B0B9' }}>No departments configured.</Typography>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                <Box sx={{ width: 40, height: 40, borderRadius: '4px', background: '#FDF8E2', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #F9E79F' }}>
                  <LockIcon sx={{ color: '#B8960C' }} />
                </Box>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>Security & Credentials</Typography>
                  <Typography variant="caption" sx={{ color: '#7D7658' }}>Change your password here. Complex rules apply.</Typography>
                </Box>
              </Box>

              {pwdError && <Alert severity="error" sx={{ mb: 2.5 }}>{pwdError}</Alert>}
              {pwdSuccess && <Alert severity="success" sx={{ mb: 2.5 }}>Password updated successfully!</Alert>}

              <form onSubmit={handlePwdChange}>
                <TextField
                  label="Old Password"
                  type="password"
                  fullWidth
                  size="small"
                  value={pwdData.old_password}
                  onChange={e => setPwdData({ ...pwdData, old_password: e.target.value })}
                  disabled={pwdLoading}
                  sx={{ mb: 2 }}
                />
                <TextField
                  label="New Password"
                  type="password"
                  fullWidth
                  size="small"
                  value={pwdData.new_password}
                  onChange={e => setPwdData({ ...pwdData, new_password: e.target.value })}
                  disabled={pwdLoading}
                  sx={{ mb: 2 }}
                />
                <TextField
                  label="Confirm New Password"
                  type="password"
                  fullWidth
                  size="small"
                  value={pwdData.confirm_password}
                  onChange={e => setPwdData({ ...pwdData, confirm_password: e.target.value })}
                  disabled={pwdLoading}
                  sx={{ mb: 3 }}
                />
                <Button type="submit" variant="contained" disabled={pwdLoading} sx={{ background: '#4B5D3A', '&:hover': { background: '#3D4A2F' } }}>
                  {pwdLoading ? 'Saving...' : 'Update Password'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Manage Branches Dialog */}
      <Dialog open={branchModalOpen} onClose={() => setBranchModalOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          Manage Branches
          <IconButton onClick={() => setBranchModalOpen(false)} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
            <TextField
              label="New Branch Name"
              size="small"
              fullWidth
              value={newBranch}
              onChange={e => setNewBranch(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAddBranch()}
              inputProps={{ maxLength: 100 }}
            />
            <Button variant="contained" onClick={handleAddBranch} sx={{ background: '#4B5D3A', '&:hover': { background: '#3D4A2F' } }}>
              Add
            </Button>
          </Box>
          <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 700 }}>Current Branches</Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {(settings.branches || []).map(b => (
              <Box key={b} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1, border: '1px solid #EBF0F5', borderRadius: 1 }}>
                <Typography>{b}</Typography>
                <IconButton size="small" color="error" onClick={() => handleRemoveBranch(b)}>
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </Box>
            ))}
            {(settings.branches || []).length === 0 && (
              <Typography variant="body2" sx={{ color: '#7A8B99', fontStyle: 'italic' }}>No branches added yet.</Typography>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBranchModalOpen(false)}>Done</Button>
        </DialogActions>
      </Dialog>

      {/* Manage Domains Dialog */}
      <Dialog open={domainModalOpen} onClose={() => setDomainModalOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          Manage Domains
          <IconButton onClick={() => setDomainModalOpen(false)} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
            <TextField
              label="New Domain Name"
              size="small"
              fullWidth
              value={newDomain}
              onChange={e => setNewDomain(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAddDomain()}
              inputProps={{ maxLength: 100 }}
            />
            <Button variant="contained" onClick={handleAddDomain} sx={{ background: '#4B5D3A', '&:hover': { background: '#3D4A2F' } }}>
              Add
            </Button>
          </Box>
          <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 700 }}>Current Domains</Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {(settings.domains || []).map(d => (
              <Box key={d} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1, border: '1px solid #EBF0F5', borderRadius: 1 }}>
                <Typography>{d}</Typography>
                <IconButton size="small" color="error" onClick={() => handleRemoveDomain(d)}>
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </Box>
            ))}
            {(settings.domains || []).length === 0 && (
              <Typography variant="body2" sx={{ color: '#7A8B99', fontStyle: 'italic' }}>No domains added yet.</Typography>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDomainModalOpen(false)}>Done</Button>
        </DialogActions>
      </Dialog>

      {/* Manage Departments Dialog */}
      <Dialog open={departmentModalOpen} onClose={() => setDepartmentModalOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          Manage Departments
          <IconButton onClick={() => setDepartmentModalOpen(false)} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
            <TextField
              label="New Department Name"
              size="small"
              fullWidth
              value={newDepartment}
              onChange={e => setNewDepartment(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAddDepartment()}
              inputProps={{ maxLength: 100 }}
            />
            <Button variant="contained" onClick={handleAddDepartment} sx={{ background: '#4B5D3A', '&:hover': { background: '#3D4A2F' } }}>
              Add
            </Button>
          </Box>
          <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 700 }}>Current Departments</Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {(settings.departments || []).map(d => (
              <Box key={d} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1, border: '1px solid #EBF0F5', borderRadius: 1 }}>
                <Typography>{d}</Typography>
                <IconButton size="small" color="error" onClick={() => handleRemoveDepartment(d)}>
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </Box>
            ))}
            {(settings.departments || []).length === 0 && (
              <Typography variant="body2" sx={{ color: '#7A8B99', fontStyle: 'italic' }}>No departments added yet.</Typography>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDepartmentModalOpen(false)}>Done</Button>
        </DialogActions>
      </Dialog>

      {/* Manage Batches Dialog */}
      <Dialog open={batchModalOpen} onClose={() => setBatchModalOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          Manage Batches
          <IconButton onClick={() => setBatchModalOpen(false)} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Existing Batches</Typography>
            <Button
              variant="contained"
              size="small"
              startIcon={<AddIcon />}
              onClick={() => setAddBatchFormOpen(!addBatchFormOpen)}
              sx={{ background: '#4B5D3A', '&:hover': { background: '#3D4A2F' } }}
            >
              Add Batch
            </Button>
          </Box>

          {addBatchFormOpen && (
            <Card variant="outlined" sx={{ mb: 3, p: 2, background: '#FAF8F3' }}>
              <Typography sx={{ fontWeight: 700, mb: 2 }}>Create New Batch</Typography>
              <Grid container spacing={2} alignItems="center">
                <Grid item xs={12} sm={4}>
                  <TextField
                    label="Batch ID"
                    size="small"
                    placeholder="e.g. B_2025"
                    fullWidth
                    value={newBatch.batch_id}
                    onChange={e => setNewBatch({ ...newBatch, batch_id: e.target.value })}
                    helperText="Must match B_ followed by digits"
                    inputProps={{ maxLength: 15 }}
                  />
                </Grid>
                <Grid item xs={12} sm={3}>
                  <TextField
                    label="Batch Year"
                    size="small"
                    type="number"
                    fullWidth
                    value={newBatch.batch_year}
                    onChange={e => setNewBatch({ ...newBatch, batch_year: parseInt(e.target.value) || new Date().getFullYear() })}
                    inputProps={{ min: 2000, max: 2100 }}
                  />
                </Grid>
                <Grid item xs={12} sm={3}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Status</InputLabel>
                    <Select
                      value={newBatch.batch_status}
                      label="Status"
                      onChange={e => setNewBatch({ ...newBatch, batch_status: e.target.value })}
                    >
                      <MenuItem value="active">Active</MenuItem>
                      <MenuItem value="completed">Completed</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={3}>
                  <TextField
                    label="Threshold (%)"
                    size="small"
                    type="number"
                    fullWidth
                    value={newBatch.min_attendance_threshold || 75}
                    onChange={e => setNewBatch({ ...newBatch, min_attendance_threshold: parseInt(e.target.value) || 75 })}
                    inputProps={{ min: 0, max: 100 }}
                  />
                </Grid>
                <Grid item xs={12} sm={3}>
                  <TextField
                    label="Start Date"
                    size="small"
                    type="date"
                    fullWidth
                    InputLabelProps={{ shrink: true }}
                    value={newBatch.batch_startdate}
                    onChange={e => setNewBatch({ ...newBatch, batch_startdate: e.target.value })}
                  />
                </Grid>
                <Grid item xs={12} sm={3}>
                  <TextField
                    label="End Date"
                    size="small"
                    type="date"
                    fullWidth
                    InputLabelProps={{ shrink: true }}
                    value={newBatch.batch_enddate}
                    onChange={e => setNewBatch({ ...newBatch, batch_enddate: e.target.value })}
                  />
                </Grid>
                <Grid item xs={12} sm={2} sx={{ display: 'flex', gap: 1 }}>
                  <Button variant="contained" size="small" onClick={handleAddBatch} sx={{ background: '#4B5D3A', '&:hover': { background: '#3D4A2F' } }}>
                    Save
                  </Button>
                  <Button variant="outlined" size="small" onClick={() => setAddBatchFormOpen(false)}>
                    Cancel
                  </Button>
                </Grid>
              </Grid>
            </Card>
          )}

          <TableContainer>
            <Table size="small">
              <TableHead sx={{ background: '#EBE9E1' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Batch ID</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Year</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Threshold</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Start Date</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>End Date</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {batches.map(b => {
                  const isEditing = editingBatchId === b.batch_id;
                  return (
                    <TableRow key={b.batch_id}>
                      <TableCell sx={{ fontFamily: 'JetBrains Mono', fontWeight: 600 }}>{b.batch_id}</TableCell>
                      <TableCell>
                        {isEditing ? (
                          <TextField
                            size="small"
                            type="number"
                            value={editingBatchData.batch_year}
                            onChange={e => setEditingBatchData({ ...editingBatchData, batch_year: parseInt(e.target.value) || 0 })}
                            sx={{ width: 100 }}
                            inputProps={{ min: 2000, max: 2100 }}
                          />
                        ) : b.batch_year}
                      </TableCell>
                      <TableCell>
                        {isEditing ? (
                          <Select
                            size="small"
                            value={editingBatchData.batch_status}
                            onChange={e => setEditingBatchData({ ...editingBatchData, batch_status: e.target.value })}
                          >
                            <MenuItem value="active">Active</MenuItem>
                            <MenuItem value="completed">Completed</MenuItem>
                          </Select>
                        ) : (
                          <Chip
                            label={b.batch_status.toUpperCase()}
                            size="small"
                            color={b.batch_status === 'active' ? 'success' : 'default'}
                            sx={{ fontWeight: 700, fontSize: '0.65rem' }}
                          />
                        )}
                      </TableCell>
                      <TableCell>
                        {isEditing ? (
                          <TextField
                            size="small"
                            type="number"
                            value={editingBatchData.min_attendance_threshold}
                            onChange={e => setEditingBatchData({ ...editingBatchData, min_attendance_threshold: parseInt(e.target.value) || 75 })}
                            sx={{ width: 80 }}
                            inputProps={{ min: 0, max: 100 }}
                          />
                        ) : (
                          `${b.min_attendance_threshold ?? 75}%`
                        )}
                      </TableCell>
                      <TableCell>
                        {isEditing ? (
                          <TextField
                            size="small"
                            type="date"
                            InputLabelProps={{ shrink: true }}
                            value={editingBatchData.batch_startdate ? editingBatchData.batch_startdate.split('T')[0] : ''}
                            onChange={e => setEditingBatchData({ ...editingBatchData, batch_startdate: e.target.value })}
                            sx={{ width: 130 }}
                          />
                        ) : (
                          b.batch_startdate ? new Date(b.batch_startdate).toLocaleDateString() : 'N/A'
                        )}
                      </TableCell>
                      <TableCell>
                        {isEditing ? (
                          <TextField
                            size="small"
                            type="date"
                            InputLabelProps={{ shrink: true }}
                            value={editingBatchData.batch_enddate ? editingBatchData.batch_enddate.split('T')[0] : ''}
                            onChange={e => setEditingBatchData({ ...editingBatchData, batch_enddate: e.target.value })}
                            sx={{ width: 130 }}
                          />
                        ) : (
                          b.batch_enddate ? new Date(b.batch_enddate).toLocaleDateString() : 'N/A'
                        )}
                      </TableCell>
                      <TableCell align="right">
                        {isEditing ? (
                          <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
                            <Button variant="contained" color="success" size="small" onClick={() => handleUpdateBatch(b.batch_id)}>
                              Save
                            </Button>
                            <Button variant="outlined" size="small" onClick={() => setEditingBatchId(null)}>
                              Cancel
                            </Button>
                          </Box>
                        ) : (
                          <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
                            <IconButton
                              size="small"
                              onClick={() => {
                                setEditingBatchId(b.batch_id);
                                setEditingBatchData({ 
                                  batch_year: b.batch_year, 
                                  batch_status: b.batch_status,
                                  batch_startdate: b.batch_startdate || '',
                                  batch_enddate: b.batch_enddate || ''
                                });
                              }}
                              sx={{ color: '#4B5D3A' }}
                            >
                              <EditIcon fontSize="small" />
                            </IconButton>
                            <IconButton
                              size="small"
                              onClick={() => handleDeleteBatch(b.batch_id)}
                              sx={{ color: '#C0392B' }}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Box>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBatchModalOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={toast.open} autoHideDuration={4000} onClose={() => setToast({ ...toast, open: false })}>
        <Alert severity={toast.severity} onClose={() => setToast({ ...toast, open: false })}>{toast.message}</Alert>
      </Snackbar>
    </Box>
  );
}
