import { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import FileUploader from './components/FileUploader';
import Dashboard from './components/Dashboard';
import RulesEditor from './components/RulesEditor';
import ErrorGrid from './components/ErrorGrid';
import DownloadPanel from './components/DownloadPanel';
import SampleGenerator from './components/SampleGenerator';
import type { TransactionRow, ValidationError, ValidationSettings, ColumnMapping, ProcessedStats } from './types';
import { validateRow } from './utils/validators';
import { parseCSV } from './utils/csvHelper';
import { getDefaultPhoneRules, generateSampleTransactions } from './utils/sampleGenerator';
import { Sun, Moon, Database } from 'lucide-react';

export default function App() {
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // CSV Data State
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState(0);
  const [headers, setHeaders] = useState<string[]>([]);
  const [data, setData] = useState<TransactionRow[]>([]);
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [stats, setStats] = useState<ProcessedStats>({
    totalRows: 0,
    validRows: 0,
    invalidRows: 0,
    processingTimeMs: 0,
    errorCategoryCounts: {}
  });

  // Settings state initialized with defaults
  const [settings, setSettings] = useState<ValidationSettings>({
    phoneRules: getDefaultPhoneRules(),
    dateFormat: 'YYYY-MM-DD',
    timeFormat: 'HH:mm:ss',
    allowedPaymentMethods: ['Credit Card', 'PayPal', 'UPI', 'NetBanking', 'Cash'],
    priceDeltaLimit: 0.05
  });

  // Dynamic Column Mapping state
  const [columnMapping, setColumnMapping] = useState<ColumnMapping>({
    orderId: 'Order ID',
    customerName: 'Customer Name',
    customerEmail: 'Customer Email',
    customerPhone: 'Customer Phone',
    country: 'Country',
    orderDate: 'Order Date',
    orderTime: 'Order Time',
    productId: 'Product ID',
    productName: 'Product Name',
    category: 'Category',
    quantity: 'Quantity',
    unitPrice: 'Unit Price',
    taxRate: 'Tax Rate',
    totalAmount: 'Total Amount',
    paymentMethod: 'Payment Method',
    transactionId: 'Transaction ID'
  });

  // Apply visual theme selection
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Dynamic Column Header Auto-detection
  const autoDetectMapping = (csvHeaders: string[]): ColumnMapping => {
    const mapField = (possibleNames: string[], defaultVal: string): string => {
      const match = csvHeaders.find(h =>
        possibleNames.some(p => h.toLowerCase().replace(/[\s_-]/g, '') === p.toLowerCase().replace(/[\s_-]/g, ''))
      );
      return match || (csvHeaders.includes(defaultVal) ? defaultVal : '');
    };

    return {
      orderId: mapField(['orderid', 'order_id', 'id', 'txnid', 'transactionid'], 'Order ID'),
      customerName: mapField(['customername', 'customer_name', 'name', 'clientname', 'buyer'], 'Customer Name'),
      customerEmail: mapField(['customeremail', 'email', 'emailaddress', 'mail'], 'Customer Email'),
      customerPhone: mapField(['customerphone', 'phone', 'telephone', 'mobile', 'contact'], 'Customer Phone'),
      country: mapField(['country', 'nation', 'region', 'location'], 'Country'),
      orderDate: mapField(['orderdate', 'date', 'txn_date'], 'Order Date'),
      orderTime: mapField(['ordertime', 'time', 'txn_time'], 'Order Time'),
      productId: mapField(['productid', 'product_id', 'itemid', 'sku'], 'Product ID'),
      productName: mapField(['productname', 'product_name', 'itemname', 'product'], 'Product Name'),
      category: mapField(['category', 'product_category', 'dept', 'department'], 'Category'),
      quantity: mapField(['quantity', 'qty', 'count', 'units'], 'Quantity'),
      unitPrice: mapField(['unitprice', 'price', 'unit_price', 'rate'], 'Unit Price'),
      taxRate: mapField(['taxrate', 'tax_rate', 'tax', 'vat'], 'Tax Rate'),
      totalAmount: mapField(['totalamount', 'total', 'amount', 'total_amount', 'sum'], 'Total Amount'),
      paymentMethod: mapField(['paymentmethod', 'payment_method', 'payment', 'paymentmode', 'type'], 'Payment Method'),
      transactionId: mapField(['transactionid', 'transaction_id', 'payment_txn_id', 'tx_id', 'gateway_id'], 'Transaction ID')
    };
  };

  // Perform whole-dataset validation run
  const runValidation = (records: TransactionRow[], mapping: ColumnMapping, currentSettings: ValidationSettings) => {
    const startTime = performance.now();
    const allErrors: ValidationError[] = [];
    const errorCounts: Record<string, number> = {
      required: 0,
      phone: 0,
      date: 0,
      time: 0,
      email: 0,
      numeric: 0,
      integrity: 0,
      payment: 0
    };

    // Validate each row
    records.forEach((row, index) => {
      const rowErrors = validateRow(row, index, mapping, currentSettings);
      if (rowErrors.length > 0) {
        allErrors.push(...rowErrors);
        // Tally category occurrences (once per category per row to prevent duplicate counts inflating charts)
        const categoriesInRow = new Set(rowErrors.map(e => e.category));
        categoriesInRow.forEach(cat => {
          errorCounts[cat] = (errorCounts[cat] || 0) + 1;
        });
      }
    });

    const endTime = performance.now();
    const duration = endTime - startTime;

    const errorRowIndexes = new Set(allErrors.map(e => e.row));
    const validCount = records.length - errorRowIndexes.size;

    setData(records);
    setErrors(allErrors);
    setStats({
      totalRows: records.length,
      validRows: validCount,
      invalidRows: errorRowIndexes.size,
      processingTimeMs: duration,
      errorCategoryCounts: errorCounts
    });
  };

  // Re-run validation whenever settings change
  useEffect(() => {
    if (data.length > 0) {
      runValidation(data, columnMapping, settings);
    }
  }, [settings, columnMapping]);

  // Handle uploaded file stream
  const handleFileSelect = async (file: File, options: { delimiter: string; splitSize: number }) => {
    try {
      setFileName(file.name);
      setFileSize(file.size);
      
      const fileText = await file.text();
      const parsed = await parseCSV(fileText, options.delimiter);
      
      setHeaders(parsed.headers);
      
      // Auto-detect and set active mappings
      const detectedMapping = autoDetectMapping(parsed.headers);
      setColumnMapping(detectedMapping);
      
      // Trigger initial validation
      runValidation(parsed.data, detectedMapping, settings);
    } catch (e) {
      console.error('File parsing failed:', e);
      alert('An error occurred while parsing the CSV. Check file structure.');
    }
  };

  // Handle generated or seed loaded data
  const handleLoadCSVContent = (csvText: string, name: string, sizeInBytes: number) => {
    setFileName(name);
    setFileSize(sizeInBytes);
    
    parseCSV(csvText).then(parsed => {
      setHeaders(parsed.headers);
      const detectedMapping = autoDetectMapping(parsed.headers);
      setColumnMapping(detectedMapping);
      runValidation(parsed.data, detectedMapping, settings);
      setCurrentTab('dashboard'); // Switch back to validator view
    }).catch(err => {
      console.error('Failed parsing generated CSV:', err);
    });
  };

  // Handle inline spreadsheet adjustments
  const handleRowEdit = (rowIndex: number, columnKey: string, newValue: string) => {
    const updatedData = [...data];
    updatedData[rowIndex] = {
      ...updatedData[rowIndex],
      [columnKey]: newValue
    };
    
    // Re-run validation immediately on updated records
    runValidation(updatedData, columnMapping, settings);
  };

  const handleClearData = () => {
    setData([]);
    setErrors([]);
    setHeaders([]);
    setFileName('');
    setFileSize(0);
    setStats({
      totalRows: 0,
      validRows: 0,
      invalidRows: 0,
      processingTimeMs: 0,
      errorCategoryCounts: {}
    });
  };

  const hasData = data.length > 0;

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        hasData={hasData}
      />

      {/* Main Container */}
      <main className="app-main-content">
        <header className="app-topbar">
          <div className="topbar-title-section">
            <Database size={18} className="text-secondary" />
            <h2>
              {hasData 
                ? `Active File: ${fileName}` 
                : currentTab === 'rules' 
                  ? 'Validation Config Engine' 
                  : currentTab === 'generator' 
                    ? 'Synthetic Log Generator' 
                    : 'Transaction Ingestion Engine'}
            </h2>
          </div>

          <div className="topbar-actions">
            {/* Theme Toggle */}
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="theme-toggle-btn"
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>

        {/* Scrollable View Area */}
        <div className="scroll-container">
          {currentTab === 'dashboard' && (
            <>
              {!hasData ? (
                <FileUploader
                  onFileSelect={handleFileSelect}
                  onLoadSample={() => {
                    // Generate sample dataset directly using default rules
                    const { content } = generateSampleTransactions({ rowCount: 150, errorRate: 25 });
                    const blobSize = new Blob([content], { type: 'text/csv' }).size;
                    handleLoadCSVContent(content, 'sample_transactions.csv', blobSize);
                  }}
                />
              ) : (
                <div className="dashboard-layout flex-column gap-4">
                  <Dashboard
                    stats={stats}
                    fileName={fileName}
                    fileSize={fileSize}
                    splitSize={99999999} // Pass large number if split is configured in DownloadPanel
                    onClear={handleClearData}
                  />
                  
                  <DownloadPanel
                    data={data}
                    errors={errors}
                    headers={headers}
                    mapping={columnMapping}
                    fileName={fileName}
                    splitSize={1000} // Default to split size 1000 rows/file
                  />

                  <ErrorGrid
                    data={data}
                    errors={errors}
                    mapping={columnMapping}
                    onRowEdit={handleRowEdit}
                  />
                </div>
              )}
            </>
          )}

          {currentTab === 'rules' && (
            <RulesEditor
              settings={settings}
              setSettings={setSettings}
            />
          )}

          {currentTab === 'generator' && (
            <SampleGenerator
              onLoadData={handleLoadCSVContent}
            />
          )}
        </div>
      </main>
    </div>
  );
}
