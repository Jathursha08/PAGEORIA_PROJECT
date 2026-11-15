import * as pdfjs from 'pdfjs-dist/build/pdf.mjs';
pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

export async function countPdfPages(blobOrUri) {
  let blob = blobOrUri;
  if (typeof blobOrUri === 'string') {
    const response = await fetch(blobOrUri);
    if (!response.ok) throw new Error('Cannot read selected PDF.');
    blob = await response.blob();
  }
  if (!blob?.arrayBuffer) throw new Error('Cannot read selected PDF.');
  const job = pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) });
  try {
    const pdf = await job.promise;
    const count = pdf.numPages;
    if (!Number.isInteger(count) || count < 1) throw new Error('PDF contains no pages.');
    return count;
  } catch (error) {
    throw new Error(`Invalid or unreadable PDF: ${error.message}`);
  } finally {
    await job.destroy();
  }
}
