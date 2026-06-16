import type { PhoneRule, ValidationSettings, ValidationError, TransactionRow, ColumnMapping } from '../types';

// Regular expression to check standard emails
const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;

/**
 * Strips all non-digit characters from a phone number string.
 * Optionally keeps a leading '+' sign.
 */
export function cleanPhoneNumber(phone: string): { digits: string; hasPlus: boolean } {
  const normalized = phone.trim();
  const hasPlus = normalized.startsWith('+');
  const digits = normalized.replace(/\D/g, '');
  return { digits, hasPlus };
}

/**
 * Validates a phone number based on dial code or country config
 */
export function validatePhone(
  phoneVal: string,
  countryVal: string,
  rules: PhoneRule[]
): { isValid: boolean; message: string; matchedRule?: PhoneRule } {
  if (!phoneVal) {
    return { isValid: false, message: 'Phone number is required' };
  }

  const { digits, hasPlus } = cleanPhoneNumber(phoneVal);

  if (digits.length < 5 || digits.length > 15) {
    return { isValid: false, message: 'Phone number must be between 5 and 15 digits' };
  }

  // 1. Try to find a rule matching the dial code
  let matchedRule: PhoneRule | undefined;
  if (hasPlus) {
    // Sort rules by dialCode length descending to match longest dial code first (e.g. +1246 vs +1)
    const sortedRules = [...rules].sort((a, b) => b.dialCode.length - a.dialCode.length);
    for (const rule of sortedRules) {
      const dialDigits = rule.dialCode.replace(/\D/g, '');
      if (digits.startsWith(dialDigits)) {
        matchedRule = rule;
        break;
      }
    }
  }

  // 2. If no rule matched by dial code, check country field
  if (!matchedRule && countryVal) {
    const normalizedCountry = countryVal.trim().toLowerCase();
    matchedRule = rules.find(
      r =>
        r.countryName.toLowerCase() === normalizedCountry ||
        r.countryCode.toLowerCase() === normalizedCountry
    );
  }

  // 3. Apply rule validation
  if (matchedRule) {
    const dialDigits = matchedRule.dialCode.replace(/\D/g, '');
    let localDigits = digits;

    // If phone starts with the dial code, extract local part for length validation
    if (digits.startsWith(dialDigits)) {
      localDigits = digits.slice(dialDigits.length);
    }

    // Check custom regex if provided
    if (matchedRule.regex) {
      try {
        const regex = new RegExp(matchedRule.regex);
        if (!regex.test(localDigits) && !regex.test(digits)) {
          return {
            isValid: false,
            message: `Phone number does not match format for ${matchedRule.countryName} (Regex mismatch)`,
            matchedRule,
          };
        }
      } catch (e) {
        // Fallback to length check if regex is invalid
      }
    }

    // Check digit length
    if (localDigits.length !== matchedRule.digitLength && digits.length !== matchedRule.digitLength) {
      return {
        isValid: false,
        message: `Invalid length for ${matchedRule.countryName}. Expected ${matchedRule.digitLength} local digits, found ${localDigits.length}`,
        matchedRule,
      };
    }

    return { isValid: true, message: 'Valid phone number', matchedRule };
  }

  // If no rule matches, default validation
  return {
    isValid: true,
    message: 'Valid (No specific country rule matched, passed general format check)',
  };
}

/**
 * Validates a date against a specific format template
 * Supported templates: YYYY-MM-DD, DD/MM/YYYY, MM/DD/YYYY
 */
