// Final deluxe script: collage asimetris, playful fall animation, undo/redo, autosave, up to 4 photos per spread
const BOOK = document.getElementById('book');
const FILE = document.getElementById('fileInput');
const TITLE = document.getElementById('titleInput');
const THEME = document.getElementById('themeInput');
const ADD_BTN = document.getElementById('addToPage');
const NEW_PAGE = document.getElementById('newPage');
const PREV = document.getElementById('prevBtn');
const NEXT = document.getElementById('nextBtn');
const PAGE_IND = document.getElementById('curPage');
const TOTAL_IND = document.getElementById('totalPage');
const EXPORT_PDF = document.getElementById('exportPdf');
const EXPORT_IMG = document.getElementById('exportImg');
const ALBUM_INPUT = document.getElementById('albumName');
const SAVE_ALBUM = document.getElementById('saveAlbum');
const UNDO = document.getElementById('undoBtn');
const REDO = document.getElementById('redoBtn');
const LAYOUT = document.getElementById('layoutSelect');

const STORAGE_KEY = 'vintage_scrapbook_final_v1';
const STORAGE_ALBUM = 'vintage_scrapbook_final_album_v1';
const STORAGE_HISTORY = 'vintage_scrapbook_final_history_v1';

let pages = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
if(!pages){
  pages = [{ layout: 'collage', left: [], right: [] }];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(pages));
}
let albumName = localStorage.getItem(STORAGE_ALBUM) || 'My Vintage Album';
ALBUM_INPUT.value = albumName;
document.querySelector('.title').textContent = albumName;

let curSpread = 0;
let pendingDataURL = null;
let isFlipping = false;

// history stacks
let undoStack = JSON.parse(localStorage.getItem(STORAGE_HISTORY) || '[]');
let redoStack = [];

function pushHistory(){
  undoStack.push(JSON.stringify(pages));
  if(undoStack.length > 80) undoStack.shift();
  localStorage.setItem(STORAGE_HISTORY, JSON.stringify(undoStack));
  // clear redo on new action
  redoStack = [];
}

function popUndo(){ if(!undoStack.length) return; const last = undoStack.pop(); redoStack.push(JSON.stringify(pages)); pages = JSON.parse(last); localStorage.setItem(STORAGE_HISTORY, JSON.stringify(undoStack)); save(); render(); }
function popRedo(){ if(!redoStack.length) return; const next = redoStack.pop(); undoStack.push(JSON.stringify(pages)); pages = JSON.parse(next); save(); render(); }

function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(pages)); }
function render(){
  BOOK.innerHTML = '';
  const spread = document.createElement('div');
  spread.className = 'spread';
  spread.setAttribute('data-index', curSpread);

  const left = document.createElement('div'); left.className='page left';
  const leftTexture = document.createElement('div'); leftTexture.className='paper-texture';
  const leftContent = document.createElement('div'); leftContent.className='content';
  left.appendChild(leftTexture); left.appendChild(leftContent);

  const right = document.createElement('div'); right.className='page right';
  const rightTexture = document.createElement('div'); rightTexture.className='paper-texture';
  const rightContent = document.createElement('div'); rightContent.className='content';
  right.appendChild(rightTexture); right.appendChild(rightContent);

  // accessories
  const stamp = document.createElement('img'); stamp.src='assets/stamp.png'; stamp.className='accessory stamp';
  const torn = document.createElement('img'); torn.src='assets/torn.png'; torn.className='accessory torn';
  const flower = document.createElement('img'); flower.src='assets/flower.png'; flower.className='accessory flower';
  spread.appendChild(stamp); spread.appendChild(torn); spread.appendChild(flower);

  const data = pages[curSpread] || {layout:'collage', left:[], right:[]};
  LAYOUT.value = data.layout || 'collage';

  // render max 2 slots per side; we store up to 2 per side for balance making 4 per spread
  renderSlotsForSide(leftContent, data.left, data.layout, 'left');
  renderSlotsForSide(rightContent, data.right, data.layout, 'right');

  spread.appendChild(left); spread.appendChild(right);
  BOOK.appendChild(spread);

  PAGE_IND.textContent = curSpread + 1;
  TOTAL_IND.textContent = pages.length;
}

