import React, { useState, useEffect } from 'react';
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

export default function DualAxisChart({ data = [], title = '' }) {
  const [animated, setAnimated] = useState(false);
  const [chartData, setChartData] = useState([]);
  const [keys, setKeys] = useState({ x: 'month', bar: 'revenue', line: 'acquisition_cost' });

  useEffect(() => {
    const timer = setTimeout(() => setAnimated(true), 100);
    return () => clearTimeout(timer);
  }, []);

  // Transform and detect keys
  useEffect(() => {
    if (!data || data.length === 0) return;

    const dataKeys = Object.keys(data[0]);
    console.log('DualAxis data keys:', dataKeys);

    // Auto-detect x-axis key (date/month/period)
    const xKey = dataKeys.find(k => /^(month|date|period|year|quarter|week)$/i.test(k)) || dataKeys[0];
    
    // Auto-detect bar key (revenue/sales)
    const barKey = dataKeys.find(k => /revenue|sales|total_revenue|sum_revenue/i.test(k)) || dataKeys[1];
    
    // Auto-detect line key (cost/acquisition)
    const lineKey = dataKeys.find(k => /cost|acquisition|avg_acquisition|expense/i.test(k)) || dataKeys[2];

    console.log('DualAxis detected keys:', { xKey, barKey, lineKey });

    // Transform data to standard format
    const transformed = data.map(d => ({
      label: d[xKey],
      revenue: parseFloat(d[barKey]) || 0,
      acquisition_cost: parseFloat(d[lineKey]) || 0,
    }));

    setKeys({ x: xKey, bar: barKey, line: lineKey });
    setChartData(transformed);
  }, [data]);

  if (!chartData || chartData.length === 0) {
    return (
      <div className="flex items-center justify-center h-80 text-text-muted font-mono text-sm">
        No data available
      </div>
    );
  }

  // Warning for insufficient data points
  if (chartData.length === 1) {
    const fmtRev = (v) => {
      if (v >= 1000000) return `₹${(v / 1000000).toFixed(1)}M`;
      if (v >= 1000) return `₹${(v / 1000).toFixed(0)}K`;
      return `₹${v}`;
    };
    return (
      <div className="flex flex-col items-center justify-center h-80 text-center">
        <div className="text-text-muted font-mono text-xs uppercase tracking-wider mb-4">
          Insufficient data for trend analysis
        </div>
        <div className="grid grid-cols-2 gap-8">
          <div className="text-center">
            <div className="text-[10px] font-mono uppercase tracking-widest text-text-muted mb-1">
              Revenue
            </div>
            <div className="text-2xl font-heading font-bold text-text-primary">
              {fmtRev(chartData[0].revenue)}
            </div>
          </div>
          <div className="text-center">
            <div className="text-[10px] font-mono uppercase tracking-widest text-text-muted mb-1">
              Acquisition Cost
            </div>
            <div className="text-2xl font-heading font-bold text-text-primary">
              ₹{chartData[0].acquisition_cost.toFixed(2)}
            </div>
          </div>
        </div>
        <p className="text-text-muted text-xs mt-4 max-w-md">
          Trend charts require data grouped by time period (e.g., monthly, weekly). 
          Try asking for "monthly revenue and acquisition cost trend".
        </p>
      </div>
    );
  }

  // Calculate average acquisition cost for reference line
  const avgCost = chartData.reduce((sum, d) => sum + (d.acquisition_cost || 0), 0) / chartData.length;

  // Format numbers
  const formatRevenue = (value) => {
    if (value >= 1000000) return `₹${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(0)}K`;
    return `₹${value}`;
  };

  const formatCost = (value) => {
    return `₹${value.toFixed(0)}`;
  };

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const revenue = payload.find(p => p.dataKey === 'revenue')?.value || 0;
      const cost = payload.find(p => p.dataKey === 'acquisition_cost')?.value || 0;
      
      return (
        <div className="bg-bg-elevated p-3 border border-bg-border">
          <p className="text-text-primary font-mono text-xs uppercase tracking-wider mb-2">{label}</p>
          <div className="space-y-1 text-xs font-mono">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-text-primary" />
              <span className="text-text-muted">Revenue:</span>
              <span className="text-text-primary">
                {formatRevenue(revenue)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-text-secondary" />
              <span className="text-text-muted">Acq Cost:</span>
              <span className="text-text-secondary">
                ₹{cost.toFixed(2)}
              </span>
            </div>
          </div>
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
        transition: 'all 0.4s ease-out',
      }}
    >
      {title && (
        <h3 className="text-base font-heading font-semibold text-text-primary mb-4">{title}</h3>
      )}
      
      <ResponsiveContainer width="100%" height={320}>
        <ComposedChart
          data={chartData}
          margin={{ top: 20, right: 60, left: 20, bottom: 60 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
          
          <XAxis 
            dataKey="label" 
            tick={{ fill: '#a0a0a0', fontSize: 10, fontFamily: 'DM Mono, monospace' }}
            axisLine={{ stroke: '#2a2a2a' }}
            tickLine={{ stroke: '#2a2a2a' }}
            angle={-45}
            textAnchor="end"
            height={60}
          />
          
          {/* Left Y-axis - Revenue */}
          <YAxis 
            yAxisId="left"
            tick={{ fill: '#a0a0a0', fontSize: 10, fontFamily: 'DM Mono, monospace' }}
            axisLine={{ stroke: '#2a2a2a' }}
            tickLine={{ stroke: '#2a2a2a' }}
            tickFormatter={formatRevenue}
            label={{ 
              value: 'Revenue', 
              angle: -90, 
              position: 'insideLeft',
              fill: '#f5f5f5',
              fontSize: 10,
              fontFamily: 'DM Mono, monospace',
            }}
          />
          
          {/* Right Y-axis - Acquisition Cost */}
          <YAxis 
            yAxisId="right"
            orientation="right"
            tick={{ fill: '#a0a0a0', fontSize: 10, fontFamily: 'DM Mono, monospace' }}
            axisLine={{ stroke: '#2a2a2a' }}
            tickLine={{ stroke: '#2a2a2a' }}
            tickFormatter={formatCost}
            label={{ 
              value: 'Acquisition Cost', 
              angle: 90, 
              position: 'insideRight',
              fill: '#a0a0a0',
              fontSize: 10,
              fontFamily: 'DM Mono, monospace',
            }}
          />

          {/* Average acquisition cost reference line */}
          <ReferenceLine 
            yAxisId="right"
            y={avgCost} 
            stroke="#707070" 
            strokeDasharray="4 4"
            label={{ 
              value: `Avg: ₹${avgCost.toFixed(0)}`, 
              position: 'right',
              fill: '#707070',
              fontSize: 9,
              fontFamily: 'DM Mono, monospace',
            }}
          />

          <Tooltip content={<CustomTooltip />} />
          
          <Legend 
            wrapperStyle={{ paddingTop: 20 }}
            formatter={(value) => (
              <span className="text-text-muted text-xs font-mono">
                {value === 'revenue' ? 'Revenue' : 'Acquisition Cost'}
              </span>
            )}
          />
          
          {/* Revenue - Bar */}
          <Bar 
            yAxisId="left"
            dataKey="revenue" 
            fill="#f5f5f5"
            animationDuration={800}
            animationBegin={0}
          />
          
          {/* Acquisition Cost - Line */}
          <Line 
            yAxisId="right"
            type="monotone" 
            dataKey="acquisition_cost" 
            stroke="#a0a0a0"
            strokeWidth={2}
            dot={{ fill: '#a0a0a0', strokeWidth: 0, r: 3 }}
            activeDot={{ r: 5, fill: '#ffffff', stroke: '#a0a0a0', strokeWidth: 1 }}
            animationDuration={1200}
            animationBegin={400}
          />
        </ComposedChart>
      </ResponsiveContainer>
      
      {/* Summary */}
      <div className="flex justify-center gap-8 mt-4">
        <div className="text-center">
          <div className="text-[10px] font-mono uppercase tracking-widest text-text-muted">
            Avg Acquisition Cost
          </div>
          <div className="text-text-secondary font-mono text-sm">₹{avgCost.toFixed(2)}</div>
        </div>
        <div className="text-center">
          <div className="text-[10px] font-mono uppercase tracking-widest text-text-muted">
            Total Revenue
          </div>
          <div className="text-text-primary font-mono text-sm">
            {formatRevenue(chartData.reduce((sum, d) => sum + (d.revenue || 0), 0))}
          </div>
        </div>
      </div>
    </div>
  );
}

// Helper function defined at module level for the single-data-point case
function formatRevenue(value) {
  if (value >= 1000000) return `₹${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000) return `₹${(value / 1000).toFixed(0)}K`;
  return `₹${value}`;
}
