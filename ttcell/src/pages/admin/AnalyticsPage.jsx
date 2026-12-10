import React, { useState, useEffect } from 'react';
import {
  Box, Grid, Typography, CircularProgress
} from '@mui/material';
import { Card as TailwindCard } from '../../components/ui';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { analyticsApi } from '../../api/portalApi';
import { Breadcrumb, PageHeader, MetricCard, BarChart, AnalyticsRow } from '../../components/UIComponents';

export function AnalyticsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await analyticsApi.get();
        setData(res.data);
      } catch (err) {
        console.error('Failed to load analytics:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress sx={{ color: '#4B5D3A' }} />
      </Box>
    );
  }

  const {
    completion_rate = 0,
    total_projects = 0,
    total_trainees = 0,
    dropout_rate = 0,
    attendance_distribution = [],
    project_status_breakdown = [],
    top_performers = [],
    attendance_weeks = [],
  } = data || {};

  const weeklyTrendsData = (attendance_weeks || []).map((val, idx) => ({
    label: `Wk ${idx + 1}`,
    value: Math.round(val),
    highlight: idx === (attendance_weeks.length - 1)
  }));

  return (
    <Box>
      <Breadcrumb items={[{ label: 'Dashboard', onClick: () => navigate(user?.role === 'activity_monitor' ? '/monitor' : '/admin') }, { label: 'Analytics' }]} />
      <PageHeader title="Training Analytics" subtitle={`${total_trainees} trainees · Live data from MongoDB`} />

      <Grid container spacing={1.75} sx={{ mb: 2.5 }}>
        <Grid item xs={6} md={3}><MetricCard label="Completion Rate" value={`${completion_rate}%`} delta="Projects submitted or completed" deltaUp={completion_rate >= 70} accentColor="#4B5D3A" /></Grid>
        <Grid item xs={6} md={3}><MetricCard label="Total Projects" value={String(total_projects)} delta="Projects added" deltaUp accentColor="#B8960C" /></Grid>
        <Grid item xs={6} md={3}><MetricCard label="Total Trainees" value={String(total_trainees)} delta="Active profiles" deltaUp accentColor="#3D5A80" /></Grid>
        <Grid item xs={6} md={3}><MetricCard label="Dropout Rate" value={`${dropout_rate}%`} delta={dropout_rate <= 5 ? "Within acceptable range" : "Needs attention"} deltaUp={dropout_rate <= 5} accentColor="#C0392B" /></Grid>
      </Grid>

      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid item xs={12} md={6}>
          <TailwindCard className="h-full">
            <div className="flex flex-col h-full justify-between">
              <Typography variant="h6" sx={{ mb: 2 }}>Weekly Attendance Trends</Typography>
              {weeklyTrendsData.length > 0 ? (
                <div className="py-2">
                  <BarChart data={weeklyTrendsData} color="#4B5D3A" height={150} />
                </div>
              ) : (
                <Typography variant="body2" sx={{ color: '#7A8B99', textAlign: 'center', py: 2 }}>No trend data available.</Typography>
              )}
            </div>
          </TailwindCard>
        </Grid>
        <Grid item xs={12} md={6}>
          <TailwindCard className="h-full">
            <div className="flex flex-col h-full justify-between">
              <Typography variant="h6" sx={{ mb: 2 }}>Attendance Distribution</Typography>
              <div className="flex-1 flex flex-col justify-center">
                {attendance_distribution.length > 0 ? (
                  attendance_distribution.map(r => (
                    <AnalyticsRow
                      key={r.label}
                      label={r.label}
                      value={r.count}
                      total={total_trainees || 1}
                      color={r.color}
                    />
                  ))
                ) : (
                  <Typography variant="body2" sx={{ color: '#7A8B99', textAlign: 'center', py: 2 }}>No attendance data.</Typography>
                )}
              </div>
            </div>
          </TailwindCard>
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <TailwindCard className="h-full">
            <div className="flex flex-col h-full justify-between">
              <Typography variant="h6" sx={{ mb: 2 }}>Project Submission Status</Typography>
              <div className="flex-1 flex flex-col justify-center">
                {project_status_breakdown.length > 0 ? (
                  project_status_breakdown.filter(r => r.name !== 'Submitted').map(r => (
                    <AnalyticsRow key={r.name} label={r.name} value={r.value} total={project_status_breakdown.filter(x => x.name !== 'Submitted').reduce((a, b) => a + b.value, 0) || 1} color={r.color} />
                  ))
                ) : (
                  <Typography variant="body2" sx={{ color: '#7A8B99', textAlign: 'center', py: 2 }}>No projects yet.</Typography>
                )}
              </div>
            </div>
          </TailwindCard>
        </Grid>
        <Grid item xs={12} md={6}>
          <TailwindCard className="h-full">
            <div className="flex flex-col h-full justify-between">
              <Typography variant="h6" sx={{ mb: 2 }}>Top Performers</Typography>
              <div className="flex-1 flex flex-col justify-center">
                {top_performers.length > 0 ? (
                  top_performers.map(p => {
                    const rankColors = [
                      { c: '#4B5D3A', bg: '#EEF2E8' },
                      { c: '#3D5A80', bg: '#EBF2F9' },
                      { c: '#B8960C', bg: '#FAF5DC' },
                    ];
                    const rc = rankColors[p.rank - 1] || rankColors[0];
                    return (
                      <Box key={p.rank} sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 1.5, '&:last-child': { mb: 0 } }}>
                        <Box sx={{ width: 34, height: 34, borderRadius: '50%', background: rc.bg, color: rc.c, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.75rem', flexShrink: 0 }}>{p.rank}</Box>
                        <Box sx={{ flex: 1 }}>
                          <Typography sx={{ fontSize: '0.8375rem', fontWeight: 700 }}>{p.name}</Typography>
                          <Typography variant="caption">{p.domain} · {p.attendance}% att · {p.projects_completed}</Typography>
                        </Box>
                      </Box>
                    );
                  })
                ) : (
                  <Typography variant="body2" sx={{ color: '#7A8B99', textAlign: 'center', py: 2 }}>No trainee data yet.</Typography>
                )}
              </div>
            </div>
          </TailwindCard>
        </Grid>
      </Grid>
    </Box>
  );
}
