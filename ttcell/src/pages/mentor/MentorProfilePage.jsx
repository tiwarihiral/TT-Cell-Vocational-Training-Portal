import React, { useState, useEffect } from 'react';
import { Box, Grid, Typography, Card, TextField, Button, Alert, Chip } from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';
import LockIcon from '@mui/icons-material/Lock';
import { useAuth } from '../../context/AuthContext';
import { mentorsApi } from '../../api/portalApi';
import { authApi } from '../../api/authApi';
import { validatePassword, validateLength, INPUT_LIMITS } from '../../utils/security';

export default function MentorProfilePage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Password change state
  const [pwdData, setPwdData] = useState({ old_password: '', new_password: '', confirm_password: '' });
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState(false);

  useEffect(() => {
    async function fetchProfile() {
      if (!user?.mentor_id) return;
      try {
        const res = await mentorsApi.get(user.mentor_id);
        setProfile(res.data);
      } catch (err) {
        setError('Failed to fetch profile details.');
      } finally {
        setLoading(false);
      }
    }
    fetchProfile();
  }, [user]);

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
        <Typography>Loading profile...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 4, background: '#F4F2EC', minHeight: 'calc(100vh - 120px)' }}>
      <Typography variant="h4" sx={{ fontWeight: 700, color: '#222222', mb: 1 }}>My Profile</Typography>
      <Typography variant="body2" sx={{ color: '#7D7658', mb: 4 }}>Manage your personal details and account settings.</Typography>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      <Grid container spacing={4}>
        {/* Mentor Details Card */}
        <Grid item xs={12} md={6}>
          <Card sx={{ background: '#FAF8F3', border: '1px solid #D6D0C4', borderRadius: '8px', p: 4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 4 }}>
              <Box sx={{ width: 44, height: 44, borderRadius: '4px', background: '#EEF4EC', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #C4D6C4' }}>
                <PersonIcon sx={{ color: '#4B5D3A' }} />
              </Box>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>Personal Information</Typography>
                <Typography variant="caption" sx={{ color: '#7D7658' }}>Official details registered by the Administrator.</Typography>
              </Box>
            </Box>

            {profile && (
              <Grid container spacing={3}>
                <Grid item xs={6}>
                  <Typography variant="caption" sx={{ color: '#7D7658', fontWeight: 600, display: 'block', mb: 0.5 }}>MENTOR ID</Typography>
                  <Typography sx={{ fontWeight: 700, color: '#222222', fontFamily: '"JetBrains Mono", monospace' }}>{profile.m_id}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" sx={{ color: '#7D7658', fontWeight: 600, display: 'block', mb: 0.5 }}>DEPARTMENT</Typography>
                  <Typography sx={{ fontWeight: 700, color: '#222222' }}>{profile.department}</Typography>
                </Grid>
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
                <Grid item xs={12}>
                  <Typography variant="caption" sx={{ color: '#7D7658', fontWeight: 600, display: 'block', mb: 1 }}>EXPERTISE DOMAINS</Typography>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    {profile.expertise_domains && profile.expertise_domains.length > 0 ? (
                      profile.expertise_domains.map(d => (
                        <Chip key={d} label={d} size="small" sx={{ background: '#EEF4EC', color: '#1D401D', border: '1px solid #C4D6C4', fontWeight: 600 }} />
                      ))
                    ) : (
                      <Typography variant="body2" sx={{ color: '#7D7658', fontStyle: 'italic' }}>None specified</Typography>
                    )}
                  </Box>
                </Grid>
              </Grid>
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
              <Button type="submit" variant="contained" disabled={pwdLoading} sx={{ px: 4, py: 1 }}>
                {pwdLoading ? 'Saving...' : 'Update Password'}
              </Button>
            </form>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
