import React, { useState, useRef, useCallback } from 'react';
import {
  Maximize2,
  Minimize2,
  Download,
  Trash2,
  Code,
  Lightbulb,
} from 'lucide-react';
import ChartRenderer from './charts/ChartRenderer';

export default function DashboardCard({
  id,
  query,
  chartConfig,
  data,
  insight,
  recommendation,
  followUps = [],
  sqlUsed,
  onDelete,
  onFollowUp,
  isLoading = false,
}) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSql, setShowSql] = useState(false);
  const cardRef = useRef(null);

  const handleDownload = useCallback(async () => {
    if (!cardRef.current) return;
    
    try {
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(cardRef.current, {
        backgroundColor: '#141414',
        scale: 2,
      });
      
      const link = document.createElement('a');
      link.download = `${chartConfig?.title || 'chart'}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      console.error('Failed to download chart:', err);
      alert('Download feature requires html2canvas package');
    }
  }, [chartConfig?.title]);

  // Loading skeleton
  if (isLoading) {
    return (
      <div className="bg-bg-surface border border-bg-border rounded-xl p-6 animate-fade-slide-up">
        <div className="skeleton h-5 w-48 mb-4" />
        <div className="skeleton h-80 mb-4" />
        <div className="skeleton h-3 w-full mb-2" />
        <div className="skeleton h-3 w-3/4" />
      </div>
    );
  }

  const cardContent = (
    <div 
      ref={cardRef}
      className={`
        bg-bg-surface border border-bg-border rounded-xl overflow-hidden
        transition-all duration-200 animate-fade-slide-up
        hover:border-text-muted
        ${isFullscreen ? 'fixed inset-4 z-50 overflow-y-auto' : ''}
      `}
    >
      {/* Header */}
      <div className="flex items-start justify-between p-4 border-b border-bg-border">
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-heading font-semibold text-text-primary truncate">
            {chartConfig?.title || 'Query Results'}
          </h3>
          <p className="text-[11px] font-mono text-text-muted mt-1 truncate">
            {query}
          </p>
        </div>
        
        <div className="flex items-center gap-0.5 ml-4">
          <button
            onClick={() => setShowSql(!showSql)}
            className={`p-2 border transition-colors ${
              showSql 
                ? 'border-accent text-text-primary' 
                : 'border-transparent text-text-muted hover:text-text-secondary hover:border-bg-border'
            }`}
            title="View SQL"
          >
            <Code size={14} strokeWidth={1.5} />
          </button>
          <button
            onClick={handleDownload}
            className="p-2 border border-transparent text-text-muted 
              hover:text-text-secondary hover:border-bg-border transition-colors"
            title="Download as PNG"
          >
            <Download size={14} strokeWidth={1.5} />
          </button>
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-2 border border-transparent text-text-muted 
              hover:text-text-secondary hover:border-bg-border transition-colors"
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? <Minimize2 size={14} strokeWidth={1.5} /> : <Maximize2 size={14} strokeWidth={1.5} />}
          </button>
          <button
            onClick={() => onDelete?.(id)}
            className="p-2 border border-transparent text-text-muted 
              hover:text-danger hover:border-danger transition-colors"
            title="Delete"
          >
            <Trash2 size={14} strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* SQL Code Block (Collapsible) */}
      {showSql && sqlUsed && (
        <div className="px-4 py-3 bg-bg-primary border-b border-bg-border">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-mono uppercase tracking-widest text-text-muted">
              SQL Query
            </span>
            <button
              onClick={() => navigator.clipboard.writeText(sqlUsed)}
              className="text-[10px] font-mono uppercase tracking-wider text-text-muted hover:text-text-primary transition-colors"
            >
              Copy
            </button>
          </div>
          <pre className="text-xs text-text-secondary font-mono overflow-x-auto p-3 bg-bg-elevated border border-bg-border">
            {sqlUsed}
          </pre>
        </div>
      )}

      {/* Chart */}
      <div className="p-4">
        <ChartRenderer 
          type={chartConfig?.chart_type} 
          data={data} 
          config={chartConfig}
        />
      </div>

      {/* AI Insight Narrator — "So What?" panel */}
      {(insight || recommendation) && (
        <div className="mx-4 my-3 border border-bg-border rounded-lg bg-bg-primary overflow-hidden">
          {insight && (
            <div className="px-4 pt-3 pb-2">
              <div className="flex items-center gap-2 mb-2">
                <Lightbulb size={12} strokeWidth={1.5} className="text-text-muted" />
                <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-text-muted">
                  Insight
                </span>
              </div>
              <p className="text-xs text-text-secondary leading-relaxed">{insight}</p>
            </div>
          )}
          {recommendation && (
            <div className={`px-4 pt-2 pb-3 ${insight ? 'border-t border-bg-border' : ''}`}>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-success">Recommendation</span>
              </div>
              <p className="text-xs text-text-primary leading-relaxed font-medium">{recommendation}</p>
            </div>
          )}
        </div>
      )}

      {/* Follow-up Suggestions */}
      {followUps && followUps.length > 0 && (
        <div className="px-4 py-3 border-t border-bg-border">
          <p className="text-[10px] font-mono uppercase tracking-widest text-text-muted mb-3">
            Follow-ups
          </p>
          <div className="flex flex-wrap gap-2">
            {followUps.map((suggestion, index) => (
              <button
                key={index}
                onClick={() => onFollowUp?.(suggestion)}
                className="px-3 py-1.5 text-[11px] font-mono
                  bg-bg-elevated border border-bg-border
                  text-text-secondary hover:text-text-primary
                  hover:border-accent transition-colors"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  // Fullscreen overlay
  if (isFullscreen) {
    return (
      <>
        <div 
          className="fixed inset-0 bg-black/90 z-40"
          onClick={() => setIsFullscreen(false)}
        />
        {cardContent}
      </>
    );
  }

  return cardContent;
}
