import React, { useState, useRef, useEffect } from 'react';
import { Send } from 'lucide-react';

export default function QueryBar({
  onSubmit,
  isLoading = false,
  loadingMessage = '',
  placeholder = "Ask anything about your data...",
  initialValue = '',
}) {
  const [query, setQuery] = useState(initialValue);
  const inputRef = useRef(null);

  // Update query when initialValue changes (for follow-up suggestions)
  useEffect(() => {
    if (initialValue) {
      setQuery(initialValue);
      inputRef.current?.focus();
    }
  }, [initialValue]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim() && !isLoading) {
      onSubmit(query.trim());
      setQuery('');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      handleSubmit(e);
    }
  };

  // Loading steps for sequential fade-in
  const loadingSteps = [
    '▸ Understanding query...',
    '▸ Generating SQL...',
    '▸ Fetching data...',
    '▸ Rendering chart...',
  ];

  const currentStep = loadingMessage.includes('Understanding') ? 0
    : loadingMessage.includes('Generating') || loadingMessage.includes('SQL') ? 1
    : loadingMessage.includes('Fetching') || loadingMessage.includes('Executing') ? 2
    : loadingMessage.includes('Rendering') || loadingMessage.includes('Processing') ? 3
    : 0;

  return (
    <div className="w-full">
      <form onSubmit={handleSubmit} className="relative">
        <div className="relative flex items-center">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={isLoading}
            className="
              w-full h-14 pl-4 pr-28
              bg-bg-elevated border border-bg-border 
              rounded text-text-primary placeholder-text-muted
              font-mono text-sm
              input-focus
              disabled:opacity-50 disabled:cursor-not-allowed
              transition-all duration-150
            "
          />
          
          <button
            type="submit"
            disabled={isLoading || !query.trim()}
            className="
              absolute right-2 px-4 py-2
              bg-white text-black
              hover:bg-[#e0e0e0]
              disabled:bg-bg-border disabled:text-text-muted disabled:cursor-not-allowed
              rounded text-[11px] font-medium uppercase tracking-[0.1em]
              transition-all duration-150
              flex items-center gap-2
            "
          >
            {isLoading ? (
              <span className="loading-cursor">_</span>
            ) : (
              <>
                <Send size={14} strokeWidth={1.5} />
                <span className="hidden sm:inline">Send</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Loading Status - Sequential steps */}
      {isLoading && (
        <div className="mt-3 space-y-1">
          {loadingSteps.map((step, index) => (
            <div
              key={index}
              className={`
                text-xs font-mono text-text-secondary
                transition-opacity duration-300
                ${index <= currentStep ? 'opacity-100' : 'opacity-30'}
              `}
              style={{
                animationDelay: `${index * 200}ms`,
              }}
            >
              {step}
              {index === currentStep && <span className="loading-cursor" />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
