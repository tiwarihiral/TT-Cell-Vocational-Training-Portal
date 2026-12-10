import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Button, Table,
  TableHead, TableBody, TableRow, TableCell, TableContainer,
  TextField, InputAdornment, MenuItem, Select,
  CircularProgress, Dialog, DialogTitle, DialogContent, DialogActions,
  FormControl, InputLabel, Snackbar, Alert
} from '@mui/material';
import { Card as TailwindCard } from '../../components/ui';
import SearchIcon from '@mui/icons-material/Search';
import {
  DomainChip, PageHeader, Breadcrumb, getAvatarProps
} from '../../components/UIComponents';
import { traineesApi, settingsApi } from '../../api/portalApi';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { validateEmail, validatePhone, validateLength, validateFileUpload, validateEnum, INPUT_LIMITS, sanitizeErrorMessage } from '../../utils/security';

export function TraineesPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isReadOnly = user?.role === 'activity_monitor';
  const [trainees, setTrainees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [domain, setDomain] = useState('All');
  const [sectionFilter, setSectionFilter] = useState('All');
  const [activeBatchId, setActiveBatchId] = useState('');
  const [activeBatchStatus, setActiveBatchStatus] = useState('active');
  const [branches, setBranches] = useState([]);
  const [domains, setDomains] = useState([]);

  // Modal states
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newTrainee, setNewTrainee] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    college_name: '',
    father_name: '',
    father_phone: '',
    mother_name: '',
    mother_phone: '',
    year: 'II',
    branch: '',
    section: 'A',
    enrollment_number: '',
    domain: '',
    batch_id: 'B_01',
  });

  // Edit Modal states
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editTrainee, setEditTrainee] = useState(null);

  // Feedback
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' });

  const fetchTrainees = async () => {
    setLoading(true);
    try {
      const params = {};
      if (domain !== 'All') params.domain = domain;
      if (search.trim()) params.q = search;
      if (sectionFilter !== 'All') params.section = sectionFilter;

      const res = await traineesApi.list(params);
      let results = res.data.results || res.data || [];
      if (sectionFilter !== 'All') {
        results = results.filter(t => t.section === sectionFilter);
      }
      setTrainees(results);
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: 'Failed to load trainees.', severity: 'error' });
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
        setBranches(res.data.branches || []);
        setDomains(res.data.domains || []);
      }
    } catch (err) {
      console.error('Failed to load active batch settings:', err);
    }
  };

  useEffect(() => {
    fetchActiveBatch();
    fetchTrainees();
  }, [domain, sectionFilter]);

  const handleSearchKeyPress = (e) => {
    if (e.key === 'Enter') {
      fetchTrainees();
    }
  };



  const handleCreateTrainee = async () => {
    const { first_name, last_name, email, phone, college_name, father_name, father_phone, mother_name, mother_phone, year, branch, section, enrollment_number, domain, batch_id } = newTrainee;
    
    if (!first_name || !email || !enrollment_number || !phone) {
      setToast({ open: true, message: 'Please fill in all required fields.', severity: 'warning' });
      return;
    }
    
    // Type & format validation
    if (!validateLength(first_name, 1, INPUT_LIMITS.NAME) || !validateLength(last_name, 0, INPUT_LIMITS.NAME)) {
      setToast({ open: true, message: `Name fields must be under ${INPUT_LIMITS.NAME} characters.`, severity: 'warning' });
      return;
    }
    if (!validateEmail(email)) {
      setToast({ open: true, message: 'Please enter a valid email address.', severity: 'warning' });
      return;
    }
    if (!validatePhone(phone)) {
      setToast({ open: true, message: 'Phone number must be exactly 10 digits.', severity: 'warning' });
      return;
    }
    if (father_phone && !validatePhone(father_phone)) {
      setToast({ open: true, message: "Father's phone number must be exactly 10 digits.", severity: 'warning' });
      return;
    }
    if (mother_phone && !validatePhone(mother_phone)) {
      setToast({ open: true, message: "Mother's phone number must be exactly 10 digits.", severity: 'warning' });
      return;
    }
    const enrollInt = parseInt(enrollment_number, 10);
    if (isNaN(enrollInt) || enrollInt < 1 || enrollInt > 99) {
      setToast({ open: true, message: 'Enrollment number must be an integer between 1 and 99.', severity: 'warning' });
      return;
    }
    if (!validateEnum(year, ['II', 'III'])) {
      setToast({ open: true, message: 'Invalid academic year.', severity: 'warning' });
      return;
    }
    if (!validateEnum(section, ['A', 'B', 'C', 'D'])) {
      setToast({ open: true, message: 'Invalid section selection.', severity: 'warning' });
      return;
    }
    if (!validateEnum(domain, domains)) {
      setToast({ open: true, message: `Invalid domain selection. Must be one of: ${domains.join(', ')}`, severity: 'warning' });
      return;
    }
    if (!validateLength(batch_id, 1, 20) || !batch_id.match(/^B_\d+$/)) {
      setToast({ open: true, message: 'Batch ID must be B_ followed by digits (e.g. B_01).', severity: 'warning' });
      return;
    }
    if (college_name && !validateLength(college_name, 0, INPUT_LIMITS.TITLE)) {
      setToast({ open: true, message: `College name must be under ${INPUT_LIMITS.TITLE} characters.`, severity: 'warning' });
      return;
    }
    if (father_name && !validateLength(father_name, 0, INPUT_LIMITS.NAME)) {
      setToast({ open: true, message: `Father's name must be under ${INPUT_LIMITS.NAME} characters.`, severity: 'warning' });
      return;
    }
    if (mother_name && !validateLength(mother_name, 0, INPUT_LIMITS.NAME)) {
      setToast({ open: true, message: `Mother's name must be under ${INPUT_LIMITS.NAME} characters.`, severity: 'warning' });
      return;
    }

    const paddedEnrollment = String(enrollInt).padStart(2, '0');
    const roll_number = `${section}${paddedEnrollment}`;

    try {
      setLoading(true);
      await traineesApi.create({ ...newTrainee, roll_number, enrollment_number: enrollInt });
      setToast({ open: true, message: 'Trainee profile created successfully.', severity: 'success' });
      setIsAddOpen(false);
      setNewTrainee({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        college_name: '',
        father_name: '',
        father_phone: '',
        mother_name: '',
        mother_phone: '',
        year: 'II',
        branch: '',
        section: 'A',
        enrollment_number: '',
        domain: domains.length > 0 ? domains[0] : '',
        batch_id: activeBatchId || 'B_01',
      });
      fetchTrainees();
      window.dispatchEvent(new Event('dashboardStatsUpdated'));
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: sanitizeErrorMessage(err, 'Failed to create trainee.'), severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateTraineeSubmit = async () => {
    if (!editTrainee.first_name || !editTrainee.email || !editTrainee.phone || !editTrainee.enrollment_number) {
      setToast({ open: true, message: 'Please fill in all required fields.', severity: 'warning' });
      return;
    }
    
    // Type & format validation
    if (!validateLength(editTrainee.first_name, 1, INPUT_LIMITS.NAME) || !validateLength(editTrainee.last_name, 0, INPUT_LIMITS.NAME)) {
      setToast({ open: true, message: `Name fields must be under ${INPUT_LIMITS.NAME} characters.`, severity: 'warning' });
      return;
    }
    if (!validateEmail(editTrainee.email)) {
      setToast({ open: true, message: 'Please enter a valid email address.', severity: 'warning' });
      return;
    }
    if (!validatePhone(editTrainee.phone)) {
      setToast({ open: true, message: 'Phone number must be exactly 10 digits.', severity: 'warning' });
      return;
    }
    if (editTrainee.father_phone && !validatePhone(editTrainee.father_phone)) {
      setToast({ open: true, message: "Father's phone number must be exactly 10 digits.", severity: 'warning' });
      return;
    }
    if (editTrainee.mother_phone && !validatePhone(editTrainee.mother_phone)) {
      setToast({ open: true, message: "Mother's phone number must be exactly 10 digits.", severity: 'warning' });
      return;
    }
    const enrollInt = parseInt(editTrainee.enrollment_number, 10);
    if (isNaN(enrollInt) || enrollInt < 1 || enrollInt > 99) {
      setToast({ open: true, message: 'Enrollment number must be between 1 and 99.', severity: 'warning' });
      return;
    }
    if (!validateEnum(editTrainee.year, ['II', 'III'])) {
      setToast({ open: true, message: 'Invalid academic year.', severity: 'warning' });
      return;
    }
    if (!validateEnum(editTrainee.section, ['A', 'B', 'C', 'D'])) {
      setToast({ open: true, message: 'Invalid section selection.', severity: 'warning' });
      return;
    }
    if (!validateEnum(editTrainee.domain, domains)) {
      setToast({ open: true, message: `Invalid domain selection. Must be one of: ${domains.join(', ')}`, severity: 'warning' });
      return;
    }
    if (!validateLength(editTrainee.batch_id, 1, 20) || !editTrainee.batch_id.match(/^B_\d+$/)) {
      setToast({ open: true, message: 'Batch ID must be B_ followed by digits (e.g. B_01).', severity: 'warning' });
      return;
    }
    if (editTrainee.college_name && !validateLength(editTrainee.college_name, 0, INPUT_LIMITS.TITLE)) {
      setToast({ open: true, message: `College name must be under ${INPUT_LIMITS.TITLE} characters.`, severity: 'warning' });
      return;
    }
    if (editTrainee.father_name && !validateLength(editTrainee.father_name, 0, INPUT_LIMITS.NAME)) {
      setToast({ open: true, message: `Father's name must be under ${INPUT_LIMITS.NAME} characters.`, severity: 'warning' });
      return;
    }
    if (editTrainee.mother_name && !validateLength(editTrainee.mother_name, 0, INPUT_LIMITS.NAME)) {
      setToast({ open: true, message: `Mother's name must be under ${INPUT_LIMITS.NAME} characters.`, severity: 'warning' });
      return;
    }

    try {
      setLoading(true);
      const updatePayload = {
        first_name: editTrainee.first_name.trim(),
        last_name: (editTrainee.last_name || '').trim(),
        email: editTrainee.email.trim(),
        phone: String(editTrainee.phone).trim(),
        college_name: (editTrainee.college_name || '').trim(),
        father_name: (editTrainee.father_name || '').trim(),
        father_phone: (editTrainee.father_phone || '').trim(),
        mother_name: (editTrainee.mother_name || '').trim(),
        mother_phone: (editTrainee.mother_phone || '').trim(),
        year: editTrainee.year,
        branch: editTrainee.branch,
        section: editTrainee.section,
        enrollment_number: enrollInt,
        domain: editTrainee.domain,
        batch_id: editTrainee.batch_id.trim(),
      };
      
      const paddedEnrollment = String(enrollInt).padStart(2, '0');
      updatePayload.roll_number = `${editTrainee.section}${paddedEnrollment}`;
      
      await traineesApi.patch(editTrainee.id, updatePayload);
      setToast({ open: true, message: 'Trainee profile updated successfully.', severity: 'success' });
      setIsEditOpen(false);
      setEditTrainee(null);
      fetchTrainees();
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: sanitizeErrorMessage(err, 'Failed to update trainee.'), severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTrainee = async (id) => {
    if (!window.confirm("Are you sure you want to delete this trainee?")) return;
    try {
      setLoading(true);
      await traineesApi.delete(id);
      setToast({ open: true, message: 'Trainee soft-deleted successfully.', severity: 'success' });
      fetchTrainees();
      window.dispatchEvent(new Event('dashboardStatsUpdated'));
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: 'Failed to delete trainee.', severity: 'error' });
      setLoading(false);
    }
  };

  return (
    <Box>
      <Breadcrumb items={[{ label: 'Dashboard', onClick: () => navigate(isReadOnly ? '/monitor' : '/admin') }, { label: 'Trainees' }]} />
      <PageHeader
        title="Trainee Management"
        subtitle={`${trainees.length} enrolled trainees active in Batch ${activeBatchId || '...'}`}
        actions={
          !isReadOnly && (
            <>

              {activeBatchStatus === 'active' && (
                <Button 
                  variant="contained" 
                  size="small" 
                  onClick={() => {
                    setNewTrainee(prev => ({ ...prev, batch_id: activeBatchId || 'B_01' }));
                    setIsAddOpen(true);
                  }}
                >
                  + Add Trainee
                </Button>
              )}
            </>
          )
        }
      />

      {/* Filters */}
      <Box sx={{ display: 'flex', gap: 1.25, mb: 2.5, flexWrap: 'wrap' }}>
        <TextField
          size="small"
          placeholder="Search by name, roll number (press Enter)..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          onKeyDown={handleSearchKeyPress}
          sx={{ flex: 1, minWidth: 220 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ fontSize: 18, color: '#7A8B99' }} onClick={fetchTrainees} style={{ cursor: 'pointer' }} />
              </InputAdornment>
            )
          }}
        />
        <Select size="small" value={domain} onChange={e => setDomain(e.target.value)} sx={{ minWidth: 150 }}>
          <MenuItem value="All">All Domains</MenuItem>
          {domains.map(d => <MenuItem key={d} value={d}>{d}</MenuItem>)}
        </Select>
        <Select size="small" value={sectionFilter} onChange={e => setSectionFilter(e.target.value)} sx={{ minWidth: 120 }}>
          {['All', 'A', 'B', 'C', 'D'].map(s => <MenuItem key={s} value={s}>{s === 'All' ? 'All Sections' : `Section ${s}`}</MenuItem>)}
        </Select>
      </Box>

      <TailwindCard>
        {loading ? (
          <Box sx={{ p: 4, display: 'flex', justifyContent: 'center' }}>
            <CircularProgress sx={{ color: '#4B5D3A' }} />
          </Box>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Student</TableCell>
                  <TableCell>Roll No.</TableCell>
                  <TableCell>Domain</TableCell>
                  <TableCell>Phone</TableCell>
                  {!isReadOnly && <TableCell>Actions</TableCell>}
                </TableRow>
              </TableHead>
              <TableBody>
                {trainees.length > 0 ? (
                  trainees.map(s => {
                    const avatar = getAvatarProps(s.full_name);
                    return (
                      <TableRow key={s.id}>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                            <Box sx={{ width: 34, height: 34, borderRadius: '50%', background: `${avatar.color}22`, color: avatar.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 800, flexShrink: 0 }}>
                              {avatar.initials}
                            </Box>
                            <Box>
                              <Typography sx={{ fontWeight: 700, fontSize: '0.8375rem' }}>{s.full_name}</Typography>
                              <Typography variant="caption">{s.email}</Typography>
                            </Box>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Typography sx={{ fontFamily: 'monospace', fontWeight: 600, fontSize: '0.8rem' }}>{s.roll_number}</Typography>
                        </TableCell>
                        <TableCell><DomainChip domain={s.domain} /></TableCell>
                        <TableCell>{s.phone || '—'}</TableCell>
                        {!isReadOnly && (
                          <TableCell>
                            <Box sx={{ display: 'flex', gap: 0.5 }}>
                              <Button
                                variant="outlined"
                                color="primary"
                                size="small"
                                sx={{ fontSize: '0.72rem', py: 0.5, px: 1.25 }}
                                onClick={() => { setEditTrainee(s); setIsEditOpen(true); }}
                              >
                                Edit
                              </Button>
                              <Button
                                variant="outlined"
                                color="error"
                                size="small"
                                sx={{ fontSize: '0.72rem', py: 0.5, px: 1.25 }}
                                onClick={() => handleDeleteTrainee(s.id)}
                              >
                                Delete
                              </Button>
                            </Box>
                          </TableCell>
                        )}
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} align="center">
                      <Typography sx={{ color: '#7A8B99', py: 2 }}>No trainees found.</Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </TailwindCard>

      {/* Add Trainee Dialog */}
      <Dialog open={isAddOpen} onClose={() => setIsAddOpen(false)}>
        <DialogTitle sx={{ fontWeight: 800 }}>Add New Trainee</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, pt: 3, minWidth: 320 }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <TextField label="First Name *" size="small" fullWidth value={newTrainee.first_name} onChange={e => setNewTrainee({ ...newTrainee, first_name: e.target.value })} inputProps={{ maxLength: INPUT_LIMITS.NAME }} />
            <TextField label="Last Name" size="small" fullWidth value={newTrainee.last_name} onChange={e => setNewTrainee({ ...newTrainee, last_name: e.target.value })} inputProps={{ maxLength: INPUT_LIMITS.NAME }} />
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <TextField label="Email Address *" size="small" fullWidth value={newTrainee.email} onChange={e => setNewTrainee({ ...newTrainee, email: e.target.value })} inputProps={{ maxLength: INPUT_LIMITS.EMAIL }} />
            <TextField label="Phone (10 digits) *" size="small" fullWidth value={newTrainee.phone} onChange={e => setNewTrainee({ ...newTrainee, phone: e.target.value })} inputProps={{ maxLength: 10 }} />
          </Box>
          <TextField label="College Name" size="small" fullWidth value={newTrainee.college_name} onChange={e => setNewTrainee({ ...newTrainee, college_name: e.target.value })} inputProps={{ maxLength: INPUT_LIMITS.TITLE }} />
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <TextField label="Father's Name" size="small" fullWidth value={newTrainee.father_name} onChange={e => setNewTrainee({ ...newTrainee, father_name: e.target.value })} inputProps={{ maxLength: INPUT_LIMITS.NAME }} />
            <TextField label="Father's Phone" size="small" fullWidth value={newTrainee.father_phone} onChange={e => setNewTrainee({ ...newTrainee, father_phone: e.target.value })} inputProps={{ maxLength: 10 }} />
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <TextField label="Mother's Name" size="small" fullWidth value={newTrainee.mother_name} onChange={e => setNewTrainee({ ...newTrainee, mother_name: e.target.value })} inputProps={{ maxLength: INPUT_LIMITS.NAME }} />
            <TextField label="Mother's Phone" size="small" fullWidth value={newTrainee.mother_phone} onChange={e => setNewTrainee({ ...newTrainee, mother_phone: e.target.value })} inputProps={{ maxLength: 10 }} />
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <FormControl size="small" fullWidth>
              <InputLabel>Year</InputLabel>
              <Select value={newTrainee.year} label="Year" onChange={e => setNewTrainee({ ...newTrainee, year: e.target.value })}>
                <MenuItem value="II">II Year</MenuItem>
                <MenuItem value="III">III Year</MenuItem>
              </Select>
            </FormControl>
            <FormControl size="small" fullWidth>
              <InputLabel>Branch</InputLabel>
              <Select value={newTrainee.branch} label="Branch" onChange={e => setNewTrainee({ ...newTrainee, branch: e.target.value })}>
                {branches.map(b => <MenuItem key={b} value={b}>{b}</MenuItem>)}
              </Select>
            </FormControl>
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 2 }}>
            <FormControl size="small" fullWidth>
              <InputLabel>Section *</InputLabel>
              <Select value={newTrainee.section} label="Section *" onChange={e => setNewTrainee({ ...newTrainee, section: e.target.value })}>
                {['A', 'B', 'C', 'D'].map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
              </Select>
            </FormControl>
            <TextField label="Enrollment Number *" size="small" fullWidth type="number" value={newTrainee.enrollment_number} onChange={e => setNewTrainee({ ...newTrainee, enrollment_number: e.target.value })} inputProps={{ min: 1, max: 99 }} />
            <TextField
              label="Final Roll Number"
              size="small"
              fullWidth
              disabled
              value={newTrainee.section && newTrainee.enrollment_number ? `${newTrainee.section}${String(newTrainee.enrollment_number).padStart(2, '0')}` : ''}
              InputProps={{ readOnly: true }}
            />
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <FormControl size="small" fullWidth>
              <InputLabel>Domain</InputLabel>
              <Select value={newTrainee.domain} label="Domain" onChange={e => setNewTrainee({ ...newTrainee, domain: e.target.value })}>
                {domains.map(d => <MenuItem key={d} value={d}>{d}</MenuItem>)}
              </Select>
            </FormControl>
            <TextField label="Batch ID *" size="small" fullWidth value={newTrainee.batch_id} onChange={e => setNewTrainee({ ...newTrainee, batch_id: e.target.value })} inputProps={{ maxLength: 20 }} />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsAddOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCreateTrainee} sx={{ background: '#4B5D3A', '&:hover': { background: '#3D4A2F' } }}>Create Profile</Button>
        </DialogActions>
      </Dialog>

      {/* Edit Trainee Dialog */}
      <Dialog open={isEditOpen} onClose={() => setIsEditOpen(false)}>
        <DialogTitle sx={{ fontWeight: 800 }}>Edit Trainee Profile</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, pt: 3, minWidth: 320 }}>
          {editTrainee && (
            <>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                <TextField label="First Name *" size="small" fullWidth value={editTrainee.first_name || ''} onChange={e => setEditTrainee({ ...editTrainee, first_name: e.target.value })} inputProps={{ maxLength: INPUT_LIMITS.NAME }} />
                <TextField label="Last Name" size="small" fullWidth value={editTrainee.last_name || ''} onChange={e => setEditTrainee({ ...editTrainee, last_name: e.target.value })} inputProps={{ maxLength: INPUT_LIMITS.NAME }} />
              </Box>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                <TextField label="Email Address *" size="small" fullWidth value={editTrainee.email || ''} onChange={e => setEditTrainee({ ...editTrainee, email: e.target.value })} inputProps={{ maxLength: INPUT_LIMITS.EMAIL }} />
                <TextField label="Phone (10 digits) *" size="small" fullWidth value={editTrainee.phone || ''} onChange={e => setEditTrainee({ ...editTrainee, phone: e.target.value })} inputProps={{ maxLength: 10 }} />
              </Box>
              <TextField label="College Name" size="small" fullWidth value={editTrainee.college_name || ''} onChange={e => setEditTrainee({ ...editTrainee, college_name: e.target.value })} inputProps={{ maxLength: INPUT_LIMITS.TITLE }} />
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                <TextField label="Father's Name" size="small" fullWidth value={editTrainee.father_name || ''} onChange={e => setEditTrainee({ ...editTrainee, father_name: e.target.value })} inputProps={{ maxLength: INPUT_LIMITS.NAME }} />
                <TextField label="Father's Phone" size="small" fullWidth value={editTrainee.father_phone || ''} onChange={e => setEditTrainee({ ...editTrainee, father_phone: e.target.value })} inputProps={{ maxLength: 10 }} />
              </Box>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                <TextField label="Mother's Name" size="small" fullWidth value={editTrainee.mother_name || ''} onChange={e => setEditTrainee({ ...editTrainee, mother_name: e.target.value })} inputProps={{ maxLength: INPUT_LIMITS.NAME }} />
                <TextField label="Mother's Phone" size="small" fullWidth value={editTrainee.mother_phone || ''} onChange={e => setEditTrainee({ ...editTrainee, mother_phone: e.target.value })} inputProps={{ maxLength: 10 }} />
              </Box>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                <FormControl size="small" fullWidth>
                  <InputLabel>Year</InputLabel>
                  <Select value={editTrainee.year || 'II'} label="Year" onChange={e => setEditTrainee({ ...editTrainee, year: e.target.value })}>
                    <MenuItem value="II">II Year</MenuItem>
                    <MenuItem value="III">III Year</MenuItem>
                  </Select>
                </FormControl>
                <FormControl size="small" fullWidth>
                  <InputLabel>Branch</InputLabel>
                  <Select value={editTrainee.branch || ''} label="Branch" onChange={e => setEditTrainee({ ...editTrainee, branch: e.target.value })}>
                    {branches.map(b => <MenuItem key={b} value={b}>{b}</MenuItem>)}
                  </Select>
                </FormControl>
              </Box>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 2 }}>
                <FormControl size="small" fullWidth>
                  <InputLabel>Section *</InputLabel>
                  <Select value={editTrainee.section || 'A'} label="Section *" onChange={e => setEditTrainee({ ...editTrainee, section: e.target.value })}>
                    {['A', 'B', 'C', 'D'].map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                  </Select>
                </FormControl>
                <TextField label="Enrollment Number" size="small" fullWidth type="number" value={editTrainee.enrollment_number || ''} onChange={e => setEditTrainee({ ...editTrainee, enrollment_number: e.target.value })} inputProps={{ min: 1, max: 99 }} />
                <TextField
                  label="Final Roll Number"
                  size="small"
                  fullWidth
                  disabled
                  value={editTrainee.section && editTrainee.enrollment_number ? `${editTrainee.section}${String(editTrainee.enrollment_number).padStart(2, '0')}` : ''}
                  InputProps={{ readOnly: true }}
                />
              </Box>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                <FormControl size="small" fullWidth>
                  <InputLabel>Domain</InputLabel>
                  <Select value={editTrainee.domain || (domains.length > 0 ? domains[0] : '')} label="Domain" onChange={e => setEditTrainee({ ...editTrainee, domain: e.target.value })}>
                    {domains.map(d => <MenuItem key={d} value={d}>{d}</MenuItem>)}
                  </Select>
                </FormControl>
                <TextField label="Batch ID *" size="small" fullWidth value={editTrainee.batch_id || ''} onChange={e => setEditTrainee({ ...editTrainee, batch_id: e.target.value })} inputProps={{ maxLength: 20 }} />
              </Box>
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsEditOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleUpdateTraineeSubmit} sx={{ background: '#4B5D3A', '&:hover': { background: '#3D4A2F' } }}>Save Changes</Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={toast.open} autoHideDuration={4000} onClose={() => setToast({ ...toast, open: false })}>
        <Alert severity={toast.severity} onClose={() => setToast({ ...toast, open: false })}>{toast.message}</Alert>
      </Snackbar>
    </Box>
  );
}
