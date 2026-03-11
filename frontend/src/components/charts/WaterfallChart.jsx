import React, { useState, useEffect, useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from 'recharts';

const COLORS = {
  positive: '#00ff88',
  negative: '#ff4444',
  base: '#ffd700',
  total: '#ffd700',
};

export default function WaterfallChart({ data = [], title = '' }) {
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setAnimated(true), 100);
    return () => clearTimeout(timer);
  }, []);

  // Transform data for waterfall visualization
  const transformedData = useMemo(() => {
    if (!data || data.length === 0) return [];

    // Check if already in correct format
    if (data[0].type) {
      // Already has type field, use original logic
      let runningTotal = 0;
      return data.map((d) => {
        const isBase = d.type === 'base';
        const isTotal = d.type === 'total';
        const isPositive = d.type === 'positive';

        let start, end;

        if (isBase) {
          start = 0;
          end = d.value;
          runningTotal = d.value;
        } else if (isTotal) {
          start = 0;
          end = d.value;
        } else {
          start = runningTotal;
          end = runningTotal + d.value;
          runningTotal = end;
        }

        return {
          ...d,
          start: Math.min(start, end),
          end: Math.max(start, end),
          invisible: Math.min(start, end),
          visible: Math.abs(d.value),
          displayValue: d.value,
          color: isBase || isTotal ? COLORS.base : (isPositive ? COLORS.positive : COLORS.negative),
        };
      });
    }

    // Auto-detect keys from raw SQL data
    const keys = Object.keys(data[0]);
    console.log('Waterfall data keys:', keys);
    
    const nameKey = keys.find(k => /^(name|category|type|campaign_type|segment|channel)$/i.test(k)) || keys[0];
    const valueKey = keys.find(k => /^(value|total_roi|roi|revenue|amount|contribution)$/i.test(k)) || keys[1];
    
    console.log('Waterfall detected:', { nameKey, valueKey });

    // Transform to waterfall format - show cumulative contribution
    let runningTotal = 0;
    const result = [];
    
    // Sort by absolute value descending for better visualization
    const sortedData = [...data].sort((a, b) => Math.abs(b[valueKey]) - Math.abs(a[valueKey]));

    sortedData.forEach((d, i) => {
      // Use absolute value for display - waterfall shows contributions
      const rawValue = parseFloat(d[valueKey]) || 0;
      const value = Math.abs(rawValue);
      const name = d[nameKey] || `Item ${i + 1}`;
      const isPositive = rawValue >= 0;

      const start = runningTotal;
      runningTotal += value;

      result.push({
        name,
        value,
        type: isPositive ? 'positive' : 'negative',
        start,
        end: runningTotal,
        invisible: start,
        visible: value,
        displayValue: value,
        color: isPositive ? COLORS.positive : COLORS.negative,
      });
    });

    // Add total bar
    result.push({
      name: 'Total',
      value: runningTotal,
      type: 'total',
      start: 0,
      end: runningTotal,
      invisible: 0,
      visible: runningTotal,
      displayValue: runningTotal,
      color: COLORS.total,
    });

    return result;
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
      const formattedValue = d.displayValue >= 1000000 
        ? `${(d.displayValue / 1000000).toFixed(2)}M`
        : d.displayValue >= 1000
        ? `${(d.displayValue / 1000).toFixed(1)}K`
        : d.displayValue.toFixed(2);
      return (
        <div className="glass p-3 rounded-lg border border-white/10">
          <p className="text-white font-semibold">{d.name}</p>
          <div className="flex items-center gap-2 mt-2">
            <div 
              className="w-3 h-3 rounded"
              style={{ backgroundColor: d.color }}
            />
            <span 
              className="font-medium"
              style={{ color: d.color }}
            >
              +{formattedValue}
            </span>
          </div>
          <div className="text-dark-400 text-xs mt-1">
            {d.type === 'total' ? 'Final total' : 'Contribution'}
          </div>
        </div>
      );
    }
    return null;
  };

  // Custom bar shape with connector lines
  const CustomBar = (props) => {
    const { x, y, width, height, index, payload } = props;
    const nextData = transformedData[index + 1];
    
    return (
      <g>
        {/* Main bar */}
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          fill={payload.color}
          rx={4}
          ry={4}
          style={{
            filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))',
          }}
        />
        
        {/* Value label */}
        <text
          x={x + width / 2}
          y={y - 8}
          textAnchor="middle"
          fill={payload.color}
          fontSize={11}
          fontWeight="600"
        >
          +{payload.displayValue >= 1000 
            ? `${(payload.displayValue / 1000).toFixed(1)}K` 
            : payload.displayValue.toFixed(0)}
        </text>
        
        {/* Connector line to next bar */}
        {nextData && payload.type !== 'total' && (
          <line
            x1={x + width}
            y1={y}
            x2={x + width + 20}
            y2={y}
            stroke="#475569"
            strokeDasharray="4 2"
            strokeWidth={1}
          />
        )}
      </g>
    );
  };

  // Calculate domain for Y axis
  const allValues = transformedData.flatMap(d => [d.start, d.end]);
  const minY = Math.min(0, ...allValues);
  const maxY = Math.max(...allValues) * 1.15;

  // Format Y-axis values
  const formatYAxis = (value) => {
    if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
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
        <BarChart
          data={transformedData}
          margin={{ top: 40, right: 30, left: 20, bottom: 60 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
          
          <XAxis 
            dataKey="name" 
            tick={{ fill: '#94a3b8', fontSize: 11 }}
            axisLine={{ stroke: '#475569' }}
            tickLine={{ stroke: '#475569' }}
            angle={-45}
            textAnchor="end"
            height={60}
          />
          
          <YAxis 
            tick={{ fill: '#94a3b8', fontSize: 11 }}
            axisLine={{ stroke: '#475569' }}
            tickLine={{ stroke: '#475569' }}
            domain={[minY, maxY]}
            tickFormatter={formatYAxis}
          />
          
          <ReferenceLine y={0} stroke="#475569" />
          
          <Tooltip content={<CustomTooltip />} />
          
          {/* Invisible bar for stacking */}
          <Bar 
            dataKey="invisible" 
            stackId="stack" 
            fill="transparent"
          />
          
          {/* Visible bar */}
          <Bar 
            dataKey="visible" 
            stackId="stack"
            shape={<CustomBar />}
            animationDuration={1000}
          >
            {transformedData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      
      {/* Legend */}
      <div className="flex justify-center gap-6 mt-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded" style={{ backgroundColor: COLORS.positive }} />
          <span className="text-dark-400">Contribution</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded" style={{ backgroundColor: COLORS.total }} />
          <span className="text-dark-400">Total</span>
        </div>
      </div>
    </div>
  );
}
