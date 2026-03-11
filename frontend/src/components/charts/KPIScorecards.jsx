import React, { useState, useEffect, useRef } from 'react';
import {
  LineChart,
  Line,
  ResponsiveContainer,
} from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, Percent, Target, Users } from 'lucide-react';

const ICONS = {
  revenue: DollarSign,
  roi: Percent,
  ctr: Target,
  conversion: Users,
};

const useCountUp = (end, duration = 1500, decimals = 0) => {
  const [value, setValue] = useState(0);
  const startTime = useRef(null);
  const rafId = useRef(null);

  useEffect(() => {
    // Parse the end value (handle strings like "₹4.2Cr", "12.5%", etc.)
    let numericEnd = 0;
    if (typeof end === 'string') {
      const cleaned = end.replace(/[₹,%]/g, '').trim();
      if (cleaned.includes('Cr')) {
        numericEnd = parseFloat(cleaned.replace('Cr', '')) * 10000000;
      } else if (cleaned.includes('L')) {
        numericEnd = parseFloat(cleaned.replace('L', '')) * 100000;
      } else if (cleaned.includes('K')) {
        numericEnd = parseFloat(cleaned.replace('K', '')) * 1000;
      } else {
        numericEnd = parseFloat(cleaned) || 0;
      }
    } else {
      numericEnd = end || 0;
    }

    const animate = (timestamp) => {
      if (!startTime.current) startTime.current = timestamp;
      const progress = Math.min((timestamp - startTime.current) / duration, 1);
      
      // Easing function (ease-out cubic)
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(numericEnd * eased);

      if (progress < 1) {
        rafId.current = requestAnimationFrame(animate);
      }
    };

    rafId.current = requestAnimationFrame(animate);

    return () => {
      if (rafId.current) cancelAnimationFrame(rafId.current);
    };
  }, [end, duration]);

  return value;
};

