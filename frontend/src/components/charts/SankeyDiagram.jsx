import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { sankey, sankeyLinkHorizontal } from 'd3-sankey';

const NODE_COLORS = [
  '#ff2d78', '#ffd700', '#00ff88', '#00d4ff', '#a855f7',
  '#ff6b35', '#f97316', '#ec4899', '#14b8a6', '#6366f1',
];

export default function SankeyDiagram({ data = [], title = '' }) {
  const svgRef = useRef(null);
  const tooltipRef = useRef(null);
  const [animated, setAnimated] = useState(false);
  const [sankeyData, setSankeyData] = useState(null);

  // Transform flat data to sankey format
  useEffect(() => {
    if (!data) return;

    // If already in correct format
    if (data.nodes && data.links) {
      setSankeyData(data);
      return;
    }

    // If flat array, transform it
    if (Array.isArray(data) && data.length > 0) {
      // Auto-detect keys
      const keys = Object.keys(data[0]);
      const sourceKey = keys.find(k => /^(source|from|origin)$/i.test(k)) || keys[0];
      const targetKey = keys.find(k => /^(target|to|destination)$/i.test(k)) || keys[1];
      const valueKey = keys.find(k => /^(value|revenue|count|amount)$/i.test(k)) || keys[2];

      console.log('Sankey keys:', { sourceKey, targetKey, valueKey });

      // Sort by value and take top 8 flows only
      const sortedData = [...data]
        .map(d => ({ ...d, _value: parseFloat(d[valueKey]) || 0 }))
        .sort((a, b) => b._value - a._value)
        .slice(0, 8);

      // Get unique nodes from filtered data
      const sourceNodes = [...new Set(sortedData.map(d => d[sourceKey]))];
      const targetNodes = [...new Set(sortedData.map(d => d[targetKey]))];
      
      // Check if source and target have overlapping values
      const hasOverlap = sourceNodes.some(s => targetNodes.includes(s));
      
      let nodes, links;
      
      if (hasOverlap) {
        // Add prefixes to differentiate
        nodes = [
          ...sourceNodes.map(name => ({ id: `${name} (Source)`, name, layer: 0 })),
          ...targetNodes.map(name => ({ id: `${name} (Target)`, name, layer: 1 })),
        ];
        
        links = sortedData.map(d => ({
          source: `${d[sourceKey]} (Source)`,
          target: `${d[targetKey]} (Target)`,
          value: parseFloat(d[valueKey]) || 0,
        }));
      } else {
        // No overlap, use names directly
        const allNodeNames = [...new Set([...sourceNodes, ...targetNodes])];
        nodes = allNodeNames.map(name => ({ id: name, name }));
        
        links = sortedData.map(d => ({
          source: d[sourceKey],
          target: d[targetKey],
          value: parseFloat(d[valueKey]) || 0,
        }));
      }

      // Filter out zero/invalid links
      const validLinks = links.filter(l => l.value > 0 && l.source !== l.target);

      console.log('Sankey nodes:', nodes);
      console.log('Sankey links:', validLinks);

      setSankeyData({ nodes, links: validLinks });
    }
  }, [data]);

  useEffect(() => {
    if (!sankeyData || !sankeyData.nodes || !sankeyData.links || sankeyData.links.length === 0 || !svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    // Dimensions
    const margin = { top: 20, right: 20, bottom: 20, left: 20 };
    const width = 600 - margin.left - margin.right;
    const height = 350 - margin.top - margin.bottom;

    const g = svg
      .attr('viewBox', `0 0 ${width + margin.left + margin.right} ${height + margin.top + margin.bottom}`)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Create sankey generator
    const sankeyGenerator = sankey()
      .nodeId(d => d.id)
      .nodeWidth(20)
      .nodePadding(15)
      .extent([[0, 0], [width, height]]);

    // Generate sankey layout
    try {
      const { nodes, links } = sankeyGenerator({
        nodes: sankeyData.nodes.map(d => ({ ...d })),
        links: sankeyData.links.map(d => ({ ...d })),
      });

      // Assign colors to nodes
      nodes.forEach((node, i) => {
        node.color = NODE_COLORS[i % NODE_COLORS.length];
      });

    // Create tooltip
    const tooltip = d3.select(tooltipRef.current);

    // Draw links
    const linksGroup = g.append('g').attr('class', 'links');
    
    const linkPaths = linksGroup
      .selectAll('path')
      .data(links)
      .enter()
      .append('path')
      .attr('d', sankeyLinkHorizontal())
      .attr('fill', 'none')
      .attr('stroke', d => {
        const sourceNode = nodes.find(n => n.index === d.source.index);
        return sourceNode?.color || '#94a3b8';
      })
      .attr('stroke-opacity', 0.4)
      .attr('stroke-width', d => Math.max(1, d.width))
      .style('cursor', 'pointer');

    // Animate links drawing
    linkPaths
      .attr('stroke-dasharray', function() {
        return this.getTotalLength();
      })
      .attr('stroke-dashoffset', function() {
        return this.getTotalLength();
      })
      .transition()
      .duration(1500)
      .delay((d, i) => i * 50)
      .attr('stroke-dashoffset', 0);

    // Link hover effects
    linkPaths
      .on('mouseover', function(event, d) {
        d3.select(this)
          .attr('stroke-opacity', 0.8)
          .attr('stroke-width', d.width + 2);

        const sourceNode = nodes.find(n => n.index === d.source.index);
        const targetNode = nodes.find(n => n.index === d.target.index);

        tooltip
          .style('opacity', 1)
          .style('left', `${event.pageX + 10}px`)
          .style('top', `${event.pageY - 10}px`)
          .html(`
            <div class="font-semibold text-white">Revenue Flow</div>
            <div class="text-sm mt-2">
              <span class="text-nykaa-pink">${sourceNode?.name || sourceNode?.id || 'Source'}</span>
              <span class="text-dark-400 mx-2">→</span>
              <span class="text-nykaa-gold">${targetNode?.name || targetNode?.id || 'Target'}</span>
            </div>
            <div class="text-nykaa-gold font-bold mt-2">
              ₹${d.value.toLocaleString()}
            </div>
          `);
      })
      .on('mouseout', function(event, d) {
        d3.select(this)
          .attr('stroke-opacity', 0.4)
          .attr('stroke-width', d.width);
        tooltip.style('opacity', 0);
      });

    // Draw nodes
    const nodesGroup = g.append('g').attr('class', 'nodes');

    const nodeRects = nodesGroup
      .selectAll('rect')
      .data(nodes)
      .enter()
      .append('rect')
      .attr('x', d => d.x0)
      .attr('y', d => d.y0)
      .attr('height', d => Math.max(1, d.y1 - d.y0))
      .attr('width', d => d.x1 - d.x0)
      .attr('fill', d => d.color)
      .attr('rx', 4)
      .attr('ry', 4)
      .style('opacity', 0)
      .style('cursor', 'pointer');

    nodeRects.transition()
      .duration(500)
      .delay((d, i) => 1000 + i * 50)
      .style('opacity', 1);

    // Node hover
    nodeRects
      .on('mouseover', function(event, d) {
        d3.select(this).attr('filter', 'brightness(1.2)');
        
        // Highlight connected links
        linkPaths.attr('stroke-opacity', link => 
          link.source.index === d.index || link.target.index === d.index ? 0.8 : 0.1
        );

        tooltip
          .style('opacity', 1)
          .style('left', `${event.pageX + 10}px`)
          .style('top', `${event.pageY - 10}px`)
          .html(`
            <div class="font-semibold text-white">${d.name || d.id}</div>
            <div class="text-nykaa-gold font-bold mt-1">
              ₹${(d.value || 0).toLocaleString()} total flow
            </div>
          `);
      })
      .on('mouseout', function() {
        d3.select(this).attr('filter', 'none');
        linkPaths.attr('stroke-opacity', 0.4);
        tooltip.style('opacity', 0);
      });

    // Node labels
    nodesGroup
      .selectAll('text')
      .data(nodes)
      .enter()
      .append('text')
      .attr('x', d => d.x0 < width / 2 ? d.x1 + 6 : d.x0 - 6)
      .attr('y', d => (d.y0 + d.y1) / 2)
      .attr('dy', '0.35em')
      .attr('text-anchor', d => d.x0 < width / 2 ? 'start' : 'end')
      .attr('fill', '#e2e8f0')
      .attr('font-size', '12px')
      .attr('font-weight', '500')
      .text(d => d.name || d.id)
      .style('opacity', 0)
      .transition()
      .duration(500)
      .delay((d, i) => 1200 + i * 50)
      .style('opacity', 1);

    setAnimated(true);
    } catch (error) {
      console.error('Sankey diagram error:', error);
    }
  }, [sankeyData]);

  // Show loading or no data message
  if (!sankeyData || !sankeyData.nodes || !sankeyData.links || sankeyData.links.length === 0) {
    // Check if we're still waiting for data
    if (Array.isArray(data) && data.length > 0) {
      return (
        <div className="flex items-center justify-center h-80 text-dark-400">
          Processing data...
        </div>
      );
    }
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
        <svg ref={svgRef} width="100%" style={{ minHeight: 350 }} />
      </div>
      
      {/* Tooltip */}
      <div
        ref={tooltipRef}
        className="fixed glass p-3 rounded-lg border border-white/10 pointer-events-none z-50"
        style={{ opacity: 0, transition: 'opacity 0.2s' }}
      />
      
      {/* Legend */}
      <div className="flex items-center justify-center gap-4 mt-4 text-xs text-dark-400">
        <span>Target Audience</span>
        <span className="text-dark-600">→</span>
        <span>Channel</span>
        <span className="text-dark-600">→</span>
        <span>Customer Segment</span>
      </div>
    </div>
  );
}
