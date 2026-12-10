import axiosInstance from './axiosInstance';
import { isValidId, validateFileUpload } from '../utils/security';

const guardId = (id, name = 'ID') => {
  if (!isValidId(id)) {
    throw new Error(`Invalid ${name}: ${id}`);
  }
};

export const dashboardApi = {
  getStats: async () => {
    const response = await axiosInstance.get('/dashboard/stats/');
    return response.data;
  },

  getTraineeStats: async (traineeId = '') => {
    const params = traineeId ? { trainee_id: traineeId } : {};
    const response = await axiosInstance.get('/dashboard/trainee-stats/', { params });
    return response.data;
  },
};

export const publicApi = {
  getSettings: async () => {
    const response = await axiosInstance.get('/public/settings/');
    return response.data;
  }
};

export const traineesApi = {
  list: async (params = {}) => {
    const response = await axiosInstance.get('/trainees/', { params });
    return response.data;
  },

  create: async (data) => {
    const response = await axiosInstance.post('/trainees/', data);
    return response.data;
  },

  get: async (id) => {
    guardId(id, 'Trainee ID');
    const response = await axiosInstance.get(`/trainees/${id}/`);
    return response.data;
  },

  update: async (id, data) => {
    guardId(id, 'Trainee ID');
    const response = await axiosInstance.put(`/trainees/${id}/`, data);
    return response.data;
  },

  patch: async (id, data) => {
    guardId(id, 'Trainee ID');
    const response = await axiosInstance.patch(`/trainees/${id}/`, data);
    return response.data;
  },

  delete: async (id) => {
    guardId(id, 'Trainee ID');
    const response = await axiosInstance.delete(`/trainees/${id}/`);
    return response.data;
  },

};

