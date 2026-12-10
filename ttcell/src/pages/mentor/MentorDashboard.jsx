import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, Grid, Card, CardContent, Button, Divider } from '@mui/material';
import FolderIcon from '@mui/icons-material/Folder';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PendingIcon from '@mui/icons-material/Pending';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { projectsApi } from '../../api/portalApi';
import { useAuth } from '../../context/AuthContext';
import { StatusChip } from '../../components/UIComponents';

export default function MentorDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    projectsCount: 0,
    totalMilestones: 0,
    pendingVerifications: 0,
    completedMilestones: 0
  });

  useEffect(() => {
    async function loadData() {
      try {
        const res = await projectsApi.list();
        const activeProjs = res.data || [];
        setProjects(activeProjs);

        let totalM = 0;
        let pendingV = 0;
        let completedM = 0;

        // Fetch milestones count and verification count for each project
        for (const proj of activeProjs) {
          try {
            const mRes = await projectsApi.listMilestones(proj.id);
            const mList = mRes.data || [];
            totalM += mList.length;
            pendingV += mList.filter(m => m.status === 'pending_verification').length;
            completedM += mList.filter(m => m.status === 'completed').length;
          } catch (e) {
            console.error("Failed to load milestones for project:", proj.id, e);
          }
        }

        setStats({
          projectsCount: activeProjs.length,
          totalMilestones: totalM,
          pendingVerifications: pendingV,
          completedMilestones: completedM
        });
      } catch (err) {
        console.error('Failed to load mentor dashboard data:', err);
      } finally {
        setLoading(false);
      }
    }
    if (user?.mentor_id) {
      loadData();
    } else {
      setLoading(false);
    }
  }, [user]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <Typography>Loading dashboard...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 4, background: '#FDFBF7', minHeight: '100vh' }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 800, color: '#222222' }}>Mentor Dashboard</Typography>
        <Typography variant="subtitle1" sx={{ color: '#7D7658', mt: 0.5 }}>
          Overview of your assigned projects, milestone progress, and student submissions.
        </Typography>
      </Box>

      {/* Metrics Row */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ background: '#FAF8F3', border: '1px solid #D6D0C4', borderRadius: '8px', p: 2 }}>
            <CardContent sx={{ p: 1 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="subtitle2" sx={{ color: '#7D7658', fontWeight: 600 }}>Assigned Projects</Typography>
                <FolderIcon sx={{ color: '#4B5D3A' }} />
              </Box>
              <Typography variant="h3" sx={{ fontWeight: 700, color: '#222222' }}>{stats.projectsCount}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ background: '#FAF8F3', border: '1px solid #D6D0C4', borderRadius: '8px', p: 2 }}>
            <CardContent sx={{ p: 1 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="subtitle2" sx={{ color: '#7D7658', fontWeight: 600 }}>Completed Milestones</Typography>
                <CheckCircleIcon sx={{ color: '#2E7D32' }} />
              </Box>
              <Typography variant="h3" sx={{ fontWeight: 700, color: '#2E7D32' }}>{stats.completedMilestones}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ background: '#FAF8F3', border: '1px solid #D6D0C4', borderRadius: '8px', p: 2 }}>
            <CardContent sx={{ p: 1 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="subtitle2" sx={{ color: '#7D7658', fontWeight: 600 }}>Pending Verification</Typography>
                <PendingIcon sx={{ color: '#C17B2E' }} />
              </Box>
              <Typography variant="h3" sx={{ fontWeight: 700, color: '#C17B2E' }}>{stats.pendingVerifications}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ background: '#FAF8F3', border: '1px solid #D6D0C4', borderRadius: '8px', p: 2 }}>
            <CardContent sx={{ p: 1 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="subtitle2" sx={{ color: '#7D7658', fontWeight: 600 }}>Total Milestones</Typography>
                <FolderIcon sx={{ color: '#7D7658' }} />
              </Box>
              <Typography variant="h3" sx={{ fontWeight: 700, color: '#222222' }}>{stats.totalMilestones}</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Main Content Layout */}
      <Grid container spacing={4}>
        <Grid item xs={12}>
          <Card sx={{ background: '#FAF8F3', border: '1px solid #D6D0C4', borderRadius: '8px', p: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Active Projects</Typography>
            <Divider sx={{ mb: 2 }} />

            {projects.length > 0 ? (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {projects.map(p => (
                  <Box key={p.id} sx={{ p: 2, background: '#FAF8F3', border: '1px solid #E4DFD5', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box>
                      <Typography sx={{ fontWeight: 700, fontSize: '1rem' }}>{p.title}</Typography>
                      <Typography variant="caption" sx={{ color: '#7D7658', display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                        Code: {p.project_code} · Domain: {p.domain} · Status: 
                        <Box component="span" sx={{ display: 'inline-flex', gap: 0.5, alignItems: 'center' }}>
                          {p.is_overdue && <StatusChip status="overdue" />}
                          <StatusChip status={p.status} />
                        </Box>
                      </Typography>
                    </Box>
                    <Button
                      variant="outlined"
                      size="small"
                      endIcon={<ArrowForwardIcon />}
                      onClick={() => navigate(`/mentor/projects/${p.id}`)}
                    >
                      Manage Project
                    </Button>
                  </Box>
                ))}
              </Box>
            ) : (
              <Typography variant="body2" sx={{ color: '#7D7658', fontStyle: 'italic', py: 4, textAlign: 'center' }}>
                You are not currently assigned to any active projects.
              </Typography>
            )}
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
