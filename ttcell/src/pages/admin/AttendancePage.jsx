import React, { useState, useEffect } from 'react';
import {
  Box, Grid, Typography, Button, Table,
  TableHead, TableBody, TableRow, TableCell, TableContainer,
  CircularProgress, Snackbar, Alert, TextField, MenuItem, Select
} from '@mui/material';
import { Card as TailwindCard } from '../../components/ui';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { traineesApi, attendanceApi } from '../../api/portalApi';
import { Breadcrumb, PageHeader, MetricCard, DomainChip, getAvatarProps } from '../../components/UIComponents';

export function AttendancePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isReadOnly = user?.role === 'activity_monitor';

  const [trainees, setTrainees] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' });

  const [selectedDate, setSelectedDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [sessionName, setSessionName] = useState('Daily Morning Session');

  // Interactive changes
  const [editedAttendance, setEditedAttendance] = useState({}); // maps trainee_id -> { status, notes }

  const fetchRegister = async () => {
    setLoading(true);
    try {
      const [traineesRes, recordsRes] = await Promise.all([
        traineesApi.list(),
        attendanceApi.get({ date: selectedDate })
      ]);
      const trList = traineesRes.data.results || traineesRes.data || [];
      const recList = recordsRes.data || [];

      setTrainees(trList);
      setAttendanceRecords(recList);

      if (recList.length > 0 && recList[0].session_name) {
        setSessionName(recList[0].session_name);
      } else {
        setSessionName('Daily Morning Session');
      }

      // Seed edited attendance map
      const initialMap = {};
      trList.forEach(t => {
        const matchingRecord = recList.find(r => {
          const rTraineeId = r.trainee ? r.trainee.id : (typeof r.trainee_id === 'object' ? r.trainee_id?.id : r.trainee_id);
          return String(rTraineeId) === String(t.id);
        });

        initialMap[t.id] = {
          status: matchingRecord ? matchingRecord.status : 'present',
          notes: matchingRecord ? (matchingRecord.notes || '') : '',
          time_in: matchingRecord ? (matchingRecord.time_in || '09:00') : '09:00',
          leave_type: matchingRecord ? (matchingRecord.leave_type || '') : ''
        };
      });
      setEditedAttendance(initialMap);
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: 'Failed to load attendance registry.', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRegister();
  }, [selectedDate]);

  const handleStatusChange = (traineeId, statusVal) => {
    setEditedAttendance({
      ...editedAttendance,
      [traineeId]: {
        ...editedAttendance[traineeId],
        status: statusVal,
        // Reset leave if present/absent
        leave_type: statusVal === 'leave' ? 'Casual' : ''
      }
    });
  };

  const handleLeaveTypeChange = (traineeId, leaveVal) => {
    setEditedAttendance({
      ...editedAttendance,
      [traineeId]: {
        ...editedAttendance[traineeId],
        leave_type: leaveVal
      }
    });
  };

  const handleSaveAttendance = async () => {
    try {
      setLoading(true);
      const recordsToPost = Object.keys(editedAttendance).map(tid => ({
        trainee_id: tid,
        status: editedAttendance[tid].status,
        session_name: sessionName,
        time_in: editedAttendance[tid].status === 'present' ? editedAttendance[tid].time_in : null,
        leave_type: editedAttendance[tid].status === 'leave' ? editedAttendance[tid].leave_type : null,
        notes: editedAttendance[tid].notes || null
      }));

      await attendanceApi.bulkMark(selectedDate, sessionName, recordsToPost);
      setToast({ open: true, message: 'Attendance registry saved successfully.', severity: 'success' });
      fetchRegister();
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: 'Failed to save attendance registry.', severity: 'error' });
      setLoading(false);
    }
  };

  // Metrics computation based on loaded data
  const totalCount = trainees.length;
  const presentCount = Object.values(editedAttendance).filter(v => v.status === 'present').length;
  const absentCount = Object.values(editedAttendance).filter(v => v.status === 'absent').length;
  const leaveCount = Object.values(editedAttendance).filter(v => v.status === 'leave').length;

  return (
    <Box>
      <Breadcrumb items={[{ label: 'Dashboard', onClick: () => navigate(isReadOnly ? '/monitor' : '/admin') }, { label: 'Attendance' }]} />
      <PageHeader
        title="Attendance Management"
        subtitle="Mark, update and review daily trainee registers"
        actions={
          !isReadOnly && (
            <>
              <Button variant="contained" size="small" onClick={handleSaveAttendance} sx={{ background: '#4B5D3A', '&:hover': { background: '#3D4A2F' } }}>
                Save Register
              </Button>
            </>
          )
        }
      />

      {/* Date controls */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, alignItems: 'center', flexWrap: 'wrap' }}>
        <TextField
          label="Attendance Date"
          type="date"
          size="small"
          value={selectedDate}
          onChange={e => setSelectedDate(e.target.value)}
          InputLabelProps={{ shrink: true }}
        />
        <TextField
          label="Session Name / Topic"
          size="small"
          value={sessionName}
          onChange={e => setSessionName(e.target.value)}
          sx={{ minWidth: 260 }}
          disabled={isReadOnly}
        />
      </Box>

      <Grid container spacing={1.75} sx={{ mb: 2.5 }}>
        <Grid item xs={6} md={3}><MetricCard label="Present Today" value={String(presentCount)} sub={`of ${totalCount} trainees`} accentColor="#4B5D3A" /></Grid>
        <Grid item xs={6} md={3}><MetricCard label="Absent Today" value={String(absentCount)} sub="Requires review" accentColor="#C0392B" /></Grid>
        <Grid item xs={6} md={3}><MetricCard label="On Approved Leave" value={String(leaveCount)} sub="Medical / Casual" accentColor="#B8960C" /></Grid>
        <Grid item xs={6} md={3}><MetricCard label="Register Status" value={attendanceRecords.length > 0 ? "Saved" : "Unsaved"} sub="MongoDB Status" accentColor="#3D5A80" /></Grid>
      </Grid>

      <TailwindCard>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress sx={{ color: '#4B5D3A' }} /></Box>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Student</TableCell>
                  <TableCell>Roll No.</TableCell>
                  <TableCell>Domain</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Leave Type</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {trainees.length > 0 ? (
                  trainees.map(t => {
                    const avatar = getAvatarProps(t.full_name);
                    const state = editedAttendance[t.id] || { status: 'present', notes: '', leave_type: '' };
                    return (
                      <TableRow key={t.id} sx={{ background: state.status === 'absent' ? 'rgba(252,236,234,0.35)' : 'transparent' }}>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                            <Box sx={{ width: 32, height: 32, borderRadius: '50%', background: '#EEF2E8', color: '#4B5D3A', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 800 }}>
                              {avatar.initials}
                            </Box>
                            <Typography sx={{ fontWeight: 700, fontSize: '0.8375rem' }}>{t.full_name}</Typography>
                          </Box>
                        </TableCell>
                        <TableCell><Typography sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{t.roll_number}</Typography></TableCell>
                        <TableCell><DomainChip domain={t.domain} /></TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', gap: 0.5 }}>
                            <Button
                              size="small"
                              variant={state.status === 'present' ? 'contained' : 'outlined'}
                              onClick={() => handleStatusChange(t.id, 'present')}
                              disabled={isReadOnly}
                              sx={{
                                minWidth: 36,
                                p: 0.5,
                                color: state.status === 'present' ? '#fff' : '#4caf50',
                                borderColor: '#4caf50',
                                bgcolor: state.status === 'present' ? '#4caf50' : 'transparent',
                                '&:hover': {
                                  bgcolor: state.status === 'present' ? '#388e3c' : 'rgba(76, 175, 80, 0.1)',
                                  borderColor: '#388e3c'
                                }
                              }}
                            >
                              P
                            </Button>
                            <Button
                              size="small"
                              variant={state.status === 'absent' ? 'contained' : 'outlined'}
                              onClick={() => handleStatusChange(t.id, 'absent')}
                              disabled={isReadOnly}
                              sx={{
                                minWidth: 36,
                                p: 0.5,
                                color: state.status === 'absent' ? '#fff' : '#f44336',
                                borderColor: '#f44336',
                                bgcolor: state.status === 'absent' ? '#f44336' : 'transparent',
                                '&:hover': {
                                  bgcolor: state.status === 'absent' ? '#d32f2f' : 'rgba(244, 67, 54, 0.1)',
                                  borderColor: '#d32f2f'
                                }
                              }}
                            >
                              A
                            </Button>
                            <Button
                              size="small"
                              variant={state.status === 'leave' ? 'contained' : 'outlined'}
                              onClick={() => handleStatusChange(t.id, 'leave')}
                              disabled={isReadOnly}
                              sx={{
                                minWidth: 36,
                                p: 0.5,
                                color: state.status === 'leave' ? '#fff' : '#ff9800',
                                borderColor: '#ff9800',
                                bgcolor: state.status === 'leave' ? '#ff9800' : 'transparent',
                                '&:hover': {
                                  bgcolor: state.status === 'leave' ? '#f57c00' : 'rgba(255, 152, 0, 0.1)',
                                  borderColor: '#f57c00'
                                }
                              }}
                            >
                              L
                            </Button>
                          </Box>
                        </TableCell>
                        <TableCell>
                          {state.status === 'leave' ? (
                            <Select
                              size="small"
                              value={state.leave_type || 'Casual'}
                              onChange={e => handleLeaveTypeChange(t.id, e.target.value)}
                              disabled={isReadOnly}
                              sx={{ minWidth: 100, fontSize: '0.8rem' }}
                            >
                              <MenuItem value="Medical">Medical</MenuItem>
                              <MenuItem value="Casual">Casual</MenuItem>
                              <MenuItem value="Duty">Duty</MenuItem>
                            </Select>
                          ) : '—'}
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} align="center">
                      <Typography sx={{ color: '#7A8B99', py: 2 }}>No active trainees found to mark.</Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </TailwindCard>

      <Snackbar open={toast.open} autoHideDuration={4000} onClose={() => setToast({ ...toast, open: false })}>
        <Alert severity={toast.severity} onClose={() => setToast({ ...toast, open: false })}>{toast.message}</Alert>
      </Snackbar>
    </Box>
  );
}
