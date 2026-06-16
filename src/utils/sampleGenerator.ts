import type { PhoneRule } from '../types';

export interface SampleConfig {
  rowCount: number;
  errorRate: number; // Percentage of rows containing errors (0 to 100)
}

const MOCK_NAMES = [
  'Sophia Tan', 'Rajesh Patel', 'John Smith', 'Emma Watson', 'Aria Lim',
  'Amit Kumar', 'Sarah Jenkins', 'William Davis', 'Chloe Teo', 'Arjun Singh',
  'Michael Brown', 'Jessica Taylor', 'David Miller', 'James Wilson', 'Linda Martinez'
];

const MOCK_CATEGORIES = {
  'Electronics': [
    { name: 'Wireless Earbuds', price: 79.99 },
    { name: 'Mechanical Keyboard', price: 129.50 },
    { name: 'USB-C Docking Station', price: 89.00 },
    { name: 'Portable Power Bank', price: 39.99 }
  ],
  'Apparel': [
    { name: 'Organic Cotton Tee', price: 25.00 },
    { name: 'Waterproof Windbreaker', price: 95.00 },
    { name: 'Athletic Joggers', price: 45.00 }
  ],
  'Home & Living': [
    { name: 'Ergonomic Desk Chair', price: 249.00 },
    { name: 'Smart LED Desk Lamp', price: 49.99 },
    { name: 'Stainless Steel Water Bottle', price: 29.50 }
  ]
};

const MOCK_COUNTRIES = [
  { name: 'Singapore', code: 'SG', dial: '+65', ruleDigits: 8 },
  { name: 'India', code: 'IN', dial: '+91', ruleDigits: 10 },
  { name: 'United States', code: 'US', dial: '+1', ruleDigits: 10 },
  { name: 'United Kingdom', code: 'GB', dial: '+44', ruleDigits: 10 }
];

const PAYMENT_METHODS = ['Credit Card', 'PayPal', 'UPI', 'NetBanking', 'Cash'];

/**
 * Helper to generate mock rows
 */
