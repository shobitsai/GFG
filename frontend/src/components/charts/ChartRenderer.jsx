import React from 'react';
import BarChartComponent from './BarChart';
import LineChartComponent from './LineChart';
import PieChartComponent from './PieChart';
import AreaChartComponent from './AreaChart';
import ScatterChartComponent from './ScatterChart';
import DataTable from './DataTable';
import FunnelChart from './FunnelChart';
import RadarChartComponent from './RadarChart';
import HeatmapChart from './HeatmapChart';
import BubbleChartComponent from './BubbleChart';
import CalendarHeatmap from './CalendarHeatmap';
import TreemapChartComponent from './TreemapChart';
import SankeyDiagram from './SankeyDiagram';
import DualAxisChart from './DualAxisChart';
import WaterfallChart from './WaterfallChart';
import BoxPlotChart from './BoxPlotChart';
import KPIScorecards from './KPIScorecards';

export default function ChartRenderer({ 
  type = 'table', 
  data = [], 
  config = {} 
}) {
  const { x_key, y_key, color_key, title } = config;

  // Map the config to component props
  const chartProps = {
    data,
    xKey: x_key || 'name',
    yKey: y_key || 'value',
    colorKey: color_key,
    title: title || '',
  };

  switch (type?.toLowerCase()) {
    case 'bar':
      return <BarChartComponent {...chartProps} />;
    
    case 'line':
      return <LineChartComponent {...chartProps} />;
    
    case 'pie':
      return <PieChartComponent {...chartProps} />;
    
    case 'area':
      return <AreaChartComponent {...chartProps} />;
    
    case 'scatter':
      return <ScatterChartComponent {...chartProps} />;
    
    case 'funnel':
      return <FunnelChart data={data} title={title} />;
    
    case 'radar':
      return <RadarChartComponent data={data} title={title} />;
    
    case 'heatmap':
      return <HeatmapChart data={data} title={title} />;
    
    case 'bubble':
      return <BubbleChartComponent data={data} title={title} />;
    
    case 'calendar':
      return <CalendarHeatmap data={data} title={title} />;
    
    case 'treemap':
      return <TreemapChartComponent data={data} title={title} />;
    
    case 'sankey':
      return <SankeyDiagram data={data} title={title} />;
    
    case 'dual_axis':
      return <DualAxisChart data={data} title={title} />;
    
    case 'waterfall':
      return <WaterfallChart data={data} title={title} />;
    
    case 'boxplot':
      return <BoxPlotChart data={data} title={title} />;
    
    case 'kpi_cards':
      return <KPIScorecards data={data} title={title} />;
    
    case 'table':
    default:
      return <DataTable data={data} title={title} />;
  }
}

// Export individual components for direct use
export {
  BarChartComponent,
  LineChartComponent,
  PieChartComponent,
  AreaChartComponent,
  ScatterChartComponent,
  DataTable,
  FunnelChart,
  RadarChartComponent,
  HeatmapChart,
  BubbleChartComponent,
  CalendarHeatmap,
  TreemapChartComponent,
  SankeyDiagram,
  DualAxisChart,
  WaterfallChart,
  BoxPlotChart,
  KPIScorecards,
};
