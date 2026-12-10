import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Button, Table,
  TableHead, TableBody, TableRow, TableCell, TableContainer,
  CircularProgress, TextField, InputAdornment, MenuItem, Select
} from '@mui/material';
import { Card as TailwindCard } from '../../components/ui';
import SearchIcon from '@mui/icons-material/Search';
import { useNavigate } from 'react-router-dom';
import { repositoryApi, settingsApi } from '../../api/portalApi';
import { Breadcrumb, PageHeader, DomainChip } from '../../components/UIComponents';

export function RepositoryPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [domain, setDomain] = useState('All');
  const [page, setPage] = useState(1);
  const [domains, setDomains] = useState([]);

  const fetchRepository = async () => {
    setLoading(true);
    try {
      const params = { page };
      if (domain !== 'All') params.domain = domain;
      if (search.trim()) params.search = search;

      const res = await repositoryApi.list(params);
      setProjects(res.data.projects || []);
      setTotalCount(res.data.total_count || 0);
    } catch (err) {
      console.error('Failed to load repository:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRepository();
  }, [domain, page]);

  useEffect(() => {
    settingsApi.get().then(res => {
      if (res && res.data && res.data.domains) setDomains(res.data.domains);
    }).catch(err => console.error('Failed to fetch domains for repository filter:', err));
  }, []);

  const handleSearchKeyPress = (e) => {
    if (e.key === 'Enter') {
      setPage(1);
      fetchRepository();
    }
  };

  const totalPages = Math.ceil(totalCount / 20) || 1;

  return (
    <Box>
      <Breadcrumb items={[{ label: 'Dashboard', onClick: () => navigate('/admin') }, { label: 'Project Archive' }]} />
      <PageHeader
        title="Historical Project Repository"
        subtitle={`Archive of completed and submitted capstone projects · ${totalCount} projects`}
      />

      {/* Filters */}
      <Box sx={{ display: 'flex', gap: 1.25, mb: 2.5, flexWrap: 'wrap' }}>
        <TextField
          size="small"
          placeholder="Search by project name, technology…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          onKeyDown={handleSearchKeyPress}
          sx={{ flex: 1, minWidth: 220 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ fontSize: 18, color: '#7A8B99', cursor: 'pointer' }} onClick={() => { setPage(1); fetchRepository(); }} />
              </InputAdornment>
            )
          }}
        />
        <Select size="small" value={domain} onChange={e => { setDomain(e.target.value); setPage(1); }} sx={{ minWidth: 150 }}>
          {['All', ...domains].map(d => <MenuItem key={d} value={d}>{d === 'All' ? 'All Domains' : d}</MenuItem>)}
        </Select>
      </Box>

      <TailwindCard>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress sx={{ color: '#4B5D3A' }} /></Box>
        ) : (
          <>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Project Title</TableCell>
                    <TableCell>Project ID</TableCell>
                    <TableCell>Domain</TableCell>
                    <TableCell>Batch</TableCell>
                    <TableCell>Team</TableCell>
                    <TableCell>Score</TableCell>
                    <TableCell>Tech Stack</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {projects.length > 0 ? (
                    projects.map(r => (
                      <TableRow key={r.id}>
                        <TableCell><Typography sx={{ fontWeight: 700, fontSize: '0.8375rem' }}>{r.title}</Typography></TableCell>
                        <TableCell><Typography sx={{ fontFamily: 'monospace', fontSize: '0.775rem', color: '#7A8B99' }}>{r.project_code}</Typography></TableCell>
                        <TableCell><DomainChip domain={r.domain} /></TableCell>
                        <TableCell>{r.batch}</TableCell>
                        <TableCell>{r.team}</TableCell>
                        <TableCell>
                          {r.score != null ? (
                            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.25 }}>
                              <Typography sx={{ fontWeight: 800, color: '#4B5D3A', fontSize: '1rem' }}>{r.score}</Typography>
                              <Typography sx={{ fontSize: '0.72rem', color: '#7A8B99' }}>/100</Typography>
                            </Box>
                          ) : (
                            <Typography sx={{ fontSize: '0.8rem', color: '#7A8B99' }}>—</Typography>
                          )}
                        </TableCell>
                        <TableCell><Typography sx={{ fontSize: '0.775rem', color: '#7A8B99' }}>{r.stack}</Typography></TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={7} align="center">
                        <Typography sx={{ color: '#7A8B99', py: 2 }}>No archived projects found.</Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', px: 2, py: 1.5, borderTop: '1px solid #EBF0F5', background: '#F5F7FA' }}>
              <Typography variant="caption">Showing page {page} of {totalPages} · {totalCount} total projects</Typography>
              <Box sx={{ display: 'flex', gap: 0.5 }}>
                <Button variant="outlined" size="small" disabled={page <= 1} onClick={() => setPage(p => p - 1)} sx={{ minWidth: 36, py: 0.5, fontSize: '0.75rem' }}>← Prev</Button>
                <Button variant="contained" size="small" sx={{ minWidth: 36, py: 0.5, fontSize: '0.75rem' }}>{page}</Button>
                <Button variant="outlined" size="small" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} sx={{ minWidth: 36, py: 0.5, fontSize: '0.75rem' }}>Next →</Button>
              </Box>
            </Box>
          </>
        )}
      </TailwindCard>
    </Box>
  );
}