function renderSlotsForSide(container, items, layout, side){
  container.innerHTML = '';
  // slots positions: we will create 2 slots per side, but allow more logical items in array; extras go to next spread
  const slotCount = 2;
  for(let i=0;i<slotCount;i++){
    const item = items[i];
    const slot = document.createElement('div');
    slot.className = 'slot ' + (item ? '' : 'empty');
    // apply polaroid rotation classes for collage style when layout=collage
    let rotClass = 'rot' + ((i + (side==='right'?2:0)) % 4);
    if(layout === 'full') slot.classList.add('full-slot');
    if(item){
      if(layout === 'polaroid' || layout === 'collage'){
        slot.innerHTML = `<div class="frame"><div class="polaroid-wrap ${rotClass}">${createImgHTML(item.img)}</div></div><div class="meta"><span class="title">${escapeHTML(item.title)}</span><div class="theme">${escapeHTML(item.theme)}</div></div>`;
      } else {
        slot.innerHTML = `<div class="frame">${createImgHTML(item.img)}</div><div class="meta"><span class="title">${escapeHTML(item.title)}</span><div class="theme">${escapeHTML(item.theme)}</div></div>`;
      }
      // attach double click delete
      slot.querySelectorAll('img').forEach(img=>img.addEventListener('dblclick', ()=>{ if(confirm('Hapus foto ini?')) { pushHistory(); removeItemById(item.id); } }));
    } else {
      slot.innerHTML = '<div>Slot kosong</div>';
    }
    container.appendChild(slot);
  }
  // after DOM insert, if layout is collage, slightly randomize positions for natural look (translate and small rotate)
  if(layout === 'collage'){
    const slots = container.querySelectorAll('.slot');
    slots.forEach((s, idx)=>{
      const x = (Math.random()*14 - 7).toFixed(2);
      const y = (Math.random()*10 - 5).toFixed(2);
      const r = (Math.random()*6 - 3).toFixed(2);
      s.style.transform = `translate(${x}px, ${y}px) rotate(${r}deg)`;
    });
  } else {
    // reset transforms
    const slots = container.querySelectorAll('.slot');
    slots.forEach(s=> s.style.transform = '');
  }
}

