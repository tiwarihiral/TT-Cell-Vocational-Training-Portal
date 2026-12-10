import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, LinearProgress, Chip, CircularProgress
} from '@mui/material';
import { Card as TailwindCard } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { dashboardApi } from '../../api/portalApi';
import { PageHeader, RenderAccountError, StatusChip } from '../../components/UIComponents';

const borderColors = {
  planning: '#3D5A80',
  in_progress: '#B8960C',
  completed: '#4B5D3A',
  pending_verification: '#7D7658'
};

export function TraineeProjects() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadStats() {
      try {
        const res = await dashboardApi.getTraineeStats(user?.trainee_id);
        if (active) {
          setStats(res.data);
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

  const projects = stats?.project_scores || [];
  const completedCount = stats?.completed_count || 0;
  const activeCount = stats?.total_assigned || 0;

  return (
    <Box>
      <PageHeader 
        title="My Projects" 
        subtitle={`${activeCount} assigned projects · ${completedCount} completed`} 
      />
      <Box sx={{ display: 'grid', gap: 2 }}>
        {projects.length > 0 ? (
          projects.map((p, idx) => {
            const statusVal = p.status || 'planning';
            const isOverdue = p.is_overdue || false;
            const borderColor = isOverdue ? '#C0392B' : (borderColors[statusVal] || '#7D7658');
            return (
              <TailwindCard key={idx} 
                onClick={() => {
                  if (p.id) navigate(`/trainee/projects/${p.id}`);
                }}
                className="transition-all duration-200 cursor-pointer hover:shadow-lg hover:-translate-y-1 hover:bg-gray-50"
                style={{ 
                  borderLeft: `4px solid ${borderColor}`
                }}
              >
                <div className="flex flex-col h-full">
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1, flexWrap: 'wrap', gap: 1 }}>
                    <Box>
                      <Typography variant="h6">{p.title}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 0.75, alignItems: 'center' }}>
                      {isOverdue && <StatusChip status="overdue" />}
                      <StatusChip status={statusVal} />
                      {p.score && (
                        <Chip label={`Score: ${p.score}/100`} size="small" sx={{ background: '#EEF2E8', color: '#4B5D3A', fontWeight: 700, fontSize: '0.7rem' }} />
                      )}
                    </Box>
                  </Box>

                  <Box sx={{ mb: 1.5, mt: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="caption">{statusVal === 'completed' ? 'Completed' : 'Progress'}</Typography>
                      <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: borderColor }}>{p.progress}%</Typography>
                    </Box>
                    <LinearProgress 
                      variant="determinate" 
                      value={p.progress}
                      sx={{ height: 6, borderRadius: 10, background: '#EBF0F5', '& .MuiLinearProgress-bar': { background: borderColor, borderRadius: 10 } }}
                    />
                  </Box>
                </div>
              </TailwindCard>
            );
          })
        ) : (
          <Typography variant="body2" sx={{ color: '#7A8B99', textAlign: 'center', py: 4 }}>No projects assigned to you.</Typography>
        )}
      </Box>
    </Box>
  );
}
