import React, { useEffect, useState } from 'react';

const COLORS = {
  gradient: ['#ff2d78', '#ff5c9a', '#ffb347', '#ffd700'],
};

export default function FunnelChart({ data = [], title = '' }) {
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setAnimated(true), 100);
    return () => clearTimeout(timer);
  }, []);

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-80 text-dark-400">
        No data available
      </div>
    );
  }

  // Calculate dimensions
  const width = 500;
  const height = 320;
  const padding = 40;
  const stageHeight = (height - padding * 2) / data.length;
  const maxWidth = width - padding * 2 - 100; // Leave space for labels
  const minWidth = maxWidth * 0.3;

  // Find max value for scaling
  const maxValue = Math.max(...data.map(d => d.value));

  // Calculate trapezoid widths for each stage
  const stages = data.map((d, i) => {
    const ratio = d.value / maxValue;
    const topWidth = i === 0 ? maxWidth : maxWidth * (data[i-1]?.value / maxValue || 1) * 0.85;
    const bottomWidth = Math.max(maxWidth * ratio * 0.85, minWidth);
    return {
      ...d,
      topWidth,
      bottomWidth,
      ratio,
    };
  });

  // Calculate conversion rate
  const firstValue = data[0]?.value || 1;
  const lastValue = data[data.length - 1]?.value || 0;
  const overallCVR = ((lastValue / firstValue) * 100).toFixed(2);

  // Format numbers
  const formatNumber = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toLocaleString();
  };

  return (
    <div className="w-full animate-fade-slide-up">
      {title && (
        <h3 className="text-lg font-semibold text-white mb-4 font-display">{title}</h3>
      )}
      <div className="relative">
        <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
          <defs>
            <linearGradient id="funnelGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              {COLORS.gradient.map((color, i) => (
                <stop
                  key={i}
                  offset={`${(i / (COLORS.gradient.length - 1)) * 100}%`}
                  stopColor={color}
                />
              ))}
            </linearGradient>
          </defs>
          
          {stages.map((stage, i) => {
            const y = padding + i * stageHeight;
            const centerX = width / 2 - 50;
            
            // Calculate trapezoid points
            const topLeft = centerX - stage.topWidth / 2;
            const topRight = centerX + stage.topWidth / 2;
            const bottomLeft = centerX - stage.bottomWidth / 2;
            const bottomRight = centerX + stage.bottomWidth / 2;
            
            const points = `
              ${topLeft},${y}
              ${topRight},${y}
              ${bottomRight},${y + stageHeight - 4}
              ${bottomLeft},${y + stageHeight - 4}
            `;

            // Calculate drop-off from previous stage
            const dropOff = i > 0 
              ? (((data[i-1].value - stage.value) / data[i-1].value) * 100).toFixed(1)
              : null;

            return (
              <g
                key={i}
                style={{
                  opacity: animated ? 1 : 0,
                  transform: animated ? 'translateY(0)' : 'translateY(-20px)',
                  transition: `all 0.5s ease-out ${i * 150}ms`,
                }}
              >
                {/* Trapezoid */}
                <polygon
                  points={points}
                  fill={COLORS.gradient[i % COLORS.gradient.length]}
                  className="hover:brightness-110 transition-all cursor-pointer"
                  style={{
                    filter: 'drop-shadow(0 4px 6px rgba(0, 0, 0, 0.3))',
                  }}
                />
                
                {/* Stage label */}
                <text
                  x={centerX}
                  y={y + stageHeight / 2 + 5}
                  textAnchor="middle"
                  className="fill-white font-semibold text-sm"
                  style={{ textShadow: '0 1px 2px rgba(0,0,0,0.5)' }}
                >
                  {stage.stage}
                </text>
                
                {/* Value label */}
                <text
                  x={centerX}
                  y={y + stageHeight / 2 + 22}
                  textAnchor="middle"
                  className="fill-white/80 text-xs"
                >
                  {formatNumber(stage.value)}
                </text>
                
                {/* Drop-off indicator */}
                {dropOff && (
                  <g>
                    <line
                      x1={topRight + 10}
                      y1={y - stageHeight / 2 + 10}
                      x2={topRight + 10}
                      y2={y + 10}
                      stroke="#ef4444"
                      strokeWidth="2"
                      strokeDasharray="4 2"
                    />
                    <text
                      x={topRight + 30}
                      y={y - stageHeight / 4 + 15}
                      className="fill-red-400 text-xs font-medium"
                    >
                      -{dropOff}%
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
        
        {/* Overall conversion rate */}
        <div className="mt-4 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg glass">
            <span className="text-dark-400 text-sm">Overall Conversion Rate:</span>
            <span className="text-nykaa-gold font-bold text-lg">{overallCVR}%</span>
          </div>
        </div>
      </div>
      
      {/* Tooltip */}
      <div className="mt-4 text-center text-dark-400 text-xs">
        {data.length} stages from {data[0]?.stage} to {data[data.length - 1]?.stage}
      </div>
    </div>
  );
}
