import React, { useState, useEffect } from 'react';
import {
  Box, Grid, Typography, Button, Snackbar, Alert
} from '@mui/material';
import { Card as TailwindCard } from '../../components/ui';
import { useNavigate } from 'react-router-dom';
import { settingsApi, reportsApi } from '../../api/portalApi';
import { Breadcrumb, PageHeader } from '../../components/UIComponents';

export function ReportsPage() {
  const navigate = useNavigate();
  const [toast, setToast] = useState({ open: false, message: '', severity: 'info' });
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    settingsApi.get().then(res => setSettings(res.data)).catch(console.error);
  }, []);

  const handleGenerate = async (reportType) => {
    setToast({ open: true, message: `Generating ${reportType}... please wait.`, severity: 'info' });
    try {
      const data = await reportsApi.generate(reportType);
      const url = window.URL.createObjectURL(new Blob([data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${reportType.toLowerCase().replace(/ /g, '_')}.csv`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      setToast({ open: true, message: `${reportType} generated and downloaded successfully!`, severity: 'success' });
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: `Failed to generate ${reportType}.`, severity: 'error' });
    }
  };

  const reports = [
    { icon: '📊', title: 'Attendance Report', body: 'Domain-wise and date-range attendance summaries with defaulters list and leave breakdown.', color: '#4B5D3A', variant: 'contained' },
    { icon: '📁', title: 'Project Progress Report', body: 'Status of all active and completed projects with scoring breakdown and review comments.', color: '#3D5A80', variant: 'contained' },
    { icon: '🎓', title: 'Batch Performance Report', body: 'Overall cohort assessment: attendance, project quality, readiness index.', color: '#B8960C', variant: 'contained' },
    { icon: '⚠️', title: 'At-Risk Trainee Report', body: `Trainees below their batch attendance threshold or with outstanding project submissions.`, color: '#C0392B', variant: 'danger' },
  ];

  return (
    <Box>
      <Breadcrumb items={[{ label: 'Dashboard', onClick: () => navigate('/admin') }, { label: 'Reports' }]} />
      <PageHeader title="Reports" subtitle="Generate and export training reports from live data" />
      <Grid container spacing={2}>
        {reports.map(r => (
          <Grid item xs={12} sm={6} md={4} key={r.title}>
            <TailwindCard style={{ height: '100%', borderTop: `3px solid ${r.color}` }}>
              <div className="flex flex-col h-full" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                <Typography sx={{ fontSize: 32, mb: 1.5 }}>{r.icon}</Typography>
                <Typography variant="h6" sx={{ mb: 0.75 }}>{r.title}</Typography>
                <Typography variant="body2" sx={{ color: '#445566', lineHeight: 1.65, flex: 1, mb: 2 }}>{r.body}</Typography>
                <Button
                  fullWidth
                  variant={r.variant === 'outlined' ? 'outlined' : 'contained'}
                  color={r.variant === 'danger' ? 'error' : 'primary'}
                  size="small"
                  onClick={() => handleGenerate(r.title)}
                >
                  Generate Report
                </Button>
              </div>
            </TailwindCard>
          </Grid>
        ))}
      </Grid>
      <Snackbar open={toast.open} autoHideDuration={5000} onClose={() => setToast({ ...toast, open: false })}>
        <Alert severity={toast.severity} onClose={() => setToast({ ...toast, open: false })}>{toast.message}</Alert>
      </Snackbar>
    </Box>
  );
}
