import React from 'react';
import {
  Box, Typography, Chip, LinearProgress, Avatar, Button
} from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import AssignmentIcon from '@mui/icons-material/Assignment';

// ── Empty State ──────────────────────────────────────────────
export const EmptyState = ({ title, description, actionText, onAction }) => (
  <Box sx={{
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    justifyContent: 'center', p: 6, textAlign: 'center',
    border: '1px dashed #D6D0C4', borderRadius: 2, background: '#FAF8F3'
  }}>
    <Box sx={{
      width: 48, height: 48, borderRadius: '50%', background: '#F4F2EC',
      display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 2
    }}>
      <AssignmentIcon sx={{ color: '#7D7658' }} />
    </Box>
    <Typography variant="h6" sx={{ color: '#222222', mb: 1 }}>{title}</Typography>
    <Typography variant="body2" sx={{ color: '#444444', mb: 3, maxWidth: 400 }}>{description}</Typography>
    {actionText && onAction && (
      <Button variant="outlined" color="primary" onClick={onAction}>
        {actionText}
      </Button>
    )}
  </Box>
);

// ── Error State ──────────────────────────────────────────────
export const ErrorState = ({ title, message, onRetry }) => (
  <Box sx={{
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    justifyContent: 'center', p: 4, textAlign: 'center',
    border: '1px solid #FCECEA', borderRadius: 2, background: '#FFF5F5'
  }}>
    <ErrorOutlineIcon sx={{ color: '#9E3A36', fontSize: 40, mb: 1.5 }} />
    <Typography variant="subtitle1" sx={{ color: '#9E3A36', fontWeight: 600, mb: 0.5 }}>{title || 'An Error Occurred'}</Typography>
    <Typography variant="body2" sx={{ color: '#5E1B1B', mb: 2 }}>{message}</Typography>
    {onRetry && (
      <Button variant="contained" color="error" size="small" onClick={onRetry} sx={{ background: '#9E3A36' }}>
        Retry
      </Button>
    )}
  </Box>
);

// ── Status Badge ──────────────────────────────────────────────
export const StatusBadge = ({ status }) => {
  const map = {
    active:      { label: 'Active',      bg: '#EEF4EC', color: '#1D401D', border: '#547A43' },
    at_risk:     { label: 'At Risk',     bg: '#FCECEA', color: '#5E1B1B', border: '#9E3A36' },
    inactive:    { label: 'Inactive',    bg: '#EAE6DB', color: '#444444', border: '#D6D0C4' },
    submitted:   { label: 'Submitted',   bg: '#F4F2EC', color: '#222222', border: '#7D7658' },
    in_progress: { label: 'In Progress', bg: '#FAF5DC', color: '#5C4410', border: '#B68A2D' },
    planning:    { label: 'Planning',    bg: '#F4F2EC', color: '#444444', border: '#D6D0C4' },
    completed:   { label: 'Completed',   bg: '#EEF4EC', color: '#1D401D', border: '#547A43' },
    present:     { label: 'Present',     bg: '#EEF4EC', color: '#1D401D', border: '#547A43' },
    absent:      { label: 'Absent',      bg: '#FCECEA', color: '#5E1B1B', border: '#9E3A36' },
    leave:       { label: 'On Leave',    bg: '#FAF5DC', color: '#5C4410', border: '#B68A2D' },
    urgent:      { label: 'Urgent',      bg: '#FCECEA', color: '#5E1B1B', border: '#9E3A36' },
    normal:      { label: 'Normal',      bg: '#EEF4EC', color: '#1D401D', border: '#547A43' },
    notice:      { label: 'Notice',      bg: '#F4F2EC', color: '#222222', border: '#D6D0C4' },
    overdue:     { label: 'Overdue',     bg: '#FCECEA', color: '#5E1B1B', border: '#9E3A36' },
  };
  const s = map[status] || map.inactive;
  return (
    <Chip
      label={s.label}
      size="small"
      sx={{ 
        background: s.bg, color: s.color, fontWeight: 600, 
        fontSize: '0.75rem', height: 22, borderRadius: '4px',
        border: `1px solid ${s.border}`
      }}
    />
  );
};

