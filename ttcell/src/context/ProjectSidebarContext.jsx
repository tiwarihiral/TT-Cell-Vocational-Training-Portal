import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { projectsApi } from '../api/portalApi';

const ProjectSidebarContext = createContext(null);

export const ProjectSidebarProvider = ({ children }) => {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasFetched, setHasFetched] = useState(false);

  const fetchProjects = useCallback(async () => {
    if (!user) {
      setProjects([]);
      setHasFetched(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await projectsApi.getSidebar();
      setProjects(res.data || []);
      setHasFetched(true);
    } catch (err) {
      console.error('Failed to fetch sidebar projects:', err);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Fetch once user is logged in
  useEffect(() => {
    if (user) {
      fetchProjects();
    } else {
      setProjects([]);
      setHasFetched(false);
    }
  }, [user, fetchProjects]);

  // Listen to projectsUpdated and dashboardStatsUpdated to refresh
  useEffect(() => {
    const handleUpdate = () => {
      if (user) {
        fetchProjects();
      }
    };
    window.addEventListener('projectsUpdated', handleUpdate);
    window.addEventListener('dashboardStatsUpdated', handleUpdate);
    return () => {
      window.removeEventListener('projectsUpdated', handleUpdate);
      window.removeEventListener('dashboardStatsUpdated', handleUpdate);
    };
  }, [user, fetchProjects]);

  return (
    <ProjectSidebarContext.Provider value={{ projects, loading, error, fetchProjects }}>
      {children}
    </ProjectSidebarContext.Provider>
  );
};

export const useProjectSidebar = () => useContext(ProjectSidebarContext);