export function generateSampleTransactions(config: SampleConfig): { content: string; csvRows: any[] } {
  const { rowCount, errorRate } = config;
  const rows: any[] = [];

  const headers = [
    'Order ID',
    'Customer Name',
    'Customer Email',
    'Customer Phone',
    'Country',
    'Order Date',
    'Order Time',
    'Product ID',
    'Product Name',
    'Category',
    'Quantity',
    'Unit Price',
    'Tax Rate',
    'Total Amount',
    'Payment Method',
    'Transaction ID'
  ];

  for (let i = 0; i < rowCount; i++) {
    const isErrorRow = Math.random() * 100 < errorRate;
    const orderNum = 1000 + i;
    const orderId = `TXN-${orderNum}`;
    
    // Choose customer & country
    const countryObj = MOCK_COUNTRIES[Math.floor(Math.random() * MOCK_COUNTRIES.length)];
    const customerName = MOCK_NAMES[Math.floor(Math.random() * MOCK_NAMES.length)];
    const emailPrefix = customerName.toLowerCase().replace(' ', '.');
    const customerEmail = `${emailPrefix}@example.com`;

    // Phone generation
    let customerPhone = '';
    if (isErrorRow && Math.random() < 0.2) {
      // Deliberate phone error: wrong length
      const incorrectLength = countryObj.ruleDigits === 8 ? 10 : 8;
      const digits = Array.from({ length: incorrectLength }, () => Math.floor(Math.random() * 10)).join('');
      customerPhone = `${countryObj.dial}${digits}`;
    } else {
      // Correct phone format
      const digits = Array.from({ length: countryObj.ruleDigits }, () => Math.floor(Math.random() * 10)).join('');
      customerPhone = `${countryObj.dial}${digits}`;
    }

    // Date & Time generation (Standard YYYY-MM-DD and HH:mm:ss)
    let orderDate = `2026-06-${String(Math.floor(Math.random() * 15) + 1).padStart(2, '0')}`;
    let orderTime = `${String(Math.floor(Math.random() * 12) + 9).padStart(2, '0')}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}:00`;

    if (isErrorRow && Math.random() < 0.2) {
      // Deliberate date/time format error
      if (Math.random() < 0.5) {
        orderDate = '2026/06/32'; // Invalid day
      } else {
        orderTime = '25:15:00'; // Invalid hour
      }
    }

    // Product generation
    const categories = Object.keys(MOCK_CATEGORIES) as (keyof typeof MOCK_CATEGORIES)[];
    const category = categories[Math.floor(Math.random() * categories.length)];
    const productsList = MOCK_CATEGORIES[category];
    const product = productsList[Math.floor(Math.random() * productsList.length)];
    
    const productId = `PROD-${category.substring(0, 3).toUpperCase()}-${String(Math.floor(Math.random() * 900) + 100)}`;
    const productName = product.name;
    const unitPrice = product.price;

    let quantity = Math.floor(Math.random() * 3) + 1;
    let taxRate = '7%';
    
    let subtotal = quantity * unitPrice;
    let taxAmount = subtotal * 0.07;
    let totalAmount = parseFloat((subtotal + taxAmount).toFixed(2));

    if (isErrorRow && Math.random() < 0.25) {
      // Deliberate financial integrity mismatch or quantity/price error
      const errType = Math.random();
      if (errType < 0.3) {
        totalAmount = parseFloat((totalAmount + 15.50).toFixed(2)); // Math mismatch
      } else if (errType < 0.6) {
        quantity = -1; // Invalid numeric quantity
      } else {
        taxRate = 'invalid-tax'; // Invalid tax format
      }
    }

    // Payment details
    let paymentMethod = PAYMENT_METHODS[Math.floor(Math.random() * PAYMENT_METHODS.length)];
    let transactionId = `TX-${Math.floor(Math.random() * 9000000) + 1000000}`;

    if (paymentMethod === 'Cash') {
      transactionId = ''; // Cash doesn't need Tx ID
    }

    if (isErrorRow && Math.random() < 0.2) {
      // Deliberate payment error
      if (Math.random() < 0.5) {
        paymentMethod = 'Bitcoin'; // Invalid/unsupported payment method
      } else {
        paymentMethod = 'Credit Card';
        transactionId = ''; // Missing Tx ID on card
      }
    }

    // Missing fields error
    let targetOrderId = orderId;
    if (isErrorRow && Math.random() < 0.15) {
      targetOrderId = ''; // Missing required Order ID
    }

    const rowObj: any = {
      'Order ID': targetOrderId,
      'Customer Name': customerName,
      'Customer Email': customerEmail,
      'Customer Phone': customerPhone,
      'Country': countryObj.name,
      'Order Date': orderDate,
      'Order Time': orderTime,
      'Product ID': productId,
      'Product Name': productName,
      'Category': category,
      'Quantity': String(quantity),
      'Unit Price': String(unitPrice.toFixed(2)),
      'Tax Rate': taxRate,
      'Total Amount': String(totalAmount.toFixed(2)),
      'Payment Method': paymentMethod,
      'Transaction ID': transactionId
    };

    rows.push(rowObj);
  }

  // Convert to CSV
  const csvContent = [
    headers.join(','),
    ...rows.map(row => 
      headers.map(h => {
        const val = row[h] || '';
        // Wrap in quotes if it contains commas
        if (val.includes(',')) return `"${val}"`;
        return val;
      }).join(',')
    )
  ].join('\n');

  return { content: csvContent, csvRows: rows };
}

/**
 * Returns default configuration for Singapore, India, US, and UK
 */
export function getDefaultPhoneRules(): PhoneRule[] {
  return [
    { id: 'sg', countryName: 'Singapore', countryCode: 'SG', dialCode: '+65', digitLength: 8, regex: '^[89]\\d{7}$' },
    { id: 'in', countryName: 'India', countryCode: 'IN', dialCode: '+91', digitLength: 10, regex: '^[6-9]\\d{9}$' },
    { id: 'us', countryName: 'United States', countryCode: 'US', dialCode: '+1', digitLength: 10, regex: '^\\d{10}$' },
    { id: 'gb', countryName: 'United Kingdom', countryCode: 'GB', dialCode: '+44', digitLength: 10, regex: '^7\\d{9}$' }
  ];
}