// ── Domain Chip ──────────────────────────────────────────────
export const DomainChip = ({ domain }) => {
  return (
    <Chip label={domain} size="small"
      sx={{ background: '#EAE6DB', color: '#222222', fontWeight: 600, fontSize: '0.75rem', height: 22, borderRadius: '4px', border: '1px solid #D6D0C4' }}
    />
  );
};

export const PriorityChip = ({ priority }) => <StatusBadge status={priority} />;
export const StatusChip = StatusBadge; // alias

// ── Metric Card ───────────────────────────────────────────────
export const MetricCard = ({ label, value, sub, delta, deltaUp, accentColor = '#4B5D3A' }) => (
  <div className="bg-white rounded-2xl shadow-sm border border-surface-border p-5 h-full flex flex-col">
    <div className="flex items-center justify-between mb-4">
      <div 
        className="w-12 h-12 rounded-xl flex items-center justify-center"
        style={{ backgroundColor: `${accentColor}15`, color: accentColor }}
      >
        <AssignmentIcon sx={{ fontSize: 24 }} />
      </div>
      {delta && (
        <div className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full ${deltaUp ? 'text-green-700 bg-green-50 border border-green-200' : 'text-red-700 bg-red-50 border border-red-200'}`}>
          {deltaUp ? <TrendingUpIcon sx={{ fontSize: 14 }} /> : <TrendingDownIcon sx={{ fontSize: 14 }} />}
          {delta}
        </div>
      )}
    </div>
    <div className="mt-auto">
      <h3 className="text-gray-500 text-sm font-medium mb-1">{label}</h3>
      <div className="flex items-end gap-2">
        <span className="text-2xl font-extrabold text-military-dark leading-none">{value}</span>
      </div>
      {sub && <p className="text-xs text-gray-400 mt-2 font-medium">{sub}</p>}
    </div>
  </div>
);

// ── Section Eyebrow ───────────────────────────────────────────
export const SectionEyebrow = ({ children, light }) => (
  <Typography sx={{
    fontSize: '0.75rem', fontWeight: 700, letterSpacing: '1px',
    textTransform: 'uppercase', color: light ? '#7D7658' : '#4B5D3A', mb: 1.5,
  }}>{children}</Typography>
);

// ── User Avatar ───────────────────────────────────────────────
export const UserAvatar = ({ initials, color = '#4B5D3A', size = 36 }) => (
  <Avatar sx={{
    width: size, height: size, fontSize: size < 40 ? 12 : 16,
    fontWeight: 600, background: '#EAE6DB', color: color,
    border: `1px solid #D6D0C4`,
  }}>{initials}</Avatar>
);

// ── Attendance Bar ─────────────────────────────────────────────
export const AttendanceBar = ({ value, atRiskThreshold = 75 }) => {
  const color = value >= 85 ? '#547A43' : value >= atRiskThreshold ? '#B68A2D' : '#9E3A36';
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <LinearProgress variant="determinate" value={value}
        sx={{ width: 64, height: 6, borderRadius: 2, background: '#EAE6DB', '& .MuiLinearProgress-bar': { background: color, borderRadius: 2 } }}
      />
      <Typography sx={{ fontSize: '0.875rem', fontWeight: 600, color: '#222222', fontFamily: '"JetBrains Mono", monospace' }}>{value}%</Typography>
    </Box>
  );
};

// ── Page Header ───────────────────────────────────────────────
export const PageHeader = ({ title, subtitle, actions }) => (
  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3, flexWrap: 'wrap', gap: 2, borderBottom: '1px solid #D6D0C4', pb: 2 }}>
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 700, color: '#222222', mb: 0.5 }}>{title}</Typography>
      {subtitle && <Typography variant="body2" sx={{ color: '#444444' }}>{subtitle}</Typography>}
    </Box>
    {actions && <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>{actions}</Box>}
  </Box>
);

