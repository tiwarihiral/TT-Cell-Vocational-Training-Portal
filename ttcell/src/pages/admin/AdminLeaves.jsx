import React, { useState, useEffect } from 'react';
import {
  Box, Grid, Typography, Button, TextField, Select, MenuItem,
  Table, TableHead, TableBody, TableRow, TableCell, TableContainer,
  Paper, Tab, Tabs, Chip, CircularProgress, Dialog, DialogTitle,
  DialogContent, DialogActions, FormControl, InputLabel, InputAdornment
} from '@mui/material';
import FilePresentIcon from '@mui/icons-material/FilePresent';
import SearchIcon from '@mui/icons-material/Search';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import EditIcon from '@mui/icons-material/Edit';
import { Card } from '../../components/ui';
import { PageHeader, MetricCard, StatusChip, DomainChip } from '../../components/UIComponents';
import { leavesApi } from '../../api/portalApi';
import axiosInstance from '../../api/axiosInstance';
import { useAuth } from '../../context/AuthContext';

export default function AdminLeaves() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [tabValue, setTabValue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [leaves, setLeaves] = useState([]);
  const [batches, setBatches] = useState([]);
  const [stats, setStats] = useState({ pending: 0, approved: 0, activeToday: 0 });


  // Filter states
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [domainFilter, setDomainFilter] = useState('all');

  // Review Dialog states
  const [reviewOpen, setReviewOpen] = useState(false);
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [reviewAction, setReviewAction] = useState('approve'); // approve, reject, request_modification
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchLeavesAndMetadata = async () => {
    setLoading(true);
    try {
      const leavesRes = await leavesApi.list();

      const list = leavesRes.data || [];
      setLeaves(list);

      // Compute statistics
      const pendingCount = list.filter(l => l.status === 'pending').length;
      const approvedCount = list.filter(l => l.status === 'approved').length;
      
      const todayStr = new Date().toISOString().substring(0, 10);
      const activeTodayCount = list.filter(l => {
        if (l.status !== 'approved') return false;
        const start = l.start_date.substring(0, 10);
        const end = l.end_date.substring(0, 10);
        return todayStr >= start && todayStr <= end;
      }).length;

      setStats({ pending: pendingCount, approved: approvedCount, activeToday: activeTodayCount });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeavesAndMetadata();
  }, []);

  const openReviewDialog = (leave, action) => {
    setSelectedLeave(leave);
    setReviewAction(action);
    setRemarks('');
    setReviewOpen(true);
  };

  const handleReviewSubmit = async () => {
    setSubmitting(true);
    try {
      await leavesApi.review(selectedLeave.id, reviewAction, remarks);
      setReviewOpen(false);
      fetchLeavesAndMetadata();
    } catch (err) {
      console.error(err);
      alert('Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  // Filter logic
  const pendingRequests = leaves.filter(l => l.status === 'pending');
  const historicalRequests = leaves.filter(l => {
    // Search by name or roll number
    const matchesSearch = l.trainee_name.toLowerCase().includes(search.toLowerCase()) || 
                          l.trainee_roll_number.toLowerCase().includes(search.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || l.status === statusFilter;
    const matchesDomain = domainFilter === 'all' || l.trainee_domain === domainFilter;

    return matchesSearch && matchesStatus && matchesDomain;
  });

  const domains = ['AI/ML', 'Web Dev', 'Cyber Sec', 'Data Sci', 'IoT', 'Embedded'];

  return (
    <Box sx={{ p: { xs: 2, md: 4 } }}>
      <PageHeader title={isAdmin ? "Leave Requests Panel" : "Trainee Leave Requests"} />

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={4}>
          <MetricCard label="Pending Review" value={String(stats.pending)} sub="Actions required" accentColor="#B8960C" />
        </Grid>
        <Grid item xs={12} sm={4}>
          <MetricCard label="Approved Leaves" value={String(stats.approved)} sub="All-time approved requests" accentColor="#4B5D3A" />
        </Grid>
        <Grid item xs={12} sm={4}>
          <MetricCard label="On Leave Today" value={String(stats.activeToday)} sub="Trainees currently absent" accentColor="#3D5A80" />
        </Grid>
      </Grid>

      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={tabValue} onChange={(e, val) => setTabValue(val)} sx={{
          '& .MuiTabs-indicator': { backgroundColor: '#4B5D3A' },
          '& .MuiTab-root.Mui-selected': { color: '#4B5D3A' }
        }}>
          <Tab label={`Pending Approvals (${pendingRequests.length})`} />
          <Tab label="Leave History & Search" />
        </Tabs>
      </Box>

      {tabValue === 0 && (
        <Card>
          <div className="flex flex-col h-full">
            <Typography variant="h6" sx={{ mb: 2 }}>Awaiting Action</Typography>
            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress sx={{ color: '#4B5D3A' }} /></Box>
            ) : pendingRequests.length === 0 ? (
              <Typography sx={{ color: '#777', py: 2, textAlign: 'center' }}>No pending leave requests.</Typography>
            ) : (
              <TableContainer component={Paper} elevation={0}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Trainee</TableCell>
                      <TableCell>Roll No.</TableCell>
                      <TableCell>Domain / Batch</TableCell>
                      <TableCell>Leave Type</TableCell>
                      <TableCell>Dates</TableCell>
                      <TableCell>Duration</TableCell>
                      <TableCell>Reason</TableCell>
                      <TableCell>Attachment</TableCell>
                      {isAdmin && <TableCell align="right">Actions</TableCell>}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {pendingRequests.map((leave) => {
                      const start = new Date(leave.start_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
                      const end = new Date(leave.end_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
                      return (
                        <TableRow key={leave.id}>
                          <TableCell sx={{ fontWeight: 700 }}>{leave.trainee_name}</TableCell>
                          <TableCell>{leave.trainee_roll_number}</TableCell>
                          <TableCell>
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                              <DomainChip domain={leave.trainee_domain} />
                              <Typography variant="caption" sx={{ color: '#666' }}>{leave.trainee_batch}</Typography>
                            </Box>
                          </TableCell>
                          <TableCell style={{ textTransform: 'capitalize' }}>{leave.leave_type}</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>
                            {start === end.substring(0, 6) ? start : `${start} - ${end}`}
                          </TableCell>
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
                          {isAdmin && (
                            <TableCell align="right">
                              <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.75 }}>
                                <Button
                                  size="small"
                                  variant="contained"
                                  startIcon={<CheckCircleIcon />}
                                  onClick={() => openReviewDialog(leave, 'approve')}
                                  sx={{ bgcolor: '#4B5D3A', '&:hover': { bgcolor: '#3D4A2F' }, textTransform: 'none' }}
                                >
                                  Approve
                                </Button>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  color="error"
                                  startIcon={<CancelIcon />}
                                  onClick={() => openReviewDialog(leave, 'reject')}
                                  sx={{ textTransform: 'none' }}
                                >
                                  Reject
                                </Button>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  startIcon={<EditIcon />}
                                  onClick={() => openReviewDialog(leave, 'request_modification')}
                                  sx={{ color: '#B8960C', borderColor: '#B8960C', '&:hover': { borderColor: '#9A7D0A', bgcolor: 'rgba(184, 150, 12, 0.05)' }, textTransform: 'none' }}
                                >
                                  Revise
                                </Button>
                              </Box>
                            </TableCell>
                          )}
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
            {/* Filter Bar */}
            <Grid container spacing={2} sx={{ mb: 3 }} alignItems="center">
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search trainee name or roll number..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon sx={{ color: '#777', fontSize: 20 }} />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormControl fullWidth size="small">
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={statusFilter}
                    label="Status"
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <MenuItem value="all">All Statuses</MenuItem>
                    <MenuItem value="approved">Approved</MenuItem>
                    <MenuItem value="rejected">Rejected</MenuItem>
                    <MenuItem value="needs_revision">Needs Revision</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormControl fullWidth size="small">
                  <InputLabel>Domain</InputLabel>
                  <Select
                    value={domainFilter}
                    label="Domain"
                    onChange={(e) => setDomainFilter(e.target.value)}
                  >
                    <MenuItem value="all">All Domains</MenuItem>
                    {domains.map(d => (
                      <MenuItem key={d} value={d}>{d}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            </Grid>

            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress sx={{ color: '#4B5D3A' }} /></Box>
            ) : historicalRequests.length === 0 ? (
              <Typography sx={{ color: '#777', py: 2, textAlign: 'center' }}>No matching leave history records.</Typography>
            ) : (
              <TableContainer component={Paper} elevation={0}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Trainee</TableCell>
                      <TableCell>Roll No.</TableCell>
                      <TableCell>Domain</TableCell>
                      <TableCell>Type</TableCell>
                      <TableCell>Dates</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Remarks</TableCell>
                      <TableCell>File</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {historicalRequests.map((leave) => {
                      const start = new Date(leave.start_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
                      const end = new Date(leave.end_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
                      return (
                        <TableRow key={leave.id}>
                          <TableCell sx={{ fontWeight: 700 }}>{leave.trainee_name}</TableCell>
                          <TableCell>{leave.trainee_roll_number}</TableCell>
                          <TableCell><DomainChip domain={leave.trainee_domain} /></TableCell>
                          <TableCell style={{ textTransform: 'capitalize' }}>{leave.leave_type}</TableCell>
                          <TableCell>
                            {start === end.substring(0, 6) ? start : `${start} - ${end}`}
                          </TableCell>
                          <TableCell>
                            <StatusChip status={leave.status} />
                          </TableCell>
                          <TableCell sx={{ color: '#555', fontSize: '0.85rem', maxWidth: 200 }}>
                            {leave.reviewer_remarks || '—'}
                          </TableCell>
                          <TableCell>
                            {leave.attachment_path ? (
                              <Button
                                size="small"
                                startIcon={<FilePresentIcon />}
                                href={`${axiosInstance.defaults.baseURL || ''}${leave.attachment_path}`}
                                target="_blank"
                                rel="noreferrer"
                                sx={{ color: '#3D5A80', textTransform: 'none', p: 0 }}
                              >
                                View
                              </Button>
                            ) : '—'}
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

      {/* Review Remarks Dialog */}
      <Dialog open={reviewOpen} onClose={() => setReviewOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800, textTransform: 'capitalize' }}>
          {reviewAction.replace('_', ' ')} Leave Request
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 1.5 }}>
            <Typography variant="body2" sx={{ mb: 1.5, color: '#555' }}>
              Submit review comments for <strong>{selectedLeave?.trainee_name}</strong>'s request.
            </Typography>
            <TextField
              label="Reviewer Remarks / Feedback"
              multiline
              rows={4}
              fullWidth
              size="small"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Provide context or explanation for approval/rejection/modification..."
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setReviewOpen(false)}>Cancel</Button>
          <Button
            onClick={handleReviewSubmit}
            variant="contained"
            disabled={submitting}
            sx={{
              bgcolor: reviewAction === 'approve' ? '#4B5D3A' : reviewAction === 'reject' ? '#C0392B' : '#B8960C',
              '&:hover': {
                bgcolor: reviewAction === 'approve' ? '#3D4A2F' : reviewAction === 'reject' ? '#A93226' : '#9A7D0A'
              }
            }}
          >
            {submitting ? 'Submitting...' : 'Submit Decision'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
