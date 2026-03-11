import React from 'react';
import {
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

const COLORS = [
  '#93c5fd', '#7db8f9', '#60a5fa', '#4e97ef', '#3b82f6',
  '#a5b4fc', '#7dd3fc', '#6ee7b7', '#86efac', '#67e8f9',
];

const RADIAN = Math.PI / 180;

const renderCustomizedLabel = ({
  cx, cy, midAngle, innerRadius, outerRadius, percent, name
}) => {
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  if (percent < 0.05) return null;

  return (
    <text 
      x={x} 
      y={y} 
      fill="#0f172a" 
      textAnchor={x > cx ? 'start' : 'end'} 
      dominantBaseline="central"
      fontSize={11}
      fontWeight={600}
      fontFamily="DM Mono, monospace"
    >
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};

export default function PieChartComponent({ 
  data = [], 
  xKey = 'name', 
  yKey = 'value',
  colorKey = null,
  title = '',
}) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-80" style={{ color: '#64748b' }}>
        No data available
      </div>
    );
  }

  // Transform data for pie chart
  const pieData = data.map((item, index) => ({
    name: item[xKey] || item[colorKey] || `Item ${index + 1}`,
    value: typeof item[yKey] === 'number' ? item[yKey] : parseFloat(item[yKey]) || 0,
  }));

  return (
    <div className="w-full">
      <div style={{ width: '100%', height: 300 }}>
        <ResponsiveContainer width="100%" height="100%">
          <RechartsPieChart margin={{ top: 10, right: 10, left: 10, bottom: 10 }}>
            <Pie
              data={pieData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={renderCustomizedLabel}
              outerRadius={120}
              innerRadius={40}
              fill="#93c5fd"
              dataKey="value"
              paddingAngle={2}
            >
              {pieData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={COLORS[index % COLORS.length]}
                  stroke="#0f172a"
                  strokeWidth={2}
                />
              ))}
            </Pie>
            <Tooltip 
              contentStyle={{
                backgroundColor: '#0f172a',
                border: '1px solid #1e293b',
                borderRadius: '4px',
                padding: '12px',
                fontFamily: 'DM Mono, monospace',
                fontSize: '12px',
              }}
              labelStyle={{ color: '#e2e8f0', fontWeight: 600 }}
              itemStyle={{ color: '#93c5fd' }}
              formatter={(value, name) => [
                typeof value === 'number' ? value.toLocaleString() : value,
                name
              ]}
            />
          </RechartsPieChart>
        </ResponsiveContainer>
      </div>

      {/* Scrollable legend */}
      <div
        style={{
          maxHeight: '80px',
          overflowY: 'auto',
          marginTop: '8px',
          paddingRight: '4px',
        }}
        className="pie-legend-scroll"
      >
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '6px 14px',
          fontFamily: 'DM Mono, monospace',
          fontSize: '10px',
          color: '#94a3b8',
        }}>
          {pieData.map((entry, index) => (
            <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '5px', whiteSpace: 'nowrap' }}>
              <div style={{
                width: '8px',
                height: '8px',
                borderRadius: '2px',
                backgroundColor: COLORS[index % COLORS.length],
                flexShrink: 0,
              }} />
              <span>{entry.name}</span>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        .pie-legend-scroll::-webkit-scrollbar { width: 3px; }
        .pie-legend-scroll::-webkit-scrollbar-track { background: transparent; }
        .pie-legend-scroll::-webkit-scrollbar-thumb { background: #334155; border-radius: 3px; }
        .pie-legend-scroll::-webkit-scrollbar-thumb:hover { background: #475569; }
      `}</style>
    </div>
  );
}