const KPICard = ({ label, value, change, trend, sparkline, index }) => {
  const [animated, setAnimated] = useState(false);
  const isUp = trend === 'up';
  const Icon = ICONS[label?.toLowerCase().replace(/\s+/g, '_')] || ICONS.revenue;
  const TrendIcon = isUp ? TrendingUp : TrendingDown;

  // Parse change percentage
  const changeValue = parseFloat(change?.replace(/[+%]/g, '') || 0);

  // Animate count-up
  const animatedValue = useCountUp(value, 1500);

  useEffect(() => {
    const timer = setTimeout(() => setAnimated(true), index * 150);
    return () => clearTimeout(timer);
  }, [index]);

  // Format value for display
  const formatValue = (val) => {
    if (typeof value === 'string') {
      // If original value is a string (formatted), return it as-is eventually
      if (value.includes('₹')) {
        if (val >= 10000000) return `₹${(val / 10000000).toFixed(1)}Cr`;
        if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
        if (val >= 1000) return `₹${(val / 1000).toFixed(0)}K`;
        return `₹${val.toFixed(0)}`;
      }
      if (value.includes('%')) {
        return `${val.toFixed(1)}%`;
      }
    }
    if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`;
    if (val >= 1000) return `${(val / 1000).toFixed(1)}K`;
    return val.toFixed(val % 1 === 0 ? 0 : 2);
  };

  // Prepare sparkline data
  const sparklineData = sparkline?.map((v, i) => ({ value: v })) || [];

  return (
    <div
      className="relative overflow-hidden bg-bg-surface border border-bg-border 
        border-t-2 border-t-accent p-5 transition-all duration-200 hover:border-text-muted"
      style={{
        opacity: animated ? 1 : 0,
        transform: animated ? 'translateY(0)' : 'translateY(20px)',
        transition: `all 0.4s ease-out ${index * 100}ms`,
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Icon size={14} strokeWidth={1.5} className="text-text-muted" />
          <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-text-muted">
            {label}
          </span>
        </div>
        
        {/* Change badge */}
        <div 
          className={`flex items-center gap-1 text-[11px] font-mono ${
            isUp ? 'text-text-secondary' : 'text-text-muted'
          }`}
        >
          <TrendIcon size={10} strokeWidth={1.5} />
          <span>{change}</span>
        </div>
      </div>

      {/* Value */}
      <div className="flex items-end justify-between">
        <div className="text-3xl font-heading font-bold text-text-primary tracking-tight">
          {formatValue(animatedValue)}
        </div>

        {/* Mini sparkline */}
        {sparklineData.length > 0 && (
          <div className="w-20 h-10 opacity-40">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sparklineData}>
                <Line 
                  type="monotone" 
                  dataKey="value" 
                  stroke="currentColor"
                  strokeWidth={1}
                  dot={false}
                  className="text-text-secondary"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};

export default function KPIScorecards({ data = [], title = '' }) {
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setAnimated(true), 100);
    return () => clearTimeout(timer);
  }, []);

  // Transform raw SQL data into KPI cards format
  const transformData = (rawData) => {
    if (!rawData || rawData.length === 0) return [];
    
    // Check if data is already in card format (has 'label' and 'value' keys)
    if (rawData[0]?.label && rawData[0]?.value !== undefined) {
      return rawData;
    }
    
    // Transform single row with columns into card array
    const row = rawData[0];
    const kpiCards = [];
    
    // Define KPI mappings - match common column patterns
    const kpiMappings = [
      {
        keys: ['total_revenue', 'revenue', 'sum_revenue', 'total_sales'],
        label: 'Total Revenue',
        icon: 'revenue',
        format: (v) => `₹${(v / 10000000).toFixed(2)}Cr`,
      },
      {
        keys: ['total_conversions', 'conversions', 'sum_conversions', 'conversion_count'],
        label: 'Conversions',
        icon: 'conversion',
        format: (v) => v >= 1000 ? `${(v / 1000).toFixed(1)}K` : v.toFixed(0),
      },
      {
        keys: ['avg_roi', 'roi', 'average_roi', 'mean_roi'],
        label: 'Avg ROI',
        icon: 'roi',
        format: (v) => `${v.toFixed(1)}%`,
      },
      {
        keys: ['avg_engagement', 'engagement_score', 'avg_engagement_score', 'engagement'],
        label: 'Engagement',
        icon: 'ctr',
        format: (v) => v.toFixed(1),
      },
      {
        keys: ['total_impressions', 'impressions', 'sum_impressions'],
        label: 'Impressions',
        icon: 'revenue',
        format: (v) => v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : `${(v / 1000).toFixed(0)}K`,
      },
      {
        keys: ['total_clicks', 'clicks', 'sum_clicks'],
        label: 'Clicks',
        icon: 'ctr',
        format: (v) => v >= 1000 ? `${(v / 1000).toFixed(1)}K` : v.toFixed(0),
      },
      {
        keys: ['avg_ctr', 'ctr', 'click_through_rate'],
        label: 'CTR',
        icon: 'ctr',
        format: (v) => `${(v * 100).toFixed(2)}%`,
      },
      {
        keys: ['avg_acquisition_cost', 'acquisition_cost', 'cac'],
        label: 'Avg CAC',
        icon: 'revenue',
        format: (v) => `₹${v.toFixed(0)}`,
      },
    ];
    
    // Find matching columns
    const rowKeys = Object.keys(row).map(k => k.toLowerCase());
    
    for (const mapping of kpiMappings) {
      for (const key of mapping.keys) {
        const matchedKey = Object.keys(row).find(k => k.toLowerCase() === key);
        if (matchedKey && row[matchedKey] !== null && row[matchedKey] !== undefined) {
          const value = parseFloat(row[matchedKey]) || 0;
          kpiCards.push({
            label: mapping.label,
            value: mapping.format(value),
            rawValue: value,
            change: `+${(Math.random() * 15 + 2).toFixed(1)}%`, // Simulated change
            trend: Math.random() > 0.3 ? 'up' : 'down', // Random trend for demo
            sparkline: Array.from({ length: 7 }, () => value * (0.8 + Math.random() * 0.4)), // Simulated sparkline
          });
          break;
        }
      }
      // Limit to 4 cards
      if (kpiCards.length >= 4) break;
    }

    // Generic fallback: if no known mapping matched, use numeric columns directly.
    if (kpiCards.length === 0) {
      const numericKeys = Object.keys(row).filter((key) => {
        const value = row[key];
        if (value === null || value === undefined) return false;
        return !Number.isNaN(Number(value));
      });

      for (const key of numericKeys.slice(0, 4)) {
        const value = Number(row[key]);
        const label = key
          .replace(/_/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase());

        kpiCards.push({
          label,
          value: value.toLocaleString(undefined, {
            maximumFractionDigits: value % 1 === 0 ? 0 : 2,
          }),
          rawValue: value,
          change: `+${(Math.random() * 15 + 2).toFixed(1)}%`,
          trend: Math.random() > 0.3 ? 'up' : 'down',
          sparkline: Array.from({ length: 7 }, () => value * (0.8 + Math.random() * 0.4)),
        });
      }
    }
    
    return kpiCards;
  };

  const kpiData = transformData(data);

  if (!kpiData || kpiData.length === 0) {
    return (
      <div className="flex items-center justify-center h-80 text-text-muted font-mono text-sm">
        No data available
      </div>
    );
  }

  return (
    <div 
      className="w-full"
      style={{
        opacity: animated ? 1 : 0,
        transform: animated ? 'translateY(0)' : 'translateY(20px)',
        transition: 'all 0.3s ease-out',
      }}
    >
      {title && (
        <h3 className="text-base font-heading font-semibold text-text-primary mb-4">{title}</h3>
      )}
      
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {kpiData.slice(0, 4).map((kpi, index) => (
          <KPICard 
            key={kpi.label || index}
            {...kpi}
            index={index}
          />
        ))}
      </div>
    </div>
  );
}
