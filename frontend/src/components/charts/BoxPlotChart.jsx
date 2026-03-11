import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';

const COLORS = [
  '#93c5fd', '#7db8f9', '#60a5fa', '#4e97ef', '#3b82f6',
];

// Calculate box plot statistics from raw data
function calculateBoxPlotStats(rawData) {
  // If data already has the required structure, return it
  if (rawData.length > 0 && rawData[0].q1 !== undefined && rawData[0].q3 !== undefined) {
    return rawData;
  }

  // Find the category and value keys
  const keys = Object.keys(rawData[0] || {});
  const categoryKey = keys.find(k => 
    ['category', 'campaign_type', 'channel', 'type', 'name', 'group'].includes(k.toLowerCase())
  ) || keys[0];
  const valueKey = keys.find(k => 
    ['roi', 'value', 'revenue', 'amount', 'score'].includes(k.toLowerCase())
  ) || keys[1];

  if (!categoryKey || !valueKey) return [];

  // Group data by category
  const grouped = d3.group(rawData, d => d[categoryKey]);
  
  // Calculate statistics for each group
  const stats = Array.from(grouped, ([category, values]) => {
    const nums = values.map(v => parseFloat(v[valueKey])).filter(n => !isNaN(n)).sort(d3.ascending);
    
    if (nums.length === 0) return null;

    const q1 = d3.quantile(nums, 0.25);
    const median = d3.quantile(nums, 0.5);
    const q3 = d3.quantile(nums, 0.75);
    const iqr = q3 - q1;
    const lowerFence = q1 - 1.5 * iqr;
    const upperFence = q3 + 1.5 * iqr;
    
    // Find whisker bounds (actual data points within fences)
    const min = d3.min(nums.filter(n => n >= lowerFence)) || d3.min(nums);
    const max = d3.max(nums.filter(n => n <= upperFence)) || d3.max(nums);
    
    // Find outliers
    const outliers = nums.filter(n => n < lowerFence || n > upperFence);

    return {
      category,
      min,
      q1,
      median,
      q3,
      max,
      outliers,
    };
  }).filter(Boolean);

  return stats;
}

