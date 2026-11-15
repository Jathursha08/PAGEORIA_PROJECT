import { isValidISODate, todayISO } from './dates';
import { t } from '../i18n';

const isBlank = (v) => v === undefined || v === null || String(v).trim() === '';

export const isPositiveInt = (v) => /^\d+$/.test(String(v).trim()) && Number(v) > 0;
export const isNonNegativeInt = (v) => /^\d+$/.test(String(v).trim());

export function validateBook(f) {
  const e = {};
  if (isBlank(f.title)) e.title = t('Please enter the book title.');
  if (isBlank(f.author)) e.author = t('Please enter the author.');
  if (isBlank(f.genre)) e.genre = t('Please choose a genre.');
  if (isBlank(f.total_pages)) e.total_pages = t('Total pages is required.');
  else if (!isPositiveInt(f.total_pages)) e.total_pages = t('Enter a whole number greater than 0.');
  if (isBlank(f.status)) e.status = t('Choose a reading status.');
  if (!isValidISODate(f.date_added || '')) e.date_added = t('Use the format YYYY-MM-DD.');
  return e;
}

export function validateJournal(f) {
  const e = {};
  if (isBlank(f.title)) e.title = t('Give your entry a title.');
  if (!isValidISODate(f.entry_date || '')) e.entry_date = t('Use the format YYYY-MM-DD.');
  if (isBlank(f.thoughts)) e.thoughts = t('Write a few thoughts first.');
  return e;
}

export function validateQuote(f) {
  const e = {};
  if (isBlank(f.quote_text)) e.quote_text = t('Type the quote you want to keep.');
  if (!f.book_id) e.book_id = t('Select the related book.');
  if (!isValidISODate(f.date_saved || '')) e.date_saved = t('Use the format YYYY-MM-DD.');
  if (!isBlank(f.page_number) && !isPositiveInt(f.page_number)) e.page_number = t('Enter a valid page number.');
  return e;
}

export function validateReview(f) {
  const e = {};
  if (!f.book_id) e.book_id = t('Select the book you are reviewing.');
  if (!(Number(f.rating) >= 1)) e.rating = t('Choose a star rating.');
  if (isBlank(f.title)) e.title = t('Give your review a title.');
  if (isBlank(f.body)) e.body = t('Write your review.');
  if (!isValidISODate(f.date_reviewed || '')) e.date_reviewed = t('Use the format YYYY-MM-DD.');
  return e;
}

export function validateWishlist(f) {
  const e = {};
  if (isBlank(f.title)) e.title = t('Enter the book title.');
  if (isBlank(f.author)) e.author = t('Enter the author.');
  if (isBlank(f.genre)) e.genre = t('Choose a genre.');
  if (!isBlank(f.total_pages) && !isPositiveInt(f.total_pages)) e.total_pages = t('Enter a whole number greater than 0.');
  return e;
}

export function validateProfile(f) {
  const e = {};
  if (isBlank(f.display_name)) e.display_name = t('Please enter your reader name.');
  return e;
}
