export interface PhoneRule {
  countryName: string;
  countryCode: string;
  dialCode: string;
  digitLength: number;
  regex?: string;
  id: string;
}

export interface ValidationSettings {
  phoneRules: PhoneRule[];
  dateFormat: string;
  timeFormat: string;
  allowedPaymentMethods: string[];
  priceDeltaLimit: number; // Max allowed discrepancy between Quantity * UnitPrice + Tax and TotalAmount
}

export interface ValidationError {
  row: number; // 0-indexed row number from CSV (excluding header)
  column: string; // The header column key
  category: 'phone' | 'date' | 'time' | 'numeric' | 'email' | 'integrity' | 'payment' | 'required';
  message: string;
  value: string;
}

export interface TransactionRow {
  [key: string]: string;
}

export interface ColumnMapping {
  orderId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  country: string;
  orderDate: string;
  orderTime: string;
  productId: string;
  productName: string;
  category: string;
  quantity: string;
  unitPrice: string;
  taxRate: string; // optional tax percentage or amount
  totalAmount: string;
  paymentMethod: string;
  transactionId: string;
}

export interface ProcessedStats {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  processingTimeMs: number;
  errorCategoryCounts: Record<string, number>;
}
