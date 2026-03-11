import { useState, useCallback } from 'react';
import { submitQuery } from '../services/api';
import toast from 'react-hot-toast';

const LOADING_STEPS = [
  'Understanding your query...',
  'Generating SQL...',
  'Fetching data...',
  'Rendering chart...',
];

export function useQuery() {
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [error, setError] = useState(null);

  const executeQuery = useCallback(async (query, history = [], activeTable = null) => {
    setIsLoading(true);
    setError(null);
    setLoadingStep(0);

    // Simulate step progression
    const stepInterval = setInterval(() => {
      setLoadingStep((prev) => {
        if (prev < LOADING_STEPS.length - 1) return prev + 1;
        return prev;
      });
    }, 800);

    try {
      const result = await submitQuery(query, history, activeTable);
      
      clearInterval(stepInterval);
      setLoadingStep(LOADING_STEPS.length - 1);

      if (!result.success) {
        const errorMsg = result.error || 'Unknown error occurred';
        setError(errorMsg);
        toast.error(errorMsg);
        return { success: false, error: errorMsg, suggestion: result.suggestion };
      }

      // Small delay to show final step
      await new Promise(resolve => setTimeout(resolve, 300));
      
      return {
        success: true,
        chartConfig: result.chart_config,
        data: result.data,
        insight: result.insight,
        recommendation: result.recommendation,
        followUps: result.follow_ups || [],
        sqlUsed: result.sql_used,
      };
    } catch (err) {
      clearInterval(stepInterval);
      const errorMessage = err.response?.data?.detail || err.message || 'Request failed';
      setError(errorMessage);
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsLoading(false);
      setLoadingStep(0);
    }
  }, []);

  return {
    executeQuery,
    isLoading,
    loadingStep,
    loadingMessage: LOADING_STEPS[loadingStep],
    error,
    clearError: () => setError(null),
  };
}
