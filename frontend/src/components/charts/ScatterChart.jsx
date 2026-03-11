import React from 'react';
import {
  ScatterChart as RechartsScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from 'recharts';

const COLORS = [
  '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
  '#06b6d4', '#f97316', '#ec4899', '#14b8a6', '#6366f1',
];

export default function ScatterChartComponent({ 
  data = [], 
  xKey = 'x', 
  yKey = 'y',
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

  // Transform data for scatter chart
  const scatterData = data.map((item, index) => ({
    x: typeof item[xKey] === 'number' ? item[xKey] : parseFloat(item[xKey]) || index,
    y: typeof item[yKey] === 'number' ? item[yKey] : parseFloat(item[yKey]) || 0,
    name: item[colorKey] || item.name || `Point ${index + 1}`,
    colorIndex: colorKey ? [...new Set(data.map(d => d[colorKey]))].indexOf(item[colorKey]) : index,
  }));

  // Group by color if colorKey is provided
  let scatterGroups = [{ name: yKey, data: scatterData }];
  
  if (colorKey) {
    const uniqueColors = [...new Set(data.map(item => item[colorKey]))];
    scatterGroups = uniqueColors.map((color, index) => ({
      name: color,
      data: scatterData.filter(d => d.name === color),
      color: COLORS[index % COLORS.length],
    }));
  }

  return (
    <ResponsiveContainer width="100%" height={320}>
      <RechartsScatterChart 
        margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
        <XAxis 
          type="number"
          dataKey="x"
          name={xKey}
          tick={{ fill: '#94a3b8', fontSize: 12 }}
          axisLine={{ stroke: '#475569' }}
          tickLine={{ stroke: '#475569' }}
          label={{ value: xKey, position: 'bottom', offset: 40, fill: '#94a3b8' }}
        />
        <YAxis 
          type="number"
          dataKey="y"
          name={yKey}
          tick={{ fill: '#94a3b8', fontSize: 12 }}
          axisLine={{ stroke: '#475569' }}
          tickLine={{ stroke: '#475569' }}
          tickFormatter={(value) => {
            if (value >= 1000000) return `${(value/1000000).toFixed(1)}M`;
            if (value >= 1000) return `${(value/1000).toFixed(1)}K`;
            return value;
          }}
          label={{ value: yKey, angle: -90, position: 'insideLeft', fill: '#94a3b8' }}
        />
        <ZAxis range={[50, 200]} />
        <Tooltip 
          cursor={{ strokeDasharray: '3 3' }}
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
        {scatterGroups.map((group, index) => (
          <Scatter
            key={group.name}
            name={group.name}
            data={group.data}
            fill={group.color || COLORS[index % COLORS.length]}
          >
            {group.data.map((entry, idx) => (
              <Cell 
                key={`cell-${idx}`} 
                fill={group.color || COLORS[entry.colorIndex % COLORS.length]}
              />
            ))}
          </Scatter>
        ))}
      </RechartsScatterChart>
    </ResponsiveContainer>
  );
}
