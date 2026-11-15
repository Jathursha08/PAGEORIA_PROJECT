import { colors } from '../constants/theme';
import * as pdfjs from "pdfjs-dist/build/pdf.mjs";
import { getDb } from "../database/database";
import {
  createQuote,
  getPdfHighlights,
  getQuotes,
  getPdfPageBookmarks,
  togglePdfPageBookmark,
} from "../database/databaseServices";

pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

const style = `

#pageoria-pdf {
  position: fixed;
  inset: 0;
  z-index: 999999;
  background: var(--reader-background, #f7f1e6);
  display: flex;
  flex-direction: column;
  font: 14px Arial, sans-serif;
  color: var(--reader-text, #26362e);
}
#pageoria-pdf * {
  box-sizing: border-box;
}
#pageoria-pdf button {
  border: 0;
  border-radius: 7px;
  padding: 9px 12px;
  cursor: pointer;
  background: var(--reader-surface, #e9d8b0);
  color: var(--reader-text, #243b35);
  font-weight: 600;
}
#pageoria-pdf button:disabled {
  opacity: .4;
  cursor: default;
}
#pageoria-pdf .top {
  background: var(--reader-accent, #253e36);
  color: var(--reader-accent-text, white);
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px;
  flex-wrap: wrap;
}
#pageoria-pdf .name {
  font-weight: bold;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
  min-width: 100px;
}
#pageoria-pdf .body {
  display: flex;
  flex: 1;
  min-height: 0;
  position: relative;
}
#pageoria-pdf .workspace {
  overflow: auto;
  flex: 1;
  text-align: center;
  padding: 14px 10px;
  overscroll-behavior: contain;
  touch-action: pan-x pan-y pinch-zoom;
}
#pageoria-pdf .pageField { width: 62px; padding: 7px; border-radius: 6px; border: 1px solid #afbdad; font: inherit; text-align: center; }
#pageoria-pdf .loadingMessage { position: absolute; left: 50%; top: 50%; transform: translate(-50%,-50%); background: #fffdf2; padding: 14px 20px; border-radius: 10px; box-shadow: 0 2px 12px #0002; z-index: 4; }
#pageoria-pdf .sheet {
  position: relative;
  margin: 0 auto 20px;
  background: white;
  box-shadow: 0 2px 14px #0002;
}
#pageoria-pdf .sheet canvas {
  display: block;
}
#pageoria-pdf .textLayer {
  position: absolute;
  inset: 0;
  overflow: hidden;
  line-height: 1;
  text-align: initial;
  opacity: 1;
  forced-color-adjust: none;
}
#pageoria-pdf .textLayer :is(span,br) {
  color: transparent;
  position: absolute;
  white-space: pre;
  cursor: text;
  transform-origin: 0% 0%;
}
#pageoria-pdf .textLayer ::selection {
  background: #63a8f777;
}
#pageoria-pdf .marks {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
#pageoria-pdf .mark {
  position: absolute;
  background: #ffe45b7a;
  mix-blend-mode: multiply;
}
#pageoria-pdf .sidebar {
  width: min(350px,38vw);
  min-width: 230px;
  border-left: 1px solid var(--reader-border, #ddd);
  background: var(--reader-surface, #fffcf5);
  overflow: auto;
  padding: 14px;
}
#pageoria-pdf .entry {
  padding: 10px;
  border-bottom: 1px solid var(--reader-border, #ddd);
  cursor: pointer;
  white-space: pre-wrap;
  line-height: 1.5;
}
#pageoria-pdf .entry small {
  display: block;
  color: #667;
}
#pageoria-pdf .selection {
  display: none;
  background: #fff3ca;
  padding: 9px;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
#pageoria-pdf .selection.show {
  display: flex;
}
@media(max-width:670px) {
  #pageoria-pdf .sidebar {
    position: absolute;
    right: 0;
    top: 0;
    bottom: 0;
    width: 85vw;
    min-width: 0;
    z-index: 3;
    box-shadow: 0 0 10px #0004;
  }
  #pageoria-pdf .sidebar.hidden {
    display: none;
  }
}
/* Professional reading chrome: page stays paper-white even in dark mode. */
#pageoria-pdf .top { min-height:58px; flex-wrap:nowrap; padding:8px 14px; background:var(--reader-surface);color:var(--reader-text); border-bottom:1px solid var(--reader-border); transition: transform .2s; }
#pageoria-pdf .name { font-family:Georgia,serif;font-size:16px; }
#pageoria-pdf .top button, #pageoria-pdf .floating button { min-width:40px;min-height:40px; background:transparent;border:1px solid var(--reader-border); border-radius:12px; }
#pageoria-pdf .top .back { border:0; }
#pageoria-pdf .floating { position:absolute; bottom:18px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:8px;border:1px solid var(--reader-border);border-radius:22px;padding:8px 12px;background:var(--reader-surface);box-shadow:0 10px 35px #0002;z-index:8;white-space:nowrap;transition:opacity .2s; }
#pageoria-pdf .floating .pageField {background:var(--reader-background);color:var(--reader-text);border:1px solid var(--reader-border)}
#pageoria-pdf .bottomSheet { position:absolute;bottom:0;left:50%;transform:translateX(-50%);width:min(470px,100%);max-height:75%;overflow:auto;background:var(--reader-surface);border:1px solid var(--reader-border);border-radius:22px 22px 0 0;padding:20px;box-shadow:0 -10px 45px #0003;z-index:12; }
#pageoria-pdf .bottomSheet.hidden, #pageoria-pdf .hidden {display:none !important}
#pageoria-pdf .settingsRow {display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 18px}
#pageoria-pdf .bottomSheet h3 {margin:8px 0 14px;font:600 20px Georgia,serif}
#pageoria-pdf .searchInput {width:100%;padding:12px;border:1px solid var(--reader-border);border-radius:12px;background:var(--reader-background);color:var(--reader-text)}
#pageoria-pdf .searchResults {max-height:38vh;overflow:auto;margin-top:10px}
#pageoria-pdf .searchResult {width:100%;display:block;margin:6px 0;text-align:left;white-space:normal}
#pageoria-pdf .selection { background:var(--reader-surface);border-bottom:1px solid var(--reader-border);padding:9px 12px; }
#pageoria-pdf .sidebar {position:absolute;top:0;right:0;bottom:0;width:min(380px,95vw);z-index:10;box-shadow:-8px 0 22px #0002}
#pageoria-pdf .sidebar.hidden {display:none}
#pageoria-pdf .workspace {padding:18px 12px 95px;scrollbar-width:thin; }
#pageoria-pdf.chromeHidden .top {display:flex}
#pageoria-pdf.chromeHidden .top button:not(.back) {display:none}
#pageoria-pdf.chromeHidden .top .name {opacity:.7}
#pageoria-pdf .top .back {position:relative;z-index:2;background:var(--reader-surface);font-weight:650;border:1px solid var(--reader-border);padding:0 8px;min-width:44px;font-size:25px}
#pageoria-pdf .top .back {width:44px;height:44px;min-width:44px;display:flex;align-items:center;justify-content:center;border-radius:14px;padding:0;line-height:1;font-family:Arial,sans-serif;font-size:24px;box-shadow:0 2px 5px #0000000b;cursor:pointer}
#pageoria-pdf .top .back:focus-visible {outline:2px solid var(--reader-text);outline-offset:2px}
#pageoria-pdf.chromeHidden .workspace {padding-bottom:20px}
#pageoria-pdf.chromeHidden .floating {opacity:0;pointer-events:none}
#pageoria-pdf .loadError {color:#a84844;padding:16px}
@media(max-width:550px){#pageoria-pdf .top{padding:7px 9px}#pageoria-pdf .top button{padding:7px;min-width:36px}#pageoria-pdf .name{font-size:14px}#pageoria-pdf .floating{bottom:14px;gap:5px;padding:6px 8px}#pageoria-pdf .floating button{padding:8px}}


`;