// ── Breadcrumb ────────────────────────────────────────────────
export const Breadcrumb = ({ items }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
    {items.map((item, i) => (
      <React.Fragment key={i}>
        {i > 0 && <Typography sx={{ color: '#D6D0C4', fontSize: '0.875rem' }}>/</Typography>}
        <Typography sx={{ fontSize: '0.875rem', color: i === items.length - 1 ? '#222222' : '#4B5D3A', cursor: item.onClick ? 'pointer' : 'default', fontWeight: i === items.length - 1 ? 600 : 400, '&:hover': item.onClick ? { textDecoration: 'underline' } : {} }}
          onClick={item.onClick}>{item.label}</Typography>
      </React.Fragment>
    ))}
  </Box>
);

// ── Analytics Row ─────────────────────────────────────────────
export const AnalyticsRow = ({ label, value, total, color = '#4B5D3A' }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1.5 }}>
    <Typography sx={{ fontSize: '0.875rem', color: '#444444', minWidth: 100, fontWeight: 500 }}>{label}</Typography>
    <Box sx={{ flex: 1, background: '#EAE6DB', borderRadius: 2, height: 8, overflow: 'hidden' }}>
      <Box sx={{ height: '100%', borderRadius: 2, background: color, width: `${(value / total) * 100}%`, transition: 'width 0.4s' }} />
    </Box>
    <Typography sx={{ fontSize: '0.875rem', fontWeight: 600, color: '#222222', minWidth: 40, textAlign: 'right', fontFamily: '"JetBrains Mono", monospace' }}>{value}</Typography>
  </Box>
);

// ── Bar Chart (CSS) ───────────────────────────────────────────
export const BarChart = ({ data, color = '#4B5D3A', height = 140 }) => (
  <div>
    <div className="flex items-end gap-3 mb-2 border-b border-gray-200 pb-1" style={{ height }}>
      <div className="flex flex-col justify-between h-full pr-2">
        {['100%', '75%', '50%', '25%'].map(l => (
          <span key={l} className="text-xs text-gray-500 leading-none font-mono">{l}</span>
        ))}
      </div>
      {data.map((d, i) => (
        <div key={i} 
          className="flex-1 rounded-t-md opacity-90 border border-black/10 border-b-0 transition-opacity duration-150 hover:opacity-100 hover:bg-[#B68A2D] cursor-pointer"
          style={{ 
            backgroundColor: d.highlight ? '#C17B2E' : color, 
            height: `${d.value}%`
          }} 
          title={`${d.label}: ${d.value}%`} 
        />
      ))}
    </div>
    <div className="flex justify-around pl-8">
      {data.map((d, i) => (
        <span key={i} className="text-xs text-gray-500 font-medium">{d.label}</span>
      ))}
    </div>
  </div>
);

// ── Timeline Item ─────────────────────────────────────────────
export const TimelineItem = ({ time, title, body, dotColor = '#4B5D3A' }) => (
  <Box sx={{ position: 'relative', pl: 3.5, mb: 2.5, '&:last-child': { mb: 0 } }}>
    <Box sx={{ position: 'absolute', left: 0, top: 4, bottom: -24, width: '1px', background: '#D6D0C4', '&:last-child': { display: 'none' } }} />
    <Box sx={{ position: 'absolute', left: -4, top: 5, width: 9, height: 9, borderRadius: '50%', background: dotColor, border: '2px solid #FAF8F3' }} />
    <Typography sx={{ fontSize: '0.75rem', color: '#444444', mb: 0.25, fontFamily: '"JetBrains Mono", monospace' }}>{time}</Typography>
    <Typography sx={{ fontSize: '0.875rem', fontWeight: 600, color: '#222222', mb: 0.25 }}>{title}</Typography>
    <Typography sx={{ fontSize: '0.875rem', color: '#444444' }}>{body}</Typography>
  </Box>
);

// ── Announcement Card ─────────────────────────────────────────
export const AnnouncementCard = ({ title, meta, body, priority }) => {
  const borderColor = priority === 'urgent' ? 'border-red-600' : priority === 'notice' ? 'border-gray-500' : 'border-military-green';
  const bg = priority === 'urgent' ? 'bg-red-50' : 'bg-gray-50';
  return (
    <div className={`border border-l-4 border-gray-200 ${borderColor} ${bg} rounded-md p-4 mb-4 transition-colors duration-150 hover:bg-gray-100 last:mb-0`}>
      <h4 className="text-sm font-semibold text-gray-900 mb-1">{title}</h4>
      {meta && <p className="text-xs text-gray-500 font-mono">{meta}</p>}
      {body && <p className="text-sm text-gray-900 mt-2 leading-relaxed">{body}</p>}
    </div>
  );
};

