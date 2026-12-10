import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Grid, Typography, LinearProgress, Chip, CircularProgress
} from '@mui/material';
import { Card as TailwindCard } from '../../components/ui';
import {
  MetricCard, BarChart, AnnouncementCard,
  StepIndicator, RenderAccountError, StatusChip
} from '../../components/UIComponents';
import { useAuth } from '../../context/AuthContext';
import { dashboardApi, announcementsApi } from '../../api/portalApi';

export function TraineeDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  
  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      try {
        const [statsRes, announcementsRes] = await Promise.all([
          dashboardApi.getTraineeStats(user?.trainee_id),
          announcementsApi.list()
        ]);
        if (active) {
          setStats(statsRes.data);
          setAnnouncements((announcementsRes.data || []).slice(0, 3));
        }
      } catch (err) {
        console.error('Failed to load trainee dashboard data:', err);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    if (user?.trainee_id) {
      loadDashboard();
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
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress sx={{ color: '#4B5D3A' }} />
      </Box>
    );
  }

  const {
    my_attendance = 0,
    projects_done = '0 / 0',
    batch_startdate,
    batch_enddate,
    current_project = null,
    schedule_data = []
  } = stats || {};

  let weeks_remaining = stats?.weeks_remaining || 0;
  let graduation_text = stats?.graduation_text || 'Graduation: TBD';
  let currentWeek = stats?.current_week || 0;
  let totalWeeks = stats?.total_weeks || 0;

  if (batch_startdate && batch_enddate) {
    const toDateOnly = (value) => {
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? null : new Date(date.getFullYear(), date.getMonth(), date.getDate());
    };
    const start = toDateOnly(batch_startdate);
    const end = toDateOnly(batch_enddate);
    const now = toDateOnly(new Date());
    const dayMs = 1000 * 60 * 60 * 24;

    if (start && end && now) {
      const totalDays = Math.max(Math.floor((end - start) / dayMs) + 1, 0);
      totalWeeks = totalDays ? Math.ceil(totalDays / 7) : 0;

      if (now < start) {
        weeks_remaining = totalWeeks;
        currentWeek = 0;
        graduation_text = `Starts: ${start.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`;
      } else if (now > end) {
        weeks_remaining = 0;
        currentWeek = totalWeeks;
        graduation_text = `Graduated: ${end.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`;
      } else {
        const elapsedDays = Math.floor((now - start) / dayMs) + 1;
        const remainingDays = Math.max(Math.floor((end - now) / dayMs) + 1, 0);
        currentWeek = totalWeeks ? Math.min(totalWeeks, Math.floor((elapsedDays - 1) / 7) + 1) : 0;
        weeks_remaining = remainingDays ? Math.ceil(remainingDays / 7) : 0;
        graduation_text = `Graduation: ${end.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`;
      }
    }
  }

  const barChartData = schedule_data.map((v, i) => ({
    value: v,
    label: `W${i + 1}`,
    highlight: i === schedule_data.length - 1
  }));

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 800 }}>Good morning, {stats?.name || user?.name} 👋</Typography>
        <Typography variant="body2" sx={{ color: '#7A8B99', mt: 0.25 }}>
          {stats?.domain || 'Vocational Training'} Domain · {stats?.batch || 'Batch'} · {totalWeeks > 0 ? `Week ${currentWeek} of ${totalWeeks}` : 'Timeline Pending'}
        </Typography>
      </Box>

      <Grid container spacing={1.75} sx={{ mb: 2.5 }}>
        <Grid item xs={12} md={4}>
          <MetricCard 
            label="My Attendance" 
            value={`${my_attendance}%`} 
            delta={my_attendance >= (stats?.min_attendance_threshold ?? 75) ? "Well above threshold" : `Below ${stats?.min_attendance_threshold ?? 75}% limit`} 
            deltaUp={my_attendance >= (stats?.min_attendance_threshold ?? 75)} 
            accentColor="#4B5D3A" 
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <MetricCard 
            label="Projects Done" 
            value={projects_done} 
            sub="Active Assignments" 
            accentColor="#B8960C" 
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <MetricCard 
            label="Weeks Remaining" 
            value={String(weeks_remaining)} 
            sub={graduation_text} 
            accentColor="#4B5D3A" 
          />
        </Grid>
      </Grid>

      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid item xs={12} md={7}>
          <TailwindCard 
            style={{ height: '100%' }}
            onClick={() => {
              if (current_project && current_project.id) {
                navigate(`/trainee/projects/${current_project.id}`);
              }
            }}
            className={current_project ? "transition-all duration-200 cursor-pointer hover:shadow-lg hover:bg-gray-50" : ""}
          >
            <div className="flex flex-col h-full">
              {current_project ? (
                <>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
                    <Box>
                      <Typography variant="h6">Current Project</Typography>
                      <Typography variant="caption">{current_project.title} · {current_project.project_code}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      {current_project.is_overdue && <StatusChip status="overdue" />}
                      <StatusChip status={current_project.status} />
                    </Box>
                  </Box>

                  <Typography variant="body2" sx={{ color: '#445566', mb: 2, lineHeight: 1.65 }}>
                    {current_project.description}
                  </Typography>

                  <Box sx={{ mb: 0.75 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="caption">Overall Progress</Typography>
                      <Typography sx={{ fontSize: '0.8rem', fontWeight: 800, color: '#4B5D3A' }}>{current_project.progress}%</Typography>
                    </Box>
                    <LinearProgress 
                      variant="determinate" 
                      value={current_project.progress}
                      sx={{ height: 8, borderRadius: 10, background: '#EBF0F5', '& .MuiLinearProgress-bar': { background: '#4B5D3A', borderRadius: 10 } }}
                    />
                  </Box>

                  <Box sx={{ my: 2.5 }}>
                    <StepIndicator 
                      steps={['Planning', 'In Progress', 'Completed']} 
                      current={['planning', 'in_progress', 'completed'].indexOf(current_project.status) !== -1 ? ['planning', 'in_progress', 'completed'].indexOf(current_project.status) : 0} 
                    />
                  </Box>
                </>
              ) : (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <Typography variant="h6" sx={{ color: '#7A8B99' }}>No Active Project</Typography>
                  <Typography variant="caption" sx={{ display: 'block', mt: 1 }}>You are not assigned to any in-progress projects.</Typography>
                </Box>
              )}
            </div>
          </TailwindCard>
        </Grid>

        <Grid item xs={12} md={5}>
          <TailwindCard style={{ mb: 2, height: '100%' }}>
            <div className="flex flex-col h-full">
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                <Typography variant="h6">Announcements</Typography>
                <Chip label={`${announcements.length} new`} size="small" sx={{ background: '#FCECEA', color: '#C0392B', fontWeight: 700, fontSize: '0.7rem' }} />
              </Box>
              {announcements.length > 0 ? (
                announcements.map(a => (
                  <AnnouncementCard 
                    key={a.id} 
                    title={a.title} 
                    meta={`${new Date(a.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} · ${a.target_audience}`} 
                    priority={a.priority} 
                  />
                ))
              ) : (
                <Typography variant="body2" sx={{ color: '#7A8B99', textAlign: 'center', mt: 4 }}>No recent announcements.</Typography>
              )}
            </div>
          </TailwindCard>
        </Grid>
      </Grid>

      <Grid container spacing={2} sx={{ mt: 1 }}>
        <Grid item xs={12} md={6}>
          <TailwindCard>
            <div className="flex flex-col h-full">
              <Typography variant="h6" sx={{ mb: 2 }}>My Attendance — This Month</Typography>
              <BarChart data={barChartData} height={80} />
              <Typography variant="caption" sx={{ mt: 1.5, display: 'block' }}>
                Overall standing: <strong style={{ color: '#4B5D3A' }}>{my_attendance}%</strong>
              </Typography>
            </div>
          </TailwindCard>
        </Grid>
        <Grid item xs={12} md={6}>
          <TailwindCard>
            <div className="flex flex-col h-full">
              <Typography variant="h6" sx={{ mb: 2 }}>My Project Standings</Typography>
              {stats?.project_scores && stats.project_scores.length > 0 ? (
                stats.project_scores.map((p, i) => (
                  <Box 
                    key={i} 
                    onClick={() => {
                      if (p.id) navigate(`/trainee/projects/${p.id}`);
                    }}
                    sx={{ 
                      mb: 1.5, 
                      '&:last-child': { mb: 0 },
                      cursor: p.id ? 'pointer' : 'default',
                      transition: 'opacity 0.2s',
                      '&:hover': p.id ? { opacity: 0.7 } : {}
                    }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography sx={{ fontSize: '0.8rem', fontWeight: 600 }}>{p.title}</Typography>
                      <Typography sx={{ fontSize: '0.8rem', fontWeight: 800, color: p.score ? '#4B5D3A' : '#7A8B99' }}>
                        {p.score ? `${p.score}/100` : '—/100'}
                      </Typography>
                    </Box>
                    <LinearProgress 
                      variant="determinate" 
                      value={p.score ?? p.progress}
                      sx={{ height: 6, borderRadius: 10, background: '#EBF0F5', '& .MuiLinearProgress-bar': { background: p.score ? '#4B5D3A' : '#B8960C', borderRadius: 10 } }}
                    />
                  </Box>
                ))
              ) : (
                <Typography variant="body2" sx={{ color: '#7A8B99', textAlign: 'center', py: 2 }}>No projects assigned yet.</Typography>
              )}
            </div>
          </TailwindCard>
        </Grid>
      </Grid>
    </Box>
  );
}
