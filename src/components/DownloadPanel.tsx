import React, { useState } from 'react';
import type { TransactionRow, ValidationError, ColumnMapping } from '../types';
import { writeCSV, splitCSV, generateErrorReportCSV, downloadChunksAsZip, triggerFileDownload, triggerBlobDownload } from '../utils/csvHelper';
import { Download, FileDown, FolderArchive, FileCheck, CheckCircle2, AlertCircle } from 'lucide-react';

interface DownloadPanelProps {
  data: TransactionRow[];
  errors: ValidationError[];
  headers: string[];
  mapping?: ColumnMapping;
  fileName: string;
  splitSize: number;
}

export default function DownloadPanel({
  data,
  errors,
  headers,
  fileName,
  splitSize,
}: DownloadPanelProps) {
  const [isCompilingZip, setIsCompilingZip] = useState(false);

  // Derive error row indices
  const errorRowIndexes = React.useMemo(() => {
    return new Set(errors.map(e => e.row));
  }, [errors]);

  // Clean data (rows that have zero errors)
  const cleanData = React.useMemo(() => {
    return data.filter((_, idx) => !errorRowIndexes.has(idx));
  }, [data, errorRowIndexes]);

  const baseFileName = fileName || 'transactions.csv';

  // Export cleaned dataset (only fully valid rows)
  const handleDownloadClean = () => {
    const csvContent = writeCSV(cleanData, headers);
    const outputName = `cleaned_${baseFileName}`;
    triggerFileDownload(csvContent, outputName);
  };

  // Export error log report
  const handleDownloadErrors = () => {
    if (errors.length === 0) return;
    const csvContent = generateErrorReportCSV(errors);
    const outputName = `validation_errors_${baseFileName}`;
    triggerFileDownload(csvContent, outputName);
  };

  // Export corrected dataset (all rows, incorporating edits)
  const handleDownloadFullCorrected = () => {
    const csvContent = writeCSV(data, headers);
    const outputName = `corrected_${baseFileName}`;
    triggerFileDownload(csvContent, outputName);
  };

  // Export split clean CSVs in a ZIP
  const handleDownloadSplitZip = async () => {
    if (cleanData.length === 0) return;
    setIsCompilingZip(true);

    try {
      const chunks = splitCSV(cleanData, headers, baseFileName, splitSize);
      const zipName = `split_chunks_${baseFileName.replace(/\.csv$/i, '')}.zip`;
      const zipBlob = await downloadChunksAsZip(chunks);
      triggerBlobDownload(zipBlob, zipName);
    } catch (e) {
      console.error('Error generating ZIP:', e);
      alert('Failed to compile ZIP file.');
    } finally {
      setIsCompilingZip(false);
    }
  };

  const hasErrors = errors.length > 0;

  return (
    <div className="download-panel-section glass-panel mt-4 animate-fade-in">
      <div className="panel-header mb-3">
        <h3>Export & Processing Center</h3>
        <p className="text-secondary text-xs">Download cleaned datasets, error logs, or split archives compiled in your browser.</p>
      </div>

      <div className="download-actions-grid">
        {/* Full cleaned data */}
        <div className="action-card glass-panel flex-between border-left-green">
          <div className="action-icon text-green">
            <FileCheck size={28} />
          </div>
          <div className="action-details mx-3 grow">
            <h4>Cleaned Dataset</h4>
            <p className="text-secondary text-xs">Valid transactions only ({cleanData.length.toLocaleString()} rows).</p>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm flex-center"
            disabled={cleanData.length === 0}
            onClick={handleDownloadClean}
          >
            <Download size={15} className="mr-2" /> Download
          </button>
        </div>

        {/* Full corrected dataset */}
        <div className="action-card glass-panel flex-between border-left-blue">
          <div className="action-icon text-blue">
            <CheckCircle2 size={28} />
          </div>
          <div className="action-details mx-3 grow">
            <h4>Corrected & Cleaned Ingest</h4>
            <p className="text-secondary text-xs">All processed records containing your inline edits ({data.length.toLocaleString()} rows).</p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm flex-center"
            onClick={handleDownloadFullCorrected}
          >
            <Download size={15} className="mr-2" /> Download
          </button>
        </div>

        {/* Error log */}
        <div className="action-card glass-panel flex-between border-left-red">
          <div className="action-icon text-red">
            <AlertCircle size={28} />
          </div>
          <div className="action-details mx-3 grow">
            <h4>Detailed Error Log</h4>
            <p className="text-secondary text-xs">Structured report listing all validation errors ({errors.length.toLocaleString()} items).</p>
          </div>
          <button
            type="button"
            className="btn btn-danger btn-sm flex-center"
            disabled={!hasErrors}
            onClick={handleDownloadErrors}
          >
            <FileDown size={15} className="mr-2" /> Export Log
          </button>
        </div>

        {/* Zipped chunks */}
        {splitSize < 99999999 && (
          <div className="action-card glass-panel flex-between border-left-accent">
            <div className="action-icon text-accent">
              <FolderArchive size={28} />
            </div>
            <div className="action-details mx-3 grow">
              <h4>Split Chunks Package</h4>
              <p className="text-secondary text-xs">
                Clean CSV rows split into chunks of {splitSize.toLocaleString()} rows each and packaged as a single ZIP.
              </p>
            </div>
            <button
              type="button"
              className={`btn btn-primary btn-sm flex-center ${isCompilingZip ? 'loading' : ''}`}
              disabled={cleanData.length === 0 || isCompilingZip}
              onClick={handleDownloadSplitZip}
            >
              {isCompilingZip ? (
                <>Compiling ZIP...</>
              ) : (
                <>
                  <FolderArchive size={15} className="mr-2" /> Package Chunks
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {hasErrors && (
        <div className="error-alert-banner flex-center mt-3 animate-pulse">
          <AlertCircle size={16} className="text-red mr-2" />
          <span className="text-xs text-red font-semibold">
            Caution: Your current dataset contains {errors.length.toLocaleString()} validation error(s). Please review and correct them using the inline grid editor to achieve a higher accuracy output.
          </span>
        </div>
      )}
    </div>
  );
}
