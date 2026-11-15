// Reusable database service layer. Screens never write SQL — they call these functions.
import { getDb } from './database';
import { STATUS } from '../constants/options';
import {
  diffDays,
  nowISO,
  startOfWeekISO,
  addDays,
  todayISO,
  startOfYearISO,
} from '../utils/dates';
import { t } from '../i18n';

const like = (text) => `%${String(text).trim().replace(/[%_]/g, '')}%`;

export const hashIndex = (text, mod = 8) => {
  let h = 0;
  for (let i = 0; i < String(text).length; i += 1) h = (h * 31 + String(text).charCodeAt(i)) >>> 0;
  return h % mod;
};

/* ------------------------------------------------------------------ */
/* BOOKS                                                               */
/* ------------------------------------------------------------------ */

// Book completion is a manual status choice, not calculated reading progress.
function normalizeBook(input, previous = null) {
  const total = Number(input.total_pages);
  const status = input.status;
  const completedOn = status === STATUS.COMPLETED
    ? (input.date_completed ?? previous?.date_completed ?? todayISO())
    : null;
  return { total, current: 0, status, completedOn };
}

export async function getBooks({ search = '', genre = null, status = null, sort = 'recent', favouritesOnly = false } = {}) {
  const db = await getDb();
  const where = [];
  const params = [];
  if (search.trim()) {
    where.push('(title LIKE ? OR author LIKE ?)');
    params.push(like(search), like(search));
  }
  if (genre) {
    where.push('genre = ?');
    params.push(genre);
  }
  if (status) {
    where.push('status = ?');
    params.push(status);
  }
  if (favouritesOnly) where.push('is_favourite = 1');
  const order = {
    recent: 'date_added DESC, id DESC',
    alpha: 'title COLLATE NOCASE ASC',
    rating: 'rating DESC, title COLLATE NOCASE ASC',
  }[sort] || 'date_added DESC, id DESC';
  const sql = `SELECT * FROM Books ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY ${order}`;
  return db.getAllAsync(sql, params);
}

export async function getBookById(id) {
  const db = await getDb();
  return db.getFirstAsync('SELECT * FROM Books WHERE id = ?', [id]);
}

// Lightweight list for pickers
export async function getBooksLite() {
  const db = await getDb();
  return db.getAllAsync(
    `SELECT id, title, author, genre, total_pages, current_page, status, cover_uri, cover_color
     FROM Books ORDER BY title COLLATE NOCASE ASC`
  );
}

export async function getStatusCounts() {
  const db = await getDb();
  const rows = await db.getAllAsync('SELECT status, COUNT(*) AS n FROM Books GROUP BY status');
  const counts = { all: 0 };
  rows.forEach((r) => {
    counts[r.status] = r.n;
    counts.all += r.n;
  });
  return counts;
}

