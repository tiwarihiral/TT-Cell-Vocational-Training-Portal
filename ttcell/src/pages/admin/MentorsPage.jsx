import React, { useState, useEffect } from 'react';
import { Box, Typography, Card, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Alert, Chip, MenuItem, Select, InputLabel, FormControl, Grid } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import AddIcon from '@mui/icons-material/Add';
import { mentorsApi, settingsApi } from '../../api/portalApi';
import { validateLength, INPUT_LIMITS } from '../../utils/security';
import { useAuth } from '../../context/AuthContext';

export default function MentorsPage() {
  const { user } = useAuth();
  const isReadOnly = user?.role === 'activity_monitor';
  const [mentors, setMentors] = useState([]);
  const [domains, setDomains] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form Modal State
  const [openDialog, setOpenDialog] = useState(false);
  const [editingMentor, setEditingMentor] = useState(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneNo, setPhoneNo] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('');
  const [selectedDomains, setSelectedDomains] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');

  // Delete Confirmation State
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [mentorToDelete, setMentorToDelete] = useState(null);

  const fetchMentorsData = async () => {
    try {
      const res = await mentorsApi.list();
      setMentors(res.data || []);
      
      const settingsRes = await settingsApi.get();
      setDomains(settingsRes.data?.domains || []);
      setDepartments(settingsRes.data?.departments || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMentorsData();
  }, []);

  const handleOpenCreateDialog = () => {
    setEditingMentor(null);
    setFirstName('');
    setLastName('');
    setPhoneNo('');
    setEmail('');
    setDepartment('');
    setSelectedDomains([]);
    setErrorMsg('');
    setOpenDialog(true);
  };

  const handleOpenEditDialog = (m) => {
    setEditingMentor(m);
    setFirstName(m.first_name);
    setLastName(m.last_name || '');
    setPhoneNo(m.phone_no);
    setEmail(m.email);
    setDepartment(m.department);
    setSelectedDomains(m.expertise_domains || []);
    setErrorMsg('');
    setOpenDialog(true);
  };

  const handleSaveMentor = async () => {
    setErrorMsg('');
    if (!firstName.trim() || !phoneNo.trim() || !email.trim() || !department.trim()) {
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
      email: email.trim().lowerCase ? email.trim().toLowerCase() : email.trim(),
      department: department.trim(),
      expertise_domains: selectedDomains
    };

    try {
      if (editingMentor) {
        await mentorsApi.update(editingMentor.m_id, payload);
      } else {
        await mentorsApi.create(payload);
      }
      setOpenDialog(false);
      fetchMentorsData();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to save mentor. Ensure email is unique.');
    }
  };

  const handleConfirmDelete = (m) => {
    setMentorToDelete(m);
    setOpenDeleteDialog(true);
  };

  const handleDeleteMentor = async () => {
    if (!mentorToDelete) return;
    try {
      await mentorsApi.delete(mentorToDelete.m_id);
      setOpenDeleteDialog(false);
      setMentorToDelete(null);
      fetchMentorsData();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography>Loading Mentors...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 4, background: '#F4F2EC', minHeight: 'calc(100vh - 120px)' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, color: '#222222', mb: 0.5 }}>Mentors</Typography>
          <Typography variant="body2" sx={{ color: '#7D7658' }}>Manage professional mentors and track their domains and project assignments.</Typography>
        </Box>
        {!isReadOnly && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleOpenCreateDialog}
          >
            Add Mentor
          </Button>
        )}
      </Box>

      <Card sx={{ background: '#FAF8F3', border: '1px solid #D6D0C4', borderRadius: '8px', overflow: 'hidden' }}>
        {mentors.length > 0 ? (
          <TableContainer>
            <Table>
              <TableHead sx={{ background: '#F4F2EC' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>ID</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Name</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Email</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Phone</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Department</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Expertise Domains</TableCell>
                  <TableCell sx={{ fontWeight: 700, textAlign: 'center' }}>Projects</TableCell>
                  {!isReadOnly && <TableCell sx={{ fontWeight: 700, textAlign: 'right' }}>Actions</TableCell>}
                </TableRow>
              </TableHead>
              <TableBody>
                {mentors.map((m) => (
                  <TableRow key={m.m_id} sx={{ '&:hover': { background: '#FDFBF7' } }}>
                    <TableCell sx={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '0.8125rem' }}>{m.m_id}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{m.full_name}</TableCell>
                    <TableCell>{m.email}</TableCell>
                    <TableCell>{m.phone_no}</TableCell>
                    <TableCell>{m.department}</TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                        {m.expertise_domains && m.expertise_domains.map(d => (
                          <Chip key={d} label={d} size="small" sx={{ background: '#EEF4EC', color: '#1D401D', border: '1px solid #C4D6C4', fontSize: '0.75rem', fontWeight: 600 }} />
                        ))}
                      </Box>
                    </TableCell>
                    <TableCell sx={{ textAlign: 'center', fontWeight: 700 }}>{m.assigned_projects_count}</TableCell>
                    {!isReadOnly && (
                      <TableCell sx={{ textAlign: 'right' }}>
                        <IconButton onClick={() => handleOpenEditDialog(m)} size="small" color="primary" sx={{ mr: 1 }}>
                          <EditIcon />
                        </IconButton>
                        <IconButton onClick={() => handleConfirmDelete(m)} size="small" color="error">
                          <DeleteIcon />
                        </IconButton>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        ) : (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <Typography variant="body2" sx={{ color: '#7D7658', fontStyle: 'italic' }}>
              No mentors added yet. Click "Add Mentor" to create one.
            </Typography>
          </Box>
        )}
      </Card>

      {/* Add / Edit Dialog */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} fullWidth maxWidth="sm">
        <DialogTitle sx={{ fontWeight: 700 }}>
          {editingMentor ? 'Edit Mentor' : 'Add New Mentor'}
        </DialogTitle>
        <DialogContent>
          {errorMsg && <Alert severity="error" sx={{ mb: 2 }}>{errorMsg}</Alert>}
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={6}>
              <TextField
                label="First Name"
                fullWidth
                required
                size="small"
                value={firstName}
                onChange={e => setFirstName(e.target.value)}
              />
            </Grid>
            <Grid item xs={6}>
              <TextField
                label="Last Name"
                fullWidth
                size="small"
                value={lastName}
                onChange={e => setLastName(e.target.value)}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Email"
                type="email"
                fullWidth
                required
                size="small"
                value={email}
                onChange={e => setEmail(e.target.value)}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Phone Number"
                fullWidth
                required
                size="small"
                value={phoneNo}
                onChange={e => setPhoneNo(e.target.value)}
                placeholder="e.g. 9876543210"
              />
            </Grid>
            <Grid item xs={12}>
              <FormControl fullWidth size="small" required>
                <InputLabel id="department-select-label">Department</InputLabel>
                <Select
                  labelId="department-select-label"
                  value={department}
                  onChange={e => setDepartment(e.target.value)}
                  label="Department"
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
            <Grid item xs={12}>
              <FormControl fullWidth size="small">
                <InputLabel id="expertise-domains-label">Expertise Domains</InputLabel>
                <Select
                  labelId="expertise-domains-label"
                  multiple
                  value={selectedDomains}
                  onChange={e => setSelectedDomains(e.target.value)}
                  label="Expertise Domains"
                  renderValue={(selected) => (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {selected.map((value) => (
                        <Chip key={value} label={value} size="small" />
                      ))}
                    </Box>
                  )}
                >
                  {domains.map((d) => (
                    <MenuItem key={d} value={d}>
                      {d}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
          <Button onClick={handleSaveMentor} variant="contained">
            Save Mentor
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={openDeleteDialog} onClose={() => setOpenDeleteDialog(false)}>
        <DialogTitle sx={{ fontWeight: 700 }}>Delete Mentor</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete mentor "{mentorToDelete?.full_name}"? This will deactivate their login credentials.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpenDeleteDialog(false)}>Cancel</Button>
          <Button onClick={handleDeleteMentor} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
