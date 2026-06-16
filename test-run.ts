import { generateSampleTransactions, getDefaultPhoneRules } from './src/utils/sampleGenerator';
import { parseCSV, splitCSV } from './src/utils/csvHelper';
import { validateRow } from './src/utils/validators';
import type { ColumnMapping, ValidationSettings } from './src/types';

async function main() {
  console.log('=== Step 1: Generating Sample Transaction CSV Data ===');
  // Generate 8 rows with 50% error rate so we have a mix of valid and invalid rows
  const { content } = generateSampleTransactions({ rowCount: 8, errorRate: 50 });
  console.log('--- Raw Generated CSV ---');
  console.log(content);
  console.log('-------------------------\n');

  console.log('=== Step 2: Parsing CSV ===');
  const parsed = await parseCSV(content);
  console.log(`Parsed ${parsed.data.length} records. Headers:`, parsed.headers.join(', '));

  console.log('\n=== Step 3: Validating Records ===');
  const mapping: ColumnMapping = {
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
  };

  const settings: ValidationSettings = {
    phoneRules: getDefaultPhoneRules(),
    dateFormat: 'YYYY-MM-DD',
    timeFormat: 'HH:mm:ss',
    allowedPaymentMethods: ['Credit Card', 'PayPal', 'UPI', 'NetBanking', 'Cash'],
    priceDeltaLimit: 0.05
  };

  const allErrors: any[] = [];
  parsed.data.forEach((row, idx) => {
    const rowErrors = validateRow(row, idx, mapping, settings);
    if (rowErrors.length > 0) {
      allErrors.push(...rowErrors);
      console.log(`❌ Row ${idx + 2} has errors:`);
      rowErrors.forEach(e => {
        console.log(`   - Column [${e.column}]: ${e.message} (Value: "${e.value}")`);
      });
    } else {
      console.log(`✅ Row ${idx + 2} is Clean.`);
    }
  });

  const errorRowIndexes = new Set(allErrors.map(e => e.row));
  const cleanRows = parsed.data.filter((_, idx) => !errorRowIndexes.has(idx));
  console.log(`\nValidation Summary: ${cleanRows.length} Clean rows, ${errorRowIndexes.size} Invalid rows.`);

  console.log('\n=== Step 4: Splitting Clean CSV Data into chunks of size 2 ===');
  const chunks = splitCSV(cleanRows, parsed.headers, 'test_transactions.csv', 2);
  console.log(`Generated ${chunks.length} chunks:`);
  chunks.forEach(c => {
    console.log(`\n--- Chunk File: ${c.fileName} ---`);
    console.log(c.content.trim());
  });
}

main().catch(err => {
  console.error('Test execution failed:', err);
});