// ── Step Indicator ─────────────────────────────────────────────
export const StepIndicator = ({ steps, current }) => (
  <Box sx={{ display: 'flex', gap: 0, position: 'relative' }}>
    <Box sx={{ position: 'absolute', top: 12, left: '10%', right: '10%', height: '1px', background: '#D6D0C4', zIndex: 0 }} />
    {steps.map((step, i) => {
      const done = i < current;
      const active = i === current;
      return (
        <Box key={i} sx={{ flex: 1, textAlign: 'center', position: 'relative', zIndex: 1 }}>
          <Box sx={{
            width: 24, height: 24, borderRadius: '4px', margin: '0 auto 8px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.75rem', fontWeight: 600, fontFamily: '"JetBrains Mono", monospace',
            background: done ? '#4B5D3A' : active ? '#FAF8F3' : '#F4F2EC',
            border: `1px solid ${done ? '#4B5D3A' : active ? '#4B5D3A' : '#D6D0C4'}`,
            color: done ? '#FAF8F3' : active ? '#4B5D3A' : '#444444',
          }}>
            {done ? '✓' : i + 1}
          </Box>
          <Typography sx={{ fontSize: '0.75rem', color: done || active ? '#222222' : '#444444', fontWeight: done || active ? 600 : 400 }}>{step}</Typography>
        </Box>
      );
    })}
  </Box>
);

// ── Info Row (Profile) ─────────────────────────────────────────
export const InfoRow = ({ label, value }) => (
  <Box sx={{ display: 'flex', gap: 2, py: 1.5, borderBottom: '1px solid #D6D0C4', '&:last-child': { borderBottom: 'none' } }}>
    <Typography sx={{ fontSize: '0.875rem', fontWeight: 600, color: '#444444', minWidth: 160, flexShrink: 0 }}>{label}</Typography>
    <Typography sx={{ fontSize: '0.875rem', color: '#222222' }}>{value}</Typography>
  </Box>
);

// ── Toggle Row ─────────────────────────────────────────────────
export const ToggleRow = ({ label, sub, enabled = true }) => (
  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1.5, borderBottom: '1px solid #D6D0C4', '&:last-child': { borderBottom: 'none' } }}>
    <Box>
      <Typography sx={{ fontSize: '0.875rem', fontWeight: 600, color: '#222222' }}>{label}</Typography>
      {sub && <Typography variant="caption">{sub}</Typography>}
    </Box>
    <Box sx={{ width: 40, height: 20, borderRadius: 10, background: enabled ? '#4B5D3A' : '#D6D0C4', position: 'relative', cursor: 'pointer', flexShrink: 0 }}>
      <Box sx={{ position: 'absolute', top: 2, [enabled ? 'right' : 'left']: 2, width: 16, height: 16, borderRadius: '50%', background: '#FAF8F3' }} />
    </Box>
  </Box>
);

// ── Shared Helper: getAvatarProps ──────────────────────────────
export function getAvatarProps(name) {
  if (!name) return { initials: 'TR', color: '#4B5D3A' };
  const parts = name.split(' ');
  const initials = parts.map(p => p[0]).join('').substring(0, 2).toUpperCase();
  const colors = ['#4B5D3A', '#3D5A80', '#C2185B', '#B8960C', '#00796B', '#5E35B1', '#E65100'];
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  const color = colors[sum % colors.length];
  return { initials, color };
}

// ── Shared Helper: RenderAccountError ──────────────────────────
export function RenderAccountError() {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', p: 3, textAlign: 'center' }}>
      <Box sx={{ fontSize: 64, mb: 2 }}>🚫</Box>
      <Typography variant="h5" sx={{ fontWeight: 800, mb: 1, color: '#222' }}>Account Profile Not Linked</Typography>
      <Typography variant="body2" sx={{ color: '#666', mb: 3, maxWidth: 450 }}>
        Your user account has not been linked to a trainee profile yet. Please contact the administrator to assign your trainee profile details.
      </Typography>
    </Box>
  );
}

