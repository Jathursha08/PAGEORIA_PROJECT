// Browser file storage is IndexedDB (no native FileSystem on web).
import { Alert } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { t } from '../i18n';
import { importBooks, getBooks } from '../database/databaseServices';
import { APP_VERSION } from '../constants/options';
import { todayISO } from './dates';
import { bookKey, CSV_TEMPLATE, normalizeImportedBook, parseBooksText } from './bookImport';
import { countPdfPages } from './pdfMetadata';
import { openPdfReader } from '../reader/pdfReader';

export const BOOK_FILE_EXTENSIONS = ['pdf','epub','txt','mobi','azw3','docx','doc','rtf','md','html','htm','fb2','cbz'];
const MAX_BOOK_BYTES = 150 * 1024 * 1024;
export const extensionOf = name => (String(name).split('.').pop() || '').toLowerCase();
export const mimeFor = name => ({pdf:'application/pdf', txt:'text/plain',epub:'application/epub+zip'})[extensionOf(name)] || 'application/octet-stream';
export function formatBytes(bytes) { const b=Number(bytes)||0; return b<1024?`${b} B`:b<1048576?`${(b/1024).toFixed(0)} KB`:`${(b/1048576).toFixed(1)} MB`; }
const DATABASE = 'pageoria-files';
const STORE = 'book-files';
function openStore() {
  return new Promise((resolve,reject)=>{
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded=()=>{ if(!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE); };
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}
async function dbAction(mode, callback) {
 const db = await openStore();
 try {
  return await new Promise((resolve, reject) => {
   const tx = db.transaction(STORE, mode);
   let result;
   const request = callback(tx.objectStore(STORE));
   request.onsuccess = () => { result = request.result; };
   request.onerror = () => reject(request.error || new Error('IndexedDB request failed'));
   tx.oncomplete = () => resolve(result);
   tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed'));
   tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
  });
 } finally { db.close(); }
}
export async function pickBookFile() {
 const result=await DocumentPicker.getDocumentAsync({type:'*/*',copyToCacheDirectory:true,multiple:false});
 if(result.canceled || !result.assets?.length)return null;
 const asset=result.assets[0];const ext=extensionOf(asset.name);
 if(!BOOK_FILE_EXTENSIONS.includes(ext)) throw new Error(t('Unsupported file type. Please choose a PDF, EPUB, TXT, MOBI, DOCX or similar book file.'));
 if((asset.size||0)>MAX_BOOK_BYTES)throw new Error('File exceeds the 150 MB limit.');
 const blob=asset.file || await (await fetch(asset.uri)).blob();
 const total_pages=ext==='pdf'?await countPdfPages(blob):null;
 return {name:asset.name,uri:asset.uri,size:blob.size,mime:asset.mimeType||blob.type||mimeFor(asset.name),blob,total_pages};
}
export async function storeBookFile(picked,bookId) {
 const file_path=`${bookId}-${Date.now()}.${extensionOf(picked.name)}`;
 const blob=picked.blob || await (await fetch(picked.uri)).blob();
 await dbAction('readwrite',store=>store.put(blob,file_path));
 return {file_name:picked.name,file_path,file_size:blob.size,file_mime:picked.mime,total_pages:picked.total_pages??null};
}
export async function removeStoredFile(file_path) {
 if (!file_path) return;
 await dbAction('readwrite', store => store.delete(file_path));
}
// IndexedDB is async: presence is checked again before opening.
export function storedFileExists(file_path) { return Boolean(file_path); }
export async function openBookFile(book) {
 if(!book?.file_path)throw new Error('No attached file.');
 const blob=await dbAction('readonly',store=>store.get(book.file_path));
 if(!blob)throw new Error('This file is not available in this browser.');
 if(extensionOf(book.file_name||book.file_path)==='pdf')return openPdfReader(blob,book);
 const url=URL.createObjectURL(blob);window.open(url,'_blank','noopener,noreferrer');
 setTimeout(()=>URL.revokeObjectURL(url),60000);
}
/* ----------------------------- import / export ----------------------------- */

// Pick a CSV/JSON file and add its books. Returns a summary, or null if cancelled.
export async function importBooksFromFile() {
  const res = await DocumentPicker.getDocumentAsync({
    type: ['text/csv', 'text/comma-separated-values', 'application/json', 'text/plain', 'application/vnd.ms-excel', '*/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (res.canceled || !res.assets?.length) return null;
  const asset = res.assets[0];
  const ext = extensionOf(asset.name);
  if (!['csv', 'json', 'txt', 'tsv'].includes(ext)) throw new Error(t('Please choose a .csv or .json file.'));

  let raw;
  try {
    raw = parseBooksText(asset.file ? await asset.file.text() : await (await fetch(asset.uri)).text());
  } catch (e) {
    throw new Error(`${t('Could not read that file.')} ${e.message || ''}`.trim());
  }
  if (raw.length === 0) throw new Error(t('No books were found in that file.'));

  const valid = [];
  let invalid = 0;
  const seen = new Set();
  let duplicatesInFile = 0;
  raw.forEach((r) => {
    const res2 = normalizeImportedBook(r);
    if (res2.error) { invalid += 1; return; }
    const key = bookKey(res2.book.title, res2.book.author);
    if (seen.has(key)) { duplicatesInFile += 1; return; }
    seen.add(key);
    valid.push(res2.book);
  });
  const { imported, duplicates } = await importBooks(valid);
  return { total: raw.length, imported, duplicates: duplicates + duplicatesInFile, invalid, fileName: asset.name };
}

async function writeAndShare(fileName, content, mimeType) {
 const url=URL.createObjectURL(new Blob([content],{type:mimeType}));
 const a=document.createElement('a');a.href=url;a.download=fileName;a.click();
 setTimeout(()=>URL.revokeObjectURL(url),60000);
}

export async function exportBooksAsJson() {
  const books = await getBooks({ sort: 'alpha' });
  const payload = {
    app: 'PAGEORIA',
    version: APP_VERSION,
    exported_at: new Date().toISOString(),
    books: books.map((b) => ({
      title: b.title, author: b.author, genre: b.genre, description: b.description, total_pages: b.total_pages,
      current_page: b.current_page, status: b.status, rating: b.rating, date_added: b.date_added, is_favourite: !!b.is_favourite,
    })),
  };
  await writeAndShare(`pageoria-books-${todayISO()}.json`, JSON.stringify(payload, null, 2), 'application/json', t('Export my books'));
  return books.length;
}

export async function shareCsvTemplate() {
  await writeAndShare('pageoria-import-template.csv', CSV_TEMPLATE, 'text/csv', t('Download CSV template'));
}

// Runs the import and shows a friendly summary. Returns the summary or null.
export async function runImportWithSummary(showToast) {
  try {
    const r = await importBooksFromFile();
    if (!r) return null;
    const lines = [t('{n} books added.', { n: r.imported })];
    if (r.duplicates) lines.push(t('{n} skipped (already on your shelf).', { n: r.duplicates }));
    if (r.invalid) lines.push(t('{n} skipped (missing title, author or a valid page count).', { n: r.invalid }));
    Alert.alert(t('Import complete'), lines.join('\n'));
    return r;
  } catch (e) {
    showToast(e.message || t('Import failed.'), 'error');
    return null;
  }
}
