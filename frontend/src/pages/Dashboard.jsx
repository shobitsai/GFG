import React, { useState, useCallback, useEffect } from 'react';
import { BarChart3, AlertCircle, RefreshCw, Sun, Moon } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import QueryBar from '../components/QueryBar';
import DashboardCard from '../components/DashboardCard';
import CsvUpload from '../components/CsvUpload';
import { useQuery } from '../hooks/useQuery';
import { useConversation } from '../hooks/useConversation';
import { useSchema } from '../hooks/useSchema';
import { uploadCsv, healthCheck, getAutoAnalysis } from '../services/api';
import toast from 'react-hot-toast';

export default function Dashboard() {
  const [cards, setCards] = useState([]);
  const [activeTable, setActiveTable] = useState(null);
  const [showUpload, setShowUpload] = useState(false);
  const [pendingQuery, setPendingQuery] = useState('');
  const [isBackendOnline, setIsBackendOnline] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(true);

  const { executeQuery, isLoading, loadingMessage } = useQuery();
  const { history, addQuery, getHistoryForLLM, selectQuery, clearHistory } = useConversation();
  const { schema, tables, refreshSchema, isLoading: schemaLoading } = useSchema();

  // Toggle theme
  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode);
    document.documentElement.classList.toggle('light', isDarkMode);
  };

  // Check backend health on mount
  useEffect(() => {
    const checkHealth = async () => {
      try {
        await healthCheck();
        setIsBackendOnline(true);
      } catch (err) {
        setIsBackendOnline(false);
      }
    };
    checkHealth();
  }, []);

  // Handle query submission
  const handleQuerySubmit = useCallback(async (query) => {
    // Add loading card
    const loadingId = Date.now();
    setCards(prev => [{
      id: loadingId,
      query,
      isLoading: true,
    }, ...prev]);

    // Get conversation history for context
    const historyForLLM = getHistoryForLLM();

    // Execute query
    const result = await executeQuery(query, historyForLLM, activeTable);

    // Remove loading card
    setCards(prev => prev.filter(c => c.id !== loadingId));

    if (result.success) {
      // Add result card
      const newCard = {
        id: Date.now(),
        query,
        chartConfig: result.chartConfig,
        data: result.data,
        insight: result.insight,
        recommendation: result.recommendation,
        followUps: result.followUps,
        sqlUsed: result.sqlUsed,
      };

      setCards(prev => [newCard, ...prev]);
      addQuery(query, result);
      toast.success('Query executed successfully!');
    } else {
      // Show error but don't add card
      toast.error(result.error || 'Query failed');
    }
  }, [executeQuery, getHistoryForLLM, activeTable, addQuery]);

  // Handle follow-up suggestion click
  const handleFollowUp = useCallback((suggestion) => {
    setPendingQuery(suggestion);
    // Clear pending after a short delay (allows QueryBar to pick it up)
    setTimeout(() => setPendingQuery(''), 100);
    handleQuerySubmit(suggestion);
  }, [handleQuerySubmit]);

  // Handle card deletion
  const handleDeleteCard = useCallback((id) => {
    setCards(prev => prev.filter(c => c.id !== id));
  }, []);

  // Handle CSV upload
  const handleCsvUpload = useCallback(async (file) => {
    try {
      const result = await uploadCsv(file);
      if (result.success) {
        toast.success(`Uploaded ${result.row_count} rows to "${result.table_name}"`);
        refreshSchema();
        setActiveTable(result.table_name);
        setShowUpload(false);

        // Auto-generate starter charts for the uploaded data
        try {
          const analysis = await getAutoAnalysis(result.table_name);
          if (analysis.queries?.length) {
            toast('Generating insights from your data...', { icon: '✨' });
            for (const q of analysis.queries) {
              const loadingId = Date.now() + Math.random();
              setCards(prev => [{ id: loadingId, query: q, isLoading: true }, ...prev]);
              const qResult = await executeQuery(q, [], result.table_name);
              setCards(prev => prev.filter(c => c.id !== loadingId));
              if (qResult.success) {
                setCards(prev => [{
                  id: Date.now() + Math.random(),
                  query: q,
                  chartConfig: qResult.chartConfig,
                  data: qResult.data,
                  insight: qResult.insight,
                  recommendation: qResult.recommendation,
                  followUps: qResult.followUps,
                  sqlUsed: qResult.sqlUsed,
                }, ...prev]);
              }
            }
          }
        } catch (_) {
          // Starter charts are best-effort; don't block the user
        }
      } else {
        throw new Error(result.error);
      }
    } catch (err) {
      toast.error(err.message || 'Upload failed');
      throw err;
    }
  }, [refreshSchema, executeQuery]);

  // Handle history item selection
  const handleHistorySelect = useCallback((index) => {
    const entry = selectQuery(index);
    if (entry?.result) {
      // Restore dashboard to show this query's result
      setCards([{
        id: entry.id,
        query: entry.query,
        chartConfig: entry.result.chartConfig,
        data: entry.result.data,
        insight: entry.result.insight,
        recommendation: entry.result.recommendation,
        followUps: entry.result.followUps,
        sqlUsed: entry.result.sqlUsed,
      }]);
    }
  }, [selectQuery]);

  // Demo query chips
  const demoChips = [
    { label: "KPI Overview", query: "Show me the overall KPI summary cards for revenue, conversions, ROI and engagement" },
    { label: "Marketing Funnel", query: "Show me the marketing funnel from impressions to conversions" },
    { label: "Channel Radar", query: "Compare channels using a radar chart with ROI, engagement, and conversion metrics" },
    { label: "Campaign Heatmap", query: "Create a heatmap of ROI by campaign type and target audience" },
    { label: "ROI vs Cost", query: "Show bubble chart of campaigns with cost on X, ROI on Y, and revenue as bubble size" },
    { label: "Revenue Calendar", query: "Show daily revenue as a calendar heatmap" },
    { label: "Revenue Treemap", query: "Break down total revenue by channel and campaign type in a treemap" },
    { label: "Customer Journey", query: "Show a sankey diagram of customer flow from audience through channel to segment" },
    { label: "Trend Analysis", query: "Show dual axis chart with monthly revenue and acquisition cost trends" },
    { label: "ROI Distribution", query: "Show box plot of ROI distribution by campaign type" },
  ];

  return (
    <div className="flex h-screen bg-bg-primary">
      {/* Sidebar */}
      <Sidebar
        tables={tables}
        activeTable={activeTable}
        onTableSelect={setActiveTable}
        history={history}
        onHistorySelect={handleHistorySelect}
        onClearHistory={clearHistory}
        onUploadClick={() => setShowUpload(true)}
      />

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <div className="h-14 px-6 bg-bg-primary border-b border-bg-border flex items-center justify-between">
          <div className="font-mono text-[10px] tracking-[0.2em] uppercase text-text-muted">
            Dashboard / Analytics
          </div>
          <div className="flex items-center gap-4">
            {activeTable && (
              <span className="px-3 py-1 border border-bg-border text-text-secondary font-mono text-[11px] uppercase tracking-wider">
                {activeTable}
              </span>
            )}
            <button
              onClick={toggleTheme}
              className="p-2 border border-bg-border hover:border-text-muted transition-colors"
              title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDarkMode ? (
                <Sun size={14} strokeWidth={1.5} className="text-text-secondary" />
              ) : (
                <Moon size={14} strokeWidth={1.5} className="text-text-secondary" />
              )}
            </button>
          </div>
        </div>

        {/* Query Bar Section */}
        <header className="p-6 border-b border-bg-border">
          {!isBackendOnline && (
            <div className="mb-4 p-3 border border-danger rounded flex items-center gap-3">
              <AlertCircle size={16} strokeWidth={1.5} className="text-danger" />
              <span className="text-danger text-xs font-mono">
                Backend server is offline. Please start the server at http://localhost:8000
              </span>
              <button
                onClick={async () => {
                  try {
                    await healthCheck();
                    setIsBackendOnline(true);
                    toast.success('Backend is online!');
                  } catch {
                    toast.error('Still offline');
                  }
                }}
                className="ml-auto px-3 py-1 border border-danger text-danger hover:bg-danger hover:text-white text-[11px] font-mono uppercase tracking-wider transition-colors"
              >
                <RefreshCw size={12} className="inline mr-1" />
                Retry
              </button>
            </div>
          )}

          <QueryBar
            onSubmit={handleQuerySubmit}
            isLoading={isLoading}
            loadingMessage={loadingMessage}
            initialValue={pendingQuery}
          />
        </header>

        {/* Dashboard Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          {cards.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="w-16 h-16 border border-bg-border flex items-center justify-center mb-6">
                <BarChart3 size={32} strokeWidth={1} className="text-text-muted" />
              </div>
              <h2 className="text-2xl font-heading font-bold text-text-primary mb-2">
                No visualizations yet
              </h2>
              <p className="text-text-secondary text-sm max-w-md mb-8">
                Ask a question about your data to generate interactive charts and insights.
              </p>
              <div className="flex flex-wrap justify-center gap-2 max-w-4xl stagger-children">
                {demoChips.map(({ label, query }, index) => (
                  <button
                    key={query}
                    onClick={() => handleQuerySubmit(query)}
                    className="px-3 py-2 
                      bg-bg-elevated border border-bg-border
                      rounded-sm text-[11px] font-mono text-text-secondary
                      hover:border-accent hover:text-text-primary
                      transition-all duration-150
                      animate-fade-slide-up opacity-0"
                    style={{ animationDelay: `${index * 50}ms`, animationFillMode: 'forwards' }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="columns-1 xl:columns-2 gap-6 [column-fill:_balance]">
              {cards.map((card) => (
                <div key={card.id} className="mb-6 break-inside-avoid">
                  <DashboardCard
                    {...card}
                    onDelete={handleDeleteCard}
                    onFollowUp={handleFollowUp}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* CSV Upload Modal */}
      {showUpload && (
        <CsvUpload
          onUpload={handleCsvUpload}
          onClose={() => setShowUpload(false)}
        />
      )}
    </div>
  );
}
