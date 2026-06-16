import { useState } from 'react';
import { generateSampleTransactions } from '../utils/sampleGenerator';
import { triggerFileDownload } from '../utils/csvHelper';
import { FileSpreadsheet, Download, Zap, HelpCircle } from 'lucide-react';

interface SampleGeneratorProps {
  onLoadData: (csvContent: string, fileName: string, fileSize: number) => void;
}

export default function SampleGenerator({ onLoadData }: SampleGeneratorProps) {
  const [rowCount, setRowCount] = useState(250);
  const [errorRate, setErrorRate] = useState(20);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerate = (loadDirectly: boolean) => {
    setIsGenerating(true);
    setTimeout(() => {
      try {
        const { content } = generateSampleTransactions({ rowCount, errorRate });
        const fileName = `txn_sample_${rowCount}_rows_err${errorRate}.csv`;
        const sizeInBytes = new Blob([content], { type: 'text/csv' }).size;

        if (loadDirectly) {
          onLoadData(content, fileName, sizeInBytes);
        } else {
          triggerFileDownload(content, fileName);
        }
      } catch (e) {
        console.error('Error generating mock transactions:', e);
        alert('Failed to generate mock dataset.');
      } finally {
        setIsGenerating(false);
      }
    }, 400); // Small timeout for smooth animation
  };

  return (
    <div className="sample-generator-view animate-fade-in">
      <header className="page-header">
        <h1 className="page-title">Synthetic Transaction Data Generator</h1>
        <p className="page-description">Generate mock CSV datasets with configurable records and customized error distributions to run validation scenarios.</p>
      </header>

      <div className="generator-grid">
        {/* Main Settings Card */}
        <div className="generator-card glass-panel md:col-span-2">
          <div className="card-header-icon mb-4">
            <FileSpreadsheet className="section-icon text-accent" />
            <h2>Generator Parameters</h2>
          </div>

          <div className="form-rows mt-3">
            {/* Row Count Slider */}
            <div className="form-row">
              <div className="slider-header flex-between mb-2">
                <label className="font-semibold text-sm">Number of Rows</label>
                <span className="slider-badge bg-blue text-xs font-mono">{rowCount.toLocaleString()} transactions</span>
              </div>
              <input
                type="range"
                min="10"
                max="5000"
                step="10"
                value={rowCount}
                onChange={e => setRowCount(parseInt(e.target.value, 10))}
                className="generator-slider"
              />
              <div className="slider-labels flex-between text-xs text-secondary mt-1">
                <span>10</span>
                <span>1,000</span>
                <span>2,500</span>
                <span>5,000</span>
              </div>
            </div>

            {/* Error Rate Slider */}
            <div className="form-row mt-4">
              <div className="slider-header flex-between mb-2">
                <label className="font-semibold text-sm">Target Error Rate</label>
                <span className={`slider-badge text-xs font-mono ${errorRate > 40 ? 'bg-red' : errorRate > 10 ? 'bg-yellow' : 'bg-green'}`}>
                  {errorRate}% of rows
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={errorRate}
                onChange={e => setErrorRate(parseInt(e.target.value, 10))}
                className="generator-slider"
              />
              <div className="slider-labels flex-between text-xs text-secondary mt-1">
                <span>0% (Perfect Ingest)</span>
                <span>25%</span>
                <span>50%</span>
                <span>100% (All Error Rows)</span>
              </div>
            </div>
          </div>

          <div className="generator-actions flex-start gap-3 mt-4 pt-3 border-top">
            <button
              type="button"
              onClick={() => handleGenerate(true)}
              disabled={isGenerating}
              className={`btn btn-primary flex-center ${isGenerating ? 'loading' : ''}`}
            >
              <Zap size={16} className="mr-2" />
              Generate & Load Directly
            </button>

            <button
              type="button"
              onClick={() => handleGenerate(false)}
              disabled={isGenerating}
              className="btn btn-secondary flex-center"
            >
              <Download size={16} className="mr-2" />
              Generate & Download CSV
            </button>
          </div>
        </div>

        {/* Informational Card */}
        <div className="generator-card glass-panel card-info">
          <div className="card-header-icon mb-2">
            <HelpCircle className="section-icon text-purple" />
            <h2>Synthesized Errors</h2>
          </div>
          <p className="text-secondary text-xs leading-relaxed">
            The dataset builder dynamically aggregates a mix of international records. When errors are selected, it inserts:
          </p>
          <ul className="info-bullets text-xs mt-2 text-secondary">
            <li>
              <strong>Phone Formatting Errors:</strong> Triggers country-prefix length violations (e.g. 10-digit SG phone, 8-digit India phone).
            </li>
            <li>
              <strong>Date & Time Failures:</strong> Mismatches format templates, inserting months like index 13 or invalid calendar days like Feb 30.
            </li>
            <li>
              <strong>Pricing Integrity Discrepancies:</strong> Intentionally introduces mismatches where total cost &ne; Qty * UnitPrice + Tax.
            </li>
            <li>
              <strong>Missing Requirements:</strong> Omits key identifier fields like Order ID or Product ID.
            </li>
            <li>
              <strong>Payment System Anomaly:</strong> Submits disallowed card formats or blanks out Transaction IDs for digital gateways.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
