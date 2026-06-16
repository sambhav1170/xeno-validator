import type { ProcessedStats } from '../types';
import { AlertCircle, CheckCircle, Database, Zap, FileJson } from 'lucide-react';

interface DashboardProps {
  stats: ProcessedStats;
  fileName: string;
  fileSize: number;
  splitSize: number;
  onClear: () => void;
}

export default function Dashboard({ stats, fileName, fileSize, splitSize, onClear }: DashboardProps) {
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const validPercent = stats.totalRows > 0 ? (stats.validRows / stats.totalRows) * 100 : 0;
  const invalidPercent = stats.totalRows > 0 ? (stats.invalidRows / stats.totalRows) * 100 : 0;

  // Donut chart math
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (validPercent / 100) * circumference;

  // Sort error counts for the bar chart
  const errorEntries = Object.entries(stats.errorCategoryCounts)
    .filter(([_, count]) => count > 0)
    .sort((a, b) => b[1] - a[1]);

  const maxErrorCount = errorEntries.length > 0 ? Math.max(...errorEntries.map(e => e[1])) : 1;

  // Calculate chunks count
  const estimatedChunks = Math.ceil(stats.validRows / splitSize) || 1;

  return (
    <div className="dashboard-stats animate-fade-in">
      {/* File Info Banner */}
      <div className="file-info-banner glass-panel flex-between mb-4">
        <div className="file-details">
          <Database className="file-db-icon text-accent" />
          <div>
            <h3>{fileName || 'demo_transactions.csv'}</h3>
            <p className="text-secondary text-sm">
              File Size: {fileSize ? formatBytes(fileSize) : 'N/A'} &bull; Delimiter: Auto &bull; Split Size: {splitSize >= 99999999 ? 'No splitting' : `${splitSize} rows/chunk`}
            </p>
          </div>
        </div>
        <button type="button" onClick={onClear} className="btn btn-secondary btn-sm">
          Reset / Upload New File
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="stats-kpi-grid">
        <div className="kpi-card glass-panel border-left-blue">
          <div className="kpi-icon-container bg-blue-tint text-blue">
            <Database size={20} />
          </div>
          <div className="kpi-info">
            <span className="kpi-label">Total Rows Parsed</span>
            <span className="kpi-value">{stats.totalRows.toLocaleString()}</span>
          </div>
        </div>

        <div className="kpi-card glass-panel border-left-green">
          <div className="kpi-icon-container bg-green-tint text-green">
            <CheckCircle size={20} />
          </div>
          <div className="kpi-info">
            <span className="kpi-label">Valid Records</span>
            <span className="kpi-value text-green">{stats.validRows.toLocaleString()}</span>
            <span className="kpi-subtext">({validPercent.toFixed(1)}% of total)</span>
          </div>
        </div>

        <div className="kpi-card glass-panel border-left-red">
          <div className="kpi-icon-container bg-red-tint text-red">
            <AlertCircle size={20} />
          </div>
          <div className="kpi-info">
            <span className="kpi-label">Invalid Records</span>
            <span className="kpi-value text-red">{stats.invalidRows.toLocaleString()}</span>
            <span className="kpi-subtext">({invalidPercent.toFixed(1)}% of total)</span>
          </div>
        </div>

        <div className="kpi-card glass-panel border-left-yellow">
          <div className="kpi-icon-container bg-yellow-tint text-yellow">
            <Zap size={20} />
          </div>
          <div className="kpi-info">
            <span className="kpi-label">Processing Time</span>
            <span className="kpi-value">{stats.processingTimeMs.toFixed(1)} ms</span>
            <span className="kpi-subtext">
              {stats.totalRows > 0 
                ? `${Math.round((stats.totalRows / stats.processingTimeMs) * 1000).toLocaleString()} rows/sec`
                : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Visual Analytics */}
      <div className="analytics-grid mt-4">
        {/* Circle Ratio Chart */}
        <div className="analytics-card glass-panel donut-card flex-center-column">
          <h3>Validation Accuracy Ratio</h3>
          <div className="donut-chart-container relative mt-4">
            <svg width="160" height="160" viewBox="0 0 120 120" className="donut-svg">
              {/* Background track */}
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="transparent"
                stroke="rgba(255, 255, 255, 0.05)"
                strokeWidth="10"
              />
              {/* Valid percentage arc */}
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="transparent"
                stroke="var(--color-green)"
                strokeWidth="10"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                transform="rotate(-90 60 60)"
                className="donut-fill-path"
              />
            </svg>
            <div className="donut-center-label">
              <span className="percent-num text-green">{validPercent.toFixed(0)}%</span>
              <span className="percent-label text-sm text-secondary">Clean</span>
            </div>
          </div>
          <div className="donut-legend flex-center mt-4">
            <span className="legend-item text-xs text-secondary flex-center mr-3">
              <span className="legend-dot bg-green" /> Clean ({stats.validRows})
            </span>
            <span className="legend-item text-xs text-secondary flex-center">
              <span className="legend-dot bg-red" /> Errors ({stats.invalidRows})
            </span>
          </div>
        </div>

        {/* Error Breakdown Chart */}
        <div className="analytics-card glass-panel error-distribution-card">
          <h3>Validation Error Categories</h3>
          {errorEntries.length === 0 ? (
            <div className="empty-chart flex-center-column">
              <CheckCircle size={36} className="text-green mb-2" />
              <p className="text-secondary font-semibold text-sm">Perfect Ingest! No validation issues found.</p>
            </div>
          ) : (
            <div className="error-bar-list mt-4">
              {errorEntries.map(([category, count]) => {
                const percentage = (count / maxErrorCount) * 100;
                const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
                
                // Color mapper for categories
                let colorClass = 'bar-fill-red';
                if (category === 'phone') colorClass = 'bar-fill-accent';
                else if (category === 'date' || category === 'time') colorClass = 'bar-fill-purple';
                else if (category === 'integrity') colorClass = 'bar-fill-yellow';
                else if (category === 'payment') colorClass = 'bar-fill-blue';

                return (
                  <div key={category} className="bar-row mb-3">
                    <div className="bar-label-group flex-between text-xs font-semibold mb-1">
                      <span className="category-label text-secondary">{capitalize(category)} Errors</span>
                      <span className="count-label">{count.toLocaleString()} occurrences</span>
                    </div>
                    <div className="bar-track">
                      <div
                        className={`bar-fill ${colorClass}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Chunking Summary */}
      {splitSize < 99999999 && stats.validRows > 0 && (
        <div className="chunking-alert-card glass-panel flex-center border-left-accent mt-4">
          <FileJson size={22} className="text-accent mr-3" />
          <div className="chunk-info">
            <h4 className="font-semibold text-sm">Automated File Chunking Ready</h4>
            <p className="text-secondary text-xs mt-1">
              Based on your configuration, the clean dataset ({stats.validRows.toLocaleString()} rows) will be automatically compiled into{' '}
              <strong className="text-accent">{estimatedChunks} subset CSV file{estimatedChunks > 1 ? 's' : ''}</strong> (max {splitSize.toLocaleString()} rows each) during export packaging.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
