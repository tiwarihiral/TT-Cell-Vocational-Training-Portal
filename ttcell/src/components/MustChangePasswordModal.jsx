import React, { useState } from 'react';
import { Modal, Box, Typography, Button, TextField, Alert, IconButton } from '@mui/material';
import LockResetIcon from '@mui/icons-material/LockReset';
import CloseIcon from '@mui/icons-material/Close';
import { authApi } from '../api/authApi';
import { useAuth } from '../context/AuthContext';
import { validatePassword, validateLength, INPUT_LIMITS } from '../utils/security';

export default function MustChangePasswordModal() {
  const { user, logout } = useAuth();
  const [dismissed, setDismissed] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  // Only open if the user is logged in and must_change_password is true and not dismissed
  const isMustChange = !!(user && user.must_change_password) && !dismissed;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!oldPassword || !newPassword || !confirmPassword) {
      setError('All fields are required.');
      return;
    }

    if (!validateLength(oldPassword, 8, INPUT_LIMITS.PASSWORD) || !validateLength(newPassword, 8, INPUT_LIMITS.PASSWORD)) {
      setError(`Passwords must be between 8 and ${INPUT_LIMITS.PASSWORD} characters.`);
      return;
    }

    if (!validatePassword(newPassword)) {
      setError("New password must contain at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await authApi.changePassword(oldPassword, newPassword, confirmPassword);
      setSuccess(true);
      setTimeout(() => {
        logout();
      }, 2500);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to change password. Make sure complexity requirements are met.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={isMustChange}
      onClose={() => setDismissed(true)}
      aria-labelledby="must-change-password-modal"
      sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
    >
      <Box sx={{
        position: 'relative',
        width: '100%',
        maxWidth: 400,
        background: '#FAF8F3',
        border: '1px solid #D6D0C4',
        borderRadius: '8px',
        boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
        p: 4,
        outline: 'none',
        textAlign: 'center'
      }}>
        <IconButton
          aria-label="close"
          onClick={() => setDismissed(true)}
          sx={{
            position: 'absolute',
            right: 8,
            top: 8,
            color: '#7D7658',
          }}
        >
          <CloseIcon />
        </IconButton>

        <Box sx={{
          width: 48,
          height: 48,
          background: '#B8960C',
          borderRadius: '4px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 16px'
        }}>
          <LockResetIcon sx={{ color: '#FAF8F3' }} />
        </Box>
        <Typography id="must-change-password-modal" variant="h6" component="h2" sx={{ fontWeight: 700, mb: 1 }}>
          Change Default Password
        </Typography>
        <Typography variant="body2" sx={{ color: '#7D7658', mb: 3 }}>
          This is your first login. You must update your password to proceed.
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 2, textAlign: 'left', fontSize: '0.8125rem' }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2, textAlign: 'left', fontSize: '0.8125rem' }}>Password updated successfully! Logging out...</Alert>}

        <form onSubmit={handleSubmit}>
          <TextField
            label="Current Default Password"
            type="password"
            fullWidth
            size="small"
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
            disabled={loading || success}
            sx={{ mb: 2 }}
            InputProps={{ sx: { background: '#FAF8F3' } }}
          />
          <TextField
            label="New Password"
            type="password"
            fullWidth
            size="small"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            disabled={loading || success}
            sx={{ mb: 2 }}
            InputProps={{ sx: { background: '#FAF8F3' } }}
          />
          <TextField
            label="Confirm New Password"
            type="password"
            fullWidth
            size="small"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            disabled={loading || success}
            sx={{ mb: 3 }}
            InputProps={{ sx: { background: '#FAF8F3' } }}
          />
          <Button
            type="submit"
            variant="contained"
            fullWidth
            disabled={loading || success}
            sx={{ py: 1.25 }}
          >
            {loading ? 'Updating...' : 'Update Password'}
          </Button>
        </form>
      </Box>
    </Modal>
  );
}
