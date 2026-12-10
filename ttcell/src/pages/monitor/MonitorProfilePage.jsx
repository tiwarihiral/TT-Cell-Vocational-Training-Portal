import React, { useState, useEffect } from 'react';
import { Box, Grid, Typography, Card, TextField, Button, Alert, Chip, CircularProgress, IconButton } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';
import PersonIcon from '@mui/icons-material/Person';
import LockIcon from '@mui/icons-material/Lock';
import { useAuth } from '../../context/AuthContext';
import { activityMonitorsApi } from '../../api/portalApi';
import { authApi } from '../../api/authApi';
import { validatePassword, validateLength, validateEmail, validatePhone, INPUT_LIMITS, sanitizeErrorMessage } from '../../utils/security';

export default function MonitorProfilePage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Editing profile details
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    first_name: '',
    last_name: '',
    phone_no: '',
    email: '',
    department: '',
    designation: ''
  });
  const [saveLoading, setSaveLoading] = useState(false);

  // Password change state
  const [pwdData, setPwdData] = useState({ old_password: '', new_password: '', confirm_password: '' });
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState(false);

  const fetchProfile = async () => {
    if (!user?.activity_monitor_id) return;
    try {
      setLoading(true);
      const res = await activityMonitorsApi.get(user.activity_monitor_id);
      setProfile(res.data);
      setEditData({
        first_name: res.data.first_name || '',
        last_name: res.data.last_name || '',
        phone_no: res.data.phone_no || '',
        email: res.data.email || '',
        department: res.data.department || '',
        designation: res.data.designation || ''
      });
    } catch (err) {
      setError('Failed to fetch profile details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [user]);

  const handleStartEdit = () => {
    setIsEditing(true);
    setSuccessMsg('');
    setError('');
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    if (profile) {
      setEditData({
        first_name: profile.first_name || '',
        last_name: profile.last_name || '',
        phone_no: profile.phone_no || '',
        email: profile.email || '',
        department: profile.department || '',
        designation: profile.designation || ''
      });
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const { first_name, last_name, phone_no, email, department, designation } = editData;

    // Validate fields
    if (!first_name.trim() || !phone_no.trim() || !email.trim() || !department.trim() || !designation.trim()) {
      setError('All fields except Last Name are required.');
      return;
    }
    if (!validateEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!validatePhone(phone_no)) {
      setError('Phone number must be exactly 10 digits.');
      return;
    }
    if (!validateLength(first_name, 1, INPUT_LIMITS.NAME) || (last_name && !validateLength(last_name, 0, INPUT_LIMITS.NAME))) {
      setError(`Names must be valid lengths (max ${INPUT_LIMITS.NAME} characters).`);
      return;
    }

    setSaveLoading(true);
    try {
      const res = await activityMonitorsApi.patch(user.activity_monitor_id, {
        first_name: first_name.trim(),
        last_name: last_name ? last_name.trim() : '',
        phone_no: phone_no.trim(),
        email: email.trim().toLowerCase(),
        department: department.trim(),
        designation: designation.trim()
      });
      setProfile(res.data);
      setIsEditing(false);
      setSuccessMsg('Profile updated successfully.');
    } catch (err) {
      setError(sanitizeErrorMessage(err, 'Failed to update profile. Email must be unique.'));
    } finally {
      setSaveLoading(false);
    }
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
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <CircularProgress sx={{ color: '#4B5D3A' }} />
        <Typography sx={{ mt: 2 }}>Loading profile details...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 4, background: '#F4F2EC', minHeight: 'calc(100vh - 120px)' }}>
      <Typography variant="h4" sx={{ fontWeight: 700, color: '#222222', mb: 1 }}>My Profile</Typography>
      <Typography variant="body2" sx={{ color: '#7D7658', mb: 4 }}>Manage your personal details and account settings.</Typography>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
      {successMsg && <Alert severity="success" sx={{ mb: 3 }}>{successMsg}</Alert>}

      <Grid container spacing={4}>
        {/* Profile Card */}
        <Grid item xs={12} md={6}>
          <Card sx={{ background: '#FAF8F3', border: '1px solid #D6D0C4', borderRadius: '8px', p: 4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 4 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box sx={{ width: 44, height: 44, borderRadius: '4px', background: '#EEF4EC', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #C4D6C4' }}>
                  <PersonIcon sx={{ color: '#4B5D3A' }} />
                </Box>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>Personal Information</Typography>
                  <Typography variant="caption" sx={{ color: '#7D7658' }}>Manage and update your contact card.</Typography>
                </Box>
              </Box>
              {!isEditing && (
                <IconButton onClick={handleStartEdit} sx={{ color: '#4B5D3A', border: '1px solid #C4D6C4', borderRadius: '4px', p: 1 }}>
                  <EditIcon size="small" />
                </IconButton>
              )}
            </Box>

            {profile && (
              <form onSubmit={handleSaveProfile}>
                <Grid container spacing={3}>
                  <Grid item xs={6}>
                    <Typography variant="caption" sx={{ color: '#7D7658', fontWeight: 600, display: 'block', mb: 0.5 }}>MONITOR ID</Typography>
                    <Typography sx={{ fontWeight: 700, color: '#222222', fontFamily: '"JetBrains Mono", monospace' }}>{profile.am_id}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="caption" sx={{ color: '#7D7658', fontWeight: 600, display: 'block', mb: 0.5 }}>STATUS</Typography>
                    <Chip label={profile.is_active ? "Active" : "Inactive"} size="small" sx={{ background: '#EEF4EC', color: '#1D401D', fontWeight: 700 }} />
                  </Grid>

                  {isEditing ? (
                    <>
                      <Grid item xs={6}>
                        <TextField
                          label="First Name"
                          size="small"
                          fullWidth
                          value={editData.first_name}
                          onChange={e => setEditData({ ...editData, first_name: e.target.value })}
                          disabled={saveLoading}
                          inputProps={{ maxLength: INPUT_LIMITS.NAME }}
                        />
                      </Grid>
                      <Grid item xs={6}>
                        <TextField
                          label="Last Name"
                          size="small"
                          fullWidth
                          value={editData.last_name}
                          onChange={e => setEditData({ ...editData, last_name: e.target.value })}
                          disabled={saveLoading}
                          inputProps={{ maxLength: INPUT_LIMITS.NAME }}
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          label="Email Address"
                          size="small"
                          fullWidth
                          value={editData.email}
                          onChange={e => setEditData({ ...editData, email: e.target.value })}
                          disabled={saveLoading}
                          inputProps={{ maxLength: INPUT_LIMITS.EMAIL }}
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          label="Phone Number"
                          size="small"
                          fullWidth
                          value={editData.phone_no}
                          onChange={e => setEditData({ ...editData, phone_no: e.target.value })}
                          disabled={saveLoading}
                          inputProps={{ maxLength: 10 }}
                        />
                      </Grid>
                      <Grid item xs={6}>
                        <TextField
                          label="Department"
                          size="small"
                          fullWidth
                          value={editData.department}
                          onChange={e => setEditData({ ...editData, department: e.target.value })}
                          disabled={saveLoading}
                          inputProps={{ maxLength: 100 }}
                        />
                      </Grid>
                      <Grid item xs={6}>
                        <TextField
                          label="Designation"
                          size="small"
                          fullWidth
                          value={editData.designation}
                          onChange={e => setEditData({ ...editData, designation: e.target.value })}
                          disabled={saveLoading}
                          inputProps={{ maxLength: 100 }}
                        />
                      </Grid>
                      <Grid item xs={12} sx={{ display: 'flex', gap: 2, mt: 2 }}>
                        <Button type="submit" variant="contained" disabled={saveLoading} startIcon={<SaveIcon />} sx={{ background: '#4B5D3A', '&:hover': { background: '#3D4A2F' } }}>
                          {saveLoading ? 'Saving...' : 'Save Changes'}
                        </Button>
                        <Button variant="outlined" disabled={saveLoading} onClick={handleCancelEdit} startIcon={<CancelIcon />}>
                          Cancel
                        </Button>
                      </Grid>
                    </>
                  ) : (
                    <>
                      <Grid item xs={12}>
                        <Typography variant="caption" sx={{ color: '#7D7658', fontWeight: 600, display: 'block', mb: 0.5 }}>FULL NAME</Typography>
                        <Typography sx={{ fontWeight: 700, color: '#222222' }}>{profile.full_name}</Typography>
                      </Grid>
                      <Grid item xs={12}>
                        <Typography variant="caption" sx={{ color: '#7D7658', fontWeight: 600, display: 'block', mb: 0.5 }}>EMAIL ADDRESS</Typography>
                        <Typography sx={{ fontWeight: 700, color: '#222222' }}>{profile.email}</Typography>
                      </Grid>
                      <Grid item xs={12}>
                        <Typography variant="caption" sx={{ color: '#7D7658', fontWeight: 600, display: 'block', mb: 0.5 }}>PHONE NUMBER</Typography>
                        <Typography sx={{ fontWeight: 700, color: '#222222' }}>{profile.phone_no}</Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant="caption" sx={{ color: '#7D7658', fontWeight: 600, display: 'block', mb: 0.5 }}>DEPARTMENT</Typography>
                        <Typography sx={{ fontWeight: 700, color: '#222222' }}>{profile.department}</Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant="caption" sx={{ color: '#7D7658', fontWeight: 600, display: 'block', mb: 0.5 }}>DESIGNATION</Typography>
                        <Typography sx={{ fontWeight: 700, color: '#222222' }}>{profile.designation}</Typography>
                      </Grid>
                    </>
                  )}
                </Grid>
              </form>
            )}
          </Card>
        </Grid>

        {/* Change Password Card */}
        <Grid item xs={12} md={6}>
          <Card sx={{ background: '#FAF8F3', border: '1px solid #D6D0C4', borderRadius: '8px', p: 4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 4 }}>
              <Box sx={{ width: 44, height: 44, borderRadius: '4px', background: '#FDF8E2', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #F9E79F' }}>
                <LockIcon sx={{ color: '#B8960C' }} />
              </Box>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>Security & Credentials</Typography>
                <Typography variant="caption" sx={{ color: '#7D7658' }}>Change your password here. Complex rules apply.</Typography>
              </Box>
            </Box>

            {pwdError && <Alert severity="error" sx={{ mb: 3 }}>{pwdError}</Alert>}
            {pwdSuccess && <Alert severity="success" sx={{ mb: 3 }}>Password updated successfully! (Note: You may need to log in again if your token rotates)</Alert>}

            <form onSubmit={handlePwdChange}>
              <TextField
                label="Old Password"
                type="password"
                fullWidth
                size="small"
                value={pwdData.old_password}
                onChange={e => setPwdData({ ...pwdData, old_password: e.target.value })}
                disabled={pwdLoading}
                sx={{ mb: 2.5 }}
                InputProps={{ sx: { background: '#FAF8F3' } }}
              />
              <TextField
                label="New Password"
                type="password"
                fullWidth
                size="small"
                value={pwdData.new_password}
                onChange={e => setPwdData({ ...pwdData, new_password: e.target.value })}
                disabled={pwdLoading}
                sx={{ mb: 2.5 }}
                InputProps={{ sx: { background: '#FAF8F3' } }}
              />
              <TextField
                label="Confirm New Password"
                type="password"
                fullWidth
                size="small"
                value={pwdData.confirm_password}
                onChange={e => setPwdData({ ...pwdData, confirm_password: e.target.value })}
                disabled={pwdLoading}
                sx={{ mb: 4 }}
                InputProps={{ sx: { background: '#FAF8F3' } }}
              />
              <Button type="submit" variant="contained" disabled={pwdLoading} sx={{ px: 4, py: 1, background: '#4B5D3A', '&:hover': { background: '#3D4A2F' } }}>
                {pwdLoading ? 'Saving...' : 'Update Password'}
              </Button>
            </form>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
