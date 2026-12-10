import React, { useState, useEffect } from 'react';
import {
  Box, Grid, Typography, Button, TextField, MenuItem, Select,
  CircularProgress, Snackbar, Alert, Chip
} from '@mui/material';
import { Card as TailwindCard } from '../../components/ui';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { announcementsApi, settingsApi } from '../../api/portalApi';
import { Breadcrumb, AnnouncementCard } from '../../components/UIComponents';
import { validateLength, validateEnum, sanitizeErrorMessage, INPUT_LIMITS } from '../../utils/security';

export function AnnouncementsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isReadOnly = user?.role === 'activity_monitor';
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' });

  // Form state
  const [form, setForm] = useState({
    title: '',
    body: '',
    target_audience: 'All Batches',
    priority: 'normal',
    is_draft: false
  });

  const [domains, setDomains] = useState([]);

  const fetchAnnouncements = async () => {
    setLoading(true);
    try {
      const res = await announcementsApi.list();
      const list = res.data || [];
      setAnnouncements(list);
      // Mark all as read when admin views the page
      let readIds = [];
      try { readIds = JSON.parse(localStorage.getItem('read_announcements') || '[]'); } catch(e){}
      if (!Array.isArray(readIds)) readIds = [];
      const newIds = list.map(a => a.id);
      const allIds = Array.from(new Set([...readIds, ...newIds]));
      localStorage.setItem('read_announcements', JSON.stringify(allIds));
      window.dispatchEvent(new Event('dashboardStatsUpdated'));
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: 'Failed to load announcements.', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
    settingsApi.get().then(res => {
      if (res && res.data && res.data.domains) setDomains(res.data.domains);
    }).catch(err => console.error('Failed to fetch domains for announcements:', err));
  }, []);

  const handlePublish = async (isDraftVal = false) => {
    if (!form.title.trim() || !form.body.trim()) {
      setToast({ open: true, message: 'Title and message body are required.', severity: 'warning' });
      return;
    }
    if (!validateLength(form.title.trim(), 1, 200)) {
      setToast({ open: true, message: 'Title must be under 200 characters.', severity: 'warning' });
      return;
    }
    if (!validateLength(form.body.trim(), 1, INPUT_LIMITS.LONG_TEXT)) {
      setToast({ open: true, message: `Message body must be under ${INPUT_LIMITS.LONG_TEXT} characters.`, severity: 'warning' });
      return;
    }
    const validAudiences = ['All Batches', ...domains.map(d => `${d} Domain`)];
    if (!validateEnum(form.target_audience, validAudiences)) {
      setToast({ open: true, message: 'Invalid target audience selection.', severity: 'warning' });
      return;
    }
    if (!validateEnum(form.priority, ['normal', 'urgent', 'notice', 'informational'])) {
      setToast({ open: true, message: 'Invalid priority selection.', severity: 'warning' });
      return;
    }

    try {
      setLoading(true);
      await announcementsApi.create({
        ...form,
        title: form.title.trim(),
        body: form.body.trim(),
        is_draft: isDraftVal
      });
      setToast({ open: true, message: isDraftVal ? 'Announcement saved as draft.' : 'Announcement published.', severity: 'success' });
      setForm({
        title: '',
        body: '',
        target_audience: 'All Batches',
        priority: 'normal',
        is_draft: false
      });
      fetchAnnouncements();
      window.dispatchEvent(new Event('dashboardStatsUpdated'));
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: sanitizeErrorMessage(err, 'Failed to save announcement.'), severity: 'error' });
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this announcement?")) return;
    try {
      setLoading(true);
      await announcementsApi.delete(id);
      setToast({ open: true, message: 'Announcement deleted successfully.', severity: 'success' });
      fetchAnnouncements();
      window.dispatchEvent(new Event('dashboardStatsUpdated'));
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: 'Failed to delete announcement.', severity: 'error' });
      setLoading(false);
    }
  };

  return (
    <Box>
      <Breadcrumb items={[{ label: 'Dashboard', onClick: () => navigate(isReadOnly ? '/monitor' : '/admin') }, { label: 'Announcements' }]} />
      <Typography variant="h5" sx={{ fontWeight: 800, mb: 3 }}>Announcement Center</Typography>

      <Grid container spacing={2.5}>
        {!isReadOnly && (
          <Grid item xs={12} md={7}>
            <TailwindCard>
            <div className="flex flex-col h-full">
              <Typography variant="h6" sx={{ mb: 2.5 }}>Post New Announcement</Typography>
              <Box sx={{ display: 'grid', gap: 2 }}>
                <Box>
                  <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, mb: 0.75 }}>Announcement Title *</Typography>
                  <TextField
                    size="small"
                    fullWidth
                    placeholder="e.g. Revised Session Schedule for AI/ML"
                    value={form.title}
                    onChange={e => setForm({ ...form, title: e.target.value })}
                    inputProps={{ maxLength: 200 }}
                  />
                </Box>
                <Box>
                  <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, mb: 0.75 }}>Full Message *</Typography>
                  <TextField
                    size="small"
                    fullWidth
                    multiline
                    rows={5}
                    placeholder="Write the full announcement here..."
                    value={form.body}
                    onChange={e => setForm({ ...form, body: e.target.value })}
                    inputProps={{ maxLength: INPUT_LIMITS.LONG_TEXT }}
                  />
                </Box>
                <Grid container spacing={1.5}>
                  <Grid item xs={12} sm={6}>
                    <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, mb: 0.75 }}>Target Audience</Typography>
                    <Select
                      size="small"
                      fullWidth
                      value={form.target_audience}
                      onChange={e => setForm({ ...form, target_audience: e.target.value })}
                    >
                      {['All Batches', ...domains.map(d => `${d} Domain`)].map(o => (
                        <MenuItem key={o} value={o}>{o}</MenuItem>
                      ))}
                    </Select>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, mb: 0.75 }}>Priority Level</Typography>
                    <Select
                      size="small"
                      fullWidth
                      value={form.priority}
                      onChange={e => setForm({ ...form, priority: e.target.value })}
                    >
                      {['normal', 'urgent', 'notice', 'informational'].map(o => (
                        <MenuItem key={o} value={o}>{o.toUpperCase()}</MenuItem>
                      ))}
                    </Select>
                  </Grid>
                </Grid>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Button variant="contained" sx={{ flex: 1, background: '#4B5D3A', '&:hover': { background: '#3D4A2F' } }} onClick={() => handlePublish(false)}>
                    Publish Now
                  </Button>
                  <Button variant="outlined" onClick={() => handlePublish(true)}>
                    Save Draft
                  </Button>
                </Box>
              </Box>
            </div>
            </TailwindCard>
          </Grid>
        )}

        <Grid item xs={12} md={isReadOnly ? 12 : 5}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
            <Typography variant="h6">Announcements List</Typography>
            <Chip label={`${announcements.length} total`} size="small" sx={{ background: '#EEF2E8', color: '#4B5D3A', fontWeight: 700 }} />
          </Box>

          {loading && announcements.length === 0 ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress sx={{ color: '#4B5D3A' }} /></Box>
          ) : (
            <Box sx={{ display: 'grid', gap: 1.5 }}>
              {announcements.length > 0 ? (
                announcements.map(a => (
                  <Box key={a.id} sx={{ position: 'relative' }}>
                    <AnnouncementCard
                      title={`${a.is_draft ? '[DRAFT] ' : ''}${a.title}`}
                      meta={`${new Date(a.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} · ${a.target_audience} · ${a.priority.toUpperCase()}`}
                      priority={a.priority}
                    />
                    {!isReadOnly && (
                      <Button
                        variant="text"
                        color="error"
                        size="small"
                        sx={{ position: 'absolute', right: 10, bottom: 8, fontSize: '0.68rem', minWidth: 0, p: 0.5 }}
                        onClick={() => handleDelete(a.id)}
                      >
                        Delete
                      </Button>
                    )}
                  </Box>
                ))
              ) : (
                <Typography variant="body2" sx={{ color: '#7A8B99', textAlign: 'center', py: 4 }}>No announcements published.</Typography>
              )}
            </Box>
          )}
        </Grid>
      </Grid>

      <Snackbar open={toast.open} autoHideDuration={4000} onClose={() => setToast({ ...toast, open: false })}>
        <Alert severity={toast.severity} onClose={() => setToast({ ...toast, open: false })}>{toast.message}</Alert>
      </Snackbar>
    </Box>
  );
}