export default function BoxPlotChart({ data = [], title = '' }) {
  const svgRef = useRef(null);
  const tooltipRef = useRef(null);
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    if (!data || data.length === 0 || !svgRef.current) return;

    // Transform raw data to box plot statistics
    const boxData = calculateBoxPlotStats(data);
    
    if (boxData.length === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    // Dimensions
    const margin = { top: 30, right: 40, bottom: 60, left: 60 };
    const width = 500 - margin.left - margin.right;
    const height = 320 - margin.top - margin.bottom;

    const g = svg
      .attr('viewBox', `0 0 ${width + margin.left + margin.right} ${height + margin.top + margin.bottom}`)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Scales
    const xScale = d3.scaleBand()
      .domain(boxData.map(d => d.category))
      .range([0, width])
      .padding(0.4);

    const allValues = boxData.flatMap(d => [d.min, d.max, ...(d.outliers || [])]);
    const yMin = Math.min(...allValues) * 0.9;
    const yMax = Math.max(...allValues) * 1.1;
    
    const yScale = d3.scaleLinear()
      .domain([yMin, yMax])
      .range([height, 0]);

    // Create tooltip
    const tooltip = d3.select(tooltipRef.current);

    // Draw box plots
    const boxWidth = xScale.bandwidth();

    boxData.forEach((d, i) => {
      const color = COLORS[i % COLORS.length];
      const x = xScale(d.category);
      const boxGroup = g.append('g')
        .attr('class', `box-${i}`)
        .style('opacity', 0);

      // Vertical line (whisker)
      boxGroup.append('line')
        .attr('x1', x + boxWidth / 2)
        .attr('x2', x + boxWidth / 2)
        .attr('y1', yScale(d.min))
        .attr('y2', yScale(d.max))
        .attr('stroke', color)
        .attr('stroke-width', 1);

      // Min whisker cap
      boxGroup.append('line')
        .attr('x1', x + boxWidth * 0.25)
        .attr('x2', x + boxWidth * 0.75)
        .attr('y1', yScale(d.min))
        .attr('y2', yScale(d.min))
        .attr('stroke', color)
        .attr('stroke-width', 1);

      // Max whisker cap
      boxGroup.append('line')
        .attr('x1', x + boxWidth * 0.25)
        .attr('x2', x + boxWidth * 0.75)
        .attr('y1', yScale(d.max))
        .attr('y2', yScale(d.max))
        .attr('stroke', color)
        .attr('stroke-width', 1);

      // IQR Box
      boxGroup.append('rect')
        .attr('x', x)
        .attr('y', yScale(d.q3))
        .attr('width', boxWidth)
        .attr('height', Math.max(1, yScale(d.q1) - yScale(d.q3)))
        .attr('fill', color)
        .attr('fill-opacity', 0.35)
        .attr('stroke', color)
        .attr('stroke-width', 1.5)
        .attr('rx', 3)
        .attr('ry', 3)
        .style('cursor', 'pointer')
        .on('mouseover', function(event) {
          d3.select(this).attr('fill-opacity', 0.55);
          tooltip
            .style('opacity', 1)
            .style('left', `${event.pageX + 10}px`)
            .style('top', `${event.pageY - 10}px`)
            .html(`
              <div class="font-mono text-xs uppercase tracking-wider text-text-primary">${d.category}</div>
              <div class="text-xs mt-2 space-y-1 font-mono">
                <div class="flex justify-between gap-4">
                  <span class="text-text-muted">Max:</span>
                  <span class="text-text-primary">${d.max.toFixed(2)}</span>
                </div>
                <div class="flex justify-between gap-4">
                  <span class="text-text-muted">Q3:</span>
                  <span class="text-text-primary">${d.q3.toFixed(2)}</span>
                </div>
                <div class="flex justify-between gap-4">
                  <span class="text-text-muted">Median:</span>
                  <span class="text-text-primary font-bold">${d.median.toFixed(2)}</span>
                </div>
                <div class="flex justify-between gap-4">
                  <span class="text-text-muted">Q1:</span>
                  <span class="text-text-primary">${d.q1.toFixed(2)}</span>
                </div>
                <div class="flex justify-between gap-4">
                  <span class="text-text-muted">Min:</span>
                  <span class="text-text-primary">${d.min.toFixed(2)}</span>
                </div>
                ${d.outliers?.length ? `
                  <div class="pt-2 mt-2 border-t border-bg-border">
                    <span class="text-text-secondary">${d.outliers.length} outlier(s)</span>
                  </div>
                ` : ''}
              </div>
            `);
        })
        .on('mouseout', function() {
          d3.select(this).attr('fill-opacity', 0.35);
          tooltip.style('opacity', 0);
        });

      // Median line
      boxGroup.append('line')
        .attr('x1', x)
        .attr('x2', x + boxWidth)
        .attr('y1', yScale(d.median))
        .attr('y2', yScale(d.median))
        .attr('stroke', '#e0edff')
        .attr('stroke-width', 2.5);

      // Outliers
      if (d.outliers && d.outliers.length > 0) {
        boxGroup.selectAll('.outlier')
          .data(d.outliers)
          .enter()
          .append('circle')
          .attr('class', 'outlier')
          .attr('cx', x + boxWidth / 2)
          .attr('cy', o => yScale(o))
          .attr('r', 4)
          .attr('fill', '#93c5fd')
          .attr('fill-opacity', 0.5)
          .attr('stroke', '#60a5fa')
          .attr('stroke-width', 1.5);
      }

      // Animate in
      boxGroup.transition()
        .duration(400)
        .delay(i * 100)
        .style('opacity', 1);
    });

    // X axis
    g.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(d3.axisBottom(xScale))
      .selectAll('text')
      .attr('fill', '#94a3b8')
      .attr('font-size', '10px')
      .attr('font-family', 'DM Mono, monospace')
      .attr('transform', 'rotate(-45)')
      .style('text-anchor', 'end');

    g.selectAll('.domain').attr('stroke', '#334155');
    g.selectAll('.tick line').attr('stroke', '#334155');

    // Y axis
    g.append('g')
      .call(d3.axisLeft(yScale).ticks(6))
      .selectAll('text')
      .attr('fill', '#94a3b8')
      .attr('font-size', '10px')
      .attr('font-family', 'DM Mono, monospace');

    // Y axis label
    g.append('text')
      .attr('transform', 'rotate(-90)')
      .attr('y', -45)
      .attr('x', -height / 2)
      .attr('text-anchor', 'middle')
      .attr('fill', '#94a3b8')
      .attr('font-size', '10px')
      .attr('font-family', 'DM Mono, monospace')
      .text('ROI');

    setAnimated(true);
  }, [data]);

  if (!data || data.length === 0) {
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
        transition: 'all 0.4s ease-out',
      }}
    >
      {title && (
        <h3 className="text-base font-heading font-semibold text-text-primary mb-4">{title}</h3>
      )}
      
      <svg ref={svgRef} width="100%" height={320} />
      
      {/* Tooltip */}
      <div
        ref={tooltipRef}
        className="fixed bg-bg-elevated p-3 border border-bg-border pointer-events-none z-50"
        style={{ opacity: 0, transition: 'opacity 0.2s' }}
      />
      
      {/* Legend */}
      <div className="flex flex-wrap justify-center gap-6 mt-4 text-[10px] font-mono uppercase tracking-wider text-text-muted">
        <div className="flex items-center gap-2">
          <div className="w-6 h-[2px]" style={{background:'#e0edff'}} />
          <span>Median</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-sm" style={{border:'1.5px solid #93c5fd', background:'rgba(147,197,253,0.35)'}} />
          <span>IQR (Q1-Q3)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-6 h-[1px]" style={{background:'#93c5fd'}} />
          <span>Whiskers (Min-Max)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full" style={{border:'1.5px solid #60a5fa', background:'rgba(147,197,253,0.5)'}} />
          <span style={{color:'#94a3b8'}}>Outliers</span>
        </div>
      </div>
    </div>
  );
}
