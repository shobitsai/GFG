import React from 'react';
import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from 'recharts';

const COLORS = [
  '#93c5fd', '#7db8f9', '#60a5fa', '#4e97ef', '#3b82f6',
  '#a5b4fc', '#7dd3fc', '#6ee7b7', '#86efac', '#67e8f9',
];

export default function BarChartComponent({ 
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

  // Get unique values for color grouping
  const uniqueColors = colorKey 
    ? [...new Set(data.map(item => item[colorKey]))]
    : null;

  return (
    <ResponsiveContainer width="100%" height={320}>
      <RechartsBarChart 
        data={data} 
        margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
        <XAxis 
          dataKey={xKey} 
          tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'DM Mono, monospace' }}
          axisLine={{ stroke: '#334155' }}
          tickLine={{ stroke: '#334155' }}
          angle={-45}
          textAnchor="end"
          height={80}
        />
        <YAxis 
          tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'DM Mono, monospace' }}
          axisLine={{ stroke: '#334155' }}
          tickLine={{ stroke: '#334155' }}
          tickFormatter={(value) => {
            if (value >= 1000000) return `${(value/1000000).toFixed(1)}M`;
            if (value >= 1000) return `${(value/1000).toFixed(1)}K`;
            return value;
          }}
        />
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
          cursor={{ fill: 'rgba(148,163,184,0.08)' }}
          formatter={(value) => [
            typeof value === 'number' ? value.toLocaleString() : value,
            yKey
          ]}
        />
        <Legend 
          wrapperStyle={{ paddingTop: '20px' }}
          formatter={(value) => (
            <span style={{ color: '#94a3b8', fontFamily: 'DM Mono, monospace', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{value}</span>
          )}
        />
        <Bar 
          dataKey={yKey} 
          fill="#93c5fd"
          radius={[3, 3, 0, 0]}
        >
          {data.map((entry, index) => (
            <Cell 
              key={`cell-${index}`} 
              fill={colorKey && uniqueColors
                ? COLORS[uniqueColors.indexOf(entry[colorKey]) % COLORS.length]
                : '#93c5fd'
              }
              fillOpacity={0.85}
            />
          ))}
        </Bar>
      </RechartsBarChart>
    </ResponsiveContainer>
  );
}