export async function createBook(input) {
  const db = await getDb();
  const now = nowISO();
  const { total, current, status, completedOn } = normalizeBook(input);
  const res = await db.runAsync(
    `INSERT INTO Books (title, author, genre, description, total_pages, current_page, status, rating,
       date_added, date_completed, cover_uri, cover_color, is_favourite, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.title.trim(), input.author.trim(), input.genre, (input.description || '').trim(),
      total, current, status, Number(input.rating) || 0, input.date_added || todayISO(), completedOn,
      input.cover_uri || null, Number.isInteger(input.cover_color) ? input.cover_color : hashIndex(input.title),
      input.is_favourite ? 1 : 0, now, now,
    ]
  );
  return res.lastInsertRowId;
}

export async function updateBook(id, input) {
  const db = await getDb();
  const previous = await getBookById(id);
  if (!previous) throw new Error(t('This book no longer exists.'));
  const { total, current, status, completedOn } = normalizeBook(input, previous);
  await db.runAsync(
    `UPDATE Books SET title = ?, author = ?, genre = ?, description = ?, total_pages = ?, current_page = ?,
       status = ?, rating = ?, date_added = ?, date_completed = ?, cover_uri = ?, cover_color = ?, updated_at = ?
     WHERE id = ?`,
    [
      input.title.trim(), input.author.trim(), input.genre, (input.description || '').trim(),
      total, current, status, Number(input.rating) || 0, input.date_added, completedOn,
      input.cover_uri || null, Number.isInteger(input.cover_color) ? input.cover_color : previous.cover_color,
      nowISO(), id,
    ]
  );
}

export async function deleteBook(id) {
  const db = await getDb();
  await db.withTransactionAsync(async () => {

    await db.runAsync('DELETE FROM Quotes WHERE book_id = ?', [id]);
    await db.runAsync('DELETE FROM Reviews WHERE book_id = ?', [id]);
    await db.runAsync('UPDATE JournalEntries SET book_id = NULL WHERE book_id = ?', [id]);
    await db.runAsync('DELETE FROM Books WHERE id = ?', [id]);
  });
}

// Attach (or clear, with null) the uploaded book file recorded for a book.
export async function setBookFile(id, info) {
  const db = await getDb();
  await db.runAsync(
    `UPDATE Books SET file_name = ?, file_path = ?, file_size = ?, file_mime = ?,
      total_pages = CASE WHEN ? > 0 THEN ? ELSE total_pages END,
      current_page = CASE WHEN ? > 0 THEN MIN(current_page, ?) ELSE current_page END, updated_at = ? WHERE id = ?`,
    [info?.file_name ?? null, info?.file_path ?? null, info?.file_size ?? null, info?.file_mime ?? null,
      info?.total_pages ?? null, info?.total_pages ?? null, info?.total_pages ?? null, info?.total_pages ?? null, nowISO(), id]
  );
}

const importKey = (title, author) => `${String(title).trim().toLowerCase().replace(/\s+/g, ' ')}|${String(author).trim().toLowerCase().replace(/\s+/g, ' ')}`;

// Bulk insert for the CSV/JSON importer. Books already on the shelf (same title + author) are skipped.
export async function importBooks(rows) {
  const db = await getDb();
  const existing = await db.getAllAsync('SELECT title, author FROM Books');
  const seen = new Set(existing.map((b) => importKey(b.title, b.author)));
  let imported = 0;
  let duplicates = 0;
  await db.withTransactionAsync(async () => {
    for (const row of rows) {
      const key = importKey(row.title, row.author);
      if (seen.has(key)) { duplicates += 1; continue; }
      await createBook(row);
      seen.add(key);
      imported += 1;
    }
  });
  return { imported, duplicates };
}

export async function toggleFavourite(id) {
  const db = await getDb();
  await db.runAsync('UPDATE Books SET is_favourite = 1 - is_favourite, updated_at = ? WHERE id = ?', [nowISO(), id]);
  const row = await db.getFirstAsync('SELECT is_favourite FROM Books WHERE id = ?', [id]);
  return !!row?.is_favourite;
}

/* ------------------------------------------------------------------ */
/* PDF HIGHLIGHTS (shared by Expo Go and Web PDF readers)              */
/* ------------------------------------------------------------------ */

// Lazily initialise only this add-on table, preserving existing databases.
// Both the Web and native PDF readers rely on this helper before writing highlights.
let pdfHighlightsTablePromise = null;
async function ensurePdfHighlightsTable() {
  if (!pdfHighlightsTablePromise) {
    pdfHighlightsTablePromise = (async () => {
      const db = await getDb();
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS PdfHighlights (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          book_id INTEGER NOT NULL,
          page_number INTEGER NOT NULL CHECK(page_number >= 1),
          excerpt TEXT NOT NULL,
          rects_json TEXT NOT NULL DEFAULT '[]',
          created_at TEXT NOT NULL,
          FOREIGN KEY(book_id) REFERENCES Books(id) ON DELETE CASCADE
        );
        CREATE INDEX IF NOT EXISTS idx_pdf_highlights_book_page
          ON PdfHighlights(book_id, page_number);
      `);
      return db;
    })().catch((error) => {
      pdfHighlightsTablePromise = null;
      throw error;
    });
  }
  return pdfHighlightsTablePromise;
}

// Public helper used when opening either PDF reader and refreshing saved marks.
// Initialisation is non-destructive and supports previously uploaded PDFs.
export async function getPdfHighlights(bookId) {
  const db = await ensurePdfHighlightsTable();
  return db.getAllAsync(
    'SELECT * FROM PdfHighlights WHERE book_id = ? ORDER BY page_number ASC, id ASC',
    [bookId],
  );
}

