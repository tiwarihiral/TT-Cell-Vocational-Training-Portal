import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, Card, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Button, Chip } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { projectsApi } from '../../api/portalApi';

export default function MentorProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProjects() {
      try {
        const res = await projectsApi.list();
        const list = res.data || [];
        
        // Enhance projects with assignment count and milestones statistics
        const enhanced = await Promise.all(list.map(async (p) => {
          let studentsCount = 0;
          let totalMilestones = 0;
          let completedMilestones = 0;
          let pendingMilestones = 0;

          try {
            const assignRes = await projectsApi.listAssignments(p.id);
            studentsCount = (assignRes.data || []).length;
          } catch (e) {
            console.error("Failed to load assignments:", p.id, e);
          }

          try {
            const milestoneRes = await projectsApi.listMilestones(p.id);
            const mList = milestoneRes.data || [];
            totalMilestones = mList.length;
            completedMilestones = mList.filter(m => m.status === 'completed').length;
            pendingMilestones = mList.filter(m => m.status === 'pending_verification').length;
          } catch (e) {
            console.error("Failed to load milestones:", p.id, e);
          }

          return {
            ...p,
            studentsCount,
            totalMilestones,
            completedMilestones,
            pendingMilestones
          };
        }));

        setProjects(enhanced);
      } catch (err) {
        console.error("Failed to load projects:", err);
      } finally {
        setLoading(false);
      }
    }
    loadProjects();
  }, []);

  const getStatusChipColor = (status) => {
    switch (status) {
      case 'completed': return { bg: '#EEF4EC', text: '#1D401D', border: '#C4D6C4' };
      case 'in_progress': return { bg: '#E3F2FD', text: '#0D47A1', border: '#BBDEFB' };
      case 'planning': return { bg: '#FFF3E0', text: '#E65100', border: '#FFE0B2' };
      default: return { bg: '#F5F5F5', text: '#616161', border: '#E0E0E0' };
    }
  };

  if (loading) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography>Loading projects...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 4, background: '#F4F2EC', minHeight: 'calc(100vh - 120px)' }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 700, color: '#222222', mb: 0.5 }}>Assigned Projects</Typography>
        <Typography variant="body2" sx={{ color: '#7D7658' }}>Manage capstone projects and track student milestone completions.</Typography>
      </Box>

      <Card sx={{ background: '#FAF8F3', border: '1px solid #D6D0C4', borderRadius: '8px', overflow: 'hidden' }}>
        {projects.length > 0 ? (
          <TableContainer>
            <Table>
              <TableHead sx={{ background: '#F4F2EC' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Project Code</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Project Title</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Domain</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 700, textAlign: 'center' }}>Assigned Students</TableCell>
                  <TableCell sx={{ fontWeight: 700, textAlign: 'center' }}>Milestones (C/P/T)</TableCell>
                  <TableCell sx={{ fontWeight: 700, textAlign: 'right' }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {projects.map((p) => {
                  const colors = getStatusChipColor(p.status);
                  return (
                    <TableRow key={p.id} sx={{ '&:hover': { background: '#FDFBF7' } }}>
                      <TableCell sx={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '0.8125rem' }}>{p.project_code}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{p.title}</TableCell>
                      <TableCell>{p.domain}</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 0.5 }}>
                          {p.is_overdue && (
                            <Chip
                              label="overdue"
                              size="small"
                              sx={{
                                background: '#FCECEA',
                                color: '#5E1B1B',
                                border: '1px solid #9E3A36',
                                fontWeight: 600,
                                textTransform: 'capitalize'
                              }}
                            />
                          )}
                          <Chip
                            label={(p.status || 'planning').replace('_', ' ')}
                            size="small"
                            sx={{
                              background: colors.bg,
                              color: colors.text,
                              border: `1px solid ${colors.border}`,
                              fontWeight: 600,
                              textTransform: 'capitalize'
                            }}
                          />
                        </Box>
                      </TableCell>
                      <TableCell sx={{ textAlign: 'center', fontWeight: 600 }}>{p.studentsCount}</TableCell>
                      <TableCell sx={{ textAlign: 'center' }}>
                        <span style={{ color: '#2E7D32', fontWeight: 700 }}>{p.completedMilestones}</span>
                        {' / '}
                        <span style={{ color: '#B8960C', fontWeight: 700 }}>{p.pendingMilestones}</span>
                        {' / '}
                        <span style={{ color: '#666', fontWeight: 600 }}>{p.totalMilestones}</span>
                      </TableCell>
                      <TableCell sx={{ textAlign: 'right' }}>
                        <Button
                          variant="outlined"
                          size="small"
                          endIcon={<ArrowForwardIcon />}
                          onClick={() => navigate(`/mentor/projects/${p.id}`)}
                        >
                          View Details
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        ) : (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <Typography variant="body2" sx={{ color: '#7D7658', fontStyle: 'italic' }}>
              No assigned projects found.
            </Typography>
          </Box>
        )}
      </Card>
    </Box>
  );
}
