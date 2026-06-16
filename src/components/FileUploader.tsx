import React, { useState, useRef } from 'react';
import { Upload, FileSpreadsheet, Settings2, ArrowRight } from 'lucide-react';

interface FileUploaderProps {
  onFileSelect: (file: File, options: { delimiter: string; splitSize: number }) => void;
  onLoadSample: (options: { splitSize: number }) => void;
}

export default function FileUploader({ onFileSelect, onLoadSample }: FileUploaderProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [delimiter, setDelimiter] = useState(''); // Empty string means auto-detect
  const [splitSize, setSplitSize] = useState(1000); // Default split size
  const [showConfig, setShowConfig] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.name.endsWith('.csv') || file.type === 'text/csv') {
        onFileSelect(file, { delimiter, splitSize });
      } else {
        alert('Please upload a valid CSV file.');
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      onFileSelect(file, { delimiter, splitSize });
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="uploader-container">
      <header className="page-header text-center">
        <h1 className="page-title main-heading">Transaction Validation & Data Chunking Hub</h1>
        <p className="page-description max-w-xl mx-auto">
          Ingest bulk transaction logs. Automatically validate records, verify country phone rules, flag pricing math issues, and slice large outputs into manageable chunk files.
        </p>
      </header>

      {/* Main Drag & Drop Zone */}
      <div
        className={`dropzone-card glass-panel ${isDragOver ? 'drag-active' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={triggerFileInput}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".csv"
          className="hidden-file-input"
        />
        
        <div className="dropzone-content">
          <div className="upload-icon-pulse">
            <Upload size={38} className="upload-icon text-accent animate-bounce" />
          </div>
          <h3>Drag and drop your transaction CSV here</h3>
          <p>Or click to browse from files</p>
          <span className="file-hint">Supports CSV files up to 250MB</span>
        </div>
      </div>

      {/* Config Toggle & Section */}
      <div className="uploader-config glass-panel">
        <button
          type="button"
          onClick={() => setShowConfig(!showConfig)}
          className="btn-link flex-center text-sm font-semibold mb-2"
        >
          <Settings2 size={16} className="mr-2" />
          {showConfig ? 'Hide Processing Configurations' : 'Show Processing Configurations'}
        </button>

        {showConfig && (
          <div className="config-form-grid animate-fade-in">
            <div className="form-group">
              <label>CSV Delimiter</label>
              <select value={delimiter} onChange={e => setDelimiter(e.target.value)}>
                <option value="">Auto-Detect Delimiter</option>
                <option value=",">Comma (,)</option>
                <option value=";">Semicolon (;)</option>
                <option value="&#9;">Tab (\t)</option>
              </select>
            </div>

            <div className="form-group">
              <label>Chunk Splitting Limit</label>
              <select value={splitSize} onChange={e => setSplitSize(parseInt(e.target.value, 10))}>
                <option value="100">100 rows per chunk</option>
                <option value="500">500 rows per chunk</option>
                <option value="1000">1,000 rows per chunk (Recommended)</option>
                <option value="2000">2,000 rows per chunk</option>
                <option value="5000">5,000 rows per chunk</option>
                <option value="10000">10,000 rows per chunk</option>
                <option value="99999999">No Splitting (Single file export)</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Load Sample Section */}
      <div className="sample-loader-card glass-panel flex-between animate-fade-in">
        <div className="sample-text">
          <h4>Don't have a dataset ready?</h4>
          <p className="text-secondary text-sm">Load a synthetic mock transaction CSV with custom validation errors to preview the platform.</p>
        </div>
        <button
          type="button"
          onClick={() => onLoadSample({ splitSize })}
          className="btn btn-secondary flex-center btn-sm text-sm shrink-0"
        >
          <FileSpreadsheet size={16} className="mr-2" />
          Load Pre-seeded Demo CSV
          <ArrowRight size={14} className="ml-2" />
        </button>
      </div>
    </div>
  );
}