/* Reader bookmarks: separate from reading goals, sessions and statistics. */
let pdfBookmarksReady = null;
async function ensurePdfBookmarksTable() {
  if (!pdfBookmarksReady) {
    pdfBookmarksReady = (async () => {
      const db = await getDb();
      await db.execAsync(`CREATE TABLE IF NOT EXISTS PdfPageBookmarks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        book_id INTEGER NOT NULL,
        page_number INTEGER NOT NULL CHECK(page_number >= 1),
        created_at TEXT NOT NULL,
        UNIQUE(book_id, page_number),
        FOREIGN KEY(book_id) REFERENCES Books(id) ON DELETE CASCADE
      );`);
      return db;
    })().catch(error => { pdfBookmarksReady = null; throw error; });
  }
  return pdfBookmarksReady;
}

export async function getPdfPageBookmarks(bookId) {
  const db = await ensurePdfBookmarksTable();
  return db.getAllAsync('SELECT * FROM PdfPageBookmarks WHERE book_id = ? ORDER BY page_number', [bookId]);
}

export async function togglePdfPageBookmark(bookId, pageNumber) {
  const db = await ensurePdfBookmarksTable();
  const existing = await db.getFirstAsync('SELECT id FROM PdfPageBookmarks WHERE book_id = ? AND page_number = ?', [bookId, pageNumber]);
  if (existing) {
    await db.runAsync('DELETE FROM PdfPageBookmarks WHERE id = ?', [existing.id]);
    return false;
  }
  await db.runAsync('INSERT OR IGNORE INTO PdfPageBookmarks(book_id,page_number,created_at) VALUES (?,?,?)', [bookId, pageNumber, new Date().toISOString()]);
  return true;
}

/* ------------------------------------------------------------------ */
/* JOURNAL                                                             */
/* ------------------------------------------------------------------ */

export async function getJournalEntries({ search = '', bookId = null, order = 'newest' } = {}) {
  const db = await getDb();
  const where = [];
  const params = [];
  if (search.trim()) {
    where.push(`(j.title LIKE ? OR j.thoughts LIKE ? OR j.favourite_characters LIKE ? OR j.memorable_scenes LIKE ?
      OR j.feelings LIKE ? OR j.reflections LIKE ? OR b.title LIKE ?)`);
    for (let i = 0; i < 7; i += 1) params.push(like(search));
  }
  if (bookId) {
    where.push('j.book_id = ?');
    params.push(bookId);
  }
  const dir = order === 'oldest' ? 'ASC' : 'DESC';
  return db.getAllAsync(
    `SELECT j.*, b.title AS book_title, b.author AS book_author, b.genre AS book_genre, b.cover_uri, b.cover_color
     FROM JournalEntries j LEFT JOIN Books b ON b.id = j.book_id
     ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY j.entry_date ${dir}, j.id ${dir}`,
    params
  );
}

