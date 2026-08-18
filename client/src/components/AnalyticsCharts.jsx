import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';
import { PieChart as PieIcon, BarChart3, TrendingUp, Factory } from 'lucide-react';

const STATUS_COLORS = {
  ACTIVE: '#10b981',
  RETIRED: '#f59e0b',
  COLLECTED: '#06b6d4',
  HANDED_OVER: '#a855f7',
  RECEIVED: '#0284c7',
  RECYCLED: '#d97706',
  CERTIFIED: '#059669',
};

const TYPE_COLORS = ['#10b981', '#06b6d4', '#a855f7', '#f59e0b', '#ec4899', '#3b82f6', '#8b5cf6', '#14b8a6'];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="custom-chart-tooltip">
        <p style={{ fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.35rem', fontSize: '0.78rem' }}>
          {label || payload[0]?.name}
        </p>
        {payload.map((entry, index) => (
          <p key={index} style={{ color: entry.color || entry.fill, fontSize: '0.75rem' }}>
            {entry.name}: <strong style={{ color: 'var(--text-main)' }}>{entry.value}</strong>
          </p>
        ))}
      </div>
    );
  }
  return null;
};


const AnalyticsCharts = ({
  statusDistribution = [],
  typeDistribution = [],
  monthlyRetirements = [],
  monthlyRecyclings = [],
  recyclerOutput = [],
}) => {
  // Format Type Data for Chart
  const typeChartData = typeDistribution.map((item) => ({
    name: item._id || 'OTHER',
    count: item.count,
  }));

  // Format Status Data
  const statusChartData = statusDistribution.map((item) => ({
    name: item.status,
    count: item.count,
    fill: STATUS_COLORS[item.status] || '#10b981',
  }));

  // Format Recycler Output Data
  const recyclerChartData = recyclerOutput.map((item) => ({
    name: item.recyclerName?.substring(0, 15) || 'Facility',
    Received: item.receivedCount,
    Recycled: item.recycledCount,
    Certified: item.certifiedCount,
  }));

  return (
    <div className="analytics-charts-grid my-4">
      {/* 1. Status Distribution Bar Chart */}
      <div className="chart-card">
        <div className="chart-header">
          <BarChart3 className="w-4 h-4 text-emerald-400" />
          <h3>Asset Status Distribution</h3>
        </div>
        <div className="chart-body h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={statusChartData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis
                dataKey="name"
                stroke="#9ca3af"
                fontSize={10}
                interval={0}
                angle={-25}
                textAnchor="end"
              />
              <YAxis stroke="#9ca3af" fontSize={10} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {statusChartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 2. Asset Breakdown by Hardware Type */}
      <div className="chart-card">
        <div className="chart-header">
          <PieIcon className="w-4 h-4 text-cyan-400" />
          <h3>Asset Count by Hardware Type</h3>
        </div>
        <div className="chart-body h-64">
          {typeChartData.length === 0 ? (
            <div className="empty-chart-text text-gray-500 text-xs flex items-center justify-center h-full">
              No hardware category data available
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={typeChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={75}
                  paddingAngle={4}
                  dataKey="count"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {typeChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={TYPE_COLORS[index % TYPE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* 3. Recycler Facility Output Comparison */}
      {recyclerChartData.length > 0 && (
        <div className="chart-card full-width">
          <div className="chart-header">
            <Factory className="w-4 h-4 text-purple-400" />
            <h3>Recycler Facility Processing Output</h3>
          </div>
          <div className="chart-body h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={recyclerChartData} margin={{ top: 10, right: 20, left: -10, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" stroke="#9ca3af" fontSize={11} />
                <YAxis stroke="#9ca3af" fontSize={11} allowDecimals={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="Received" fill="#0284c7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Recycled" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Certified" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnalyticsCharts;
