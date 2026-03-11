import React, { useState, useMemo } from 'react';
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';

const ROWS_PER_PAGE = 10;

export default function DataTable({ 
  data = [], 
  title = '',
}) {
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [currentPage, setCurrentPage] = useState(0);

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-80 text-dark-400">
        No data available
      </div>
    );
  }

  const columns = Object.keys(data[0] || {});

  const sortedData = useMemo(() => {
    if (!sortConfig.key) return data;
    
    return [...data].sort((a, b) => {
      const aVal = a[sortConfig.key];
      const bVal = b[sortConfig.key];
      
      // Handle null/undefined
      if (aVal == null) return 1;
      if (bVal == null) return -1;
      
      // Numeric sort
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortConfig.direction === 'asc' ? aVal - bVal : bVal - aVal;
      }
      
      // String sort
      const aStr = String(aVal).toLowerCase();
      const bStr = String(bVal).toLowerCase();
      
      if (sortConfig.direction === 'asc') {
        return aStr.localeCompare(bStr);
      }
      return bStr.localeCompare(aStr);
    });
  }, [data, sortConfig]);

  const paginatedData = useMemo(() => {
    const start = currentPage * ROWS_PER_PAGE;
    return sortedData.slice(start, start + ROWS_PER_PAGE);
  }, [sortedData, currentPage]);

  const totalPages = Math.ceil(data.length / ROWS_PER_PAGE);

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const formatValue = (value) => {
    if (value == null) return '-';
    if (typeof value === 'number') {
      return value.toLocaleString(undefined, { 
        maximumFractionDigits: 2 
      });
    }
    return String(value);
  };

  return (
    <div className="w-full">
      <div className="overflow-x-auto rounded-lg border border-dark-700">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-dark-800 border-b border-dark-700">
              {columns.map((col) => (
                <th
                  key={col}
                  onClick={() => handleSort(col)}
                  className="px-4 py-3 text-left font-medium text-dark-300 cursor-pointer
                    hover:bg-dark-700 transition-colors select-none"
                >
                  <div className="flex items-center gap-2">
                    <span className="truncate">{col}</span>
                    <div className="flex flex-col">
                      <ChevronUp 
                        size={12} 
                        className={`-mb-1 ${
                          sortConfig.key === col && sortConfig.direction === 'asc'
                            ? 'text-accent-500'
                            : 'text-dark-500'
                        }`}
                      />
                      <ChevronDown 
                        size={12} 
                        className={`-mt-1 ${
                          sortConfig.key === col && sortConfig.direction === 'desc'
                            ? 'text-accent-500'
                            : 'text-dark-500'
                        }`}
                      />
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginatedData.map((row, rowIndex) => (
              <tr 
                key={rowIndex}
                className={`
                  border-b border-dark-700 last:border-b-0
                  hover:bg-dark-800/50 transition-colors
                  ${rowIndex % 2 === 0 ? 'bg-dark-900/30' : ''}
                `}
              >
                {columns.map((col) => (
                  <td
                    key={col}
                    className="px-4 py-3 text-dark-200"
                  >
                    <span className="truncate block max-w-[200px]" title={formatValue(row[col])}>
                      {formatValue(row[col])}
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 px-2">
          <span className="text-sm text-dark-400">
            Showing {currentPage * ROWS_PER_PAGE + 1} - {Math.min((currentPage + 1) * ROWS_PER_PAGE, data.length)} of {data.length}
          </span>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(Math.max(0, currentPage - 1))}
              disabled={currentPage === 0}
              className="p-2 rounded-lg bg-dark-800 hover:bg-dark-700 
                disabled:opacity-50 disabled:cursor-not-allowed
                transition-colors"
            >
              <ChevronLeft size={16} />
            </button>
            
            <span className="text-sm text-dark-300 px-3">
              Page {currentPage + 1} of {totalPages}
            </span>
            
            <button
              onClick={() => setCurrentPage(Math.min(totalPages - 1, currentPage + 1))}
              disabled={currentPage >= totalPages - 1}
              className="p-2 rounded-lg bg-dark-800 hover:bg-dark-700 
                disabled:opacity-50 disabled:cursor-not-allowed
                transition-colors"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
