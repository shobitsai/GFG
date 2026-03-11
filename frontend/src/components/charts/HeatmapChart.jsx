import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';

const COLORS = {
  low: '#1a1a1a',
  mid: '#666666',
  high: '#ffffff',
};

export default function HeatmapChart({ data = [], title = '' }) {
  const svgRef = useRef(null);
  const tooltipRef = useRef(null);
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    if (!data || data.length === 0 || !svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    // Auto-detect keys (handle x/x_category, y/y_category variations)
    const keys = Object.keys(data[0]);
    console.log('Heatmap data keys:', keys, 'Sample row:', data[0]);
    
    // Find x, y, value keys flexibly
    const xKey = keys.find(k => /^(x|x_category|campaign_type|category_x)$/i.test(k)) || keys[0];
    const yKey = keys.find(k => /^(y|y_category|target_audience|category_y)$/i.test(k)) || keys[1];
    const valueKey = keys.find(k => /^(value|avg_roi|roi|revenue|count)$/i.test(k)) || keys[2];

    console.log('Detected keys - x:', xKey, 'y:', yKey, 'value:', valueKey);

    // Transform data to standard format
    const transformedData = data.map(d => ({
      x: String(d[xKey] || ''),
      y: String(d[yKey] || ''),
      value: parseFloat(d[valueKey]) || 0,
    })).filter(d => d.x && d.y);

    console.log('Transformed data sample:', transformedData.slice(0, 3));

    if (transformedData.length === 0) {
      console.error('No valid heatmap data after transformation');
      return;
    }

    // Get unique x and y values
    const xValues = [...new Set(transformedData.map(d => d.x))];
    const yValues = [...new Set(transformedData.map(d => d.y))];
    
    console.log('X values:', xValues, 'Y values:', yValues);

    // Dimensions - use container-relative sizing
    const containerWidth = svgRef.current.parentElement?.clientWidth || 600;
    const margin = { top: 30, right: 30, bottom: 80, left: 100 };
    const width = Math.max(400, containerWidth - margin.left - margin.right);
    const height = Math.max(200, yValues.length * 50);

    // Create container
    const g = svg
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Scales
    const xScale = d3.scaleBand()
      .domain(xValues)
      .range([0, width])
      .padding(0.05);

    const yScale = d3.scaleBand()
      .domain(yValues)
      .range([0, height])
      .padding(0.05);

    const maxValue = d3.max(transformedData, d => d.value) || 1;
    const colorScale = d3.scaleSequential()
      .domain([0, maxValue])
      .interpolator(d3.interpolateRgb(COLORS.low, COLORS.high));

    // Create tooltip
    const tooltip = d3.select(tooltipRef.current);

    // Draw cells
    const cells = g.selectAll('rect')
      .data(transformedData)
      .enter()
      .append('rect')
      .attr('x', d => xScale(d.x))
      .attr('y', d => yScale(d.y))
      .attr('width', xScale.bandwidth())
      .attr('height', yScale.bandwidth())
      .attr('fill', COLORS.low)
      .attr('rx', 1)
      .attr('ry', 1)
      .style('cursor', 'pointer')
      .style('opacity', 0);

    // Animate cells appearing row by row
    cells.transition()
      .duration(300)
      .delay((d, i) => {
        const rowIndex = yValues.indexOf(d.y);
        const colIndex = xValues.indexOf(d.x);
        return rowIndex * 100 + colIndex * 30;
      })
      .style('opacity', 1)
      .attr('fill', d => colorScale(d.value));

    // Add value text inside cells
    const texts = g.selectAll('text.cell-value')
      .data(transformedData)
      .enter()
      .append('text')
      .attr('class', 'cell-value')
      .attr('x', d => xScale(d.x) + xScale.bandwidth() / 2)
      .attr('y', d => yScale(d.y) + yScale.bandwidth() / 2)
      .attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'middle')
      .attr('fill', d => d.value > (maxValue * 0.5) ? '#0c0c0c' : '#f5f5f5')
      .attr('font-size', '11px')
      .attr('font-weight', '600')
      .attr('font-family', 'DM Mono, monospace')
      .style('opacity', 0)
      .text(d => {
        if (d.value >= 1000000) return `${(d.value / 1000000).toFixed(1)}M`;
        if (d.value >= 1000) return `${(d.value / 1000).toFixed(0)}K`;
        return d.value.toFixed(1);
      });

    texts.transition()
      .duration(300)
      .delay((d, i) => {
        const rowIndex = yValues.indexOf(d.y);
        const colIndex = xValues.indexOf(d.x);
        return rowIndex * 100 + colIndex * 30 + 200;
      })
      .style('opacity', 1);

    // Hover effects
    cells
      .on('mouseover', function(event, d) {
        // Highlight row
        g.selectAll('rect')
          .style('opacity', cell => cell.y === d.y || cell.x === d.x ? 1 : 0.3);
        
        // Highlight current cell
        d3.select(this)
          .attr('stroke', '#ffffff')
          .attr('stroke-width', 2);

        // Show tooltip
        tooltip
          .style('opacity', 1)
          .style('left', `${event.pageX + 10}px`)
          .style('top', `${event.pageY - 10}px`)
          .html(`
            <div class="font-semibold" style="color:#f5f5f5">${d.x} × ${d.y}</div>
            <div class="font-bold mt-1" style="color:#ffffff">${d.value.toFixed(2)}</div>
          `);
      })
      .on('mouseout', function() {
        cells.style('opacity', 1);
        d3.select(this)
          .attr('stroke', 'none');
        tooltip.style('opacity', 0);
      });

    // X axis
    g.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(d3.axisBottom(xScale))
      .selectAll('text')
      .attr('fill', '#a0a0a0')
      .attr('font-size', '11px')
      .attr('font-family', 'DM Mono, monospace')
      .attr('transform', 'rotate(-45)')
      .style('text-anchor', 'end');

    g.selectAll('.domain, .tick line').attr('stroke', '#2a2a2a');

    // Y axis
    g.append('g')
      .call(d3.axisLeft(yScale))
      .selectAll('text')
      .attr('fill', '#a0a0a0')
      .attr('font-size', '11px')
      .attr('font-family', 'DM Mono, monospace');

    g.selectAll('.domain, .tick line').attr('stroke', '#2a2a2a');

    setAnimated(true);
  }, [data]);

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-80" style={{color:'#707070'}}>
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
        transition: 'all 0.5s ease-out',
      }}
    >
      {title && (
        <h3 className="text-lg font-semibold mb-4" style={{color:'#f5f5f5', fontFamily:'Playfair Display, serif'}}>{title}</h3>
      )}
      
      <div className="overflow-x-auto">
        <svg ref={svgRef} style={{ minWidth: '400px' }} />
      </div>
      
      {/* Tooltip */}
      <div
        ref={tooltipRef}
        className="fixed p-3 pointer-events-none z-50"
        style={{ opacity: 0, transition: 'opacity 0.2s', background:'#1e1e1e', border:'1px solid #2a2a2a', borderRadius:'2px' }}
      />
      
      {/* Legend */}
      <div className="flex items-center justify-center gap-3 mt-4">
        <span style={{color:'#707070', fontSize:'11px', fontFamily:'DM Mono, monospace', textTransform:'uppercase', letterSpacing:'0.05em'}}>Low</span>
        <div 
          style={{
            width:'120px', height:'8px',
            background: `linear-gradient(to right, ${COLORS.low}, ${COLORS.mid}, ${COLORS.high})`,
            border: '1px solid #2a2a2a',
          }}
        />
        <span style={{color:'#707070', fontSize:'11px', fontFamily:'DM Mono, monospace', textTransform:'uppercase', letterSpacing:'0.05em'}}>High</span>
      </div>
    </div>
  );
}
