import React, { useCallback, useState } from 'react';
import { Upload, FileSpreadsheet, X, Check } from 'lucide-react';
import Papa from 'papaparse';

export default function CsvUpload({ onUpload, onClose }) {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState(null);

  const handleFile = useCallback((selectedFile) => {
    if (!selectedFile) return;
    
    if (!selectedFile.name.endsWith('.csv')) {
      setError('Please upload a CSV file');
      return;
    }

    setFile(selectedFile);
    setError(null);

    // Parse preview with Papaparse
    Papa.parse(selectedFile, {
      preview: 5,
      header: true,
      complete: (results) => {
        setPreview({
          columns: results.meta.fields || [],
          rows: results.data,
        });
      },
      error: (err) => {
        setError(`Failed to parse CSV: ${err.message}`);
      },
    });
  }, []);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    handleFile(droppedFile);
  }, [handleFile]);

  const handleInputChange = useCallback((e) => {
    const selectedFile = e.target.files[0];
    handleFile(selectedFile);
  }, [handleFile]);

  const handleUpload = async () => {
    if (!file) return;
    
    setIsUploading(true);
    try {
      await onUpload(file);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 animate-fade-slide-up">
      <div className="bg-bg-surface border border-bg-border w-full max-w-2xl mx-4 max-h-[80vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-bg-border">
          <h2 className="text-base font-heading font-semibold text-text-primary flex items-center gap-3">
            <FileSpreadsheet size={16} strokeWidth={1.5} className="text-text-muted" />
            Upload CSV
          </h2>
          <button
            onClick={onClose}
            className="p-2 border border-transparent hover:border-bg-border transition-colors"
          >
            <X size={16} strokeWidth={1.5} className="text-text-muted" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {!file ? (
            /* Drop Zone */
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`
                border border-dashed p-12
                flex flex-col items-center justify-center
                transition-colors cursor-pointer
                ${isDragging
                  ? 'border-accent bg-bg-elevated'
                  : 'border-bg-border hover:border-text-muted'
                }
              `}
            >
              <input
                type="file"
                accept=".csv"
                onChange={handleInputChange}
                className="hidden"
                id="csv-upload"
              />
              <label htmlFor="csv-upload" className="cursor-pointer text-center">
                <Upload
                  size={32}
                  strokeWidth={1}
                  className={`mx-auto mb-4 ${isDragging ? 'text-text-primary' : 'text-text-muted'}`}
                />
                <p className="text-text-primary font-medium mb-2">
                  Drop your CSV file here
                </p>
                <p className="text-text-muted text-xs font-mono uppercase tracking-wider">
                  or click to browse
                </p>
              </label>
            </div>
          ) : (
            /* Preview */
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-bg-primary p-3 border border-bg-border">
                <div className="flex items-center gap-3">
                  <FileSpreadsheet size={16} strokeWidth={1.5} className="text-text-secondary" />
                  <span className="text-text-primary font-mono text-sm">{file.name}</span>
                  <span className="text-text-muted text-xs font-mono">
                    ({(file.size / 1024).toFixed(1)} KB)
                  </span>
                </div>
                <button
                  onClick={() => {
                    setFile(null);
                    setPreview(null);
                  }}
                  className="p-1 hover:bg-bg-elevated transition-colors"
                >
                  <X size={14} strokeWidth={1.5} className="text-text-muted" />
                </button>
              </div>

              {preview && (
                <div className="overflow-x-auto">
                  <p className="text-[10px] font-mono uppercase tracking-widest text-text-muted mb-3">
                    Preview (first 5 rows)
                  </p>
                  <table className="w-full text-xs font-mono">
                    <thead>
                      <tr className="border-b border-bg-border">
                        {preview.columns.map((col) => (
                          <th
                            key={col}
                            className="px-3 py-2 text-left text-text-muted uppercase tracking-wider"
                          >
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {preview.rows.map((row, i) => (
                        <tr key={i} className="border-b border-bg-border">
                          {preview.columns.map((col) => (
                            <td
                              key={col}
                              className="px-3 py-2 text-text-secondary truncate max-w-[150px]"
                            >
                              {row[col]}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {error && (
            <p className="mt-4 text-danger text-xs font-mono">{error}</p>
          )}
        </div>

        {/* Footer */}
        {file && (
          <div className="p-4 border-t border-bg-border flex justify-end gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-text-muted hover:text-text-primary 
                text-xs font-mono uppercase tracking-wider transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleUpload}
              disabled={isUploading}
              className="px-4 py-2 bg-accent text-bg-primary 
                disabled:bg-bg-border disabled:text-text-muted
                text-xs font-mono uppercase tracking-wider
                transition-colors flex items-center gap-2"
            >
              {isUploading ? (
                <>
                  <div className="w-3 h-3 border border-bg-primary border-t-transparent rounded-full animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Check size={14} strokeWidth={1.5} />
                  Upload
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
