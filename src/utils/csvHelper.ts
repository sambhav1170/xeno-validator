import Papa from 'papaparse';
import JSZip from 'jszip';
import type { TransactionRow, ValidationError } from '../types';

/**
 * Parses a CSV string into an array of objects.
 * Auto-detects delimiter (comma, semicolon, tab).
 */
export function parseCSV(
  fileContent: string,
  delimiter?: string
): Promise<{ data: TransactionRow[]; headers: string[]; errors: any[] }> {
  return new Promise((resolve, reject) => {
    Papa.parse(fileContent, {
      header: true,
      skipEmptyLines: 'greedy',
      delimiter: delimiter || '',
      complete: (results) => {
        const headers = results.meta.fields || [];
        resolve({
          data: results.data as TransactionRow[],
          headers,
          errors: results.errors,
        });
      },
      error: (error: any) => {
        reject(error);
      },
    });
  });
}

/**
 * Serializes an array of objects back into a CSV string.
 */
export function writeCSV(data: any[], headers?: string[]): string {
  return Papa.unparse({
    fields: headers as string[],
    data: data,
  });
}

/**
 * Splits transaction records into chunks of size N.
 * Returns an array of CSV filenames and their text content.
 */
export function splitCSV(
  data: TransactionRow[],
  headers: string[],
  baseName: string,
  chunkSize: number
): { fileName: string; content: string }[] {
  const chunks: { fileName: string; content: string }[] = [];
  const totalRows = data.length;
  let part = 1;

  for (let i = 0; i < totalRows; i += chunkSize) {
    const chunkData = data.slice(i, i + chunkSize);
    const fileName = `${baseName.replace(/\.csv$/i, '')}_part_${part}.csv`;
    const content = writeCSV(chunkData, headers);
    chunks.push({ fileName, content });
    part++;
  }

  return chunks;
}

/**
 * Generates an error report CSV string from validation errors
 */
export function generateErrorReportCSV(errors: ValidationError[]): string {
  const rows = errors.map((e) => ({
    'Row Number': e.row + 2, // 1-indexed plus header line
    'Column Header': e.column || '(N/A)',
    'Error Category': e.category,
    'Message': e.message,
    'Invalid Value': e.value || '(Empty)',
  }));

  return writeCSV(rows, ['Row Number', 'Column Header', 'Error Category', 'Message', 'Invalid Value']);
}

/**
 * Generates a ZIP file containing split files in-memory and triggers a download.
 */
export async function downloadChunksAsZip(
  chunks: { fileName: string; content: string }[]
): Promise<Blob> {
  const zip = new JSZip();

  // Add each CSV chunk into the zip folder
  chunks.forEach((chunk) => {
    zip.file(chunk.fileName, chunk.content);
  });

  // Generate the zip binary blob
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  return zipBlob;
}

/**
 * Downloads a client-side text content file.
 */
export function triggerFileDownload(content: string, fileName: string, contentType = 'text/csv;charset=utf-8;') {
  const blob = new Blob([content], { type: contentType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', fileName);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Downloads a file from a Blob
 */
export function triggerBlobDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', fileName);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