function createImgHTML(src){ return `<img src="${src}" />`; }
function escapeHTML(str=''){ return String(str).replace(/[&<>"']/g, s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s])); }

function removeItemById(id){
  pages = pages.map(sp => ({ layout: sp.layout, left: sp.left.filter(i=>i.id!==id), right: sp.right.filter(i=>i.id!==id) }));
  save(); render();
  // record done already in caller when pushHistory used
}

// file input handling with previewing data url
FILE.addEventListener('change', e=>{
  const f = e.target.files && e.target.files[0];
  if(!f) return;
  if(!f.type.startsWith('image/')) return alert('Pilih gambar.');
  const reader = new FileReader();
  reader.onload = ev => { pendingDataURL = ev.target.result; };
  reader.readAsDataURL(f);
});

// add to current spread with playful fall animation
ADD_BTN.addEventListener('click', ()=>{
  if(!pendingDataURL) return alert('Pilih gambar dulu.');
  pushHistory();
  const item = { id: Date.now(), img: pendingDataURL, title: TITLE.value.trim(), theme: THEME.value.trim() };
  // place into first available slot among left then right (2 slots each)
  const leftCount = pages[curSpread].left.length;
  const rightCount = pages[curSpread].right.length;
  if(leftCount < 2) pages[curSpread].left.push(item);
  else if(rightCount < 2) pages[curSpread].right.push(item);
  else {
    // if full, create new spread and put on left
    pages.push({ layout: pages[curSpread].layout || 'collage', left: [item], right: [] });
    curSpread = pages.length - 1;
  }
  pendingDataURL = null; FILE.value=''; TITLE.value=''; THEME.value='';
  save(); render();
  // trigger fall animation on the newly added image element after render
  setTimeout(()=>{
    const spread = document.querySelector('.spread');
    if(!spread) return;
    // find newest img element within spread
    const imgs = spread.querySelectorAll('.slot img');
    const newest = imgs[0]; // fallback
    if(imgs && imgs.length){
      // pick the one closest to bottom of DOM (rough heuristic: last)
      const img = imgs[imgs.length-1];
      img.classList.add('fall-anim');
      setTimeout(()=> img.classList.remove('fall-anim'), 1200);
    }
  }, 60);
});

NEW_PAGE.addEventListener('click', ()=>{ pushHistory(); pages.push({layout: 'collage', left: [], right: []}); save(); curSpread = pages.length - 1; render(); });

// layout change per page
LAYOUT.addEventListener('change', ()=>{ pushHistory(); pages[curSpread].layout = LAYOUT.value; save(); render(); });

// navigation with flip animation
PREV.addEventListener('click', ()=>{ if(isFlipping) return; if(curSpread<=0) return; flipTo(curSpread-1,'left'); });
NEXT.addEventListener('click', ()=>{ if(isFlipping) return; if(curSpread >= pages.length-1){ pushHistory(); pages.push({layout:'collage', left:[], right:[]}); save(); } flipTo(curSpread+1,'right'); });

function flipTo(targetIndex, dir){
  if(targetIndex === curSpread) return;
  const spread = document.querySelector('.spread');
  if(!spread){ curSpread = targetIndex; render(); return; }
  isFlipping = true;
  if(dir === 'right'){
    spread.classList.add('flip-right');
    setTimeout(()=>{ spread.classList.remove('flip-right'); curSpread = targetIndex; render(); isFlipping = false; }, 900);
  } else {
    spread.classList.add('flip-left');
    setTimeout(()=>{ spread.classList.remove('flip-left'); curSpread = targetIndex; render(); isFlipping = false; }, 900);
  }
}

// drag to add images (will go to first available slot)
document.addEventListener('dragover', e=>e.preventDefault());
document.addEventListener('drop', e=>{
  e.preventDefault();
  const files = Array.from(e.dataTransfer.files || []);
  files.forEach(f=>{
    if(!f.type.startsWith('image/')) return;
    const r = new FileReader();
    r.onload = ev => {
      pushHistory();
      const item = { id: Date.now(), img: ev.target.result, title:'', theme:'' };
      const leftCount = pages[curSpread].left.length;
      const rightCount = pages[curSpread].right.length;
      if(leftCount < 2) pages[curSpread].left.push(item);
      else if(rightCount < 2) pages[curSpread].right.push(item);
      else { pages.push({layout:pages[curSpread].layout||'collage', left:[item], right:[]}); curSpread = pages.length-1; }
      save(); render();
      setTimeout(()=>{
        const spread = document.querySelector('.spread');
        if(!spread) return;
        const imgs = spread.querySelectorAll('.slot img');
        const img = imgs[imgs.length-1];
        img && img.classList.add('fall-anim');
        setTimeout(()=> img && img.classList.remove('fall-anim'), 1200);
      }, 60);
    };
    r.readAsDataURL(f);
  });
});

// export
EXPORT_PDF.addEventListener('click', async ()=>{
  const spread = document.querySelector('.spread');
  if(!spread) return alert('Tidak ada halaman untuk diekspor.');
  const canvas = await html2canvas(spread, {scale:2, useCORS:true});
  const imgData = canvas.toDataURL('image/png');
  const pdf = new jspdf.jsPDF('l','pt',[canvas.width, canvas.height]);
  pdf.addImage(imgData,'PNG',0,0,canvas.width, canvas.height);
  pdf.save((ALBUM_INPUT.value || 'My_Vintage_Scrapbook') + '.pdf');
});

EXPORT_IMG.addEventListener('click', async ()=>{
  const spread = document.querySelector('.spread');
  if(!spread) return alert('Tidak ada halaman untuk diekspor.');
  const canvas = await html2canvas(spread, {scale:2, useCORS:true});
  const link = document.createElement('a');
  link.download = (ALBUM_INPUT.value || 'My_Vintage_Scrapbook') + '.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
});

// album name
SAVE_ALBUM.addEventListener('click', ()=>{
  const name = ALBUM_INPUT.value.trim() || 'My Vintage Album';
  albumName = name;
  document.querySelector('.title').textContent = name;
  localStorage.setItem(STORAGE_ALBUM, name);
  alert('Nama album disimpan.');
});

// undo/redo
UNDO.addEventListener('click', ()=>{ popUndo(); });
REDO.addEventListener('click', ()=>{ popRedo(); });

// keyboard shortcuts
document.addEventListener('keydown', (e)=>{
  if((e.ctrlKey || e.metaKey) && e.key === 'z'){ e.preventDefault(); popUndo(); }
  if((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key==='Z'))){ e.preventDefault(); popRedo(); }
});

// autosave on typing and changes
[ALBUM_INPUT, TITLE, THEME].forEach(el => {
  el.addEventListener('input', ()=>{
    localStorage.setItem(STORAGE_ALBUM, ALBUM_INPUT.value);
  });
  el.addEventListener('input', debounce(()=>{ pushHistory(); save(); }, 700));
});

function debounce(fn, wait=300){ let t; return function(...a){ clearTimeout(t); t = setTimeout(()=>fn.apply(this,a), wait); }; }

// initialize history if empty
if(undoStack.length === 0) pushHistory();

// initial render
render();
