// Text-only renderer. Never inject raw book text as HTML or JavaScript.
export const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
export function renderTxtHtml(
  text,
  highlights,
  savedScroll = 0,
  fontSize = 19,
) {
  const sorted = [...highlights]
    .filter(
      (h) =>
        h.start_offset >= 0 &&
        h.end_offset <= text.length &&
        h.end_offset > h.start_offset &&
        text.slice(h.start_offset, h.end_offset) === h.excerpt,
    )
    .sort(
      (a, b) => a.start_offset - b.start_offset || a.end_offset - b.end_offset,
    );
  let segments = "",
    cursor = 0;
  for (const h of sorted) {
    if (h.start_offset < cursor) continue; // overlapping highlights are not duplicated
    segments += escapeHtml(text.slice(cursor, h.start_offset));
    const color = /^#[0-9a-fA-F]{6}$/.test(h.color) ? h.color : "#FFE68A";
    segments += `<mark style="background:${color}" data-id="${Number(h.id)}">${escapeHtml(text.slice(h.start_offset, h.end_offset))}</mark>`;
    cursor = h.end_offset;
  }
  segments += escapeHtml(text.slice(cursor));
  const pos = Math.max(0, Math.floor(Number(savedScroll) || 0));
  const size = Math.min(36, Math.max(13, Number(fontSize) || 19));
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"/><style>
body{margin:0;background:#fffaf0;color:#282321;font-family:Georgia,serif;}#reading{padding:24px 22px 60px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:${size}px;line-height:1.8;user-select:text;-webkit-user-select:text;}mark{border-radius:2px;}
</style></head><body><div id="reading">${segments}</div><script>
(function(){
var root=document.getElementById('reading');
function send(o){window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(JSON.stringify(o));}
function selection(){
 var s=window.getSelection();if(!s||s.isCollapsed||!s.rangeCount)return;
 var r=s.getRangeAt(0);if(!root.contains(r.commonAncestorContainer))return;
 var b=document.createRange();b.selectNodeContents(root);b.setEnd(r.startContainer,r.startOffset);
 var start=b.toString().length, value=s.toString();
 if(value.length>0)send({type:'selection',start:start,end:start+value.length,text:value});
}
document.addEventListener('selectionchange',function(){clearTimeout(window._sel);window._sel=setTimeout(selection,180);});
var last=0;window.addEventListener('scroll',function(){var now=Date.now();if(now-last>700){last=now;send({type:'scroll',position:Math.floor(window.scrollY)});}});
window.addEventListener('pagehide',function(){send({type:'scroll',position:Math.floor(window.scrollY)});});
window.scrollTo(0,${pos});
})();</script></body></html>`;
}
