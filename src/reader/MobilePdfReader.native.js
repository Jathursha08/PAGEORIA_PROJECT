import React, { useEffect, useRef, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { WebView } from "react-native-webview";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Clipboard from "expo-clipboard";
import { colors, fonts, themedStyles } from '../constants/theme';
import { Directory, File, Paths } from "expo-file-system";

import { getDb } from "../database/database";
import { quoteScriptStyle } from '../utils/tamilText';
import {
  createQuote,
  getPdfHighlights,
  getQuotes,
  getPdfPageBookmarks,
  togglePdfPageBookmark,
} from "../database/databaseServices";

// PDF.js version is pinned to keep worker compatible.
const PDF_JS =
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";

const PDF_WORKER =
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

const readerHTML = `
<!DOCTYPE html>
<html>
<head>
<meta name="viewport"
  content="width=device-width, initial-scale=1, maximum-scale=5">
<style>
* { box-sizing: border-box; }
body {
  margin: 0;
  background: #eee9df;
  overflow: hidden;
  font: 14px Arial, sans-serif;
  color: #253b34;
}
.toolbar {
  position: sticky;
  top: 0;
  z-index: 5;
  background: #253b34;
  color: white;
  padding: 9px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
}
button {
  padding: 9px 11px;
  border: none;
  border-radius: 6px;
  color: #253b34;
  background: #e8d4a2;
  font-weight: bold;
}
button:disabled { opacity: .4; }
input { width: 54px; font-size: 14px; border: 1px solid #aabbac; padding: 8px 3px; border-radius: 5px; text-align: center; }
#viewport { height: calc(100dvh - 116px); min-height: 200px; overflow: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; touch-action: pan-x pan-y pinch-zoom; }
#page { max-width: none; }
#status { min-height: 22px; }
@media(max-width:500px) { .toolbar { gap: 5px; padding: 6px; } button { min-height: 42px; padding: 7px; } #viewport { height: calc(100dvh - 158px); } }
#pageLabel { min-width: 70px; text-align: center; }
#status {
  padding: 15px;
  text-align: center;
  color: #666;
}
#page {
  position: relative;
  margin: 12px auto 40px;
  background: white;
  box-shadow: 0 2px 12px #0002;
}
canvas { display: block; }
#textLayer, #marks {
  position: absolute;
  inset: 0;
}
#textLayer {
  overflow: hidden;
  user-select: text;
  -webkit-user-select: text;
}
#textLayer span {
  position: absolute;
  color: transparent;
  white-space: pre;
  transform-origin: 0 0;
  user-select: text;
  -webkit-user-select: text;
}
#textLayer ::selection {
  background: #75a9f588;
}
#marks { pointer-events: none; }
.mark {
  position: absolute;
  background: #ffe05288;
  mix-blend-mode: multiply;
}

/* Minimal reading interface, designed for narrow Android screens. */
body { background:var(--reader-bg,#f7f1e6);color:var(--reader-text,#3c3028); }
.toolbar {height:51px;display:flex;justify-content:flex-end;gap:8px;flex-wrap:nowrap;background:var(--reader-surface,#fffcf8);color:var(--reader-text,#3c3028);border-bottom:1px solid var(--reader-border,#e8ded3);padding:6px 10px;}
.bookLabel {margin-right:auto;align-self:center;letter-spacing:2px;font-size:11px;font-weight:700;opacity:.7}
button {border:1px solid var(--reader-border,#ded4c8);background:var(--reader-surface,#fffcf8);color:var(--reader-text,#3c3028);border-radius:12px;min-height:40px;min-width:40px;}
#viewport {height:calc(100dvh - 51px);padding:16px 0 85px;background:var(--reader-bg,#f7f1e6);}
#page {margin:0 auto 50px;}
.floating {position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:9;background:var(--reader-surface,#fffcf8);color:var(--reader-text,#3c3028);border:1px solid var(--reader-border,#e8ded3);box-shadow:0 8px 30px #0002;border-radius:22px;padding:7px 9px;display:flex;align-items:center;gap:7px;white-space:nowrap;transition:opacity .2s}
#pageInput {background:var(--reader-bg,#f7f1e6);color:var(--reader-text,#3c3028);border:1px solid var(--reader-border,#e8ded3)}
.bottomSheet {position:fixed;bottom:0;left:0;right:0;max-height:80dvh;overflow:auto;padding:18px;background:var(--reader-surface,#fffcf8);color:var(--reader-text,#3c3028);box-shadow:0 -8px 35px #0003;border-radius:22px 22px 0 0;z-index:15}
.bottomSheet[hidden],#selectionMenu[hidden],#searchPanel[hidden],#settingsPanel[hidden] {display:none!important}
.panelHeading {display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;font:600 19px Georgia,serif}
#settingsPanel {display:flex;gap:9px;flex-wrap:wrap}
#selectionMenu {position:fixed;top:54px;left:8px;right:8px;z-index:12;display:flex;flex-wrap:wrap;gap:6px;padding:8px;background:var(--reader-surface,#fffcf8);border-radius:12px;box-shadow:0 5px 25px #0003}
.searchRow {display:flex;gap:8px}.searchRow input{flex:1;width:auto;background:var(--reader-bg,#f7f1e6);color:var(--reader-text,#3c3028)}
#searchResults {max-height:40dvh;overflow:auto;margin-top:14px}.searchHit{display:block;width:100%;text-align:left;white-space:normal;margin:7px 0}
.chromeHidden .toolbar {display:none}.chromeHidden #viewport{height:100dvh}.chromeHidden .floating{opacity:0;pointer-events:none}
</style>
<script src="${PDF_JS}"></script>
</head>
<body>
<div class="toolbar" id="readerTop">
  <span class="bookLabel">READER TOOLS</span>
  <button onclick="send('OPEN_SAVED',{})" aria-label="View saved highlights and quotes">Saved</button>
  <button onclick="toggleBookmark()" id="bookmarkButton" aria-label="Bookmark page">☆</button>
  <button onclick="openPanel('search')" aria-label="Search PDF">⌕</button>
  <button onclick="openPanel('settings')" aria-label="Reader settings">⚙</button>
</div>
<div id="selectionMenu" hidden>
  <button onclick="saveSelection('highlight')">Highlight</button>
  <button onclick="copySelection()">Copy</button>
  <button onclick="saveSelection('quote')">Save line</button>
  <button onclick="clearPdfSelection()">✕</button>
</div>
<div class="floating" id="floating">
  <button onclick="changePage(-1)" aria-label="Previous page">‹</button>
  <input id="pageInput" type="number" min="1" value="1" aria-label="Go to page">
  <span id="pageLabel">Page 0 of 0</span>
  <button onclick="changePage(1)" aria-label="Next page">›</button>
</div>
<div class="bottomSheet" id="readerPanel" hidden>
  <div class="panelHeading"><strong id="panelTitle">Reading settings</strong><button onclick="closePanel()">✕</button></div>
  <div id="settingsPanel">
    <button onclick="changeZoom(-0.2)">− Zoom</button>
    <button onclick="changeZoom(0.2)">+ Zoom</button>
    <button onclick="fitTo('width')">Fit width</button>
    <button onclick="fitTo('page')">Fit page</button>
    <button onclick="fitTo('reset')">Reset</button>
    <button onclick="toggleMode()" id="modeButton">↕ Vertical</button>
  </div>
  <div id="searchPanel" hidden>
    <div class="searchRow"><input id="searchInput" placeholder="Find words in PDF" aria-label="Search PDF"><button onclick="searchPdf()">Search</button></div>
    <div id="searchResults"></div>
  </div>
</div>

<div id="status">Loading PDF Reader...</div>
<div id="viewport"><div id="page">
  <canvas id="canvas"></canvas>
  <div id="marks"></div>
  <div id="textLayer"></div>
</div></div>

<script>
(function () {
  var pdf = null;
  var currentPage = 1;
  var scale = 1;
  var fitMode = 'width';
  var naturalWidth = 1, naturalHeight = 1;
  var scrolling = true;
  var pageInput = document.getElementById('pageInput');
  var viewportBox = document.getElementById('viewport');
  var startX = 0, startY = 0, startDistance = 0, startScale = 1;
  var wheelLocked = false;
  var total = 0;
  var renderNumber = 0;
  var selected = null;
  var highlights = [];
  var bookmarks = [];
  var chromeTimer = null;
  var chromeHidden=false;

  var canvas = document.getElementById('canvas');
  var pageBox = document.getElementById('page');
  var textLayer = document.getElementById('textLayer');
  var marks = document.getElementById('marks');
  var status = document.getElementById('status');
  var label = document.getElementById('pageLabel');
  pageInput.addEventListener('change', function () { window.readerGoTo(Number(pageInput.value)); });
  window.addEventListener('resize', function () { if (fitMode !== 'manual') renderPage(); });
  window.fitTo = function(mode) { fitMode = mode === 'reset' ? 'width' : mode; scale = 1; renderPage(); };
  window.toggleMode = function() { scrolling = !scrolling; document.getElementById('modeButton').textContent = scrolling ? '↕ Vertical' : '↔ Swipe'; touchChrome(); };
  viewportBox.addEventListener('wheel', function(event) {
    if (!scrolling || wheelLocked || event.ctrlKey || !pdf) return;
    var atBottom = viewportBox.scrollTop + viewportBox.clientHeight >= viewportBox.scrollHeight - 3;
    if ((event.deltaY > 18 && atBottom && currentPage < total) || (event.deltaY < -18 && viewportBox.scrollTop <= 3 && currentPage > 1)) {
      wheelLocked = true; changePage(event.deltaY > 0 ? 1 : -1);
      setTimeout(function(){ wheelLocked = false; }, 500);
    }
  }, {passive:true});
  viewportBox.addEventListener('touchstart', function(e) { if(chromeHidden)touchChrome();
    if (e.touches.length === 2) {
      startDistance = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      startScale = scale;
    } else if (e.touches.length === 1) {
      startX=e.touches[0].clientX; startY=e.touches[0].clientY;
    }
  }, {passive:true});
  viewportBox.addEventListener('touchend', function(e) {
    if (!e.changedTouches.length || e.touches.length) return;
    var dx=e.changedTouches[0].clientX-startX;
    var dy=e.changedTouches[0].clientY-startY;
    if (Math.abs(dx)>75 && Math.abs(dx)>Math.abs(dy)*1.4 && fitMode !== 'manual') changePage(dx<0?1:-1);
    else if (scrolling && Math.abs(dy)>65 && Math.abs(dx)<55) {
      if (dy<0 && viewportBox.scrollTop+viewportBox.clientHeight>=viewportBox.scrollHeight-4) changePage(1);
      if (dy>0 && viewportBox.scrollTop<=3) changePage(-1);
    }
  }, {passive:true});
  viewportBox.addEventListener('touchmove', function(e) {
    if (e.touches.length === 2 && startDistance>0) {
      var d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
      var proposed=Math.max(0.5,Math.min(4,startScale*d/startDistance));
      if (Math.abs(scale-proposed)>0.16) { scale=proposed; fitMode='manual'; renderPage(); }
    }
  }, {passive:true});

  function touchChrome(){
    chromeHidden=false;document.body.classList.remove('chromeHidden');clearTimeout(chromeTimer);
    if(document.getElementById('readerPanel').hidden && document.getElementById('selectionMenu').hidden) chromeTimer=setTimeout(function(){chromeHidden=true;document.body.classList.add('chromeHidden')},2600);
  }
  window.openPanel=function(kind){
    document.getElementById('panelTitle').textContent=kind==='search'?'Search in document':'Reading settings';
    document.getElementById('settingsPanel').hidden=kind!=='settings';
    document.getElementById('searchPanel').hidden=kind!=='search';
    document.getElementById('readerPanel').hidden=false;touchChrome();
  };
  window.closePanel=function(){document.getElementById('readerPanel').hidden=true;touchChrome()};
  window.readerSetBookmarks=function(items){bookmarks=items||[];updateBookmark()};
  function updateBookmark(){document.getElementById('bookmarkButton').textContent=bookmarks.some(function(b){return Number(b.page_number)===currentPage})?'★':'☆'}
  window.toggleBookmark=function(){send('BOOKMARK',{page:currentPage});touchChrome()};
  window.searchPdf=async function(){
    var query=document.getElementById('searchInput').value.trim().toLowerCase();
    var out=document.getElementById('searchResults');out.textContent='';if(!query||!pdf)return;
    out.textContent='Searching pages…';var hits=[];
    try {
      for(var p=1;p<=total;p++){
        var pg=await pdf.getPage(p);var content=await pg.getTextContent();
        var text=content.items.map(function(i){return i.str||''}).join(' ');
        var at=text.toLowerCase().indexOf(query);
        if(at!==-1)hits.push({page:p,text:text.slice(Math.max(0,at-45),Math.min(text.length,at+query.length+65))});
      }
      out.textContent=hits.length+' matching pages';
      hits.forEach(function(hit){var b=document.createElement('button');b.className='searchHit';b.textContent='Page '+hit.page+' · '+hit.text;b.onclick=function(){closePanel();readerGoTo(hit.page)};out.appendChild(b)});
    }catch(error){out.textContent='Search failed: '+error.message}
  };
  window.clearPdfSelection=function(){selected=null;window.getSelection()?.removeAllRanges();document.getElementById('selectionMenu').hidden=true;touchChrome()};
  window.copySelection=function(){
    if(!selected || !selected.text){send('INFO',{message:'Select text first.'});return}
    send('COPY',{text:selected.text});clearPdfSelection();
  };
  document.getElementById('searchInput').addEventListener('keydown',function(e){if(e.key==='Enter')searchPdf()});

  function send(type, payload) {
    window.ReactNativeWebView.postMessage(
      JSON.stringify(Object.assign({ type: type }, payload || {}))
    );
  }

  window.readerGoTo = function (page) {
    if (!pdf) return;
    var number=Number(page);
    if (!Number.isFinite(number)) return;
    currentPage = Math.max(1, Math.min(total, Math.floor(number)));
    renderPage();
  };

  window.readerSetHighlights = function (items) {
    highlights = items || [];
    drawHighlights();
  };

  function drawHighlights() {
    marks.innerHTML = '';

    highlights
      .filter(function (h) {
        return Number(h.page_number) === currentPage;
      })
      .forEach(function (h) {
        var rects;

        try {
          rects = JSON.parse(h.rects_json);
        } catch (e) {
          rects = [];
        }

        rects.forEach(function (r) {
          var element = document.createElement('div');
          element.className = 'mark';
          element.style.left = (r.x * 100) + '%';
          element.style.top = (r.y * 100) + '%';
          element.style.width = (r.w * 100) + '%';
          element.style.height = (r.h * 100) + '%';
          marks.appendChild(element);
        });
      });
  }

  function captureSelection() {
    var selection = window.getSelection();

    if (!selection || selection.isCollapsed ||
        !selection.rangeCount) return;

    var range = selection.getRangeAt(0);

    if (!textLayer.contains(range.commonAncestorContainer)) {
      return;
    }

    var value = selection.toString().trim();
    if (!value) return;

    var parent = pageBox.getBoundingClientRect();

    var rects = Array.from(range.getClientRects())
      .filter(function (r) {
        return r.width > 1 && r.height > 1;
      })
      .map(function (r) {
        return {
          x: (r.left - parent.left) / parent.width,
          y: (r.top - parent.top) / parent.height,
          w: r.width / parent.width,
          h: r.height / parent.height
        };
      });

    selected = {
      text: value,
      page: currentPage,
      rects: rects
    };
    document.getElementById('selectionMenu').hidden=false;touchChrome();
  }

  document.addEventListener('selectionchange', captureSelection);

  window.saveSelection = function (kind) {
    captureSelection();

    if (!selected || !selected.text) {
      send('INFO', {
        message: 'First select a line from the PDF.'
      });
      return;
    }

    send(
      kind === 'highlight' ? 'HIGHLIGHT' : 'QUOTE',
      selected
    );

    clearPdfSelection();
  };

  window.changePage = function (delta) {
    if (!pdf) return;

    currentPage = Math.max(
      1,
      Math.min(total, currentPage + delta)
    );

    renderPage();
  };

  window.changeZoom = function (delta) {
    fitMode = 'manual';
    scale = Math.max(
      0.5,
      Math.min(3, scale + delta)
    );

    renderPage();
  };

  async function renderPage() {
    if (!pdf) return;

    var ticket = ++renderNumber;

    try {
      status.textContent = 'Loading page...';

      var page = await pdf.getPage(currentPage);
      if (ticket !== renderNumber) return;

      var base = page.getViewport({scale:1});
      naturalWidth=base.width; naturalHeight=base.height;
      if (fitMode === 'width') scale=Math.max(0.1,(viewportBox.clientWidth-24)/naturalWidth);
      if (fitMode === 'page') scale=Math.max(0.1,Math.min((viewportBox.clientWidth-24)/naturalWidth,(viewportBox.clientHeight-24)/naturalHeight));
      var viewport = page.getViewport({ scale: scale });
      var ratio = window.devicePixelRatio || 1;

      canvas.width = Math.ceil(viewport.width * ratio);
      canvas.height = Math.ceil(viewport.height * ratio);
      canvas.style.width = viewport.width + 'px';
      canvas.style.height = viewport.height + 'px';

      pageBox.style.width = viewport.width + 'px';
      pageBox.style.height = viewport.height + 'px';

      textLayer.innerHTML = '';
      marks.innerHTML = '';

      var ctx = canvas.getContext('2d');

      await page.render({
        canvasContext: ctx,
        viewport: viewport,
        transform: [ratio, 0, 0, ratio, 0, 0]
      }).promise;

      if (ticket !== renderNumber) return;

      var content = await page.getTextContent();

      // Transparent selectable text layer.
      content.items.forEach(function (item) {
        if (!item.str) return;

        var transform = pdfjsLib.Util.transform(
          viewport.transform,
          item.transform
        );

        var fontSize = Math.hypot(
          transform[2],
          transform[3]
        );

        var span = document.createElement('span');
        span.textContent = item.str;
        span.style.left = transform[4] + 'px';
        span.style.top = (transform[5] - fontSize) + 'px';
        span.style.fontSize = fontSize + 'px';
        span.style.fontFamily = '"Noto Sans Tamil", "Noto Sans", sans-serif';

        textLayer.appendChild(span);

        var actual = span.getBoundingClientRect().width;
        var expected = item.width * scale;

        if (actual > 0 && expected > 0) {
          span.style.transform =
            'scaleX(' + (expected / actual) + ')';
        }
      });

      label.textContent = '/ ' + total;
      updateBookmark();touchChrome();
      pageInput.value = String(currentPage);
      viewportBox.scrollTop = 0;
      status.textContent = '';

      drawHighlights();

      send('PAGE', {
        page: currentPage,
        total: total
      });
    } catch (e) {
      status.textContent = 'Unable to render this PDF page.';
      send('ERROR', { message: e.message });
    }
  }

  window.loadPdfBase64 = async function (base64, initialPage) {
    try {
      if (!window.pdfjsLib) {
        throw new Error('PDF.js could not load. Check internet.');
      }

      pdfjsLib.GlobalWorkerOptions.workerSrc =
        '${PDF_WORKER}';

      status.textContent = 'Opening your book...';

      if (!base64 || typeof base64 !== 'string') throw new Error('The PDF file is empty.');
      var binary = atob(base64);
      var bytes = new Uint8Array(binary.length);

      for (var i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }

      if (bytes.length < 5 || String.fromCharCode.apply(null, bytes.subarray(0, 5)) !== '%PDF-') throw new Error('Invalid PDF document.');
      pdf = await pdfjsLib.getDocument({
        data: bytes
      }).promise;

      total = pdf.numPages;
      currentPage = Math.max(
        1,
        Math.min(total, Number(initialPage) || 1)
      );

      send('TOTAL', {
        total: total,
        page: currentPage
      });

      await renderPage();
    } catch (e) {
      status.textContent = 'Could not open PDF';
      send('ERROR', { message: e.message });
    }
  };

  window.addEventListener('load', function () {document.body.classList.add('chromeHidden');chromeHidden=true;
    if (!window.pdfjsLib) {
      send('ERROR', {
        message: 'PDF library unavailable. Check internet.'
      });
    } else {
      send('READY');
    }
  });
})();
</script>
</body>
</html>
`;

const fileDirectory = () => new Directory(Paths.document, "books");

export default function MobilePdfReader({ book, onClose }) {
  const insets = useSafeAreaInsets();
  const web = useRef(null);

  const [loading, setLoading] = useState(true);
  const [highlights, setHighlights] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [savedOpen, setSavedOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const sendScript = (script) => {
    web.current?.injectJavaScript(script + "\ntrue;");
  };

  const reloadSaved = async () => {
    const saved = await getPdfHighlights(book.id);
    setHighlights(saved);

    const savedQuotes = await getQuotes({
      bookId: book.id,
    });
    setQuotes(savedQuotes);

    sendScript(`window.readerSetHighlights(${JSON.stringify(saved)});`);
    const savedBookmarks = await getPdfPageBookmarks(book.id);
    setBookmarks(savedBookmarks);
    sendScript(`window.readerSetBookmarks(${JSON.stringify(savedBookmarks)});`);
  };

  useEffect(() => {
    reloadSaved().catch(console.warn);
  }, [book.id]);

  const loadBook = async () => {
    try {
      const file = new File(fileDirectory(), book.file_path);

      if (!file.exists) {
        throw new Error("PDF file not found.");
      }

      // Base64 allows the local PDF to be passed into
      // the Expo Go WebView without a separate server.
      const base64 = await file.base64();

      const savedBookmarks = await getPdfPageBookmarks(book.id);
      sendScript(`window.readerSetBookmarks(${JSON.stringify(savedBookmarks)});`);
      sendScript(
        `window.loadPdfBase64(
          ${JSON.stringify(base64)},
          ${Number(book.current_page) || 1}
        );`,
      );
    } catch (error) {
      setLoading(false);
      Alert.alert("PDF Error", error.message);
    }
  };

  const updateTotal = async (value) => {
    if (!Number.isInteger(value) || value <= 0) return;

    const db = await getDb();

    await db.runAsync(
      `UPDATE Books
       SET total_pages = ?,
           current_page = MIN(current_page, ?),
           updated_at = ?
       WHERE id = ?`,
      [value, value, new Date().toISOString(), book.id],
    );

    setTotal(value);
  };

  const handleMessage = async (event) => {
    let data;

    try {
      data = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }

    try {
      switch (data.type) {
        case "READY":
          await loadBook();
          break;

        case "TOTAL":
          await updateTotal(data.total);
          setPage(data.page);
          break;

        case "PAGE":
          setPage(data.page);
          if (Number.isInteger(data.page) && data.page > 0) {
            const db = await getDb();
            await db.runAsync('UPDATE Books SET current_page = ? WHERE id = ?', [data.page, book.id]);
          }

          if (data.total > 0) {
            await updateTotal(data.total);
          }

          setLoading(false);
          break;

        case "HIGHLIGHT": {
          // Ensure table exists (via shared helper) then insert.
          await getPdfHighlights(book.id);
          const db = await getDb();

          await db.runAsync(
            `INSERT INTO PdfHighlights
             (book_id, page_number, excerpt,
              rects_json, created_at)
             VALUES (?, ?, ?, ?, ?)`,
            [
              book.id,
              data.page,
              data.text,
              JSON.stringify(data.rects || []),
              new Date().toISOString(),
            ],
          );

          await reloadSaved();

          Alert.alert("Saved", "Line highlighted successfully.");
          break;
        }

        case "QUOTE":
          await createQuote({
            book_id: book.id,
            quote_text: data.text,
            author: book.author || "",
            page_number: data.page,
            date_saved: new Date().toISOString().slice(0, 10),
          });

          await reloadSaved();

          Alert.alert("Saved", "Line saved to PAGEORIA Quotes.");
          break;

        case "COPY":
          await Clipboard.setStringAsync(data.text || '');
          Alert.alert('Copied', 'Selected line copied to clipboard.');
          break;

        case "OPEN_SAVED":
          await reloadSaved();
          setSavedOpen(true);
          break;

        case "BOOKMARK":
          await togglePdfPageBookmark(book.id, data.page);
          await reloadSaved();
          break;

        case "INFO":
          Alert.alert("PAGEORIA", data.message);
          break;

        case "ERROR":
          setLoading(false);
          Alert.alert("Reader Error", data.message);
          break;
      }
    } catch (error) {
      setLoading(false);
      Alert.alert("PAGEORIA Error", error.message || "Something went wrong.");
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.header}>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Back to book" hitSlop={8} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-left" size={23} color={colors.text} />
        </Pressable>

        <Text numberOfLines={1} style={styles.title}>
          {book.title}
        </Text>


      </View>


      <View style={{ flex: 1 }}>
        <WebView
          ref={web}
          originWhitelist={["*"]}
          source={{ html: readerHTML.replace('</head>', `<style>
 :root { --reader-bg: ${colors.background}; --reader-surface: ${colors.surface}; --reader-text: ${colors.text}; --reader-border: ${colors.border}; }
 #status { color: ${colors.textSoft}; }
 </style></head>`) }}
          onMessage={handleMessage}
          javaScriptEnabled
          domStorageEnabled
          mixedContentMode="never"
          style={{ flex: 1 }}
        />

        {loading && (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={colors.primaryText} />
            <Text style={{ marginTop: 12, color: colors.text }}>Loading your PDF...</Text>
          </View>
        )}

        {savedOpen && (
          <ScrollView
            style={styles.savedPanel}
            contentContainerStyle={{ padding: 15 }}
          >
            <Pressable onPress={() => setSavedOpen(false)}>
              <Text style={styles.closeSaved}>Close saved lines ✕</Text>
            </Pressable>

            <Text style={styles.sectionTitle}>Page bookmarks ({bookmarks.length})</Text>
            {bookmarks.map(item => (
              <Pressable key={`b-${item.id}`} style={styles.savedItem} onPress={() => { sendScript(`window.readerGoTo(${item.page_number});`); setSavedOpen(false); }}>
                <Text style={{color:colors.text}}>★ Page {item.page_number}</Text>
              </Pressable>
            ))}
            <Text style={styles.sectionTitle}>
              Highlights ({highlights.length})
            </Text>

            {highlights.map((item) => (
              <Pressable
                key={`h-${item.id}`}
                style={styles.savedItem}
                onPress={() => {
                  sendScript(`window.readerGoTo(${item.page_number});`);
                  setSavedOpen(false);
                }}
              >
                <Text style={{color:colors.text}}>{item.excerpt}</Text>
                <Text style={styles.small}>Page {item.page_number}</Text>
              </Pressable>
            ))}

            <Text style={styles.sectionTitle}>
              Favourite Lines ({quotes.length})
            </Text>

            {quotes.map((item) => (
              <Pressable
                key={`q-${item.id}`}
                style={styles.savedItem}
                onPress={() => {
                  if (item.page_number) {
                    sendScript(`window.readerGoTo(${item.page_number});`);
                  }
                  setSavedOpen(false);
                }}
              >
                <Text style={[{color:colors.text, lineHeight:26}, quoteScriptStyle(item.quote_text)]}>{item.quote_text}</Text>
                <Text style={styles.small}>Page {item.page_number || "-"}</Text>
              </Pressable>
            ))}
          </ScrollView>
        )}
      </View>
    </View>
  );
}

const styles = themedStyles(() => ({
  root: {
    flex: 1,
    backgroundColor: colors.background,
    paddingTop: 0,
  },
  header: {
    backgroundColor: colors.surface,
    paddingVertical: 9,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    color: colors.textSoft,
    fontSize: 14,
    flex: 1,
    fontWeight: "bold",
  },
  progress: {
    padding: 8,
    alignItems: "center",
    backgroundColor: colors.surfaceTint,
  },
  loading: {
    position: "absolute",
    inset: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.background,
  },
  savedPanel: {
    position: "absolute",
    inset: 0,
    backgroundColor: colors.surface,
  },
  sectionTitle: {
    fontWeight: "bold",
    fontSize: 18,
    marginVertical: 15,
  },
  savedItem: {
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    gap: 6,
  },
  small: {
    fontSize: 12,
    color: colors.textSoft,
  },
  closeSaved: {
    alignSelf: "flex-end",
    color: colors.primaryText,
    fontWeight: "bold",
    padding: 10,
  },
}));