function el(tag, cssClass, content) {
  const node = document.createElement(tag);

  if (cssClass) node.className = cssClass;

  if (content !== undefined) {
    node.textContent = String(content);
  }

  return node;
}

function btn(label, callback) {
  const button = el("button", "", label);
  button.type = "button";
  button.onclick = callback;
  return button;
}

export async function openPdfReader(blob, book) {
  document.getElementById("pageoria-pdf")?.remove();

  const bytes = new Uint8Array(await blob.arrayBuffer());

  const job = pdfjs.getDocument({
    data: bytes,
  });

  const pdf = await job.promise;
  const db = await getDb();

  // Automatically update the book's total page count.
  await db.runAsync(
    `UPDATE Books
     SET total_pages = ?,
         current_page = MIN(current_page, ?),
         updated_at = ?
     WHERE id = ?`,
    [pdf.numPages, pdf.numPages, new Date().toISOString(), book.id],
  );

  let pageNumber = Math.max(
    1,
    Math.min(pdf.numPages, Number(book.current_page) || 1),
  );

  let zoom = 1;
  let fitMode = "width";
  let pageHeight = 1;
  let pageWidth = 1;
  let wheelLocked = false;
  let startX = 0, startY = 0;
  let resizeTimer;
  let lastSelection = null;
  let renderTicket = 0;

  let highlights = await getPdfHighlights(book.id);

  let quotes = await getQuotes({
    bookId: book.id,
  });

  let bookmarks = await getPdfPageBookmarks(book.id);
  let autoHideTimer;
  let chromeHidden = false;
  let searchMatches = [];
  const previousOverflow = document.body.style.overflow;

  const root = el("div");
  root.style.setProperty('--reader-background', colors.background);
  root.style.setProperty('--reader-surface', colors.surface);
  root.style.setProperty('--reader-text', colors.text);
  root.style.setProperty('--reader-border', colors.border);
  root.style.setProperty('--reader-accent', colors.primary);
  root.style.setProperty('--reader-accent-text', colors.isDark ? colors.text : '#fffaf5');
  root.id = "pageoria-pdf";

  const stylesheet = el("style");
  stylesheet.textContent = style;
  root.appendChild(stylesheet);

  // Reader header: focused on reading, not permanent toolbars.
  const top = el('div', 'top');
  const closeButton = btn('←', close); closeButton.className = 'back'; closeButton.title = 'Back to book'; closeButton.setAttribute('aria-label', 'Back to book');
  const title = el('div', 'name', book.title || book.file_name || 'PDF');
  const bookmarkButton = btn('☆', () => toggleCurrentBookmark()); bookmarkButton.title='Bookmark this page';
  const searchButton = btn('⌕', () => openSheet('search')); searchButton.title='Search PDF';
  const savedButton = btn('☷', () => { sidebar.classList.toggle('hidden'); touchChrome(); }); savedButton.title='Saved items';
  const settingsButton = btn('⚙', () => openSheet('settings')); settingsButton.title='Reading settings';
  top.append(closeButton,title,bookmarkButton,searchButton,savedButton,settingsButton);

  const floating = el('div','floating');
  const prev = btn('‹', () => go(pageNumber - 1)); prev.setAttribute('aria-label','Previous page');
  const pageField = el('input','pageField'); pageField.type='number';pageField.min='1';pageField.max=String(pdf.numPages);pageField.value=String(pageNumber);pageField.setAttribute('aria-label','Go to page');
  const jump=()=>{const n=Number(pageField.value);if(Number.isInteger(n)&&n>=1&&n<=pdf.numPages)go(n);else pageField.value=String(pageNumber)};
  pageField.onchange=jump;pageField.onkeydown=e=>{if(e.key==='Enter'){jump();pageField.blur();}};
  const current=el('span','',`/ ${pdf.numPages}`);
  const next=btn('›',()=>go(pageNumber+1));next.setAttribute('aria-label','Next page');
  floating.append(prev,pageField,current,next);

  const panel = el('div','bottomSheet hidden');
  const panelTitle=el('h3','', 'Reading settings');
  const panelClose=btn('✕ Close',()=>panel.classList.add('hidden'));
  const settingsContent=el('div');
  panel.append(panelTitle,settingsContent,panelClose);
  const less=btn('− Zoom',()=>{fitMode='manual';zoom=Math.max(.5,zoom-.2);render();});
  const more=btn('+ Zoom',()=>{fitMode='manual';zoom=Math.min(4,zoom+.2);render();});
  const fitWidth=btn('Fit width',()=>{fitMode='width';render();});
  const fitPage=btn('Fit page',()=>{fitMode='page';render();});
  const reset=btn('Reset zoom',()=>{fitMode='width';zoom=1;render();});
  let scrollMode=true;
  const viewMode=btn('↕ Vertical / ↔ Swipe',()=>{scrollMode=!scrollMode;viewMode.textContent=scrollMode?'↕ Vertical / ↔ Swipe':'↔ Horizontal swipe';});
  const searchInput=el('input','searchInput');searchInput.placeholder='Search words in this PDF';searchInput.setAttribute('aria-label','Search PDF text');
  const searchRun=btn('Search',()=>runSearch(searchInput.value));
  searchInput.onkeydown=e=>{if(e.key==='Enter')runSearch(searchInput.value)};
  const searchResults=el('div','searchResults');
  function openSheet(kind) {
    panelTitle.textContent=kind==='search'?'Search in document':'Reading settings';
    settingsContent.replaceChildren();
    if(kind==='search') {
      const row=el('div','settingsRow');row.append(searchInput,searchRun);
      settingsContent.append(row,searchResults);
      searchInput.focus();
    } else {
      const row=el('div','settingsRow');row.append(less,more,fitWidth,fitPage,reset,viewMode);settingsContent.append(row);
      settingsContent.append(el('p','', 'Tip: drag to scroll, swipe horizontally to change pages. Select text to highlight, copy or save a line.'));
    }
    sidebar.classList.add('hidden');panel.classList.remove('hidden');touchChrome();
  }
  function touchChrome() {
    chromeHidden=false;root.classList.remove('chromeHidden');clearTimeout(autoHideTimer);
    if(panel.classList.contains('hidden')&&sidebar.classList.contains('hidden')&&!selectionBar.classList.contains('show')) autoHideTimer=setTimeout(()=>{chromeHidden=true;root.classList.add('chromeHidden');},2600);
  }
  async function toggleCurrentBookmark(){
    await togglePdfPageBookmark(book.id,pageNumber);bookmarks=await getPdfPageBookmarks(book.id);updateBookmark();drawSaved();touchChrome();
  }
  function updateBookmark(){bookmarkButton.textContent=bookmarks.some(b=>b.page_number===pageNumber)?'★':'☆';}
  async function runSearch(term){
    searchResults.replaceChildren();const needle=term.trim().toLocaleLowerCase();if(!needle)return;
    const status=el('p','', 'Searching document…');searchResults.append(status);
    const found=[];
    try {
      for(let i=1;i<=pdf.numPages;i++){
        const pg=await pdf.getPage(i);const content=await pg.getTextContent();
        const str=content.items.map(x=>x.str||'').join(' ');const at=str.toLocaleLowerCase().indexOf(needle);
        if(at>=0)found.push({page:i,excerpt:str.slice(Math.max(0,at-55),Math.min(str.length,at+needle.length+85))});
      }
      searchResults.replaceChildren(el('p','',`${found.length} matching pages`));
      for(const hit of found){const b=btn(`Page ${hit.page} · ${hit.excerpt}`,()=>{panel.classList.add('hidden');go(hit.page)});b.className='searchResult';searchResults.append(b)}
    }catch(error){searchResults.replaceChildren(el('p','loadError',error.message))}
  }

  // Text selection toolbar
  const selectionBar = el("div", "selection");

  const selectedText = el("span");
  selectedText.style.flex = "1";

  const highlightButton = btn("Highlight", () => saveHighlight());

  const quoteButton = btn("Save line", () => saveQuote());
  const copyButton = btn("Copy", () => copySelection());

  const cancelButton = btn("Cancel", () => clearSelection());

  selectionBar.append(selectedText, highlightButton, copyButton, quoteButton, cancelButton);

  // PDF content
  const body = el("div", "body");
  const workspace = el("div", "workspace");
  const sheet = el("div", "sheet");

  let canvas = el("canvas");
  const marks = el("div", "marks");
  const textLayer = el("div", "textLayer");

  sheet.append(canvas, marks, textLayer);
  workspace.append(sheet);
  const loadingMessage = el("div", "loadingMessage", "Loading PDF page…");
  loadingMessage.style.display = "none";
  workspace.append(loadingMessage);

  const sidebar = el("div", "sidebar");

  if (window.innerWidth < 671) {
    sidebar.classList.add("hidden");
  }

  body.append(workspace, sidebar);
  body.append(floating,panel);
  root.append(top, selectionBar, body);

  document.body.append(root);
  document.body.style.overflow = "hidden";
  root.classList.add('chromeHidden'); chromeHidden=true;
  workspace.addEventListener("pointerup", event => {
    if (event.pointerType === 'mouse' && window.getSelection()?.toString()) return;
    if (event.pointerType === 'mouse' && event.detail > 1) return;
    if (chromeHidden) touchChrome();
  });
  // Wheel/vertical drag at the end of a page advances to its neighbour.
  workspace.addEventListener("wheel", (event) => {
    if (!scrollMode || event.ctrlKey || wheelLocked) return;
    const atEnd = workspace.scrollTop + workspace.clientHeight >= workspace.scrollHeight - 3;
    const atStart = workspace.scrollTop <= 3;
    if ((event.deltaY > 18 && atEnd && pageNumber < pdf.numPages) || (event.deltaY < -18 && atStart && pageNumber > 1)) {
      wheelLocked = true; go(pageNumber + (event.deltaY > 0 ? 1 : -1));
      setTimeout(() => { wheelLocked = false; }, 500);
    }
  }, { passive: true });
  workspace.addEventListener("touchstart", event => {
    if (event.touches.length === 1) { startX = event.touches[0].clientX; startY = event.touches[0].clientY; }
  }, { passive: true });
  workspace.addEventListener("touchend", event => {
    if (!event.changedTouches.length) return;
    const dx = event.changedTouches[0].clientX - startX;
    const dy = event.changedTouches[0].clientY - startY;
    if (Math.abs(dx) > 75 && Math.abs(dx) > Math.abs(dy) * 1.4 && (scrollMode === false || fitMode !== "manual")) {
      go(pageNumber + (dx < 0 ? 1 : -1));
    } else if (scrollMode && Math.abs(dy) > 65 && Math.abs(dx) < 55) {
      if (dy < 0 && workspace.scrollTop + workspace.clientHeight >= workspace.scrollHeight - 4) go(pageNumber + 1);
      if (dy > 0 && workspace.scrollTop <= 3) go(pageNumber - 1);
    }
  }, { passive: true });
  const onResize = () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { if (fitMode !== "manual") render(); }, 140); };
  window.addEventListener("resize", onResize);

  // Clear the current text selection
  function clearSelection() {
    lastSelection = null;

    selectionBar.classList.remove("show");

    window.getSelection()?.removeAllRanges();
  }

  // Detect selected PDF text
  function captureSelection() {
    const selection = window.getSelection();

    if (!selection || selection.isCollapsed || !selection.rangeCount) {
      return;
    }

    const range = selection.getRangeAt(0);

    if (!textLayer.contains(range.commonAncestorContainer)) {
      return;
    }

    const text = selection.toString().trim();

    if (!text) return;

    const base = sheet.getBoundingClientRect();

    const rects = [...range.getClientRects()]
      .filter((r) => r.width > 1 && r.height > 1)
      .map((r) => ({
        x: (r.left - base.left) / base.width,
        y: (r.top - base.top) / base.height,
        w: r.width / base.width,
        h: r.height / base.height,
      }));

    if (!rects.length) return;

    lastSelection = {
      text,
      rects,
      page: pageNumber,
    };

    selectedText.textContent =
      text.length > 110 ? `${text.slice(0, 110)}…` : text;

    selectionBar.classList.add("show");
    touchChrome();
  }

  workspace.addEventListener("mouseup", () => setTimeout(captureSelection, 0));

  workspace.addEventListener("keyup", captureSelection);

  async function copySelection(){
    if(!lastSelection)return;
    try { if(navigator.clipboard?.writeText) await navigator.clipboard.writeText(lastSelection.text); else { const t=document.createElement("textarea");t.value=lastSelection.text;document.body.append(t);t.select();if(!document.execCommand("copy"))throw new Error("Clipboard access denied");t.remove(); } clearSelection(); } catch(error){alert(`Could not copy: ${error.message}`)}
  }

  // Load saved highlights
  async function loadHighlights() {
    highlights = await getPdfHighlights(book.id);
    drawMarks();
    drawSaved();
  }

  // Draw highlighted areas over PDF
  function drawMarks() {
    marks.replaceChildren();

    const pageHighlights = highlights.filter(
      (item) => item.page_number === pageNumber,
    );

    for (const highlight of pageHighlights) {
      let rects = [];

      try {
        rects = JSON.parse(highlight.rects_json);
      } catch {
        rects = [];
      }

      for (const rect of rects) {
        const mark = el("div", "mark");

        Object.assign(mark.style, {
          left: `${rect.x * 100}%`,
          top: `${rect.y * 100}%`,
          width: `${rect.w * 100}%`,
          height: `${rect.h * 100}%`,
        });

        marks.appendChild(mark);
      }
    }
  }

  // Save selected text as a highlight
  async function saveHighlight() {
    if (!lastSelection) return;

    try {
      const selected = lastSelection;

      await db.runAsync(
        `INSERT INTO PdfHighlights
         (book_id, page_number, excerpt,
          rects_json, created_at)
         VALUES (?, ?, ?, ?, ?)`,
        [
          book.id,
          selected.page,
          selected.text,
          JSON.stringify(selected.rects),
          new Date().toISOString(),
        ],
      );

      clearSelection();
      await loadHighlights();
    } catch (error) {
      alert(`Highlight failed: ${error.message}`);
    }
  }

  // Save selected text to PAGEORIA Quotes
  async function saveQuote() {
    if (!lastSelection) return;

    try {
      await createQuote({
        book_id: book.id,
        quote_text: lastSelection.text,
        author: book.author || "",
        page_number: lastSelection.page,
        date_saved: new Date().toISOString().slice(0, 10),
      });

      quotes = await getQuotes({
        bookId: book.id,
      });

      clearSelection();
      drawSaved();

      alert("Saved to PAGEORIA Quotes.");
    } catch (error) {
      alert(`Could not save line: ${error.message}`);
    }
  }

  // Separate saved highlights / quotes panel
  function drawSaved() {
    const sideClose=btn("✕ Close",()=>sidebar.classList.add("hidden"));
    sidebar.replaceChildren(
      sideClose, el("h3", "", "Page bookmarks"),
    );
    for(const b of bookmarks){const entry=el("div","entry",`★ Page ${b.page_number}`);entry.onclick=()=>{go(b.page_number);sidebar.classList.add("hidden")};sidebar.appendChild(entry)}
    sidebar.append(el("h3", "", "Saved highlights"),
      el("p", "", `${highlights.length} highlights`),
    );

    for (const highlight of highlights) {
      const entry = el("div", "entry", highlight.excerpt);

      entry.appendChild(el("small", "", `Page ${highlight.page_number}`));

      entry.onclick = () => go(highlight.page_number);

      sidebar.appendChild(entry);
    }

    sidebar.appendChild(el("h3", "", "Favourite lines / Quotes"));

    for (const quote of quotes) {
      const entry = el("div", "entry", quote.quote_text);

      entry.appendChild(
        el(
          "small",
          "",
          quote.page_number ? `Page ${quote.page_number}` : "Saved quote",
        ),
      );

      entry.onclick = () => {
        if (quote.page_number) {
          go(quote.page_number);
        }
      };

      sidebar.appendChild(entry);
    }
  }

  // Remember only the last opened page, without reading-goal or analytics tracking.
  async function go(number) {
    if (number < 1 || number > pdf.numPages) {
      return;
    }

    pageNumber = number;
    pageField.value = String(number);
    clearSelection();

    await db.runAsync('UPDATE Books SET current_page = ? WHERE id = ?', [number, book.id]);
    render();
  }

  // Render PDF page and selectable text
  async function render() {
    const ticket = ++renderTicket;
    loadingMessage.style.display = "block";

    try {
      const page = await pdf.getPage(pageNumber);

      if (ticket !== renderTicket) return;

      const natural = page.getViewport({ scale: 1 });
      pageWidth = natural.width; pageHeight = natural.height;
      if (fitMode === "width") zoom = Math.max(0.1, (workspace.clientWidth - 24) / pageWidth);
      if (fitMode === "page") zoom = Math.max(0.1, Math.min((workspace.clientWidth - 24) / pageWidth, (workspace.clientHeight - 28) / pageHeight));
      const viewport = page.getViewport({ scale: zoom });

      const pixelRatio = window.devicePixelRatio || 1;

      const newCanvas = el("canvas");

      newCanvas.width = Math.round(viewport.width * pixelRatio);

      newCanvas.height = Math.round(viewport.height * pixelRatio);

      newCanvas.style.width = `${viewport.width}px`;

      newCanvas.style.height = `${viewport.height}px`;

      sheet.style.width = `${viewport.width}px`;

      sheet.style.height = `${viewport.height}px`;

      const context = newCanvas.getContext("2d");

      await page.render({
        canvasContext: context,
        canvas: newCanvas,
        viewport,
        transform:
          pixelRatio === 1 ? null : [pixelRatio, 0, 0, pixelRatio, 0, 0],
      }).promise;

      if (ticket !== renderTicket) return;

      canvas.replaceWith(newCanvas);
      canvas = newCanvas;

      textLayer.replaceChildren();

      textLayer.style.setProperty("--total-scale-factor", String(zoom));

      const textContent = await page.getTextContent();

      const layer = new pdfjs.TextLayer({
        textContentSource: textContent,
        container: textLayer,
        viewport,
      });

      await layer.render();

      if (ticket !== renderTicket) return;

      current.textContent = `Page ${pageNumber} of ${pdf.numPages}`;
      pageField.value = String(pageNumber);
      loadingMessage.style.display = "none";

      prev.disabled = pageNumber === 1;
      next.disabled = pageNumber === pdf.numPages;

      drawMarks();
      updateBookmark();
      touchChrome();

      workspace.scrollTop = 0;
    } catch (error) {
      if (ticket === renderTicket) {
        loadingMessage.style.display = "none";
        alert(`PDF page error: ${error.message}`);
      }
    }
  }

  // Close reader
  function close() {
    renderTicket++;

    window.removeEventListener("resize", onResize);
    clearTimeout(resizeTimer);
    clearTimeout(autoHideTimer);
    root.remove();

    document.body.style.overflow = previousOverflow;

    job.destroy().catch(() => {});
  }

  drawSaved();
  updateBookmark();
  await render();
}