export const projectsApi = {
  list: async (params = {}) => {
    const response = await axiosInstance.get('/projects/', { params });
    return response.data;
  },

  getSidebar: async () => {
    const response = await axiosInstance.get('/projects/sidebar/');
    return response.data;
  },

  create: async (data) => {
    const response = await axiosInstance.post('/projects/', data);
    return response.data;
  },

  get: async (id) => {
    guardId(id, 'Project ID');
    const response = await axiosInstance.get(`/projects/${id}/`);
    return response.data;
  },

  update: async (id, data) => {
    guardId(id, 'Project ID');
    const response = await axiosInstance.put(`/projects/${id}/`, data);
    return response.data;
  },

  patch: async (id, data) => {
    guardId(id, 'Project ID');
    const response = await axiosInstance.patch(`/projects/${id}/`, data);
    return response.data;
  },

  updateStatus: async (id, status) => {
    guardId(id, 'Project ID');
    const response = await axiosInstance.patch(`/projects/${id}/status/`, { status });
    return response.data;
  },

  delete: async (id) => {
    guardId(id, 'Project ID');
    const response = await axiosInstance.delete(`/projects/${id}/`);
    return response.data;
  },

  archive: async (id) => {
    guardId(id, 'Project ID');
    const response = await axiosInstance.post(`/projects/${id}/archive/`);
    return response.data;
  },

  unarchive: async (id) => {
    guardId(id, 'Project ID');
    const response = await axiosInstance.post(`/projects/${id}/unarchive/`);
    return response.data;
  },

  listAssignments: async (id) => {
    guardId(id, 'Project ID');
    const response = await axiosInstance.get(`/projects/${id}/assignments/`);
    return response.data;
  },

  assign: async (id, traineeId, deadlineOverride = null) => {
    guardId(id, 'Project ID');
    guardId(traineeId, 'Trainee ID');
    const data = { trainee_ids: [traineeId] };
    if (deadlineOverride) {
      data.deadline_override = deadlineOverride;
    }
    const response = await axiosInstance.post(`/projects/${id}/assign/`, data);
    return response.data;
  },

  assignMultiple: async (id, traineeIds) => {
    guardId(id, 'Project ID');
    if (Array.isArray(traineeIds)) {
      traineeIds.forEach(tid => guardId(tid, 'Trainee ID'));
    }
    const response = await axiosInstance.post(`/projects/${id}/assign/`, { trainee_ids: traineeIds });
    return response.data;
  },

  removeAssignment: async (id, traineeId) => {
    guardId(id, 'Project ID');
    guardId(traineeId, 'Trainee ID');
    const response = await axiosInstance.delete(`/projects/${id}/assign/${traineeId}/`);
    return response.data;
  },

  updatePermissions: async (projectId, traineeId, permissions) => {
    guardId(projectId, 'Project ID');
    guardId(traineeId, 'Trainee ID');
    const response = await axiosInstance.patch(
      `/projects/${projectId}/assignments/${traineeId}/permissions/`,
      permissions
    );
    return response.data;
  },

  setLeader: async (projectId, traineeId, isLeader) => {
    guardId(projectId, 'Project ID');
    guardId(traineeId, 'Trainee ID');
    const response = await axiosInstance.post(
      `/projects/${projectId}/assignments/${traineeId}/leader/`,
      { is_leader: isLeader }
    );
    return response.data;
  },

  listMilestones: async (projectId) => {
    guardId(projectId, 'Project ID');
    const response = await axiosInstance.get(`/projects/${projectId}/milestones/`);
    return response.data;
  },

  createMilestone: async (projectId, data) => {
    guardId(projectId, 'Project ID');
    const response = await axiosInstance.post(`/projects/${projectId}/milestones/`, data);
    return response.data;
  },

  updateMilestone: async (projectId, milestoneId, data) => {
    guardId(projectId, 'Project ID');
    guardId(milestoneId, 'Milestone ID');
    const response = await axiosInstance.patch(`/projects/${projectId}/milestones/${milestoneId}/`, data);
    return response.data;
  },

  deleteMilestone: async (projectId, milestoneId) => {
    guardId(projectId, 'Project ID');
    guardId(milestoneId, 'Milestone ID');
    const response = await axiosInstance.delete(`/projects/${projectId}/milestones/${milestoneId}/`);
    return response.data;
  },

  listMessages: async (projectId) => {
    guardId(projectId, 'Project ID');
    const response = await axiosInstance.get(`/projects/${projectId}/messages/`);
    return response.data;
  },

  sendMessage: async (projectId, message) => {
    guardId(projectId, 'Project ID');
    const response = await axiosInstance.post(`/projects/${projectId}/messages/`, { message });
    return response.data;
  },

  assignMentor: async (id, mentorId) => {
    guardId(id, 'Project ID');
    const response = await axiosInstance.post(`/projects/${id}/assign-mentor/`, { mentor_id: mentorId });
    return response.data;
  },

  submitMilestone: async (id, milestoneId) => {
    guardId(id, 'Project ID');
    guardId(milestoneId, 'Milestone ID');
    const response = await axiosInstance.post(`/projects/${id}/milestones/${milestoneId}/submit/`);
    return response.data;
  },

  verifyMilestone: async (id, milestoneId, action, data = {}) => {
    guardId(id, 'Project ID');
    guardId(milestoneId, 'Milestone ID');
    const response = await axiosInstance.post(`/projects/${id}/milestones/${milestoneId}/verify/`, { action, ...data });
    return response.data;
  },
};

export const attendanceApi = {
  get: async (params = {}) => {
    const response = await axiosInstance.get('/attendance/', { params });
    return response.data;
  },

  mark: async (data) => {
    const response = await axiosInstance.post('/attendance/', data);
    return response.data;
  },

  bulkMark: async (date, sessionName, records) => {
    const response = await axiosInstance.post('/attendance/bulk-mark/', {
      date,
      session_name: sessionName,
      records,
    });
    return response.data;
  },
};

export const announcementsApi = {
  list: async () => {
    const response = await axiosInstance.get('/announcements/');
    return response.data;
  },

  create: async (data) => {
    const response = await axiosInstance.post('/announcements/', data);
    return response.data;
  },

  get: async (id) => {
    guardId(id, 'Announcement ID');
    const response = await axiosInstance.get(`/announcements/${id}/`);
    return response.data;
  },

  update: async (id, data) => {
    guardId(id, 'Announcement ID');
    const response = await axiosInstance.put(`/announcements/${id}/`, data);
    return response.data;
  },

  delete: async (id) => {
    guardId(id, 'Announcement ID');
    const response = await axiosInstance.delete(`/announcements/${id}/`);
    return response.data;
  },
};

export const analyticsApi = {
  get: async () => {
    const response = await axiosInstance.get('/dashboard/analytics/');
    return response.data;
  },
};

