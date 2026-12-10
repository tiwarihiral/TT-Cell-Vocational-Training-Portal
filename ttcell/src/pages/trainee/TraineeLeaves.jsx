import React, { useState, useEffect } from 'react';
import {
  Box, Grid, Typography, Button, TextField, Select, MenuItem,
  Table, TableHead, TableBody, TableRow, TableCell, TableContainer,
  Paper, Tab, Tabs, Chip, CircularProgress, Dialog, DialogTitle,
  DialogContent, DialogActions, FormControl, InputLabel, ToggleButton, ToggleButtonGroup
} from '@mui/material';
import FilePresentIcon from '@mui/icons-material/FilePresent';
import EditIcon from '@mui/icons-material/Edit';
import CancelIcon from '@mui/icons-material/Cancel';
import { Card } from '../../components/ui';
import { PageHeader, MetricCard, StatusChip } from '../../components/UIComponents';
import { leavesApi } from '../../api/portalApi';
import { useAuth } from '../../context/AuthContext';

export default function TraineeLeaves() {
  const { user } = useAuth();
  const [tabValue, setTabValue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [leaves, setLeaves] = useState([]);
  const [stats, setStats] = useState({ approved: 0, pending: 0, rejected: 0 });
  const [error, setError] = useState(null);

  // Form states for new application
  const [form, setForm] = useState({
    leave_type: 'casual',
    start_date: '',
    end_date: '',
    duration_type: 'full_day',
    half_day_session: 'forenoon',
    reason: '',
  });
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  // Editing state
  const [editOpen, setEditOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editForm, setEditForm] = useState({
    leave_type: 'casual',
    start_date: '',
    end_date: '',
    duration_type: 'full_day',
    half_day_session: 'forenoon',
    reason: '',
  });
  const [editFile, setEditFile] = useState(null);

  const fetchLeaves = async () => {
    setLoading(true);
    try {
      const res = await leavesApi.list();
      const list = res.data || [];
      setLeaves(list);

      // Compute statistics locally
      const approvedCount = list.filter(l => l.status === 'approved').reduce((acc, curr) => {
        const start = new Date(curr.start_date);
        const end = new Date(curr.end_date);
        const diffTime = Math.abs(end - start);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
        return acc + (curr.duration_type === 'half_day' ? 0.5 : diffDays);
      }, 0);

      const pendingCount = list.filter(l => l.status === 'pending').length;
      const rejectedCount = list.filter(l => l.status === 'rejected').length;

      setStats({ approved: approvedCount, pending: pendingCount, rejected: rejectedCount });
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch leaves.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, []);

  const handleApply = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);

    const formData = new FormData();
    formData.append('leave_type', form.leave_type);
    formData.append('start_date', form.start_date);
    formData.append('end_date', form.end_date);
    formData.append('duration_type', form.duration_type);
    if (form.duration_type === 'half_day') {
      formData.append('half_day_session', form.half_day_session);
    }
    formData.append('reason', form.reason);
    if (file) {
      formData.append('attachment', file);
    }

    try {
      await leavesApi.apply(formData);
      // Reset form
      setForm({
        leave_type: 'casual',
        start_date: '',
        end_date: '',
        duration_type: 'full_day',
        half_day_session: 'forenoon',
        reason: '',
      });
      setFile(null);
      fetchLeaves();
      setTabValue(0); // Switch to history tab
    } catch (err) {
      console.error(err);
      setFormError(err.response?.data?.message || 'Failed to submit leave request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this leave request?')) return;
    try {
      await leavesApi.cancel(id);
      fetchLeaves();
    } catch (err) {
      console.error(err);
      alert('Failed to cancel request.');
    }
  };

  const openEditDialog = (leave) => {
    setEditId(leave.id);
    setEditForm({
      leave_type: leave.leave_type,
      start_date: leave.start_date.substring(0, 10),
      end_date: leave.end_date.substring(0, 10),
      duration_type: leave.duration_type,
      half_day_session: leave.half_day_session || 'forenoon',
      reason: leave.reason,
    });
    setEditFile(null);
    setEditOpen(true);
  };

  const handleUpdate = async () => {
    setSubmitting(true);
    setFormError(null);

    const formData = new FormData();
    formData.append('leave_type', editForm.leave_type);
    formData.append('start_date', editForm.start_date);
    formData.append('end_date', editForm.end_date);
    formData.append('duration_type', editForm.duration_type);
    if (editForm.duration_type === 'half_day') {
      formData.append('half_day_session', editForm.half_day_session);
    }
    formData.append('reason', editForm.reason);
    if (editFile) {
      formData.append('attachment', editFile);
    }

    try {
      await leavesApi.update(editId, formData);
      setEditOpen(false);
      fetchLeaves();
    } catch (err) {
      console.error(err);
      setFormError(err.response?.data?.message || 'Failed to update leave request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box sx={{ p: { xs: 2, md: 4 } }}>
      <PageHeader title="Leave Management" />

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={4}>
          <MetricCard label="Approved Leaves (Days)" value={String(stats.approved)} sub="Days out of training" accentColor="#4B5D3A" />
        </Grid>
        <Grid item xs={12} sm={4}>
          <MetricCard label="Pending Approval" value={String(stats.pending)} sub="Requires review" accentColor="#B8960C" />
        </Grid>
        <Grid item xs={12} sm={4}>
          <MetricCard label="Rejected requests" value={String(stats.rejected)} sub="History of denials" accentColor="#C0392B" />
        </Grid>
      </Grid>

      {/* Main Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={tabValue} onChange={(e, val) => setTabValue(val)} sx={{
          '& .MuiTabs-indicator': { backgroundColor: '#4B5D3A' },
          '& .MuiTab-root.Mui-selected': { color: '#4B5D3A' }
        }}>
          <Tab label="Leave History" />
          <Tab label="Apply for Leave" />
        </Tabs>
      </Box>

      {tabValue === 0 && (
        <Card>
          <div className="flex flex-col h-full">
            <Typography variant="h6" sx={{ mb: 2 }}>My Leave History</Typography>
            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress sx={{ color: '#4B5D3A' }} /></Box>
            ) : error ? (
              <Typography color="error">{error}</Typography>
            ) : leaves.length === 0 ? (
              <Typography sx={{ color: '#777', py: 2, textAlign: 'center' }}>No leave requests submitted yet.</Typography>
            ) : (
              <TableContainer component={Paper} elevation={0}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Dates</TableCell>
                      <TableCell>Type</TableCell>
                      <TableCell>Duration</TableCell>
                      <TableCell>Reason</TableCell>
                      <TableCell>Attachment</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Reviewer Remarks</TableCell>
                      <TableCell align="right">Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {leaves.map((leave) => {
                      const start = new Date(leave.start_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
                      const end = new Date(leave.end_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
                      return (
                        <TableRow key={leave.id}>
                          <TableCell sx={{ fontWeight: 700 }}>
                            {start === end.substring(0, 6) ? start : `${start} - ${end}`}
                          </TableCell>
                          <TableCell style={{ textTransform: 'capitalize' }}>{leave.leave_type}</TableCell>
                          <TableCell style={{ textTransform: 'capitalize' }}>
                            {leave.duration_type === 'half_day' ? `Half-Day (${leave.half_day_session})` : 'Full Day'}
                          </TableCell>
                          <TableCell sx={{ maxWidth: 200, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {leave.reason}
                          </TableCell>
                          <TableCell>
                            {leave.attachment_path ? (
                              <Button
                                size="small"
                                startIcon={<FilePresentIcon />}
                                href={`${axiosInstance.defaults.baseURL || ''}${leave.attachment_path}`}
                                target="_blank"
                                rel="noreferrer"
                                sx={{ color: '#3D5A80', textTransform: 'none' }}
                              >
                                View File
                              </Button>
                            ) : '—'}
                          </TableCell>
                          <TableCell>
                            <StatusChip status={leave.status} />
                          </TableCell>
                          <TableCell sx={{ color: '#555', fontSize: '0.85rem' }}>{leave.reviewer_remarks || '—'}</TableCell>
                          <TableCell align="right">
                            {['pending', 'needs_revision'].includes(leave.status) && (
                              <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
                                <Button
                                  size="small"
                                  startIcon={<EditIcon />}
                                  onClick={() => openEditDialog(leave)}
                                  sx={{ color: '#B8960C', textTransform: 'none' }}
                                >
                                  Edit
                                </Button>
                                <Button
                                  size="small"
                                  startIcon={<CancelIcon />}
                                  onClick={() => handleCancel(leave.id)}
                                  color="error"
                                  sx={{ textTransform: 'none' }}
                                >
                                  Cancel
                                </Button>
                              </Box>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </div>
        </Card>
      )}

      {tabValue === 1 && (
        <Card>
          <div className="flex flex-col h-full">
            <Typography variant="h6" sx={{ mb: 3 }}>Submit Leave Application</Typography>
            {formError && (
              <Box sx={{ mb: 2, p: 1.5, bgcolor: '#fdf3f2', borderLeft: '4px solid #f44336', borderRadius: '4px' }}>
                <Typography color="error" variant="body2">{formError}</Typography>
              </Box>
            )}
            <form onSubmit={handleApply}>
              <Grid container spacing={3}>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Leave Type</InputLabel>
                    <Select
                      value={form.leave_type}
                      label="Leave Type"
                      onChange={(e) => setForm({ ...form, leave_type: e.target.value })}
                    >
                      <MenuItem value="medical">Medical Leave</MenuItem>
                      <MenuItem value="casual">Casual Leave</MenuItem>
                      <MenuItem value="earned">Earned Leave</MenuItem>
                      <MenuItem value="other">Other / Special</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
                    <ToggleButtonGroup
                      value={form.duration_type}
                      exclusive
                      onChange={(e, val) => val && setForm({ ...form, duration_type: val })}
                      size="small"
                    >
                      <ToggleButton value="full_day">Full Day</ToggleButton>
                      <ToggleButton value="half_day">Half Day</ToggleButton>
                    </ToggleButtonGroup>
                  </Box>
                </Grid>

                {form.duration_type === 'half_day' && (
                  <Grid item xs={12} sm={6}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Half Day Session</InputLabel>
                      <Select
                        value={form.half_day_session}
                        label="Half Day Session"
                        onChange={(e) => setForm({ ...form, half_day_session: e.target.value })}
                      >
                        <MenuItem value="forenoon">Forenoon (AM)</MenuItem>
                        <MenuItem value="afternoon">Afternoon (PM)</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                )}

                <Grid item xs={12} sm={form.duration_type === 'half_day' ? 6 : 12} container spacing={2}>
                  <Grid item xs={6}>
                    <TextField
                      label="Start Date"
                      type="date"
                      fullWidth
                      size="small"
                      InputLabelProps={{ shrink: true }}
                      value={form.start_date}
                      onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                      required
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <TextField
                      label="End Date"
                      type="date"
                      fullWidth
                      size="small"
                      InputLabelProps={{ shrink: true }}
                      value={form.end_date}
                      onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                      required
                      disabled={form.duration_type === 'half_day'}
                    />
                  </Grid>
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    label="Reason / Remarks"
                    multiline
                    rows={4}
                    fullWidth
                    size="small"
                    value={form.reason}
                    onChange={(e) => setForm({ ...form, reason: e.target.value })}
                    placeholder="Provide a detailed reason for leave request..."
                    required
                  />
                </Grid>

                <Grid item xs={12}>
                  <Typography variant="body2" sx={{ mb: 1, fontWeight: 600 }}>Supporting Document (Optional, max 5MB)</Typography>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={(e) => setFile(e.target.files[0])}
                    style={{ display: 'block', marginBottom: '8px' }}
                  />
                  <Typography variant="caption" sx={{ color: '#666' }}>Allowed formats: PDF, PNG, JPG, JPEG.</Typography>
                </Grid>

                <Grid item xs={12}>
                  <Button
                    type="submit"
                    variant="contained"
                    disabled={submitting}
                    sx={{ bgcolor: '#4B5D3A', '&:hover': { bgcolor: '#3D4A2F' } }}
                  >
                    {submitting ? 'Submitting...' : 'Apply Leave'}
                  </Button>
                </Grid>
              </Grid>
            </form>
          </div>
        </Card>
      )}

      {/* Edit Dialog */}
      <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Edit Leave Request</DialogTitle>
        <DialogContent>
          {formError && (
            <Box sx={{ my: 2, p: 1.5, bgcolor: '#fdf3f2', borderLeft: '4px solid #f44336', borderRadius: '4px' }}>
              <Typography color="error" variant="body2">{formError}</Typography>
            </Box>
          )}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, mt: 1.5 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Leave Type</InputLabel>
              <Select
                value={editForm.leave_type}
                label="Leave Type"
                onChange={(e) => setEditForm({ ...editForm, leave_type: e.target.value })}
              >
                <MenuItem value="medical">Medical Leave</MenuItem>
                <MenuItem value="casual">Casual Leave</MenuItem>
                <MenuItem value="earned">Earned Leave</MenuItem>
                <MenuItem value="other">Other / Special</MenuItem>
              </Select>
            </FormControl>

            <Box sx={{ display: 'flex', gap: 2 }}>
              <ToggleButtonGroup
                value={editForm.duration_type}
                exclusive
                onChange={(e, val) => val && setEditForm({ ...editForm, duration_type: val })}
                size="small"
              >
                <ToggleButton value="full_day">Full Day</ToggleButton>
                <ToggleButton value="half_day">Half Day</ToggleButton>
              </ToggleButtonGroup>

              {editForm.duration_type === 'half_day' && (
                <FormControl size="small" sx={{ minWidth: 150 }}>
                  <InputLabel>Session</InputLabel>
                  <Select
                    value={editForm.half_day_session}
                    label="Session"
                    onChange={(e) => setEditForm({ ...editForm, half_day_session: e.target.value })}
                  >
                    <MenuItem value="forenoon">Forenoon (AM)</MenuItem>
                    <MenuItem value="afternoon">Afternoon (PM)</MenuItem>
                  </Select>
                </FormControl>
              )}
            </Box>

            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField
                label="Start Date"
                type="date"
                fullWidth
                size="small"
                InputLabelProps={{ shrink: true }}
                value={editForm.start_date}
                onChange={(e) => setEditForm({ ...editForm, start_date: e.target.value })}
                required
              />
              <TextField
                label="End Date"
                type="date"
                fullWidth
                size="small"
                InputLabelProps={{ shrink: true }}
                value={editForm.end_date}
                onChange={(e) => setEditForm({ ...editForm, end_date: e.target.value })}
                required
                disabled={editForm.duration_type === 'half_day'}
              />
            </Box>

            <TextField
              label="Reason / Remarks"
              multiline
              rows={3}
              fullWidth
              size="small"
              value={editForm.reason}
              onChange={(e) => setEditForm({ ...editForm, reason: e.target.value })}
              required
            />

            <Box>
              <Typography variant="body2" sx={{ mb: 1, fontWeight: 600 }}>Supporting Document (Optional)</Typography>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={(e) => setEditFile(e.target.files[0])}
              />
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditOpen(false)}>Cancel</Button>
          <Button
            onClick={handleUpdate}
            variant="contained"
            disabled={submitting}
            sx={{ bgcolor: '#4B5D3A', '&:hover': { bgcolor: '#3D4A2F' } }}
          >
            {submitting ? 'Saving...' : 'Save Changes'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
