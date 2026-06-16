import React, { useState, useMemo } from 'react';
import type { TransactionRow, ValidationError, ColumnMapping } from '../types';
import { Search, AlertCircle, ChevronLeft, ChevronRight, Filter } from 'lucide-react';

interface ErrorGridProps {
  data: TransactionRow[];
  errors: ValidationError[];
  mapping: ColumnMapping;
  onRowEdit: (rowIndex: number, columnKey: string, newValue: string) => void;
}

const PAGE_SIZE = 50;

export default function ErrorGrid({ data, errors, mapping, onRowEdit }: ErrorGridProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'valid' | 'invalid'>('all');
  const [errorCategoryFilter, setErrorCategoryFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [editingCell, setEditingCell] = useState<{ rowIndex: number; columnKey: string } | null>(null);
  const [editValue, setEditValue] = useState('');

  // Map errors by row index for quick checks
  const errorsByRowAndCol = useMemo(() => {
    const map: Record<string, ValidationError> = {};
    errors.forEach(err => {
      map[`${err.row}:${err.column}`] = err;
    });
    return map;
  }, [errors]);

  // Set of row indexes that have errors
  const errorRowIndexes = useMemo(() => {
    return new Set(errors.map(e => e.row));
  }, [errors]);

  // Handle double click cell to edit
  const handleDoubleClick = (rowIndex: number, columnKey: string, currentValue: string) => {
    setEditingCell({ rowIndex, columnKey });
    setEditValue(currentValue || '');
  };

  // Save cell edit
  const handleSaveEdit = (rowIndex: number, columnKey: string) => {
    onRowEdit(rowIndex, columnKey, editValue);
    setEditingCell(null);
  };

  // Handle keys (Enter to save, Esc to cancel)
  const handleKeyDown = (e: React.KeyboardEvent, rowIndex: number, columnKey: string) => {
    if (e.key === 'Enter') {
      handleSaveEdit(rowIndex, columnKey);
    } else if (e.key === 'Escape') {
      setEditingCell(null);
    }
  };

  // Get list of columns in display order
  const displayColumns = useMemo(() => {
    return Object.values(mapping).filter(val => val !== '');
  }, [mapping]);

  // Filtered rows
  const filteredData = useMemo(() => {
    // 1. Reset page to 1 on filter/search change
    return data.map((row, idx) => ({ row, idx })).filter(({ row, idx }) => {
      // Search term match
      if (searchTerm) {
        const matchesSearch = Object.values(row).some(val => 
          val.toLowerCase().includes(searchTerm.toLowerCase())
        );
        if (!matchesSearch) return false;
      }

      // Valid/Invalid Tab filters
      const hasErrors = errorRowIndexes.has(idx);
      if (filterTab === 'valid' && hasErrors) return false;
      if (filterTab === 'invalid' && !hasErrors) return false;

      // Error Category filters
      if (errorCategoryFilter !== 'all') {
        const rowErrors = errors.filter(e => e.row === idx);
        const hasMatchingCategory = rowErrors.some(e => e.category === errorCategoryFilter);
        if (!hasMatchingCategory) return false;
      }

      return true;
    });
  }, [data, errors, errorRowIndexes, searchTerm, filterTab, errorCategoryFilter]);

  // Pagination bounds
  const totalItems = filteredData.length;
  const totalPages = Math.ceil(totalItems / PAGE_SIZE) || 1;
  const paginatedData = useMemo(() => {
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    return filteredData.slice(startIdx, startIdx + PAGE_SIZE);
  }, [filteredData, currentPage]);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  return (
    <div className="error-grid-section glass-panel mt-4 animate-fade-in">
      {/* Grid Controller Header */}
      <div className="grid-controllers">
        {/* Tab Filters */}
        <div className="tab-filters">
          <button
            className={`tab-btn ${filterTab === 'all' ? 'active' : ''}`}
            onClick={() => { setFilterTab('all'); setCurrentPage(1); }}
          >
            All Rows ({data.length})
          </button>
          <button
            className={`tab-btn tab-btn-green ${filterTab === 'valid' ? 'active' : ''}`}
            onClick={() => { setFilterTab('valid'); setCurrentPage(1); }}
          >
            Clean Only ({data.length - errorRowIndexes.size})
          </button>
          <button
            className={`tab-btn tab-btn-red ${filterTab === 'invalid' ? 'active' : ''}`}
            onClick={() => { setFilterTab('invalid'); setCurrentPage(1); }}
          >
            Errors Only ({errorRowIndexes.size})
          </button>
        </div>

        {/* Filters and Search controls */}
        <div className="filter-controls">
          <div className="search-bar-container">
            <Search className="search-icon" size={16} />
            <input
              type="text"
              placeholder="Search table rows..."
              value={searchTerm}
              onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            />
          </div>

          <div className="category-filter-select">
            <Filter className="filter-icon" size={14} />
            <select
              value={errorCategoryFilter}
              onChange={e => { setErrorCategoryFilter(e.target.value); setCurrentPage(1); }}
            >
              <option value="all">All Error Types</option>
              <option value="required">Missing Fields</option>
              <option value="phone">Phone Formats</option>
              <option value="date">Dates Checker</option>
              <option value="time">Time Checker</option>
              <option value="email">Email Syntax</option>
              <option value="numeric">Numbers/Values</option>
              <option value="integrity">Pricing Discrepancies</option>
              <option value="payment">Payment/Tx Codes</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grid table */}
      <div className="table-responsive-wrapper">
        <table className="grid-table">
          <thead>
            <tr>
              <th className="row-num-col">Row #</th>
              {displayColumns.map(col => (
                <th key={col}>{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginatedData.length === 0 ? (
              <tr>
                <td colSpan={displayColumns.length + 1} className="no-records-row">
                  No records match the current filters or search terms.
                </td>
              </tr>
            ) : (
              paginatedData.map(({ row, idx }) => {
                const rowHasError = errorRowIndexes.has(idx);

                return (
                  <tr key={idx} className={rowHasError ? 'row-with-errors' : ''}>
                    <td className="row-num-cell font-mono">{idx + 2}</td> {/* Row number in CSV */}
                    {displayColumns.map(col => {
                      const cellValue = row[col];
                      const errorKey = `${idx}:${col}`;
                      const cellError = errorsByRowAndCol[errorKey];
                      const isEditing = editingCell?.rowIndex === idx && editingCell?.columnKey === col;

                      return (
                        <td
                          key={col}
                          className={`grid-cell ${cellError ? 'cell-has-error' : ''}`}
                          onDoubleClick={() => handleDoubleClick(idx, col, cellValue)}
                          title={cellError ? cellError.message : 'Double-click cell to edit'}
                        >
                          {isEditing ? (
                            <div className="inline-editor flex-center">
                              <input
                                type="text"
                                value={editValue}
                                onChange={e => setEditValue(e.target.value)}
                                onBlur={() => handleSaveEdit(idx, col)}
                                onKeyDown={e => handleKeyDown(e, idx, col)}
                                autoFocus
                                className="inline-edit-input"
                              />
                            </div>
                          ) : (
                            <div className="cell-content flex-between">
                              <span className="cell-text">{cellValue || <span className="empty-value-placeholder">empty</span>}</span>
                              {cellError && (
                                <AlertCircle size={14} className="cell-error-icon text-red cursor-help" />
                              )}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Grid footer / Pagination */}
      <div className="grid-footer-pagination flex-between">
        <div className="pagination-info text-secondary text-xs">
          Showing <strong>{totalItems > 0 ? (currentPage - 1) * PAGE_SIZE + 1 : 0}</strong> to{' '}
          <strong>{Math.min(currentPage * PAGE_SIZE, totalItems)}</strong> of{' '}
          <strong>{totalItems.toLocaleString()}</strong> rows
        </div>

        <div className="pagination-controls flex-center">
          <button
            type="button"
            className="pagination-btn flex-center"
            disabled={currentPage === 1}
            onClick={() => handlePageChange(currentPage - 1)}
          >
            <ChevronLeft size={16} /> Prev
          </button>
          
          <span className="pagination-pages font-mono text-sm">
            Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
          </span>

          <button
            type="button"
            className="pagination-btn flex-center"
            disabled={currentPage === totalPages}
            onClick={() => handlePageChange(currentPage + 1)}
          >
            Next <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