export const repositoryApi = {
  list: async (params = {}) => {
    const response = await axiosInstance.get('/dashboard/repository/', { params });
    return response.data;
  },
};

export const settingsApi = {
  get: async () => {
    const response = await axiosInstance.get('/dashboard/settings/');
    return response.data;
  },

  update: async (data) => {
    const response = await axiosInstance.put('/dashboard/settings/', data);
    return response.data;
  },
};

export const reportsApi = {
  generate: async (reportType) => {
    const response = await axiosInstance.post('/dashboard/reports/', { report_type: reportType }, { responseType: 'blob' });
    return response.data;
  },
};

export const batchesApi = {
  list: async (params = {}) => {
    const response = await axiosInstance.get('/batches/', { params });
    return response.data;
  },
  create: async (data) => {
    const response = await axiosInstance.post('/batches/', data);
    return response.data;
  },
  update: async (id, data) => {
    guardId(id, 'Batch ID');
    const response = await axiosInstance.patch(`/batches/${id}/`, data);
    return response.data;
  },
  delete: async (id) => {
    guardId(id, 'Batch ID');
    const response = await axiosInstance.delete(`/batches/${id}/`);
    return response.data;
  },
};

export const devicesApi = {
  listOwn: async () => {
    const response = await axiosInstance.get('/devices/');
    return response.data;
  },
  register: async (data) => {
    const response = await axiosInstance.post('/devices/', data);
    return response.data;
  },
};

export const mentorsApi = {
  list: async (params = {}) => {
    const response = await axiosInstance.get('/mentors/', { params });
    return response.data;
  },

  create: async (data) => {
    const response = await axiosInstance.post('/mentors/', data);
    return response.data;
  },

  get: async (id) => {
    guardId(id, 'Mentor ID');
    const response = await axiosInstance.get(`/mentors/${id}/`);
    return response.data;
  },

  update: async (id, data) => {
    guardId(id, 'Mentor ID');
    const response = await axiosInstance.put(`/mentors/${id}/`, data);
    return response.data;
  },

  patch: async (id, data) => {
    guardId(id, 'Mentor ID');
    const response = await axiosInstance.patch(`/mentors/${id}/`, data);
    return response.data;
  },

  delete: async (id) => {
    guardId(id, 'Mentor ID');
    const response = await axiosInstance.delete(`/mentors/${id}/`);
    return response.data;
  },
};

export const leavesApi = {
  list: async (params = {}) => {
    const response = await axiosInstance.get('/leaves/', { params });
    return response.data;
  },
  apply: async (formData) => {
    const response = await axiosInstance.post('/leaves/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
  get: async (id) => {
    const response = await axiosInstance.get(`/leaves/${id}/`);
    return response.data;
  },
  update: async (id, formData) => {
    const response = await axiosInstance.put(`/leaves/${id}/`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
  review: async (id, action, remarks = '') => {
    const response = await axiosInstance.post(`/leaves/${id}/review/`, { action, remarks });
    return response.data;
  },
  cancel: async (id) => {
    const response = await axiosInstance.post(`/leaves/${id}/cancel/`);
    return response.data;
  },
  getUnreadNotifications: async () => {
    const response = await axiosInstance.get('/leaves/notifications/unread/');
    return response.data;
  },
  markAllNotificationsRead: async () => {
    const response = await axiosInstance.post('/leaves/notifications/read-all/');
    return response.data;
  },
};

export const activityMonitorsApi = {
  list: async (params = {}) => {
    const response = await axiosInstance.get('/activity-monitors/', { params });
    return response.data;
  },

  create: async (data) => {
    const response = await axiosInstance.post('/activity-monitors/', data);
    return response.data;
  },

  get: async (id) => {
    guardId(id, 'Activity Monitor ID');
    const response = await axiosInstance.get(`/activity-monitors/${id}/`);
    return response.data;
  },

  update: async (id, data) => {
    guardId(id, 'Activity Monitor ID');
    const response = await axiosInstance.put(`/activity-monitors/${id}/`, data);
    return response.data;
  },

  patch: async (id, data) => {
    guardId(id, 'Activity Monitor ID');
    const response = await axiosInstance.patch(`/activity-monitors/${id}/`, data);
    return response.data;
  },

  delete: async (id) => {
    guardId(id, 'Activity Monitor ID');
    const response = await axiosInstance.delete(`/activity-monitors/${id}/`);
    return response.data;
  },
};


