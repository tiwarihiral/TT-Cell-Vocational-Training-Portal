import React, { useState, useEffect } from 'react';
import {
  Box, Grid, Chip, Button, Table,
  TableHead, TableBody, TableRow, TableCell, TableContainer,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  CircularProgress, Alert, Typography
} from '@mui/material';
import { Card as TailwindCard } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { dashboardApi, traineesApi, devicesApi } from '../../api/portalApi';
import { authApi } from '../../api/authApi';
import { PageHeader, InfoRow, RenderAccountError } from '../../components/UIComponents';
import { validatePassword, validateLength, validateSerialNumber, validateEnum, INPUT_LIMITS, sanitizeErrorMessage } from '../../utils/security';

function getInitials(name) {
  if (!name) return 'TR';
  return name.split(' ').map(p => p[0]).join('').substring(0, 2).toUpperCase();
}

export function TraineeProfile() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Password reset state
  const [openPwdModal, setOpenPwdModal] = useState(false);
  const [pwdData, setPwdData] = useState({ old_password: '', new_password: '', confirm_password: '' });
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState(false);

  const handlePwdChange = async () => {
    setPwdError('');
    if (!pwdData.old_password || !pwdData.new_password) {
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
      setTimeout(() => {
        setOpenPwdModal(false);
        setPwdSuccess(false);
        setPwdData({ old_password: '', new_password: '', confirm_password: '' });
      }, 2000);
    } catch (err) {
      setPwdError(sanitizeErrorMessage(err, 'Failed to change password. Please check complexity requirements.'));
    } finally {
      setPwdLoading(false);
    }
  };

  // Devices state
  const [devices, setDevices] = useState([]);
  const [openDeviceModal, setOpenDeviceModal] = useState(false);
  const [newDevice, setNewDevice] = useState({ device_type: 'Laptop', brand: '', model: '', serial_number: '' });
  const [deviceLoading, setDeviceLoading] = useState(false);
  const [deviceError, setDeviceError] = useState('');
  const [deviceSuccess, setDeviceSuccess] = useState(false);

  const fetchDevices = async () => {
    try {
      const res = await devicesApi.listOwn();
      setDevices(res.data || []);
    } catch (err) {
      console.error("Failed to fetch devices:", err);
    }
  };

  const handleDeviceRegister = async () => {
    setDeviceError('');
    const { device_type, brand, model, serial_number } = newDevice;
    if (!brand.trim() || !model.trim() || !serial_number.trim()) {
      setDeviceError("All fields are required");
      return;
    }
    if (!validateEnum(device_type, ['Laptop', 'Mobile'])) {
      setDeviceError("Invalid device type selected.");
      return;
    }
    if (!validateLength(brand, 1, INPUT_LIMITS.NAME) || !validateLength(model, 1, INPUT_LIMITS.SHORT_TEXT)) {
      setDeviceError(`Brand (max ${INPUT_LIMITS.NAME} chars) and Model (max ${INPUT_LIMITS.SHORT_TEXT} chars) must be valid lengths.`);
      return;
    }
    if (!validateSerialNumber(serial_number)) {
      setDeviceError("Invalid serial number format. Use 3-50 alphanumeric characters, hyphens, slashes, or colons.");
      return;
    }
    setDeviceLoading(true);
    try {
      await devicesApi.register({
        device_type,
        brand: brand.trim(),
        model: model.trim(),
        serial_number: serial_number.trim()
      });
      setDeviceSuccess(true);
      fetchDevices();
      setTimeout(() => {
        setOpenDeviceModal(false);
        setDeviceSuccess(false);
        setNewDevice({ device_type: 'Laptop', brand: '', model: '', serial_number: '' });
      }, 1500);
    } catch (err) {
      setDeviceError(sanitizeErrorMessage(err, 'Failed to register device. Verify unique serial number.'));
    } finally {
      setDeviceLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    async function loadStats() {
      try {
        const [dashboardRes, traineeRes] = await Promise.all([
          dashboardApi.getTraineeStats(user?.trainee_id),
          traineesApi.get(user?.trainee_id)
        ]);
        if (active) {
          setStats({ ...(traineeRes.data || {}), ...(dashboardRes.data || {}) });
        }
      } catch (err) {
        console.error(err);
      }

      try {
        const devRes = await devicesApi.listOwn();
        if (active) setDevices(devRes.data || []);
      } catch (err) {
        console.error("Failed to fetch devices:", err);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    if (user?.trainee_id) {
      loadStats();
    } else {
      setLoading(false);
    }
    return () => {
      active = false;
    };
  }, [user]);

  if (!user?.trainee_id) {
    return <RenderAccountError />;
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress sx={{ color: '#4B5D3A' }} /></Box>
    );
  }

  const initials = getInitials(stats?.name || user?.name);

  return (
    <Box>
      <PageHeader title="My Profile" />
      <Grid container spacing={2.5} alignItems="flex-start">
        <Grid item xs={12} md="auto">
          <TailwindCard style={{ textAlign: 'center', p: 2, minWidth: 160 }}>
            <div className="flex flex-col h-full">
              <Box sx={{ width: 72, height: 72, borderRadius: '50%', background: '#EEF2E8', color: '#4B5D3A', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 800, margin: '0 auto 12px' }}>
                {initials}
              </Box>
              <Typography sx={{ fontWeight: 800, fontSize: '0.9375rem' }}>{stats?.name || user?.name}</Typography>
              <Typography variant="caption" sx={{ display: 'block', mb: 1 }}>{stats?.roll_number}</Typography>
              <Chip label={`${stats?.domain || 'Vocational'} Domain`} size="small" sx={{ background: '#EEF2E8', color: '#4B5D3A', fontWeight: 700, fontSize: '0.7rem' }} />
            </div>
          </TailwindCard>
        </Grid>
        <Grid item xs={12} md>
          <TailwindCard style={{ mb: 2 }}>
            <div className="flex flex-col h-full">
              <Typography variant="h6" sx={{ mb: 2 }}>Personal Information</Typography>
              <InfoRow label="First Name" value={stats?.first_name || ''} />
              <InfoRow label="Last Name" value={stats?.last_name || '—'} />
              <InfoRow label="Email (Portal)" value={stats?.email || user?.email || ''} />
              <InfoRow label="Phone" value={stats?.phone || '—'} />
              <InfoRow label="Father's Name" value={stats?.father_name || '—'} />
              <InfoRow label="Father's Phone" value={stats?.father_phone || '—'} />
              <InfoRow label="Mother's Name" value={stats?.mother_name || '—'} />
              <InfoRow label="Mother's Phone" value={stats?.mother_phone || '—'} />
              <Box sx={{ mt: 3 }}>
                <Button variant="outlined" color="primary" onClick={() => setOpenPwdModal(true)}>
                  Change Password
                </Button>
              </Box>
            </div>
          </TailwindCard>
          <TailwindCard style={{ mb: 2 }}>
            <div className="flex flex-col h-full">
              <Typography variant="h6" sx={{ mb: 2 }}>Academic Details</Typography>
              <InfoRow label="College Name" value={stats?.college_name || '—'} />
              <InfoRow label="Year" value={stats?.year || '—'} />
              <InfoRow label="Branch" value={stats?.branch || '—'} />
            </div>
          </TailwindCard>
          <TailwindCard>
            <div className="flex flex-col h-full">
              <Typography variant="h6" sx={{ mb: 2 }}>Training Details</Typography>
              <InfoRow label="Roll Number" value={<Typography sx={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '0.875rem' }}>{stats?.roll_number}</Typography>} />
              <InfoRow label="Enrollment Number" value={stats?.enrollment_number || '—'} />
              <InfoRow label="Domain" value={stats?.domain || ''} />
              <InfoRow label="Batch" value={stats?.batch || ''} />
              <InfoRow label="Section" value={stats?.section || '—'} />
              <InfoRow label="Attendance Standing" value={
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Typography sx={{ fontWeight: 800, color: '#4B5D3A', fontSize: '1rem' }}>{stats?.my_attendance}%</Typography>
                  <Typography variant="caption">· {stats?.my_attendance >= (stats?.min_attendance_threshold ?? 75) ? 'Well above minimum threshold' : `Below ${stats?.min_attendance_threshold ?? 75}% limit`}</Typography>
                </Box>
              } />
            </div>
          </TailwindCard>

          <TailwindCard style={{ mt: 2 }}>
            <div className="flex flex-col h-full">
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">Device Permissions</Typography>
                <Button variant="contained" size="small" onClick={() => setOpenDeviceModal(true)} sx={{ background: '#4B5D3A', '&:hover': { background: '#3D4A2F' } }}>
                  + Register Device
                </Button>
              </Box>
              {devices.length > 0 ? (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Type</TableCell>
                        <TableCell>Brand / Model</TableCell>
                        <TableCell>Serial Number</TableCell>
                        <TableCell align="right">Status</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {devices.map((dev) => (
                        <TableRow key={dev.id}>
                          <TableCell sx={{ fontWeight: 600 }}>{dev.device_type}</TableCell>
                          <TableCell>{dev.brand} {dev.model}</TableCell>
                          <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{dev.serial_number}</TableCell>
                          <TableCell align="right">
                            <Chip 
                              label={dev.permission_status.toUpperCase()} 
                              size="small" 
                              sx={{ 
                                background: dev.permission_status === 'Approved' ? '#EEF4EC' : dev.permission_status === 'Pending' ? '#FAF5DC' : '#FCECEA', 
                                color: dev.permission_status === 'Approved' ? '#1D401D' : dev.permission_status === 'Pending' ? '#5C4410' : '#5E1B1B', 
                                fontWeight: 700, 
                                fontSize: '0.65rem',
                                borderRadius: '4px',
                                border: `1px solid ${dev.permission_status === 'Approved' ? '#547A43' : dev.permission_status === 'Pending' ? '#B68A2D' : '#9E3A36'}`
                              }} 
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              ) : (
                <Typography variant="body2" sx={{ color: '#7D7658', py: 1 }}>
                  No devices registered. Click the button above to register your Laptop or Mobile phone.
                </Typography>
              )}
            </div>
          </TailwindCard>
        </Grid>
      </Grid>

      {/* Register Device Dialog */}
      <Dialog open={openDeviceModal} onClose={() => !deviceLoading && setOpenDeviceModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Register Device</DialogTitle>
        <DialogContent>
          {deviceSuccess ? (
            <Alert severity="success" sx={{ mt: 2 }}>Device registered successfully! Permission request is now pending approval.</Alert>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1.5 }}>
              {deviceError && <Alert severity="error">{deviceError}</Alert>}
              <TextField
                select
                label="Device Type"
                fullWidth
                size="small"
                value={newDevice.device_type}
                onChange={(e) => setNewDevice({ ...newDevice, device_type: e.target.value })}
                SelectProps={{ native: true }}
              >
                <option value="Laptop">Laptop</option>
                <option value="Mobile">Mobile</option>
              </TextField>
              <TextField
                label="Brand"
                placeholder="e.g. HP, Apple, Dell, Samsung"
                fullWidth
                size="small"
                value={newDevice.brand}
                onChange={(e) => setNewDevice({ ...newDevice, brand: e.target.value })}
                inputProps={{ maxLength: INPUT_LIMITS.NAME }}
              />
              <TextField
                label="Model"
                placeholder="e.g. Pavilion 15, MacBook Pro, Galaxy S23"
                fullWidth
                size="small"
                value={newDevice.model}
                onChange={(e) => setNewDevice({ ...newDevice, model: e.target.value })}
                inputProps={{ maxLength: INPUT_LIMITS.SHORT_TEXT }}
              />
              <TextField
                label="Serial Number (Unique)"
                placeholder="Enter hardware serial number"
                fullWidth
                size="small"
                value={newDevice.serial_number}
                onChange={(e) => setNewDevice({ ...newDevice, serial_number: e.target.value })}
                inputProps={{ maxLength: INPUT_LIMITS.SERIAL }}
              />
            </Box>
          )}
        </DialogContent>
        {!deviceSuccess && (
          <DialogActions>
            <Button onClick={() => setOpenDeviceModal(false)} disabled={deviceLoading}>Cancel</Button>
            <Button onClick={handleDeviceRegister} variant="contained" disabled={deviceLoading} sx={{ background: '#4B5D3A', '&:hover': { background: '#3D4A2F' } }}>
              {deviceLoading ? <CircularProgress size={24} /> : 'Register Device'}
            </Button>
          </DialogActions>
        )}
      </Dialog>

      <Dialog open={openPwdModal} onClose={() => !pwdLoading && setOpenPwdModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Change Password</DialogTitle>
        <DialogContent>
          {pwdSuccess ? (
            <Alert severity="success" sx={{ mt: 2 }}>Password updated successfully! You may need to log in again.</Alert>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
              {pwdError && <Alert severity="error">{pwdError}</Alert>}
              <TextField
                label="Old Password" type="password" fullWidth
                value={pwdData.old_password} onChange={(e) => setPwdData({...pwdData, old_password: e.target.value})}
                inputProps={{ maxLength: INPUT_LIMITS.PASSWORD }}
              />
              <TextField
                label="New Password" type="password" fullWidth
                value={pwdData.new_password} onChange={(e) => setPwdData({...pwdData, new_password: e.target.value})}
                helperText="Must be at least 8 chars long with 1 uppercase, 1 lowercase, 1 number, and 1 special character."
                inputProps={{ maxLength: INPUT_LIMITS.PASSWORD }}
              />
              <TextField
                label="Confirm New Password" type="password" fullWidth
                value={pwdData.confirm_password} onChange={(e) => setPwdData({...pwdData, confirm_password: e.target.value})}
                inputProps={{ maxLength: INPUT_LIMITS.PASSWORD }}
              />
            </Box>
          )}
        </DialogContent>
        {!pwdSuccess && (
          <DialogActions>
            <Button onClick={() => setOpenPwdModal(false)} disabled={pwdLoading}>Cancel</Button>
            <Button onClick={handlePwdChange} variant="contained" disabled={pwdLoading}>
              {pwdLoading ? <CircularProgress size={24} /> : 'Save New Password'}
            </Button>
          </DialogActions>
        )}
      </Dialog>
    </Box>
  );
}
