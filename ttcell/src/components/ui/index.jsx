import React from 'react';

export const Card = ({ children, className = '', style, ...props }) => (
  <div className={`bg-white rounded-2xl shadow-sm border border-surface-border p-5 ${className}`} style={style} {...props}>
    {children}
  </div>
);

export const Avatar = ({ name, size = 'md' }) => {
  const getInitials = (n) => {
    if (!n) return '';
    const parts = n.split(' ');
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  };
  
  const sizeClasses = size === 'sm' ? 'w-8 h-8 text-xs' : 'w-10 h-10 text-sm';
  return (
    <div className={`${sizeClasses} rounded-full bg-military-green text-white flex items-center justify-center font-bold shadow-sm flex-shrink-0`} style={{ backgroundColor: '#2D5A3D' }}>
      {getInitials(name)}
    </div>
  );
};

export const StatCard = ({ title, value, subtitle, icon, trend, iconBg }) => (
  <Card className="h-full flex flex-col">
    <div className="flex items-center justify-between mb-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${iconBg}`}>
        {icon}
      </div>
      {trend && (
        <div className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full ${trend.positive ? 'text-green-700 bg-green-50' : 'text-red-700 bg-red-50'}`}>
          {trend.positive ? '+' : '-'}{trend.value}%
        </div>
      )}
    </div>
    <div className="mt-auto">
      <h3 className="text-gray-500 text-sm font-medium mb-1">{title}</h3>
      <div className="flex items-end gap-2">
        <span className="text-2xl font-extrabold text-military-dark leading-none">{value}</span>
      </div>
      <p className="text-xs text-gray-400 mt-2 font-medium">{subtitle}</p>
    </div>
  </Card>
);