export async function createJournalEntry(input) {
  const db = await getDb();
  const now = nowISO();
  const res = await db.runAsync(
    `INSERT INTO JournalEntries (book_id, title, entry_date, thoughts, favourite_characters, memorable_scenes, feelings, reflections, mood, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [input.book_id || null, input.title.trim(), input.entry_date, input.thoughts.trim(), (input.favourite_characters || '').trim(),
      (input.memorable_scenes || '').trim(), (input.feelings || '').trim(), (input.reflections || '').trim(), input.mood || '', now, now]
  );
  return res.lastInsertRowId;
}

export async function updateJournalEntry(id, input) {
  const db = await getDb();
  await db.runAsync(
    `UPDATE JournalEntries SET book_id = ?, title = ?, entry_date = ?, thoughts = ?, favourite_characters = ?,
       memorable_scenes = ?, feelings = ?, reflections = ?, mood = ?, updated_at = ? WHERE id = ?`,
    [input.book_id || null, input.title.trim(), input.entry_date, input.thoughts.trim(), (input.favourite_characters || '').trim(),
      (input.memorable_scenes || '').trim(), (input.feelings || '').trim(), (input.reflections || '').trim(), input.mood || '', nowISO(), id]
  );
}

export async function deleteJournalEntry(id) {
  const db = await getDb();
  await db.runAsync('DELETE FROM JournalEntries WHERE id = ?', [id]);
}

export async function getJournalStats() {
  const db = await getDb();
  const row = await db.getFirstAsync(
    'SELECT COUNT(*) AS entries, COUNT(DISTINCT book_id) AS books FROM JournalEntries'
  );
  const mood = await db.getFirstAsync(
    `SELECT mood, COUNT(*) AS n FROM JournalEntries WHERE mood <> '' GROUP BY mood ORDER BY n DESC, mood LIMIT 1`
  );
  return { entries: row.entries, books: row.books, topMood: mood?.mood || '—' };
}

/* ------------------------------------------------------------------ */
/* QUOTES                                                              */
/* ------------------------------------------------------------------ */

export async function getQuotes({ search = '', bookId = null } = {}) {
  const db = await getDb();
  const where = [];
  const params = [];
  if (search.trim()) {
    where.push('(q.quote_text LIKE ? OR q.author LIKE ? OR q.note LIKE ? OR b.title LIKE ?)');
    for (let i = 0; i < 4; i += 1) params.push(like(search));
  }
  if (bookId) {
    where.push('q.book_id = ?');
    params.push(bookId);
  }
  return db.getAllAsync(
    `SELECT q.*, b.title AS book_title, b.author AS book_author, b.cover_uri, b.cover_color
     FROM Quotes q JOIN Books b ON b.id = q.book_id
     ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY q.date_saved DESC, q.id DESC`,
    params
  );
}

export async function getQuoteBooks() {
  const db = await getDb();
  return db.getAllAsync(
    `SELECT b.id, b.title, COUNT(q.id) AS n FROM Books b JOIN Quotes q ON q.book_id = b.id
     GROUP BY b.id ORDER BY b.title COLLATE NOCASE`
  );
}

export async function createQuote(input) {
  const db = await getDb();
  const now = nowISO();
  const res = await db.runAsync(
    `INSERT INTO Quotes (book_id, quote_text, author, note, page_number, date_saved, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [input.book_id, input.quote_text.trim(), (input.author || '').trim(), (input.note || '').trim(),
      input.page_number ? Number(input.page_number) : null, input.date_saved, now, now]
  );
  return res.lastInsertRowId;
}

export async function updateQuote(id, input) {
  const db = await getDb();
  await db.runAsync(
    `UPDATE Quotes SET book_id = ?, quote_text = ?, author = ?, note = ?, page_number = ?, date_saved = ?, updated_at = ? WHERE id = ?`,
    [input.book_id, input.quote_text.trim(), (input.author || '').trim(), (input.note || '').trim(),
      input.page_number ? Number(input.page_number) : null, input.date_saved, nowISO(), id]
  );
}

export async function deleteQuote(id) {
  const db = await getDb();
  await db.runAsync('DELETE FROM Quotes WHERE id = ?', [id]);
}

export async function getRandomQuote() {
  const db = await getDb();
  const rows = await db.getAllAsync(
    `SELECT q.*, b.title AS book_title FROM Quotes q JOIN Books b ON b.id = q.book_id ORDER BY q.id`
  );
  if (rows.length === 0) return null;
  // Stable "quote of the day": same quote all day, changes tomorrow
  const day = Math.floor(Date.now() / 86400000);
  return rows[day % rows.length];
}

/* ------------------------------------------------------------------ */
/* REVIEWS                                                             */
/* ------------------------------------------------------------------ */

export async function getReviews({ rating = null, bookId = null } = {}) {
  const db = await getDb();
  const where = [];
  const params = [];
  if (rating) {
    where.push('r.rating = ?');
    params.push(Number(rating));
  }
  if (bookId) {
    where.push('r.book_id = ?');
    params.push(bookId);
  }
  return db.getAllAsync(
    `SELECT r.*, b.title AS book_title, b.author AS book_author, b.cover_uri, b.cover_color, b.total_pages
     FROM Reviews r JOIN Books b ON b.id = r.book_id
     ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY r.date_reviewed DESC, r.id DESC`,
    params
  );
}

export async function createReview(input) {
  const db = await getDb();
  const now = nowISO();
  let id;
  await db.withTransactionAsync(async () => {
    const res = await db.runAsync(
      `INSERT INTO Reviews (book_id, rating, title, body, date_reviewed, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [input.book_id, Number(input.rating), input.title.trim(), input.body.trim(), input.date_reviewed, now, now]
    );
    id = res.lastInsertRowId;
    // If the book has no personal rating yet, use this review's rating.
    await db.runAsync('UPDATE Books SET rating = ? WHERE id = ? AND rating = 0', [Number(input.rating), input.book_id]);
  });
  return id;
}

export async function updateReview(id, input) {
  const db = await getDb();
  await db.runAsync(
    `UPDATE Reviews SET book_id = ?, rating = ?, title = ?, body = ?, date_reviewed = ?, updated_at = ? WHERE id = ?`,
    [input.book_id, Number(input.rating), input.title.trim(), input.body.trim(), input.date_reviewed, nowISO(), id]
  );
}

export async function deleteReview(id) {
  const db = await getDb();
  await db.runAsync('DELETE FROM Reviews WHERE id = ?', [id]);
}

export async function getReviewCounts() {
  const db = await getDb();
  const rows = await db.getAllAsync('SELECT rating, COUNT(*) AS n FROM Reviews GROUP BY rating');
  const counts = { all: 0 };
  rows.forEach((r) => {
    counts[r.rating] = r.n;
    counts.all += r.n;
  });
  return counts;
}

/* ------------------------------------------------------------------ */
/* WISHLIST                                                            */
/* ------------------------------------------------------------------ */

export async function getWishlist({ search = '' } = {}) {
  const db = await getDb();
  const params = [];
  let where = '';
  if (search.trim()) {
    where = 'WHERE title LIKE ? OR author LIKE ? OR genre LIKE ? OR reason LIKE ?';
    for (let i = 0; i < 4; i += 1) params.push(like(search));
  }
  return db.getAllAsync(`SELECT * FROM Wishlist ${where} ORDER BY created_at DESC, id DESC`, params);
}

export async function createWishlistItem(input) {
  const db = await getDb();
  const now = nowISO();
  const res = await db.runAsync(
    `INSERT INTO Wishlist (title, author, genre, reason, total_pages, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [input.title.trim(), input.author.trim(), input.genre, (input.reason || '').trim(),
      input.total_pages ? Number(input.total_pages) : null, now, now]
  );
  return res.lastInsertRowId;
}

export async function updateWishlistItem(id, input) {
  const db = await getDb();
  await db.runAsync(
    `UPDATE Wishlist SET title = ?, author = ?, genre = ?, reason = ?, total_pages = ?, updated_at = ? WHERE id = ?`,
    [input.title.trim(), input.author.trim(), input.genre, (input.reason || '').trim(),
      input.total_pages ? Number(input.total_pages) : null, nowISO(), id]
  );
}

export async function deleteWishlistItem(id) {
  const db = await getDb();
  await db.runAsync('DELETE FROM Wishlist WHERE id = ?', [id]);
}

export async function getWishlistItem(id) {
  const db = await getDb();
  return db.getFirstAsync('SELECT * FROM Wishlist WHERE id = ?', [id]);
}

// Creates the book and removes the wishlist entry in one transaction.
export async function moveWishlistItemToBookshelf(wishlistId, bookInput) {
  const db = await getDb();
  let bookId;
  await db.withTransactionAsync(async () => {
    bookId = await createBook(bookInput);
    await db.runAsync('DELETE FROM Wishlist WHERE id = ?', [wishlistId]);
  });
  return bookId;
}

/* ------------------------------------------------------------------ */
/* PROFILE                                                             */
/* ------------------------------------------------------------------ */

export async function getProfile() {
  const db = await getDb();
  return db.getFirstAsync('SELECT * FROM UserProfile WHERE id = 1');
}

export async function updateProfile(input) {
  const db = await getDb();
  await db.runAsync(
    `UPDATE UserProfile SET display_name = ?, intro = ?, favourite_genre = ?, updated_at = ? WHERE id = 1`,
    [input.display_name.trim(), (input.intro || '').trim(), input.favourite_genre || '', nowISO()]
  );
}

export async function updateProfilePhoto(photoUri) {
  const db = await getDb();
  await db.runAsync('UPDATE UserProfile SET photo_uri = ?, updated_at = ? WHERE id = 1', [photoUri || null, nowISO()]);
}

/* ------------------------------------------------------------------ */
/* Home data contains library information only. */
export async function getHomeData() {
  const db = await getDb();
  const counts = await getStatusCounts();
  const reading = await db.getAllAsync('SELECT * FROM Books WHERE status = ? ORDER BY updated_at DESC', [STATUS.READING]);
  const recent = await db.getAllAsync('SELECT * FROM Books ORDER BY date_added DESC, id DESC LIMIT 8');
  const favourites = await db.getAllAsync('SELECT * FROM Books WHERE is_favourite = 1 ORDER BY updated_at DESC LIMIT 10');
  const quote = await getRandomQuote();
  const profile = await getProfile();
  return { profile, counts, totalBooks: counts.all || 0, readingCount: counts[STATUS.READING] || 0,
    completedCount: counts[STATUS.COMPLETED] || 0, reading, recent, favourites, quote };
}
