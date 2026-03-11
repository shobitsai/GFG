import React, { useState, useEffect, useMemo } from 'react';
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
} from 'recharts';

const TYPE_COLORS = {
  'Social Media': '#ff2d78',
  'Paid Ads': '#ffd700',
  'Influencer': '#00ff88',
  'Email': '#00d4ff',
  'SEO': '#a855f7',
  default: '#94a3b8',
};

export default function BubbleChartComponent({ data = [], title = '' }) {
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setAnimated(true), 100);
    return () => clearTimeout(timer);
  }, []);

  // Calculate medians and process data
  const { medianX, medianY, normalizedData, zRange, types, xDomain, yDomain } = useMemo(() => {
    if (!data || data.length === 0) {
      return { medianX: 0, medianY: 0, normalizedData: [], zRange: [10, 60], types: [], xDomain: [0, 100], yDomain: [0, 100] };
    }

    // Auto-detect keys
    const keys = Object.keys(data[0]);
    const xKey = keys.find(k => /^(x|acquisition_cost|cost)$/i.test(k)) || keys[0];
    const yKey = keys.find(k => /^(y|roi|return)$/i.test(k)) || keys[1];
    const zKey = keys.find(k => /^(z|revenue|size|value)$/i.test(k)) || keys[2];
    const nameKey = keys.find(k => /^(name|type|campaign_type|category)$/i.test(k)) || keys[3];

    // Transform data
    const transformed = data.map(d => ({
      x: parseFloat(d[xKey]) || 0,
      y: parseFloat(d[yKey]) || 0,
      z: parseFloat(d[zKey]) || 0,
      name: d[nameKey] || 'Unknown',
      type: d[nameKey] || 'Unknown', // Use name as type for coloring
    }));

    const xValues = transformed.map(d => d.x).sort((a, b) => a - b);
    const yValues = transformed.map(d => d.y).sort((a, b) => a - b);
    const midX = xValues[Math.floor(xValues.length / 2)];
    const midY = yValues[Math.floor(yValues.length / 2)];

    // Calculate domains with padding
    const xMin = Math.min(...xValues);
    const xMax = Math.max(...xValues);
    const yMin = Math.min(...yValues);
    const yMax = Math.max(...yValues);
    
    const xPadding = (xMax - xMin) * 0.15 || xMax * 0.1;
    const yPadding = (yMax - yMin) * 0.15 || yMax * 0.1;

    // Get unique types
    const uniqueTypes = [...new Set(transformed.map(d => d.type))];

    // Normalize z values to 20-80 range for better visibility
    const zValues = transformed.map(d => d.z);
    const minZ = Math.min(...zValues);
    const maxZ = Math.max(...zValues);
    const range = maxZ - minZ || 1;

    const normalized = transformed.map(d => ({
      ...d,
      zNormalized: 20 + ((d.z - minZ) / range) * 60,
      color: TYPE_COLORS[d.type] || TYPE_COLORS[d.name] || TYPE_COLORS.default,
    }));

    return {
      medianX: midX,
      medianY: midY,
      normalizedData: normalized,
      zRange: [20, 80],
      types: uniqueTypes,
      xDomain: [xMin - xPadding, xMax + xPadding],
      yDomain: [yMin - yPadding, yMax + yPadding],
    };
  }, [data]);

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-80 text-dark-400">
        No data available
      </div>
    );
  }

  // Custom tooltip
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const d = payload[0].payload;
      return (
        <div className="glass p-3 rounded-lg border border-white/10">
          <p className="text-white font-semibold">{d.name}</p>
          <div className="text-sm mt-2 space-y-1">
            <div className="flex justify-between gap-4">
              <span className="text-dark-400">Acquisition Cost:</span>
              <span className="text-white">₹{d.x?.toFixed(2)}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-dark-400">ROI:</span>
              <span className="text-nykaa-gold">{d.y?.toFixed(2)}x</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-dark-400">Revenue:</span>
              <span className="text-nykaa-pink">₹{d.z?.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-2 mt-2 pt-2 border-t border-white/10">
              <div 
                className="w-3 h-3 rounded-full" 
                style={{ backgroundColor: d.color }}
              />
              <span className="text-dark-300">{d.type}</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  // Format axis values
  const formatValue = (value) => {
    if (value >= 1000) return `${(value / 1000).toFixed(0)}K`;
    return value.toFixed(0);
  };

  return (
    <div 
      className="w-full"
      style={{
        opacity: animated ? 1 : 0,
        transform: animated ? 'translateY(0)' : 'translateY(20px)',
        transition: 'all 0.5s ease-out',
      }}
    >
      {title && (
        <h3 className="text-lg font-semibold text-white mb-4 font-display">{title}</h3>
      )}
      
      <ResponsiveContainer width="100%" height={320}>
        <ScatterChart margin={{ top: 20, right: 30, bottom: 60, left: 50 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          
          <XAxis 
            dataKey="x" 
            type="number"
            name="Acquisition Cost"
            domain={xDomain}
            tick={{ fill: '#94a3b8', fontSize: 11 }}
            axisLine={{ stroke: '#475569' }}
            tickLine={{ stroke: '#475569' }}
            tickFormatter={formatValue}
            label={{ 
              value: 'Acquisition Cost (₹)', 
              position: 'bottom', 
              offset: 40,
              fill: '#64748b',
              fontSize: 12,
            }}
          />
          
          <YAxis 
            dataKey="y" 
            type="number"
            name="ROI"
            domain={yDomain}
            tick={{ fill: '#94a3b8', fontSize: 11 }}
            axisLine={{ stroke: '#475569' }}
            tickLine={{ stroke: '#475569' }}
            label={{ 
              value: 'ROI (x)', 
              angle: -90, 
              position: 'insideLeft',
              fill: '#64748b',
              fontSize: 12,
            }}
          />
          
          <ZAxis 
            dataKey="zNormalized" 
            type="number" 
            range={zRange}
          />

          {/* Quadrant reference lines */}
          <ReferenceLine 
            x={medianX} 
            stroke="#475569" 
            strokeDasharray="8 4"
            label={{ 
              value: '', 
              position: 'top',
              fill: '#64748b',
              fontSize: 10,
            }}
          />
          <ReferenceLine 
            y={medianY} 
            stroke="#475569" 
            strokeDasharray="8 4"
          />

          <Tooltip content={<CustomTooltip />} />
          
          <Scatter name="Campaigns" data={normalizedData}>
            {normalizedData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={entry.color}
                fillOpacity={0.7}
                stroke={entry.color}
                strokeWidth={1}
                className="hover:fill-opacity-100 transition-all cursor-pointer"
              />
            ))}
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>

      {/* Quadrant Labels */}
      <div className="grid grid-cols-2 gap-4 mt-2 text-xs">
        <div className="flex items-center gap-2 justify-end">
          <span className="text-red-400">❌ Dogs</span>
          <span className="text-dark-500">(Low Cost, Low ROI)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-yellow-400">❓ Question Marks</span>
          <span className="text-dark-500">(High Cost, Low ROI)</span>
        </div>
        <div className="flex items-center gap-2 justify-end">
          <span className="text-green-400">⭐ Stars</span>
          <span className="text-dark-500">(Low Cost, High ROI)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-blue-400">💰 Cash Cows</span>
          <span className="text-dark-500">(High Cost, High ROI)</span>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap justify-center gap-3 mt-4">
        {types.map((type) => (
          <div key={type} className="flex items-center gap-2 text-sm">
            <div 
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: TYPE_COLORS[type] || TYPE_COLORS.default }}
            />
            <span className="text-dark-300">{type}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
