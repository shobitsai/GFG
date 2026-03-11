import React, { useState, useEffect, useCallback } from 'react';
import { Treemap, ResponsiveContainer, Tooltip } from 'recharts';

const COLORS = [
  '#ff2d78', '#ffd700', '#00ff88', '#00d4ff', '#a855f7',
  '#ff6b35', '#f97316', '#ec4899', '#14b8a6', '#6366f1',
];

// Custom content for treemap cells
const CustomizedContent = ({ root, depth, x, y, width, height, index, name, value, roi, color, onClick }) => {
  if (width < 30 || height < 30) return null;

  const fontSize = Math.min(width / 8, height / 4, 14);
  const showValue = width > 60 && height > 40;

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill={color}
        stroke="#0a0a0f"
        strokeWidth={2}
        rx={4}
        ry={4}
        style={{
          cursor: depth < 2 ? 'pointer' : 'default',
          opacity: 0.9,
          transition: 'all 0.2s',
        }}
        onClick={() => depth < 2 && onClick && onClick(name)}
        onMouseEnter={(e) => {
          e.target.style.opacity = 1;
          e.target.style.filter = 'brightness(1.1)';
        }}
        onMouseLeave={(e) => {
          e.target.style.opacity = 0.9;
          e.target.style.filter = 'none';
        }}
      />
      {width > 40 && height > 25 && (
        <text
          x={x + width / 2}
          y={y + height / 2 - (showValue ? 8 : 0)}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="white"
          fontSize={fontSize}
          fontWeight="600"
          style={{ textShadow: '0 1px 2px rgba(0,0,0,0.5)', pointerEvents: 'none' }}
        >
          {name?.length > width / 8 ? `${name.slice(0, Math.floor(width / 8))}...` : name}
        </text>
      )}
      {showValue && (
        <text
          x={x + width / 2}
          y={y + height / 2 + 12}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="rgba(255,255,255,0.8)"
          fontSize={fontSize - 2}
          style={{ pointerEvents: 'none' }}
        >
          ₹{value >= 1000000 ? `${(value / 1000000).toFixed(1)}M` : value >= 1000 ? `${(value / 1000).toFixed(0)}K` : value}
        </text>
      )}
    </g>
  );
};

