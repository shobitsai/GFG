import React, { useState } from 'react';
import {
  Database,
  Upload,
  History,
  Trash2,
  ChevronDown,
} from 'lucide-react';

export default function Sidebar({
  tables = [],
  activeTable,
  onTableSelect,
  history = [],
  onHistorySelect,
  onClearHistory,
  onUploadClick,
  isCollapsed = false,
}) {
  const [showTables, setShowTables] = useState(true);
  const [showHistory, setShowHistory] = useState(true);

  return (
    <aside
      className={`
        bg-bg-surface border-r border-bg-border h-screen flex flex-col
        transition-all duration-300 ease-in-out
        ${isCollapsed ? 'w-16' : 'w-[260px]'}
      `}
    >
      {/* Logo */}
      <div className="p-5 border-b border-bg-border">
        <div className="flex items-center gap-3">
          {!isCollapsed && (
            <div>
              <h1 className="text-xl font-heading font-bold text-text-primary tracking-tight">
                QueryDash
              </h1>
              <div className="h-px bg-bg-border mt-2" />
            </div>
          )}
        </div>
      </div>

      {/* Datasets Section */}
      {!isCollapsed && (
        <div className="p-4 border-b border-bg-border">
          <button
            onClick={() => setShowTables(!showTables)}
            className="flex items-center justify-between w-full text-xs font-mono uppercase tracking-widest text-text-secondary hover:text-text-primary transition-colors"
          >
            <span className="flex items-center gap-2">
              <Database size={14} strokeWidth={1.5} />
              Datasets
            </span>
            <ChevronDown
              size={14}
              strokeWidth={1.5}
              className={`transition-transform ${showTables ? 'rotate-180' : ''}`}
            />
          </button>

          {showTables && (
            <div className="mt-3 space-y-1">
              {tables.map((table) => (
                <button
                  key={table}
                  onClick={() => onTableSelect(table)}
                  className={`
                    w-full px-3 py-2 text-sm text-left
                    transition-all duration-150 flex items-center gap-2
                    border-l-[3px]
                    ${activeTable === table
                      ? 'border-l-accent text-text-primary bg-bg-elevated'
                      : 'border-l-transparent text-text-secondary hover:text-text-primary hover:bg-bg-elevated'
                    }
                  `}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-success" />
                  <span className="font-mono text-xs">{table}</span>
                </button>
              ))}
              
              {/* Upload CSV Button */}
              <button
                onClick={onUploadClick}
                className="w-full px-3 py-2 text-xs text-left
                  transition-colors flex items-center gap-2
                  text-text-muted hover:text-text-secondary
                  border border-dashed border-bg-border hover:border-text-muted mt-2"
              >
                <Upload size={12} strokeWidth={1.5} />
                <span className="font-mono uppercase tracking-wider">Upload CSV</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Query History Section */}
      {!isCollapsed && (
        <div className="flex-1 overflow-hidden flex flex-col p-4">
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="flex items-center justify-between w-full text-xs font-mono uppercase tracking-widest text-text-secondary hover:text-text-primary transition-colors mb-3"
          >
            <span className="flex items-center gap-2">
              <History size={14} strokeWidth={1.5} />
              History
            </span>
            <div className="flex items-center gap-2">
              {history.length > 0 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onClearHistory();
                  }}
                  className="p-1 hover:bg-bg-elevated rounded transition-colors text-text-muted hover:text-danger"
                  title="Clear history"
                >
                  <Trash2 size={12} strokeWidth={1.5} />
                </button>
              )}
              <ChevronDown
                size={14}
                strokeWidth={1.5}
                className={`transition-transform ${showHistory ? 'rotate-180' : ''}`}
              />
            </div>
          </button>

          {showHistory && (
            <div className="flex-1 overflow-y-auto space-y-1">
              {history.length === 0 ? (
                <p className="text-xs text-text-muted font-mono italic">No queries yet</p>
              ) : (
                history.map((entry, index) => (
                  <button
                    key={entry.id}
                    onClick={() => onHistorySelect(index)}
                    className="w-full px-3 py-2 text-left
                      bg-bg-elevated hover:bg-bg-border transition-colors
                      border border-bg-border hover:border-text-muted
                      group animate-fade-slide-up"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <p className="text-text-secondary font-mono text-xs truncate">
                      {entry.query}
                    </p>
                    <p className="text-text-muted font-mono text-[10px] uppercase tracking-wider mt-1">
                      {entry.result?.chartConfig?.chart_type || 'query'}
                    </p>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="p-4 border-t border-bg-border">
        {!isCollapsed && (
          <div className="flex items-center justify-center gap-2">
            <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
            <p className="text-[10px] text-text-muted font-mono uppercase tracking-widest">
              Powered by AI
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}
