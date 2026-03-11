import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';

export default function CalendarHeatmap({ data = [], title = '' }) {
  const svgRef = useRef(null);
  const tooltipRef = useRef(null);
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    if (!data || data.length === 0 || !svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    // Parse dates - handle DD-MM-YYYY format from Nykaa data
    const parseDate = (dateStr) => {
      if (!dateStr) return null;
      // Try DD-MM-YYYY format first
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const [day, month, year] = parts;
        return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
      }
      // Fallback to standard parsing
      return new Date(dateStr);
    };

    const parsedData = data.map(d => ({
      ...d,
      date: parseDate(d.date),
      value: d.value || 0,
    })).filter(d => d.date && !isNaN(d.date.getTime()));

    if (parsedData.length === 0) return;

    // Get date range
    const dateExtent = d3.extent(parsedData, d => d.date);
    const startDate = d3.timeMonth.floor(dateExtent[0]);
    const endDate = d3.timeMonth.ceil(dateExtent[1]);

    // Aggregate data by date
    const dateMap = new Map();
    parsedData.forEach(d => {
      const key = d3.timeDay.floor(d.date).getTime();
      if (!dateMap.has(key)) {
        dateMap.set(key, { date: d.date, value: 0, count: 0 });
      }
      const entry = dateMap.get(key);
      entry.value += d.value;
      entry.count += 1;
    });
    const aggregated = Array.from(dateMap.values());

    // Dimensions
    const cellSize = 14;
    const cellGap = 2;
    const monthLabelHeight = 20;
    const dayLabelWidth = 30;
    
    const weeks = d3.timeWeek.count(startDate, endDate) + 1;
    const width = weeks * (cellSize + cellGap) + dayLabelWidth + 40;
    const height = 7 * (cellSize + cellGap) + monthLabelHeight + 40;

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${dayLabelWidth + 10}, ${monthLabelHeight + 10})`);

    // Color scale - dark gray → pink → gold
    const maxValue = d3.max(aggregated, d => d.value) || 1;
    const colorScale = d3.scaleSequential()
      .domain([0, maxValue])
      .interpolator(t => {
        if (t === 0) return '#1e293b';
        if (t < 0.5) return d3.interpolateRgb('#1e293b', '#ff2d78')(t * 2);
        return d3.interpolateRgb('#ff2d78', '#ffd700')((t - 0.5) * 2);
      });

    // Create tooltip
    const tooltip = d3.select(tooltipRef.current);

    // Generate all days in range
    const allDays = d3.timeDays(startDate, endDate);
    
    // Draw cells
    const cells = g.selectAll('rect.day')
      .data(allDays)
      .enter()
      .append('rect')
      .attr('class', 'day')
      .attr('x', d => d3.timeWeek.count(startDate, d) * (cellSize + cellGap))
      .attr('y', d => d.getDay() * (cellSize + cellGap))
      .attr('width', cellSize)
      .attr('height', cellSize)
      .attr('rx', 2)
      .attr('ry', 2)
      .attr('fill', d => {
        const key = d3.timeDay.floor(d).getTime();
        const entry = dateMap.get(key);
        return entry ? colorScale(entry.value) : '#1e293b';
      })
      .style('cursor', 'pointer')
      .style('opacity', 0);

    // Animate cells
    cells.transition()
      .duration(300)
      .delay((d, i) => i * 2)
      .style('opacity', 1);

    // Hover effects
    cells
      .on('mouseover', function(event, d) {
        d3.select(this)
          .attr('stroke', '#fff')
          .attr('stroke-width', 2);

        const key = d3.timeDay.floor(d).getTime();
        const entry = dateMap.get(key);
        
        tooltip
          .style('opacity', 1)
          .style('left', `${event.pageX + 10}px`)
          .style('top', `${event.pageY - 10}px`)
          .html(`
            <div class="font-semibold text-white">${d3.timeFormat('%B %d, %Y')(d)}</div>
            <div class="text-nykaa-gold font-bold mt-1">
              ₹${entry ? entry.value.toLocaleString() : 0}
            </div>
            <div class="text-dark-400 text-xs mt-1">
              ${entry ? entry.count : 0} campaign(s)
            </div>
          `);
      })
      .on('mouseout', function() {
        d3.select(this)
          .attr('stroke', 'none');
        tooltip.style('opacity', 0);
      });

    // Month labels
    const months = d3.timeMonths(startDate, endDate);
    g.selectAll('text.month')
      .data(months)
      .enter()
      .append('text')
      .attr('class', 'month')
      .attr('x', d => d3.timeWeek.count(startDate, d) * (cellSize + cellGap))
      .attr('y', -5)
      .attr('fill', '#94a3b8')
      .attr('font-size', '10px')
      .attr('font-weight', '500')
      .text(d => d3.timeFormat('%b')(d));

    // Day labels
    const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    g.selectAll('text.day-label')
      .data([1, 3, 5]) // Mon, Wed, Fri
      .enter()
      .append('text')
      .attr('class', 'day-label')
      .attr('x', -10)
      .attr('y', d => d * (cellSize + cellGap) + cellSize / 2)
      .attr('fill', '#64748b')
      .attr('font-size', '9px')
      .attr('text-anchor', 'end')
      .attr('dominant-baseline', 'middle')
      .text(d => dayLabels[d]);

    setAnimated(true);
  }, [data]);

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-80 text-dark-400">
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
        <h3 className="text-lg font-semibold text-white mb-4 font-display">{title}</h3>
      )}
      
      <div className="overflow-x-auto">
        <svg ref={svgRef} width="100%" style={{ minHeight: 160 }} />
      </div>
      
      {/* Tooltip */}
      <div
        ref={tooltipRef}
        className="fixed glass p-3 rounded-lg border border-white/10 pointer-events-none z-50"
        style={{ opacity: 0, transition: 'opacity 0.2s' }}
      />
      
      {/* Legend */}
      <div className="flex items-center justify-center gap-2 mt-4">
        <span className="text-dark-400 text-xs">Less</span>
        <div className="flex gap-1">
          {['#1e293b', '#7e1d48', '#ff2d78', '#ff9139', '#ffd700'].map((color, i) => (
            <div 
              key={i}
              className="w-3 h-3 rounded-sm"
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
        <span className="text-dark-400 text-xs">More</span>
      </div>
    </div>
  );
}