export function validateDate(dateStr: string, format: string): { isValid: boolean; message: string } {
  if (!dateStr) {
    return { isValid: false, message: 'Date is required' };
  }

  const cleaned = dateStr.trim();
  let day = 0, month = 0, year = 0;
  let matches: RegExpMatchArray | null = null;

  // Regex and matching depending on configuration
  if (format === 'YYYY-MM-DD') {
    matches = cleaned.match(/^(\d{4})[-/. ](\d{1,2})[-/. ](\d{1,2})$/);
    if (matches) {
      year = parseInt(matches[1], 10);
      month = parseInt(matches[2], 10);
      day = parseInt(matches[3], 10);
    }
  } else if (format === 'DD/MM/YYYY') {
    matches = cleaned.match(/^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4})$/);
    if (matches) {
      day = parseInt(matches[1], 10);
      month = parseInt(matches[2], 10);
      year = parseInt(matches[3], 10);
    }
  } else if (format === 'MM/DD/YYYY') {
    matches = cleaned.match(/^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4})$/);
    if (matches) {
      month = parseInt(matches[1], 10);
      day = parseInt(matches[2], 10);
      year = parseInt(matches[3], 10);
    }
  } else {
    // Generic parse fallback
    const timestamp = Date.parse(cleaned);
    if (isNaN(timestamp)) {
      return { isValid: false, message: `Invalid date format. Expected ${format}` };
    }
    return { isValid: true, message: 'Valid date' };
  }

  if (!matches) {
    return { isValid: false, message: `Date must match format ${format}` };
  }

  // Semantic values validation
  if (month < 1 || month > 12) {
    return { isValid: false, message: 'Month must be between 1 and 12' };
  }
  if (year < 1900 || year > 2100) {
    return { isValid: false, message: 'Year must be between 1900 and 2100' };
  }

  // Days in month validation (accounting for leap year)
  const daysInMonth = [31, (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (day < 1 || day > daysInMonth[month - 1]) {
    return { isValid: false, message: `Invalid day ${day} for month ${month} in year ${year}` };
  }

  return { isValid: true, message: 'Valid date' };
}

/**
 * Validates a time against a specific format
 * Supported: HH:mm:ss, HH:mm, hh:mm A, hh:mm:ss A
 */
export function validateTime(timeStr: string, format: string): { isValid: boolean; message: string } {
  if (!timeStr) {
    return { isValid: false, message: 'Time is required' };
  }

  const cleaned = timeStr.trim();
  let hour = 0, minute = 0, second = 0;
  let isAmPm = false;

  let matches: RegExpMatchArray | null = null;

  if (format === 'HH:mm:ss') {
    matches = cleaned.match(/^(\d{1,2}):(\d{2}):(\d{2})$/);
    if (matches) {
      hour = parseInt(matches[1], 10);
      minute = parseInt(matches[2], 10);
      second = parseInt(matches[3], 10);
    }
  } else if (format === 'HH:mm') {
    matches = cleaned.match(/^(\d{1,2}):(\d{2})$/);
    if (matches) {
      hour = parseInt(matches[1], 10);
      minute = parseInt(matches[2], 10);
    }
  } else if (format === 'hh:mm A' || format === 'hh:mm:ss A') {
    isAmPm = true;
    const regex = format === 'hh:mm A' 
      ? /^(\d{1,2}):(\d{2})\s*(AM|PM|am|pm)$/i 
      : /^(\d{1,2}):(\d{2}):(\d{2})\s*(AM|PM|am|pm)$/i;
    matches = cleaned.match(regex);
    if (matches) {
      hour = parseInt(matches[1], 10);
      minute = parseInt(matches[2], 10);
      if (format === 'hh:mm:ss A') {
        second = parseInt(matches[3], 10);
      }
    }
  } else {
    // Fallback regex match for hour:minute
    matches = cleaned.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (!matches) {
      return { isValid: false, message: `Invalid time format. Expected ${format}` };
    }
    return { isValid: true, message: 'Valid time' };
  }

  if (!matches) {
    return { isValid: false, message: `Time must match format ${format}` };
  }

  // Hour validation
  if (isAmPm) {
    if (hour < 1 || hour > 12) {
      return { isValid: false, message: 'Hour must be between 1 and 12 for 12-hour format' };
    }
  } else {
    if (hour < 0 || hour > 23) {
      return { isValid: false, message: 'Hour must be between 0 and 23 for 24-hour format' };
    }
  }

  // Minute validation
  if (minute < 0 || minute > 59) {
    return { isValid: false, message: 'Minute must be between 0 and 59' };
  }

  // Second validation
  if (second < 0 || second > 59) {
    return { isValid: false, message: 'Second must be between 0 and 59' };
  }

  return { isValid: true, message: 'Valid time' };
}

/**
 * Validates a single row and compiles all encountered errors
 */
export function validateRow(
  row: TransactionRow,
  rowIndex: number,
  mapping: ColumnMapping,
  settings: ValidationSettings
): ValidationError[] {
  const errors: ValidationError[] = [];

  const getVal = (field: keyof ColumnMapping) => {
    const colName = mapping[field];
    return colName ? row[colName]?.trim() || '' : '';
  };

  // 1. Order ID (Required)
  const orderId = getVal('orderId');
  if (!orderId) {
    errors.push({
      row: rowIndex,
      column: mapping.orderId,
      category: 'required',
      message: 'Order ID is required',
      value: '',
    });
  }

  // 2. Customer Name (Required)
  const customerName = getVal('customerName');
  if (!customerName) {
    errors.push({
      row: rowIndex,
      column: mapping.customerName,
      category: 'required',
      message: 'Customer Name is required',
      value: '',
    });
  }

  // 3. Customer Email
  const email = getVal('customerEmail');
  if (email && !EMAIL_REGEX.test(email)) {
    errors.push({
      row: rowIndex,
      column: mapping.customerEmail,
      category: 'email',
      message: 'Invalid email address format',
      value: email,
    });
  }

  // 4. Customer Phone & Country
  const phone = getVal('customerPhone');
  const country = getVal('country');
  if (phone) {
    const phoneRes = validatePhone(phone, country, settings.phoneRules);
    if (!phoneRes.isValid) {
      errors.push({
        row: rowIndex,
        column: mapping.customerPhone,
        category: 'phone',
        message: phoneRes.message,
        value: phone,
      });
    }
  }

  // 5. Order Date
  const date = getVal('orderDate');
  if (date) {
    const dateRes = validateDate(date, settings.dateFormat);
    if (!dateRes.isValid) {
      errors.push({
        row: rowIndex,
        column: mapping.orderDate,
        category: 'date',
        message: dateRes.message,
        value: date,
      });
    }
  }

  // 6. Order Time
  const time = getVal('orderTime');
  if (time) {
    const timeRes = validateTime(time, settings.timeFormat);
    if (!timeRes.isValid) {
      errors.push({
        row: rowIndex,
        column: mapping.orderTime,
        category: 'time',
        message: timeRes.message,
        value: time,
      });
    }
  }

  // 7. Product ID
  const productId = getVal('productId');
  if (!productId) {
    errors.push({
      row: rowIndex,
      column: mapping.productId,
      category: 'required',
      message: 'Product ID is required',
      value: '',
    });
  }

  // 8. Quantities and Prices Financial Integrity
  const qtyStr = getVal('quantity');
  const priceStr = getVal('unitPrice');
  const taxStr = getVal('taxRate');
  const totalStr = getVal('totalAmount');

  let qtyVal = NaN;
  let priceVal = NaN;
  let totalVal = NaN;

  // Numeric check: Quantity
  if (qtyStr) {
    qtyVal = Number(qtyStr);
    if (isNaN(qtyVal) || qtyVal <= 0 || !Number.isInteger(qtyVal)) {
      errors.push({
        row: rowIndex,
        column: mapping.quantity,
        category: 'numeric',
        message: 'Quantity must be a positive integer',
        value: qtyStr,
      });
    }
  } else {
    errors.push({
      row: rowIndex,
      column: mapping.quantity,
      category: 'required',
      message: 'Quantity is required',
      value: '',
    });
  }

  // Numeric check: Unit Price
  if (priceStr) {
    priceVal = Number(priceStr);
    if (isNaN(priceVal) || priceVal < 0) {
      errors.push({
        row: rowIndex,
        column: mapping.unitPrice,
        category: 'numeric',
        message: 'Unit price must be a non-negative number',
        value: priceStr,
      });
    }
  } else {
    errors.push({
      row: rowIndex,
      column: mapping.unitPrice,
      category: 'required',
      message: 'Unit price is required',
      value: '',
    });
  }

  // Numeric check: Total Amount
  if (totalStr) {
    totalVal = Number(totalStr);
    if (isNaN(totalVal) || totalVal < 0) {
      errors.push({
        row: rowIndex,
        column: mapping.totalAmount,
        category: 'numeric',
        message: 'Total amount must be a non-negative number',
        value: totalStr,
      });
    }
  } else {
    errors.push({
      row: rowIndex,
      column: mapping.totalAmount,
      category: 'required',
      message: 'Total amount is required',
      value: '',
    });
  }

  // Financial Integrity check: Total = Qty * Price + Tax
  if (!isNaN(qtyVal) && qtyVal > 0 && !isNaN(priceVal) && priceVal >= 0 && !isNaN(totalVal)) {
    const rawSubtotal = qtyVal * priceVal;
    let taxAmount = 0;

    if (taxStr) {
      const cleanTax = taxStr.trim();
      if (cleanTax.endsWith('%')) {
        const pct = parseFloat(cleanTax.slice(0, -1));
        if (!isNaN(pct)) {
          taxAmount = rawSubtotal * (pct / 100);
        } else {
          errors.push({
            row: rowIndex,
            column: mapping.taxRate,
            category: 'numeric',
            message: 'Invalid tax rate percentage format',
            value: taxStr,
          });
        }
      } else {
        const val = Number(cleanTax);
        if (!isNaN(val)) {
          taxAmount = val;
        } else {
          errors.push({
            row: rowIndex,
            column: mapping.taxRate,
            category: 'numeric',
            message: 'Invalid tax rate value format',
            value: taxStr,
          });
        }
      }
    }

    const calculatedTotal = rawSubtotal + taxAmount;
    const diff = Math.abs(calculatedTotal - totalVal);

    if (diff > settings.priceDeltaLimit) {
      errors.push({
        row: rowIndex,
        column: mapping.totalAmount,
        category: 'integrity',
        message: `Financial calculation mismatch. Calculated total of ${calculatedTotal.toFixed(2)} (Subtotal: ${rawSubtotal.toFixed(2)} + Tax: ${taxAmount.toFixed(2)}) differs from recorded total ${totalVal.toFixed(2)} by ${diff.toFixed(2)}`,
        value: totalStr,
      });
    }
  }

  // 9. Payment Details
  const method = getVal('paymentMethod');
  const txId = getVal('transactionId');

  if (method) {
    const isMethodAllowed = settings.allowedPaymentMethods.some(
      m => m.toLowerCase() === method.toLowerCase()
    );
    if (!isMethodAllowed) {
      errors.push({
        row: rowIndex,
        column: mapping.paymentMethod,
        category: 'payment',
        message: `Payment method '${method}' is not allowed. Choose from: ${settings.allowedPaymentMethods.join(', ')}`,
        value: method,
      });
    }

    // Require Transaction ID if payment is not cash
    const requiresTxId = method.toLowerCase() !== 'cash';
    if (requiresTxId && !txId) {
      errors.push({
        row: rowIndex,
        column: mapping.transactionId,
        category: 'payment',
        message: `Transaction ID is required for payment method '${method}'`,
        value: '',
      });
    }
  }

  return errors;
}
