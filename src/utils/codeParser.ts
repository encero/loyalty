import type { CodeFormat } from '../types';

/**
 * Detects the barcode format based on the code value pattern.
 * For manually entered codes, infers the format from the structure.
 * QR codes are typically detected by the scanner, not by pattern.
 */
export function detectBarcodeFormat(code: string): CodeFormat {
  // EAN-13: exactly 13 digits
  if (/^\d{13}$/.test(code)) return 'EAN13';

  // EAN-8: exactly 8 digits
  if (/^\d{8}$/.test(code)) return 'EAN8';

  // UPC-A: exactly 12 digits
  if (/^\d{12}$/.test(code)) return 'UPC';

  // CODE39: uppercase alphanumeric + special chars
  if (/^[A-Z0-9\-. $/+%]+$/.test(code) && code.length <= 43) return 'CODE39';

  // Default to CODE128 (handles any ASCII)
  return 'CODE128';
}

/**
 * Validates that a code value is valid for a specific barcode format.
 */
export function validateBarcodeValue(code: string, format: CodeFormat): boolean {
  switch (format) {
    case 'EAN13':
      return /^\d{13}$/.test(code);
    case 'EAN8':
      return /^\d{8}$/.test(code);
    case 'UPC':
      return /^\d{12}$/.test(code);
    case 'CODE39':
      return /^[A-Z0-9\-. $/+%]+$/.test(code);
    case 'CODE128':
      return code.length > 0 && code.length <= 80;
    case 'QR':
      return code.length > 0 && code.length <= 2953;
    default:
      return false;
  }
}