export default function TreemapChartComponent({ data = [], title = '' }) {
  const [animated, setAnimated] = useState(false);
  const [selectedPath, setSelectedPath] = useState([]);
  const [displayData, setDisplayData] = useState(null);
  const [treeData, setTreeData] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setAnimated(true), 100);
    return () => clearTimeout(timer);
  }, []);

  // Transform flat data to hierarchical structure
  useEffect(() => {
    if (!data || data.length === 0) return;

    console.log('Treemap raw data:', data);

    // Check if data is already hierarchical
    if (data.children) {
      setTreeData(data);
      return;
    }

    // If data is an array, transform it
    if (Array.isArray(data)) {
      // Auto-detect keys
      const keys = Object.keys(data[0] || {});
      const nameKey = keys.find(k => /^(name|category|channel|type)$/i.test(k)) || keys[0];
      const parentKey = keys.find(k => /^(parent|group|channel_used)$/i.test(k)) || keys[1];
      const valueKey = keys.find(k => /^(value|revenue|sum|total)$/i.test(k)) || keys[2];

      console.log('Detected keys:', { nameKey, parentKey, valueKey });

      // Separate root nodes and children
      const roots = data.filter(d => !d[parentKey] || d[parentKey] === null || d[parentKey] === 'null');
      const children = data.filter(d => d[parentKey] && d[parentKey] !== null && d[parentKey] !== 'null');

      console.log('Roots:', roots, 'Children:', children);

      // If we only have flat data without parents, just create simple treemap
      if (children.length === 0) {
        // Sort by value and limit to top 10 for cleaner visualization
        const sortedData = [...data]
          .map(d => ({
            name: String(d[nameKey] || 'Unknown'),
            value: parseFloat(d[valueKey]) || 0,
          }))
          .sort((a, b) => b.value - a.value)
          .slice(0, 10);

        const tree = {
          name: 'Total',
          children: sortedData.map((d, i) => ({
            ...d,
            color: COLORS[i % COLORS.length],
          })),
        };
        setTreeData(tree);
        return;
      }

      // Build hierarchical structure - limit to top 8 root categories
      const sortedRoots = [...roots]
        .map(d => ({ ...d, value: parseFloat(d[valueKey]) || 0 }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 8);

      const tree = {
        name: 'Total',
        children: sortedRoots.map((root, rootIndex) => {
          const rootName = String(root[nameKey]);
          const rootChildren = children
            .filter(c => String(c[parentKey]) === rootName)
            .map((child, childIndex) => ({
              name: String(child[nameKey]),
              value: parseFloat(child[valueKey]) || 0,
              color: COLORS[(rootIndex * 5 + childIndex) % COLORS.length],
            }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 5); // Limit children per parent

          return {
            name: rootName,
            value: parseFloat(root[valueKey]) || 0,
            children: rootChildren.length > 0 ? rootChildren : undefined,
            color: COLORS[rootIndex % COLORS.length],
          };
        }),
      };

      console.log('Built tree:', tree);
      setTreeData(tree);
    }
  }, [data]);

  useEffect(() => {
    if (!treeData || !treeData.children) return;
    
    // Navigate to selected node
    let current = treeData;
    for (const name of selectedPath) {
      const child = current.children?.find(c => c.name === name);
      if (child && child.children) {
        current = child;
      } else {
        break;
      }
    }
    
    // Add colors based on ROI if available
    const addColors = (node, baseIndex = 0) => {
      if (node.children) {
        return {
          ...node,
          children: node.children.map((child, i) => ({
            ...addColors(child, baseIndex + i),
            color: child.color || COLORS[(baseIndex + i) % COLORS.length],
          })),
        };
      }
      return { ...node, color: node.color || COLORS[baseIndex % COLORS.length] };
    };

    setDisplayData(addColors(current));
  }, [treeData, selectedPath]);

  const handleClick = useCallback((name) => {
    // Find if this name exists in current level's children
    if (!treeData) return;
    let current = treeData;
    for (const pathName of selectedPath) {
      const child = current.children?.find(c => c.name === pathName);
      if (child) current = child;
    }
    
    const clickedChild = current.children?.find(c => c.name === name);
    if (clickedChild?.children) {
      setSelectedPath(prev => [...prev, name]);
    }
  }, [treeData, selectedPath]);

  const handleBreadcrumbClick = (index) => {
    setSelectedPath(prev => prev.slice(0, index));
  };

  if (!displayData || !displayData.children || displayData.children.length === 0) {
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
              <span className="text-dark-400">Revenue:</span>
              <span className="text-nykaa-gold">₹{d.value?.toLocaleString()}</span>
            </div>
            {d.roi && (
              <div className="flex justify-between gap-4">
                <span className="text-dark-400">ROI:</span>
                <span className="text-nykaa-pink">{d.roi}x</span>
              </div>
            )}
          </div>
          {d.children && (
            <div className="text-xs text-dark-400 mt-2 pt-2 border-t border-white/10">
              Click to drill down
            </div>
          )}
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
      
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 mb-4 text-sm">
        <button
          onClick={() => setSelectedPath([])}
          className={`hover:text-nykaa-pink transition-colors ${
            selectedPath.length === 0 ? 'text-nykaa-pink font-semibold' : 'text-dark-400'
          }`}
        >
          All Channels
        </button>
        {selectedPath.map((name, i) => (
          <React.Fragment key={name}>
            <span className="text-dark-600">/</span>
            <button
              onClick={() => handleBreadcrumbClick(i + 1)}
              className={`hover:text-nykaa-pink transition-colors ${
                i === selectedPath.length - 1 ? 'text-nykaa-pink font-semibold' : 'text-dark-400'
              }`}
            >
              {name}
            </button>
          </React.Fragment>
        ))}
      </div>

      {displayData && (
        <ResponsiveContainer width="100%" height={280}>
          <Treemap
            data={displayData.children || []}
            dataKey="value"
            aspectRatio={4 / 3}
            stroke="#0a0a0f"
            content={<CustomizedContent onClick={handleClick} />}
            animationDuration={500}
          >
            <Tooltip content={<CustomTooltip />} />
          </Treemap>
        </ResponsiveContainer>
      )}

      {selectedPath.length > 0 && (
        <button
          onClick={() => setSelectedPath([])}
          className="mt-4 px-4 py-2 text-sm bg-dark-800 hover:bg-dark-700 
            rounded-lg text-dark-300 hover:text-white transition-colors"
        >
          ← Back to Overview
        </button>
      )}
    </div>
  );
}
