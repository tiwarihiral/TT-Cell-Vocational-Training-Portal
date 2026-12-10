import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import {
  FiUsers, FiBriefcase, FiCalendar, FiCheckCircle,
  FiAlertTriangle, FiFileText, FiArrowRight, 
  FiClock, FiSettings, FiInfo, FiUploadCloud, FiFolderPlus, FiUserPlus, FiPenTool
} from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { StatCard, Card, Avatar } from '@/components/ui';
import { dashboardApi, announcementsApi } from '../../api/portalApi';
import { useAuth } from '../../context/AuthContext';

const COLORS = ['#1B3A2D', '#2D5A3D', '#C9A227', '#4d954d', '#7ab57a', '#A07D1A', '#E8BB3A'];

export default function AdminDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [announcements, setAnnouncements] = useState([]);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        const [statsRes, announcementsRes] = await Promise.all([
          dashboardApi.getStats(),
          announcementsApi.list(),
        ]);
        setStats(statsRes.data);
        const activeAnn = (announcementsRes.data || [])
          .filter(a => !a.is_draft)
          .slice(0, 4);
        setAnnouncements(activeAnn);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadDashboardData();
  }, []);

  const handleWarnTrainee = async (trainee) => {
    if (!window.confirm(`Are you sure you want to warn ${trainee.name}?`)) return;
    try {
      await announcementsApi.create({
        title: '⚠️ Low Attendance Warning',
        body: `Your attendance is critically low (${trainee.attendance}%). Please contact the training office immediately.`,
        priority: 'urgent',
        target_audience: trainee.roll_number,
        is_draft: false
      });
      alert(`Warning successfully sent to ${trainee.name}`);
    } catch (err) {
      console.error('Failed to send warning:', err);
      alert(`Failed to send warning to ${trainee.name}`);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[80vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-military-green"></div>
      </div>
    );
  }

  const {
    total_trainees = 0,
    avg_attendance = 100,
    active_projects = 0,
    at_risk_trainees = 0,
    present_today = 0,
    domain_data = [],
    recent_activity = [],
    low_attendance_list = [],
  } = stats || {};

  const STATS = [
    { title: 'Total Students', value: total_trainees, subtitle: 'All enrolled students', icon: <FiUsers className="w-6 h-6" />, trend: null, iconBg: 'bg-military-green/10' },
    { title: 'Present Students', value: present_today, subtitle: 'Present today', icon: <FiCheckCircle className="w-6 h-6" />, trend: null, iconBg: 'bg-green-50' },
    { title: 'Active Projects', value: active_projects, subtitle: 'In progress', icon: <FiBriefcase className="w-6 h-6" />, trend: null, iconBg: 'bg-gold/10' },
    { title: 'Avg Attendance', value: `${avg_attendance}%`, subtitle: 'Overall attendance', icon: <FiCalendar className="w-6 h-6" />, trend: null, iconBg: 'bg-blue-50' },
  ];

  const getLogIcon = (title = '') => {
    const t = title.toLowerCase();
    if (t.includes('attendance')) return <FiCheckCircle />;
    if (t.includes('enrolled') || t.includes('trainee')) return <FiUserPlus />;
    if (t.includes('alert') || t.includes('risk')) return <FiAlertTriangle />;
    if (t.includes('project')) return <FiFolderPlus />;
    return <FiFileText />;
  };

  const getAlertIcon = (priority) => {
    switch (priority?.toLowerCase()) {
      case 'urgent': return <FiAlertTriangle />;
      case 'high': return <FiAlertTriangle />;
      case 'notice': return <FiInfo />;
      default: return <FiFileText />;
    }
  };

  const domainDistribution = domain_data.map(d => ({
    name: d.name,
    value: d.count,
    color: d.color
  }));

  const mapPriority = (p) => {
    if (!p) return 'Medium';
    if (p.toLowerCase() === 'urgent') return 'High';
    if (p.toLowerCase() === 'notice') return 'Low';
    return 'Medium';
  };

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-military-dark">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-0.5">Welcome back! Here's what's happening today.</p>
        </div>
        <div className="flex gap-3">
          <Link to="/admin/reports">
            <button className="btn-primary flex items-center gap-2 text-sm py-2 px-4 rounded-xl shadow-sm hover:shadow transition-all bg-military-green text-white">
              <FiFileText className="w-4 h-4" /> View Reports
            </button>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {STATS.map((s, i) => (
          <motion.div key={s.title} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
            <StatCard {...s} />
          </motion.div>
        ))}
      </div>

      {/* Row 2: Operational Log and Alerts & Notices */}
      <div className="grid lg:grid-cols-3 gap-5">
        {/* Operational Log */}
        <Card className="lg:col-span-2 flex flex-col h-[400px]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-military-dark text-base">Operational Log</h3>
            <span className="text-xs text-gray-400">Real-time</span>
          </div>
          <div className="flex-1 overflow-y-auto pr-2 space-y-4 custom-scrollbar">
            {recent_activity.length > 0 ? recent_activity.map((log, idx) => (
              <div key={idx} className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-white shadow-sm bg-blue-600">
                  {getLogIcon(log.title)}
                </div>
                <div className="flex-1 min-w-0 pt-0.5">
                  <p className="text-sm font-semibold text-gray-800 leading-tight">{log.title}</p>
                  <p className="text-xs text-gray-500 mt-1">{log.body}</p>
                </div>
                <span className="text-xs font-medium text-gray-400 whitespace-nowrap pt-1">{log.time}</span>
              </div>
            )) : (
              <p className="text-sm text-gray-500 text-center py-4">No recent activity</p>
            )}
          </div>
        </Card>

        {/* Alerts & Notices */}
        <Card className="flex flex-col h-[400px]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-military-dark text-base">Alerts & Notices</h3>
          </div>
          <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
            {announcements.length > 0 ? announcements.map((alert) => {
              const mappedPriority = mapPriority(alert.priority);
              return (
              <div key={alert.id} className="p-3.5 border border-surface-border rounded-xl hover:border-military-green/30 transition-colors bg-white shadow-sm">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-gray-500 w-4 h-4 flex-shrink-0">{getAlertIcon(alert.priority)}</span>
                    <h4 className="font-bold text-sm text-gray-800 leading-none">{alert.title}</h4>
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wide flex-shrink-0 ${mappedPriority === 'High' ? 'bg-red-50 text-red-600 border border-red-100' : mappedPriority === 'Medium' ? 'bg-amber-50 text-amber-600 border border-amber-100' : 'bg-blue-50 text-blue-600 border border-blue-100'}`}>
                    {mappedPriority}
                  </span>
                </div>
                <p className="text-xs text-gray-500 pl-6 leading-relaxed line-clamp-2">{alert.body || alert.target_audience}</p>
              </div>
            )}) : (
              <p className="text-sm text-gray-500 text-center py-4">No active directives.</p>
            )}
          </div>
        </Card>
      </div>

      {/* Row 3: Domain Distribution & Low Attendance */}
      <div className="grid lg:grid-cols-2 gap-5">
        {/* Domain Distribution */}
        <Card className="h-[300px] flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-military-dark text-base">Domain Distribution</h3>
          </div>
          {domainDistribution.length > 0 ? (
            <div className="flex-1 flex flex-row items-center overflow-hidden gap-2">
              <div className="w-1/2 h-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie data={domainDistribution} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3} dataKey="value">
                      {domainDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 10, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto custom-scrollbar pr-2 max-h-[220px]">
                {domainDistribution.map((d, i) => (
                  <div key={d.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full shadow-sm flex-shrink-0" style={{ background: d.color }} />
                      <span className="text-gray-600 font-medium truncate max-w-[100px]" title={d.name}>{d.name}</span>
                    </div>
                    <span className="font-bold text-gray-800">{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-500 text-center py-10">No domain data available</p>
          )}
        </Card>

        {/* Low Attendance */}
        <Card className="h-[300px] flex flex-col">
          <div className="flex items-center justify-between mb-4 flex-shrink-0">
            <h3 className="font-bold text-military-dark text-base">Low Attendance</h3>
            <span className="text-xs bg-red-50 text-red-700 px-2 py-0.5 rounded-full font-bold border border-red-100">
              Needs Attention
            </span>
          </div>
          <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
            {low_attendance_list.length > 0 ? (
              low_attendance_list.map((trainee) => (
                <div key={trainee.id} className="flex items-center justify-between p-2.5 border border-surface-border rounded-xl bg-white shadow-sm hover:border-red-200 transition-colors">
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-gray-800 leading-none mb-1">{trainee.name}</span>
                    <span className="text-xs text-gray-500 font-mono">{trainee.roll_number} • {trainee.domain}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-red-600 bg-red-50 px-2 py-1 rounded-md">{trainee.attendance}%</span>
                    {user?.role !== 'activity_monitor' && (
                      <button 
                        onClick={() => handleWarnTrainee(trainee)}
                        className="text-xs bg-military-green text-white px-3 py-1.5 rounded-md hover:bg-military-dark transition-colors font-medium"
                      >
                        Warn
                      </button>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="h-full flex items-center justify-center">
                <p className="text-sm text-gray-500">All trainees have good attendance!</p>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
