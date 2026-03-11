import React from 'react';
import {
  AreaChart as RechartsAreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

const COLORS = [
  '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
  '#06b6d4', '#f97316', '#ec4899', '#14b8a6', '#6366f1',
];

export default function AreaChartComponent({ 
  data = [], 
  xKey = 'name', 
  yKey = 'value',
  colorKey = null,
  title = '',
}) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-80 text-dark-400">
        No data available
      </div>
    );
  }

  // If colorKey is provided, we may need to create multiple areas
  const uniqueAreas = colorKey 
    ? [...new Set(data.map(item => item[colorKey]))]
    : [yKey];

  // Transform data for multiple areas if needed
  let chartData = data;
  let areaKeys = [yKey];

  if (colorKey && uniqueAreas.length > 1) {
    const pivotMap = new Map();
    data.forEach(item => {
      const xVal = item[xKey];
      if (!pivotMap.has(xVal)) {
        pivotMap.set(xVal, { [xKey]: xVal });
      }
      pivotMap.get(xVal)[item[colorKey]] = item[yKey];
    });
    chartData = Array.from(pivotMap.values());
    areaKeys = uniqueAreas;
  }

  return (
    <ResponsiveContainer width="100%" height={320}>
      <RechartsAreaChart 
        data={chartData} 
        margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
      >
        <defs>
          {areaKeys.map((key, index) => (
            <linearGradient key={key} id={`color-${index}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={COLORS[index % COLORS.length]} stopOpacity={0.4}/>
              <stop offset="95%" stopColor={COLORS[index % COLORS.length]} stopOpacity={0}/>
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
        <XAxis 
          dataKey={xKey} 
          tick={{ fill: '#94a3b8', fontSize: 12 }}
          axisLine={{ stroke: '#475569' }}
          tickLine={{ stroke: '#475569' }}
          angle={-45}
          textAnchor="end"
          height={80}
        />
        <YAxis 
          tick={{ fill: '#94a3b8', fontSize: 12 }}
          axisLine={{ stroke: '#475569' }}
          tickLine={{ stroke: '#475569' }}
          tickFormatter={(value) => {
            if (value >= 1000000) return `${(value/1000000).toFixed(1)}M`;
            if (value >= 1000) return `${(value/1000).toFixed(1)}K`;
            return value;
          }}
        />
        <Tooltip 
          contentStyle={{
            backgroundColor: '#1e293b',
            border: '1px solid #475569',
            borderRadius: '8px',
            padding: '12px',
          }}
          labelStyle={{ color: '#f1f5f9', fontWeight: 500 }}
          itemStyle={{ color: '#94a3b8' }}
          formatter={(value) => [
            typeof value === 'number' ? value.toLocaleString() : value
          ]}
        />
        <Legend 
          wrapperStyle={{ paddingTop: '20px' }}
          formatter={(value) => <span style={{ color: '#94a3b8' }}>{value}</span>}
        />
        {areaKeys.map((key, index) => (
          <Area
            key={key}
            type="monotone"
            dataKey={key}
            stroke={COLORS[index % COLORS.length]}
            strokeWidth={2}
            fillOpacity={1}
            fill={`url(#color-${index})`}
          />
        ))}
      </RechartsAreaChart>
    </ResponsiveContainer>
  );
}
