// Reader-only tables: additive migration. Existing books, notes and profile stay intact.
import { getDb } from "./database";

let migrationPromise;
export function initReaderTables() {
  if (!migrationPromise)
    migrationPromise = (async () => {
      const db = await getDb();
      await db.execAsync(`
      CREATE TABLE IF NOT EXISTS ReaderPositions (
        book_id INTEGER PRIMARY KEY,
        format TEXT NOT NULL,
        position INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL,
        FOREIGN KEY(book_id) REFERENCES Books(id) ON DELETE CASCADE
      );
      CREATE TABLE IF NOT EXISTS ReaderHighlights (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        book_id INTEGER NOT NULL,
        format TEXT NOT NULL,
        start_offset INTEGER NOT NULL CHECK(start_offset >= 0),
        end_offset INTEGER NOT NULL CHECK(end_offset > start_offset),
        excerpt TEXT NOT NULL,
        color TEXT NOT NULL DEFAULT '#FFE68A',
        created_at TEXT NOT NULL,
        FOREIGN KEY(book_id) REFERENCES Books(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_reader_highlights_book ON ReaderHighlights(book_id);
    `);
      return db;
    })().catch((error) => {
      migrationPromise = null;
      throw error;
    });
  return migrationPromise;
}
export async function getReaderPosition(bookId) {
  const db = await initReaderTables();
  return db.getFirstAsync("SELECT * FROM ReaderPositions WHERE book_id = ?", [
    bookId,
  ]);
}
export async function saveReaderPosition(bookId, format, position) {
  const value = Math.max(0, Math.floor(Number(position) || 0));
  const db = await initReaderTables();
  await db.runAsync(
    `INSERT INTO ReaderPositions(book_id,format,position,updated_at) VALUES(?,?,?,?)
    ON CONFLICT(book_id) DO UPDATE SET format=excluded.format,position=excluded.position,updated_at=excluded.updated_at`,
    [bookId, format, value, new Date().toISOString()],
  );
}
export async function getReaderHighlights(bookId) {
  const db = await initReaderTables();
  return db.getAllAsync(
    "SELECT * FROM ReaderHighlights WHERE book_id=? ORDER BY start_offset ASC,id ASC",
    [bookId],
  );
}
export async function addReaderHighlight(
  bookId,
  format,
  start,
  end,
  excerpt,
  color,
) {
  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    end <= start ||
    !excerpt ||
    end - start !== excerpt.length
  )
    throw new Error("Invalid text selection");
  const db = await initReaderTables();
  await db.runAsync(
    "INSERT INTO ReaderHighlights(book_id,format,start_offset,end_offset,excerpt,color,created_at) VALUES(?,?,?,?,?,?,?)",
    [bookId, format, start, end, excerpt, color, new Date().toISOString()],
  );
}
export async function removeReaderHighlight(id, bookId) {
  const db = await initReaderTables();
  await db.runAsync("DELETE FROM ReaderHighlights WHERE id=? AND book_id=?", [
    id,
    bookId,
  ]);
}
