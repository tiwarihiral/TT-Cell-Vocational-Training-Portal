import React, { useState, useEffect } from 'react';
import {
  Box, Grid, Typography, LinearProgress, Chip, Table, TableHead,
  TableBody, TableRow, TableCell, TableContainer, CircularProgress
} from '@mui/material';
import { Card as TailwindCard } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { attendanceApi, dashboardApi, settingsApi } from '../../api/portalApi';
import { PageHeader, MetricCard, StatusChip, RenderAccountError } from '../../components/UIComponents';

export function TraineeAttendance() {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadAttendance() {
      try {
        const [attendanceRes, statsRes, setRes] = await Promise.all([
          attendanceApi.list({ limit: 100 }),
          dashboardApi.getTraineeStats(user?.trainee_id),
          settingsApi.get()
        ]);
        if (active) {
          setStats(statsRes.data);
          setRecords(attendanceRes.data || []);
          setSettings(setRes.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    if (user?.trainee_id) {
      loadAttendance();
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

  const overall = stats?.my_attendance ?? 100;
  const presentCount = records.filter(r => r.status === 'present').length;
  const leaveCount = records.filter(r => r.status === 'leave').length;
  const absentCount = records.filter(r => r.status === 'absent').length;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800 }}>My Attendance</Typography>
          <Typography variant="body2" sx={{ color: '#7A8B99', mt: 0.25 }}>Complete record · {stats?.batch || 'Batch 2024-B'}</Typography>
        </Box>
      </Box>

      <Grid container spacing={1.75} sx={{ mb: 2.5 }}>
        <Grid item xs={6} md={3}>
          <MetricCard label="Overall Attendance" value={`${overall}%`} sub={overall >= (settings?.min_attendance_threshold ?? 75) ? `Above ${settings?.min_attendance_threshold ?? 75}% threshold ✓` : "Defaulter list ⚠️"} accentColor="#4B5D3A" />
        </Grid>
        <Grid item xs={6} md={3}>
          <MetricCard label="Days Present" value={String(presentCount)} sub={`of ${records.length} registered days`} accentColor="#3D5A80" />
        </Grid>
        <Grid item xs={6} md={3}>
          <MetricCard label="Approved Leave" value={String(leaveCount)} sub="Medical + Personal" accentColor="#B8960C" />
        </Grid>
        <Grid item xs={6} md={3}>
          <MetricCard label="Unauthorised" value={String(absentCount)} sub="Unexcused absences" accentColor="#C0392B" />
        </Grid>
      </Grid>

      <TailwindCard style={{ mb: 2.5 }}>
        <div className="flex flex-col h-full">
          <Typography variant="h6" sx={{ mb: 0.5 }}>Attendance Standing</Typography>
          <Typography variant="body2" sx={{ color: '#445566', mb: 1.5 }}>
            Your attendance is <strong>{overall >= 75 ? 'safe' : 'low'}</strong>. Current standing: <strong style={{ color: '#4B5D3A' }}>{overall}%</strong>.
          </Typography>
          <LinearProgress 
            variant="determinate" 
            value={overall}
            sx={{ height: 10, borderRadius: 10, background: '#EBF0F5', mb: 0.75, '& .MuiLinearProgress-bar': { background: '#4B5D3A', borderRadius: 10 } }}
          />
        </div>
      </TailwindCard>

      <TailwindCard>
        <Box sx={{ px: 2, py: 1.75, borderBottom: '1px solid #EBF0F5' }}>
          <Typography variant="h6">Day-wise Attendance Logs</Typography>
        </Box>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Session / Activity</TableCell>
                <TableCell>Time In</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Leave Type</TableCell>
                <TableCell>Remarks</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {records.length > 0 ? (
                records.map((a, i) => {
                  const dateObj = new Date(a.date);
                  const formattedDate = dateObj.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
                  const formattedDay = dateObj.toLocaleDateString('en-GB', { weekday: 'long' });
                  return (
                    <TableRow key={i}>
                      <TableCell>
                        <Typography sx={{ fontWeight: 700 }}>{formattedDate}</Typography>
                        <Typography variant="caption" sx={{ color: '#7A8B99' }}>{formattedDay}</Typography>
                      </TableCell>
                      <TableCell>{a.session_name}</TableCell>
                      <TableCell><Typography sx={{ fontFamily: 'monospace', fontWeight: 600, fontSize: '0.8rem' }}>{a.time_in || '—'}</Typography></TableCell>
                      <TableCell><StatusChip status={a.status} /></TableCell>
                      <TableCell>
                        {a.leave_type ? (
                          <Chip label={a.leave_type} size="small" sx={{ background: '#FAF5DC', color: '#7A6000', fontWeight: 700, fontSize: '0.7rem' }} />
                        ) : (
                          <Typography variant="caption">—</Typography>
                        )}
                      </TableCell>
                      <TableCell>{a.notes || '—'}</TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={6} align="center">
                    <Typography sx={{ color: '#7A8B99', py: 2 }}>No attendance records found.</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </TailwindCard>
    </Box>
  );
}
