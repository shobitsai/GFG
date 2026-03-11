import React, { useState, useEffect } from 'react';
import {
  Radar,
  RadarChart as RechartsRadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Legend,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

const COLORS = [
  '#ff2d78', // Nykaa Pink
  '#ffd700', // Gold
  '#00ff88', // Green
  '#00d4ff', // Cyan
  '#ff6b35', // Orange
  '#a855f7', // Purple
  '#f59e0b', // Amber
  '#ec4899', // Pink
];

export default function RadarChartComponent({ data = [], title = '' }) {
  const [visibleChannels, setVisibleChannels] = useState({});
  const [animated, setAnimated] = useState(false);
  const [processedData, setProcessedData] = useState({ metrics: [], channels: [], normalized: [] });

  useEffect(() => {
    if (!data || data.length === 0) return;

    // Detect the category key (could be 'channel', 'category', 'channel_used', etc.)
    const categoryKey = Object.keys(data[0]).find(k => 
      ['channel', 'category', 'channel_used', 'name', 'segment'].includes(k.toLowerCase())
    ) || Object.keys(data[0])[0];

    // Get metric keys (all numeric columns except the category)
    const metricKeys = Object.keys(data[0]).filter(k => {
      if (k === categoryKey) return false;
      const val = data[0][k];
      return typeof val === 'number' || (typeof val === 'string' && !isNaN(parseFloat(val)));
    });

    // LIMIT to top 6 categories by first metric value (for cleaner visualization)
    const sortedData = [...data].sort((a, b) => {
      const metricKey = metricKeys[0];
      return (parseFloat(b[metricKey]) || 0) - (parseFloat(a[metricKey]) || 0);
    }).slice(0, 6);

    // Extract channel names
    const channels = sortedData.map(d => d[categoryKey]);

    // Initialize visibility
    const initial = {};
    channels.forEach(ch => {
      initial[ch] = true;
    });
    setVisibleChannels(initial);

    // Calculate max values for normalization
    const maxValues = {};
    metricKeys.forEach(metric => {
      maxValues[metric] = Math.max(...sortedData.map(d => parseFloat(d[metric]) || 0));
    });

    // Transform: metrics become rows, channels become series
    const normalized = metricKeys.map(metric => {
      // Create a cleaner display name
      const displayName = metric
        .replace(/_/g, ' ')
        .replace(/\b\w/g, c => c.toUpperCase())
        .replace('Avg ', '')
        .replace('Average ', '');
      
      const point = { metric: displayName, metricKey: metric };
      sortedData.forEach(d => {
        const channel = d[categoryKey];
        const rawValue = parseFloat(d[metric]) || 0;
        // Normalized value for chart (0-100)
        point[`${channel}_normalized`] = maxValues[metric] > 0 
          ? (rawValue / maxValues[metric]) * 100 
          : 0;
        // Raw value for tooltip
        point[`${channel}_raw`] = rawValue;
      });
      return point;
    });

    setProcessedData({ metrics: metricKeys, channels, normalized });
    
    const timer = setTimeout(() => setAnimated(true), 100);
    return () => clearTimeout(timer);
  }, [data]);

  if (!data || data.length === 0 || processedData.normalized.length === 0) {
    return (
      <div className="flex items-center justify-center h-80 text-dark-400">
        No data available
      </div>
    );
  }

  const { channels, normalized } = processedData;

  // Toggle channel visibility
  const toggleChannel = (channel) => {
    setVisibleChannels(prev => ({
      ...prev,
      [channel]: !prev[channel]
    }));
  };

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="glass p-3 rounded-lg border border-white/10">
          <p className="text-white font-semibold mb-2">{label}</p>
          {payload.map((entry, index) => {
            const channel = entry.dataKey.replace('_normalized', '');
            const rawKey = `${channel}_raw`;
            const rawValue = entry.payload[rawKey];
            return (
              <div key={index} className="flex items-center gap-2 text-sm">
                <div 
                  className="w-3 h-3 rounded-full" 
                  style={{ backgroundColor: entry.stroke }}
                />
                <span className="text-dark-300">{channel}:</span>
                <span className="text-white font-medium">
                  {typeof rawValue === 'number' 
                    ? rawValue >= 1000 
                      ? `${(rawValue / 1000).toFixed(1)}K`
                      : rawValue.toFixed(2)
                    : rawValue
                  }
                </span>
              </div>
            );
          })}
        </div>
      );
    }
    return null;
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
        <RechartsRadarChart data={normalized} margin={{ top: 20, right: 30, bottom: 20, left: 30 }}>
          <PolarGrid 
            stroke="#334155" 
            strokeDasharray="3 3"
          />
          <PolarAngleAxis 
            dataKey="metric" 
            tick={{ fill: '#94a3b8', fontSize: 12 }}
            tickLine={{ stroke: '#475569' }}
          />
          <PolarRadiusAxis 
            angle={90} 
            domain={[0, 100]}
            tick={{ fill: '#64748b', fontSize: 10 }}
            tickCount={5}
          />
          
          {channels.map((channel, index) => (
            visibleChannels[channel] && (
              <Radar
                key={channel}
                name={channel}
                dataKey={`${channel}_normalized`}
                stroke={COLORS[index % COLORS.length]}
                fill={COLORS[index % COLORS.length]}
                fillOpacity={0.2}
                strokeWidth={2}
                dot={{
                  fill: COLORS[index % COLORS.length],
                  strokeWidth: 0,
                  r: 4,
                }}
                style={{
                  animation: `drawPath 1.5s ease-out forwards`,
                  strokeDasharray: 1000,
                  strokeDashoffset: animated ? 0 : 1000,
                }}
              />
            )
          ))}
          
          <Tooltip content={<CustomTooltip />} />
        </RechartsRadarChart>
      </ResponsiveContainer>

      {/* Custom Legend */}
      <div className="flex flex-wrap justify-center gap-3 mt-4">
        {channels.map((channel, index) => (
          <button
            key={channel}
            onClick={() => toggleChannel(channel)}
            className={`
              flex items-center gap-2 px-3 py-1.5 rounded-full text-sm
              transition-all duration-200 border
              ${visibleChannels[channel]
                ? 'border-transparent'
                : 'border-dark-600 opacity-50'
              }
            `}
            style={{
              backgroundColor: visibleChannels[channel] 
                ? `${COLORS[index % COLORS.length]}20`
                : 'transparent',
            }}
          >
            <div 
              className="w-3 h-3 rounded-full"
              style={{ 
                backgroundColor: COLORS[index % COLORS.length],
                opacity: visibleChannels[channel] ? 1 : 0.4,
              }}
            />
            <span className={visibleChannels[channel] ? 'text-white' : 'text-dark-500'}>
              {channel}
            </span>
          </button>
        ))}
      </div>
      
      <div className="mt-4 text-center text-dark-400 text-xs">
        Click on legend items to show/hide channels
      </div>
    </div>
  );
}
