import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, IconButton, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, Alert, Chip, Grid, Paper, Tooltip,
  CircularProgress, Snackbar, Select, MenuItem, FormControl, InputLabel
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import AddIcon from '@mui/icons-material/Add';
import VpnKeyIcon from '@mui/icons-material/VpnKey';
import ToggleOnIcon from '@mui/icons-material/ToggleOn';
import ToggleOffIcon from '@mui/icons-material/ToggleOff';
import { activityMonitorsApi, settingsApi } from '../../api/portalApi';
import { authApi } from '../../api/authApi';
import { validateLength, INPUT_LIMITS } from '../../utils/security';
import { PageHeader, StatusChip } from '../../components/UIComponents';

export default function ActivityMonitorsPage() {
  const [monitors, setMonitors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' });

  // Form Modal State
  const [openDialog, setOpenDialog] = useState(false);
  const [editingMonitor, setEditingMonitor] = useState(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneNo, setPhoneNo] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('');
  const [designation, setDesignation] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Delete & Reset password states
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [monitorToDelete, setMonitorToDelete] = useState(null);
  const [openResetDialog, setOpenResetDialog] = useState(false);
  const [monitorToReset, setMonitorToReset] = useState(null);
  const [resetSuccessMsg, setResetSuccessMsg] = useState('');

  const fetchMonitorsAndSettings = async () => {
    setLoading(true);
    try {
      const [monitorsRes, settingsRes] = await Promise.all([
        activityMonitorsApi.list(),
        settingsApi.get()
      ]);
      setMonitors(monitorsRes.data || []);
      setDepartments(settingsRes.data?.departments || []);
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: 'Failed to load data.', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMonitorsAndSettings();
  }, []);

  const handleOpenCreateDialog = () => {
    setEditingMonitor(null);
    setFirstName('');
    setLastName('');
    setPhoneNo('');
    setEmail('');
    setDepartment('');
    setDesignation('');
    setErrorMsg('');
    setOpenDialog(true);
  };

  const handleOpenEditDialog = (m) => {
    setEditingMonitor(m);
    setFirstName(m.first_name);
    setLastName(m.last_name || '');
    setPhoneNo(m.phone_no);
    setEmail(m.email);
    setDepartment(m.department);
    setDesignation(m.designation);
    setErrorMsg('');
    setOpenDialog(true);
  };

  const handleSaveMonitor = async () => {
    setErrorMsg('');
    if (!firstName.trim() || !phoneNo.trim() || !email.trim() || !department.trim() || !designation.trim()) {
      setErrorMsg('Please fill in all required fields.');
      return;
    }

    if (!validateLength(firstName, 1, INPUT_LIMITS.NAME) || (lastName && !validateLength(lastName, 0, INPUT_LIMITS.NAME))) {
      setErrorMsg(`Names must be valid lengths (max ${INPUT_LIMITS.NAME} characters).`);
      return;
    }

    if (!/^\d{10}$/.test(phoneNo.trim())) {
      setErrorMsg('Phone number must be exactly 10 digits.');
      return;
    }

    const payload = {
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      phone_no: phoneNo.trim(),
      email: email.trim().toLowerCase(),
      department: department.trim(),
      designation: designation.trim()
    };

    setSubmitting(true);
    try {
      if (editingMonitor) {
        await activityMonitorsApi.update(editingMonitor.am_id, payload);
        setToast({ open: true, message: 'Activity Monitor updated successfully.', severity: 'success' });
      } else {
        await activityMonitorsApi.create(payload);
        setToast({ open: true, message: 'Activity Monitor created successfully.', severity: 'success' });
      }
      setOpenDialog(false);
      fetchMonitors();
    } catch (err) {
      console.error(err);
      const serverMsg = err.response?.data?.message || err.response?.data?.details?.email || 'Failed to save activity monitor.';
      setErrorMsg(serverMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (m) => {
    try {
      await activityMonitorsApi.patch(m.am_id, { is_active: !m.is_active });
      setToast({
        open: true,
        message: `Activity Monitor ${m.is_active ? 'deactivated' : 'activated'} successfully.`,
        severity: 'success'
      });
      fetchMonitors();
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: 'Failed to update status.', severity: 'error' });
    }
  };

  const handleOpenDeleteDialog = (m) => {
    setMonitorToDelete(m);
    setOpenDeleteDialog(true);
  };

  const handleDeleteConfirm = async () => {
    try {
      await activityMonitorsApi.delete(monitorToDelete.am_id);
      setToast({ open: true, message: 'Activity Monitor deleted successfully.', severity: 'success' });
      setOpenDeleteDialog(false);
      fetchMonitors();
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: 'Failed to delete activity monitor.', severity: 'error' });
    }
  };

  const handleOpenResetDialog = (m) => {
    setMonitorToReset(m);
    setResetSuccessMsg('');
    setOpenResetDialog(true);
  };

  const handleResetPassword = async () => {
    if (!monitorToReset.user_id) {
      setToast({ open: true, message: 'Auth account not found for this monitor.', severity: 'error' });
      return;
    }

    const namePart = monitorToReset.first_name.split(' ')[0];
    const capitalized = namePart.charAt(0).toUpperCase() + namePart.slice(1).toLowerCase();
    const defaultPassword = `${capitalized}${monitorToReset.am_id}`;

    try {
      await authApi.adminResetPassword(monitorToReset.user_id, defaultPassword);
      setResetSuccessMsg(`Password reset successfully! Default password is: ${defaultPassword}`);
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: 'Failed to reset password.', severity: 'error' });
    }
  };

  return (
    <Box>
      <PageHeader
        title="Activity Monitors Management"
        subtitle="Manage activity monitor accounts and view department details"
        actions={
          <Button
            variant="contained"
            size="small"
            startIcon={<AddIcon />}
            onClick={handleOpenCreateDialog}
            sx={{ background: '#4B5D3A', '&:hover': { background: '#3D4A2F' } }}
          >
            Add Activity Monitor
          </Button>
        }
      />

      <Paper elevation={0} sx={{ border: '1px solid #EAE6DB', borderRadius: '8px', overflow: 'hidden' }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress sx={{ color: '#4B5D3A' }} /></Box>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead sx={{ bgcolor: '#FAF8F3' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 800 }}>ID</TableCell>
                  <TableCell sx={{ fontWeight: 800 }}>Name</TableCell>
                  <TableCell sx={{ fontWeight: 800 }}>Email</TableCell>
                  <TableCell sx={{ fontWeight: 800 }}>Phone No.</TableCell>
                  <TableCell sx={{ fontWeight: 800 }}>Department</TableCell>
                  <TableCell sx={{ fontWeight: 800 }}>Designation</TableCell>
                  <TableCell sx={{ fontWeight: 800 }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 800 }} align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {monitors.length > 0 ? (
                  monitors.map((m) => (
                    <TableRow key={m.am_id} hover>
                      <TableCell sx={{ fontWeight: 600, fontFamily: 'monospace' }}>{m.am_id}</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>{m.full_name}</TableCell>
                      <TableCell>{m.email}</TableCell>
                      <TableCell sx={{ fontFamily: 'monospace' }}>{m.phone_no}</TableCell>
                      <TableCell>{m.department}</TableCell>
                      <TableCell>{m.designation}</TableCell>
                      <TableCell>
                        <Chip
                          label={m.is_active ? 'Active' : 'Deactivated'}
                          size="small"
                          sx={{
                            bgcolor: m.is_active ? '#E8F5E9' : '#FFEBEE',
                            color: m.is_active ? '#2E7D32' : '#C62828',
                            fontWeight: 700
                          }}
                        />
                      </TableCell>
                      <TableCell align="right">
                        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5 }}>
                          <Tooltip title="Edit Details">
                            <IconButton size="small" onClick={() => handleOpenEditDialog(m)}>
                              <EditIcon fontSize="small" sx={{ color: '#4B5D3A' }} />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title={m.is_active ? "Deactivate Account" : "Activate Account"}>
                            <IconButton size="small" onClick={() => handleToggleActive(m)}>
                              {m.is_active ? (
                                <ToggleOnIcon fontSize="small" sx={{ color: '#2E7D32' }} />
                              ) : (
                                <ToggleOffIcon fontSize="small" sx={{ color: '#777' }} />
                              )}
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Reset Password">
                            <IconButton size="small" onClick={() => handleOpenResetDialog(m)}>
                              <VpnKeyIcon fontSize="small" sx={{ color: '#B8960C' }} />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Delete Permanently">
                            <IconButton size="small" onClick={() => handleOpenDeleteDialog(m)}>
                              <DeleteIcon fontSize="small" sx={{ color: '#C0392B' }} />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                      <Typography sx={{ color: '#777' }}>No activity monitors registered.</Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Save Activity Monitor Dialog */}
      <Dialog open={openDialog} onClose={() => !submitting && setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>
          {editingMonitor ? 'Edit Activity Monitor' : 'Add Activity Monitor'}
        </DialogTitle>
        <DialogContent dividers>
          {errorMsg && <Alert severity="error" sx={{ mb: 2 }}>{errorMsg}</Alert>}
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                label="First Name *"
                fullWidth
                size="small"
                value={firstName}
                onChange={e => setFirstName(e.target.value)}
                disabled={submitting}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Last Name"
                fullWidth
                size="small"
                value={lastName}
                onChange={e => setLastName(e.target.value)}
                disabled={submitting}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Email Address *"
                type="email"
                fullWidth
                size="small"
                value={email}
                onChange={e => setEmail(e.target.value)}
                disabled={submitting || !!editingMonitor}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Phone Number (10 digits) *"
                fullWidth
                size="small"
                value={phoneNo}
                onChange={e => setPhoneNo(e.target.value)}
                disabled={submitting}
                inputProps={{ maxLength: 10 }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth size="small" required>
                <InputLabel id="department-select-label">Department</InputLabel>
                <Select
                  labelId="department-select-label"
                  value={department}
                  onChange={e => setDepartment(e.target.value)}
                  label="Department"
                  disabled={submitting}
                >
                  {departments.map((dept) => (
                    <MenuItem key={dept} value={dept}>
                      {dept}
                    </MenuItem>
                  ))}
                  {departments.length === 0 && (
                    <MenuItem value="" disabled>No departments configured</MenuItem>
                  )}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Designation *"
                fullWidth
                size="small"
                value={designation}
                onChange={e => setDesignation(e.target.value)}
                disabled={submitting}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)} disabled={submitting}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSaveMonitor}
            disabled={submitting}
            sx={{ bgcolor: '#4B5D3A', '&:hover': { bgcolor: '#3D4A2F' } }}
          >
            {submitting ? 'Saving...' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={openDeleteDialog} onClose={() => setOpenDeleteDialog(false)}>
        <DialogTitle sx={{ fontWeight: 800 }}>Confirm Deletion</DialogTitle>
        <DialogContent sx={{ py: 1.5 }}>
          <Typography variant="body2">
            Are you sure you want to delete activity monitor <strong>{monitorToDelete?.full_name}</strong>?
            This will also disable their authentication credentials.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ pb: 2, px: 3 }}>
          <Button onClick={() => setOpenDeleteDialog(false)}>Cancel</Button>
          <Button variant="contained" color="error" onClick={handleDeleteConfirm}>Delete</Button>
        </DialogActions>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={openResetDialog} onClose={() => setOpenResetDialog(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Reset Password</DialogTitle>
        <DialogContent sx={{ py: 1.5 }}>
          {resetSuccessMsg ? (
            <Alert severity="success" sx={{ mb: 1 }}>{resetSuccessMsg}</Alert>
          ) : (
            <Typography variant="body2">
              Are you sure you want to reset the password for <strong>{monitorToReset?.full_name}</strong>?
              This will set their password back to the default capitalized name + ID format.
            </Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ pb: 2, px: 3 }}>
          <Button onClick={() => setOpenResetDialog(false)}>
            {resetSuccessMsg ? 'Close' : 'Cancel'}
          </Button>
          {!resetSuccessMsg && (
            <Button variant="contained" sx={{ bgcolor: '#B8960C', '&:hover': { bgcolor: '#9A7D0A' } }} onClick={handleResetPassword}>
              Reset Password
            </Button>
          )}
        </DialogActions>
      </Dialog>

      <Snackbar open={toast.open} autoHideDuration={4000} onClose={() => setToast({ ...toast, open: false })}>
        <Alert severity={toast.severity} onClose={() => setToast({ ...toast, open: false })}>{toast.message}</Alert>
      </Snackbar>
    </Box>
  );
}
