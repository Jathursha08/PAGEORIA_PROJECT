import { File } from 'expo-file-system';
import { PDFDocument } from 'pdf-lib';

export async function countPdfPages(uri) {
  if (!uri) throw new Error('PDF file cannot be accessed.');
  try {
    const data = await new File(uri).bytes();
    const pdf = await PDFDocument.load(data, { ignoreEncryption: false, updateMetadata: false });
    const count = pdf.getPageCount();
    if (!Number.isSafeInteger(count) || count < 1) throw new Error('No readable pages in PDF.');
    return count;
  } catch (error) {
    throw new Error(`Invalid, protected or inaccessible PDF: ${error.message}`);
  }
}
