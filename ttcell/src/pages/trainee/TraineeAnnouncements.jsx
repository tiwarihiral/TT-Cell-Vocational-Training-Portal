import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Chip, CircularProgress, Button
} from '@mui/material';
import { Card as TailwindCard } from '../../components/ui';
import { announcementsApi } from '../../api/portalApi';
import { PageHeader } from '../../components/UIComponents';
import { safeLocalStorageGet } from '../../utils/security';

export function TraineeAnnouncements() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [readIds, setReadIds] = useState(() => {
    const stored = safeLocalStorageGet('read_announcements', []);
    return Array.isArray(stored) ? stored : [];
  });

  const handleMarkAsRead = (id) => {
    const newReadIds = [...readIds, id];
    setReadIds(newReadIds);
    localStorage.setItem('read_announcements', JSON.stringify(newReadIds));
    window.dispatchEvent(new Event('dashboardStatsUpdated'));
    window.dispatchEvent(new Event('announcementRead'));
  };

  useEffect(() => {
    async function loadAnnouncements() {
      try {
        const res = await announcementsApi.list();
        setAnnouncements((res.data || []).filter(a => !a.is_draft));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadAnnouncements();
  }, []);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress sx={{ color: '#4B5D3A' }} /></Box>
    );
  }

  return (
    <Box>
      <PageHeader title="Announcements" subtitle="Announcements relevant to your domain and batch" />
      <Box sx={{ display: 'grid', gap: 2 }}>
        {announcements.length > 0 ? (
          announcements.map(a => {
            const isRead = readIds.includes(a.id);
            return (
              <TailwindCard key={a.id} 
                style={{ 
                  borderLeft: `3px solid ${a.priority === 'urgent' ? '#C0392B' : a.priority === 'notice' ? '#3D5A80' : '#4B5D3A'}`,
                  opacity: isRead ? 0.6 : 1,
                  transition: 'opacity 0.2s'
                }}
              >
                <div className="flex flex-col h-full">
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 0.75, flexWrap: 'wrap', gap: 1 }}>
                  <Box>
                    <Typography sx={{ fontWeight: 700, fontSize: '0.9375rem' }}>{a.title}</Typography>
                    <Typography variant="caption">
                      {new Date(a.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })} · {a.target_audience}
                    </Typography>
                  </Box>
                  <Chip
                    label={a.priority.toUpperCase()}
                    size="small"
                    sx={{
                      background: a.priority === 'urgent' ? '#FCECEA' : a.priority === 'notice' ? '#EBF2F9' : '#EEF2E8',
                      color: a.priority === 'urgent' ? '#C0392B' : a.priority === 'notice' ? '#3D5A80' : '#4B5D3A',
                      fontWeight: 700, fontSize: '0.7rem',
                    }}
                  />
                </Box>
                <Typography variant="body2" sx={{ color: '#445566', lineHeight: 1.72, mt: 1, mb: isRead ? 0 : 2 }}>{a.body}</Typography>
                {!isRead && (
                  <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <Button 
                      size="small" 
                      variant="outlined" 
                      onClick={() => handleMarkAsRead(a.id)}
                      sx={{ 
                        color: '#4B5D3A', 
                        borderColor: '#4B5D3A',
                        '&:hover': { background: '#EEF2E8', borderColor: '#3D4A2F' }
                      }}
                    >
                      Mark as Read
                    </Button>
                  </Box>
                )}
              </div>
            </TailwindCard>
            );
          })
        ) : (
          <Typography variant="body2" sx={{ color: '#7A8B99', textAlign: 'center', py: 4 }}>No announcements targeted to you.</Typography>
        )}
      </Box>
    </Box>
  );
}
