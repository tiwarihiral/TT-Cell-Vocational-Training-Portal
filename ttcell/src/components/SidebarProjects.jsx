import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  List, ListItemButton, ListItemIcon, ListItemText,
  Collapse, Box, Typography, Skeleton
} from '@mui/material';
import FolderIcon from '@mui/icons-material/Folder';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { useProjectSidebar } from '../context/ProjectSidebarContext';

export const SidebarProjects = ({ user, label, icon }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { projects, loading, error, fetchProjects } = useProjectSidebar();
  const [expanded, setExpanded] = useState(false);

  const role = user?.role || 'trainee';
  const routePrefix = role === 'activity_monitor' ? 'monitor' : role;
  const mainPath = `/${routePrefix}/projects`;

  // Auto-expand when a project detail route is active
  useEffect(() => {
    const detailPathPrefix = `/${routePrefix}/projects/`;
    if (location.pathname.startsWith(detailPathPrefix) && location.pathname.length > detailPathPrefix.length) {
      setExpanded(true);
    }
  }, [location.pathname, routePrefix]);

  const handleHeaderClick = () => {
    setExpanded(prev => !prev);
    navigate(mainPath);
  };

  // Determine if main projects page is active
  const isMainActive = location.pathname === mainPath;

  return (
    <List dense disablePadding sx={{ px: 1.5, mb: 0.5 }}>
      {/* Accordion Header */}
      <ListItemButton
        selected={isMainActive}
        onClick={handleHeaderClick}
        sx={{
          borderRadius: '4px',
          mb: 0.5,
          '&.Mui-selected': {
            background: '#EAE6DB',
            color: '#4B5D3A',
            '& .MuiListItemIcon-root': { color: '#4B5D3A' }
          },
          '&:hover': {
            background: isMainActive ? '#EAE6DB' : '#F4F2EC'
          }
        }}
      >
        {icon && (
          <ListItemIcon sx={{ minWidth: 32, color: isMainActive ? '#4B5D3A' : '#444444' }}>
            {icon}
          </ListItemIcon>
        )}
        <ListItemText
          primary={label}
          primaryTypographyProps={{
            fontSize: '0.875rem',
            fontWeight: isMainActive ? 700 : 600,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}
        />
        <ExpandMoreIcon
          sx={{
            transform: expanded ? 'rotate(0deg)' : 'rotate(-90deg)',
            transition: 'transform 200ms cubic-bezier(0.4, 0, 0.2, 1)',
            color: '#7D7658',
            fontSize: '1.2rem'
          }}
        />
      </ListItemButton>

      {/* Accordion Body */}
      <Collapse in={expanded} timeout={200} unmountOnExit={false}>
        <Box
          sx={{
            maxHeight: '280px',
            overflowY: 'auto',
            pl: 0.5,
            mb: 0.5,
            '&::-webkit-scrollbar': {
              width: '6px',
            },
            '&::-webkit-scrollbar-track': {
              background: 'transparent',
            },
            '&::-webkit-scrollbar-thumb': {
              background: '#D6D0C4',
              borderRadius: '3px',
            },
            '&::-webkit-scrollbar-thumb:hover': {
              background: '#7D7658',
            },
          }}
        >
          {loading ? (
            // Skeleton Loading State
            Array.from({ length: 3 }).map((_, idx) => (
              <Box
                key={idx}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  py: 1,
                  pl: 5,
                  pr: 2
                }}
              >
                <Skeleton
                  variant="circular"
                  width={14}
                  height={14}
                  sx={{ bgcolor: '#EAE6DB', flexShrink: 0 }}
                />
                <Skeleton
                  variant="text"
                  width="70%"
                  height={16}
                  sx={{ bgcolor: '#EAE6DB' }}
                />
              </Box>
            ))
          ) : error ? (
            // Error State
            <Box sx={{ py: 1, pl: 5, pr: 2 }}>
              <Typography sx={{ color: '#9E3A36', fontSize: '0.75rem', mb: 0.5 }}>
                Unable to load projects.
              </Typography>
              <Typography
                onClick={(e) => {
                  e.stopPropagation();
                  fetchProjects();
                }}
                sx={{
                  color: '#4B5D3A',
                  textDecoration: 'underline',
                  cursor: 'pointer',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  display: 'inline-block',
                  '&:hover': { color: '#7D7658' }
                }}
              >
                Retry
              </Typography>
            </Box>
          ) : projects.length === 0 ? (
            // Empty State
            <Box sx={{ py: 1, pl: 5, pr: 2 }}>
              <Typography sx={{ color: '#888888', fontSize: '0.75rem', fontStyle: 'italic' }}>
                No Projects Available
              </Typography>
            </Box>
          ) : (
            // Projects List
            projects.map((project) => {
              const projectDetailPath = `/${routePrefix}/projects/${project._id}`;
              const active = location.pathname === projectDetailPath;
              return (
                <ListItemButton
                  key={project._id}
                  selected={active}
                  onClick={() => navigate(projectDetailPath)}
                  sx={{
                    borderRadius: '4px',
                    mb: 0.5,
                    pl: 5, // Match standard indentation
                    '&.Mui-selected': {
                      background: '#EAE6DB',
                      color: '#4B5D3A',
                      '& .MuiListItemIcon-root': { color: '#4B5D3A' }
                    },
                    '&:hover': {
                      background: active ? '#EAE6DB' : '#F4F2EC'
                    }
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 24, color: active ? '#4B5D3A' : '#7D7658' }}>
                    <FolderIcon sx={{ fontSize: '1rem' }} />
                  </ListItemIcon>
                  <ListItemText
                    primary={project.projectName}
                    primaryTypographyProps={{
                      fontSize: '0.75rem',
                      fontWeight: active ? 700 : 500,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}
                  />
                </ListItemButton>
              );
            })
          )}
        </Box>
      </Collapse>
    </List>
  );
};
