import { useState, useCallback } from 'react';

export function useConversation() {
  const [history, setHistory] = useState([]);
  const [activeQueryIndex, setActiveQueryIndex] = useState(null);

  const addQuery = useCallback((query, result) => {
    const entry = {
      id: Date.now(),
      query,
      result,
      timestamp: new Date().toISOString(),
    };
    
    setHistory((prev) => [...prev, entry]);
    setActiveQueryIndex(history.length);
    
    return entry;
  }, [history.length]);

  const getHistoryForLLM = useCallback(() => {
    // Format history for LLM context (last 3 exchanges)
    return history.slice(-3).map((entry) => ({
      query: entry.query,
      result: entry.result ? {
        chart_type: entry.result.chartConfig?.chart_type,
        title: entry.result.chartConfig?.title,
        insight: entry.result.insight,
      } : null,
    }));
  }, [history]);

  const selectQuery = useCallback((index) => {
    if (index >= 0 && index < history.length) {
      setActiveQueryIndex(index);
      return history[index];
    }
    return null;
  }, [history]);

  const clearHistory = useCallback(() => {
    setHistory([]);
    setActiveQueryIndex(null);
  }, []);

  const removeQuery = useCallback((id) => {
    setHistory((prev) => prev.filter((entry) => entry.id !== id));
  }, []);

  return {
    history,
    activeQueryIndex,
    addQuery,
    getHistoryForLLM,
    selectQuery,
    clearHistory,
    removeQuery,
    currentQuery: activeQueryIndex !== null ? history[activeQueryIndex] : null,
  };
}
