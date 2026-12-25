import './native';
import Vditor from 'vditor';
import DOMPurify from 'dompurify';
import 'vditor/dist/index.css';
import './document.css';
import './style.css';
import { makeDoc, safeName, outline, loadDocs, hasUnsavedChanges } from './model';
import { imageBase, embedLocalImages } from './images';
import { createTheme } from './theme';
import { createDocumentTree, documentRow, recentDrafts } from './sidebar';
import { highlightHTML, exportCodeStyle } from './highlight';

const $ = s => document.querySelector(s);

const ICONS = {
  inkstone: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3.25" y="3.25" width="13.5" height="13.5" rx="3.25"/><path d="M6.5 8.5c0-1.1.9-2 2-2h3a2 2 0 0 1 2 2v3.75a1.5 1.5 0 0 1-1.5 1.5H8a1.5 1.5 0 0 1-1.5-1.5Z"/><path d="M8.5 9.25h3"/></svg>',
  sidebar: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2.75" y="3.5" width="14.5" height="13" rx="2.5"/><path d="M7.5 3.75v12.5"/></svg>',
  plus: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M10 4.5v11M4.5 10h11"/></svg>',
  search: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="9" r="5.25"/><path d="M13 13l3.75 3.75"/></svg>',
  close: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M5.5 5.5l9 9M14.5 5.5l-9 9"/></svg>',
  open: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2.75 6.25V5a1.5 1.5 0 0 1 1.5-1.5h3.9l1.6 2h6a1.5 1.5 0 0 1 1.5 1.5v7.5a1.5 1.5 0 0 1-1.5 1.5H4.25a1.5 1.5 0 0 1-1.5-1.5Z"/><path d="M2.75 8h14.5"/></svg>',
  save: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3.75v8.5M6.75 9.25L10 12.5l3.25-3.25"/><path d="M4 14.25v1a1.5 1.5 0 0 0 1.5 1.5h9a1.5 1.5 0 0 0 1.5-1.5v-1"/></svg>',
  check: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.75 10.5l3.5 3.5 7-7.75"/></svg>',
  focus: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 7.25V5a1.5 1.5 0 0 1 1.5-1.5h2.25M12.75 3.5H15a1.5 1.5 0 0 1 1.5 1.5v2.25M16.5 12.75V15a1.5 1.5 0 0 1-1.5 1.5h-2.25M7.25 16.5H5A1.5 1.5 0 0 1 3.5 15v-2.25"/></svg>',
  exitFocus: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7.25 3.5V6A1.25 1.25 0 0 1 6 7.25H3.5M16.5 7.25H14A1.25 1.25 0 0 1 12.75 6V3.5M12.75 16.5V14A1.25 1.25 0 0 1 14 12.75h2.5M3.5 12.75H6A1.25 1.25 0 0 1 7.25 14v2.5"/></svg>',
  more: '<svg viewBox="0 0 20 20" fill="currentColor"><circle cx="4.75" cy="10" r="1.4"/><circle cx="10" cy="10" r="1.4"/><circle cx="15.25" cy="10" r="1.4"/></svg>',
  chevronRight: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5L10.5 8L6 12.5"/></svg>',
  chevronUpDown: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 6.25L8 3.5l3 2.75M5 9.75L8 12.5l3-2.75"/></svg>',
  saveAs: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 3.25h6.5l3.5 3.5v8.75a1.5 1.5 0 0 1-1.5 1.5H5.5A1.5 1.5 0 0 1 4 15.5V4.75a1.5 1.5 0 0 1 1.5-1.5Z"/><path d="M11.75 3.5V7h3.5M10 10v4.25M8 12.25l2 2 2-2"/></svg>',
  exportHtml: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7.25 6.75L3.75 10l3.5 3.25M12.75 6.75l3.5 3.25-3.5 3.25M11 4.75l-2 10.5"/></svg>',
  print: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 7V3.75h9V7M5.5 13.75H4A1.5 1.5 0 0 1 2.5 12.25V8.75A1.5 1.5 0 0 1 4 7.25h12a1.5 1.5 0 0 1 1.5 1.5v3.5a1.5 1.5 0 0 1-1.5 1.5h-1.5"/><rect x="5.5" y="11.5" width="9" height="5.25" rx="1"/></svg>',
  keyboard: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5" width="15" height="10" rx="2"/><path d="M5.5 8.5h1M8.5 8.5h1M11.5 8.5h1M14.5 8.5h.5M6.5 12h7"/></svg>',
  closeDoc: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3.25h6.75L15.5 7v9.75a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5V4.75a1.5 1.5 0 0 1 1.5-1.5Z"/><path d="M7.75 10.5l4.5 4.5M12.25 10.5l-4.5 4.5"/></svg>',
  sun: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="10" cy="10" r="3.25"/><path d="M10 2.5v1.75M10 15.75v1.75M2.5 10h1.75M15.75 10h1.75M4.7 4.7l1.25 1.25M14.05 14.05l1.25 1.25M4.7 15.3l1.25-1.25M14.05 5.95l1.25-1.25"/></svg>',
  moon: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 11.4A6.75 6.75 0 0 1 8.6 3.5a6.75 6.75 0 1 0 7.9 7.9Z"/></svg>',
  system: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2.75" y="3.75" width="14.5" height="10" rx="1.75"/><path d="M7.25 16.75h5.5M10 13.75v3"/></svg>'
};

const icon = name => `<span class="ui-icon" aria-hidden="true">${ICONS[name] || ''}</span>`;

let docs, recoveryError = false;
try {
  docs = loadDocs(localStorage);
} catch (e) {
  docs = [makeDoc('恢复说明.md', '# 草稿恢复失败\n\n' + e.message)];
  recoveryError = true;
}

let active = docs.find(d => d.id === localStorage.getItem('inkstone.active'))?.id || docs[0].id;
let generation = 0, editor, mode = 'ir', ready = false, dark = false;
let draftSaved = !recoveryError;
const current = () => docs.find(d => d.id === active);
const isCompact = () => window.matchMedia('(max-width: 720px)').matches;

$('#app').innerHTML = `
  <aside class="sidebar" aria-label="文档与导航">
    <div class="sidebar-header">
      <div class="brand">
        <span class="brand-mark" aria-hidden="true">${ICONS.inkstone}</span>
        <span class="brand-name">墨页</span>
      </div>
      <button type="button" class="new new-doc-btn" title="新建文档 (⌘N)" aria-label="新建文档">${icon('plus')}<span>新建</span></button>
    </div>
    <div class="search-wrap">
      <span class="search-icon ui-icon" aria-hidden="true">${ICONS.search}</span>
      <input class="search" type="search" aria-label="搜索文档" placeholder="搜索文档…">
      <button type="button" id="search-clear" class="search-clear" aria-label="清除搜索" title="清除搜索" hidden>${icon('close')}</button>
    </div>
    <div class="sidebar-scroll">
      <details id="documents-section" class="sidebar-section" open>
        <summary><span class="section-chevron" aria-hidden="true">${ICONS.chevronRight}</span><span>文档</span><span id="doc-count"></span></summary>
        <div id="files"></div>
      </details>
      <details id="recent-section" class="sidebar-section">
        <summary><span class="section-chevron" aria-hidden="true">${ICONS.chevronRight}</span><span>最近打开</span></summary>
        <div id="recent-files"></div>
      </details>
      <details id="outline-section" class="sidebar-section" open>
        <summary><span class="section-chevron" aria-hidden="true">${ICONS.chevronRight}</span><span>文档大纲</span></summary>
        <nav id="outline" aria-label="文档大纲"></nav>
      </details>
    </div>
    <div class="sidebar-bottom">
      <label class="theme-control" title="外观主题">
        <span id="theme-icon" aria-hidden="true"></span>
        <select id="theme" aria-label="外观主题">
          <option value="system">跟随系统</option>
          <option value="light">浅色外观</option>
          <option value="dark">深色外观</option>
        </select>
        <span class="theme-chevron" aria-hidden="true">${ICONS.chevronUpDown}</span>
      </label>
    </div>
  </aside>
  <div class="sidebar-backdrop" id="sidebar-backdrop" aria-hidden="true"></div>
  <main>
    <header class="toolbar">
      <div class="toolbar-leading">
        <button type="button" id="sidebar-toggle" class="icon-btn" title="切换侧栏" aria-label="切换侧栏" aria-expanded="true">${icon('sidebar')}</button>
        <div class="doc-title-wrap">
          <span id="dirty-dot" class="dirty-indicator" title="包含尚未保存到磁盘的修改" hidden></span>
          <input id="title" aria-label="文件名" spellcheck="false">
        </div>
      </div>
      <div class="toolbar-center">
        <div class="modes" role="group" aria-label="编辑模式">
          <button type="button" data-mode="ir" class="selected" aria-pressed="true">即时编辑</button>
          <button type="button" data-mode="sv" aria-pressed="false">源码</button>
          <button type="button" data-mode="read" aria-pressed="false">阅读</button>
        </div>
      </div>
      <div class="toolbar-trailing">
        <button type="button" id="find-toggle" class="icon-btn" title="查找 (⌘F)" aria-label="查找" aria-expanded="false" aria-controls="findbar">${icon('search')}</button>
        <button type="button" id="focus" class="icon-btn" title="专注模式" aria-label="专注模式" aria-pressed="false">${icon('focus')}</button>
        <button type="button" id="open" class="icon-btn" title="打开文件 (⌘O)" aria-label="打开文件">${icon('open')}</button>
        <div class="menu-wrap">
          <button type="button" id="more-toggle" class="icon-btn" title="更多操作" aria-label="更多操作" aria-haspopup="menu" aria-expanded="false" aria-controls="more-menu">${icon('more')}</button>
          <div id="more-menu" class="popover-menu" role="menu" hidden>
            <button type="button" id="save-as" class="menu-item" role="menuitem">${icon('saveAs')}<span>另存为…</span><span class="menu-kbd">⇧⌘S</span></button>
            <button type="button" id="export-html" class="menu-item" role="menuitem">${icon('exportHtml')}<span>导出 HTML…</span></button>
            <button type="button" id="export-pdf" class="menu-item" role="menuitem">${icon('print')}<span>打印 / PDF…</span><span class="menu-kbd">⌘P</span></button>
            <div class="menu-divider" role="separator"></div>
            <button type="button" id="shortcuts-open" class="menu-item" role="menuitem">${icon('keyboard')}<span>快捷键与说明…</span></button>
            <div class="menu-divider" role="separator"></div>
            <button type="button" id="close-doc" class="menu-item menu-item--danger" role="menuitem">${icon('closeDoc')}<span>关闭当前文档</span><span class="menu-kbd">⌘W</span></button>
          </div>
        </div>
        <button type="button" id="save" class="save-btn is-prominent" title="保存文件 (⌘S)">${icon('save')}<span class="save-label">保存</span></button>
      </div>
    </header>
    <div id="findbar" role="search" aria-label="文档内查找" hidden>
      <div class="find-input-wrap">
        ${icon('search')}
        <input id="find-query" aria-label="查找当前文档" placeholder="查找当前文档…">
      </div>
      <button type="button" id="find-next">查找下一个</button>
      <button type="button" id="find-close" aria-label="关闭查找" title="关闭查找 (Esc)">${icon('close')}</button>
    </div>
    <section class="canvas" id="canvas">
      <div id="editor"></div>
      <article id="reader" class="vditor-reset" hidden></article>
    </section>
    <footer class="statusbar">
      <span id="stats"></span>
      <div class="footer-status">
        <span class="format-info">Markdown <span class="footer-dot">·</span> UTF-8</span>
        <span id="save-state" role="status" aria-live="polite">草稿已保存</span>
      </div>
    </footer>
  </main>
  <button type="button" id="focus-exit" title="退出专注模式 (Esc)">${icon('exitFocus')}<span>退出专注</span></button>
  <div id="notice" role="status" aria-live="polite"></div>
  <dialog id="shortcuts-dialog" class="sheet-dialog" aria-labelledby="shortcuts-title">
    <div class="dialog-head">
      <h2 id="shortcuts-title" class="dialog-title">墨页 Inkstone</h2>
      <button type="button" id="shortcuts-close" class="icon-btn" aria-label="关闭弹窗" title="关闭 (Esc)">${icon('close')}</button>
    </div>
    <div class="dialog-body">
      <p class="dialog-lead">本地优先的 macOS Markdown 阅读与写作空间。所有草稿均留在你的设备本地，写入磁盘使用原子保存。</p>
      <dl class="shortcut-list">
        <dt>新建文档</dt><dd>⌘ N</dd>
        <dt>打开磁盘文件</dt><dd>⌘ O</dd>
        <dt>保存文件</dt><dd>⌘ S</dd>
        <dt>另存为副本</dt><dd>⇧ ⌘ S</dd>
        <dt>关闭当前文档</dt><dd>⌘ W</dd>
        <dt>查找当前文档</dt><dd>⌘ F</dd>
        <dt>打印或导出 PDF</dt><dd>⌘ P</dd>
        <dt>退出专注 / 关闭浮层</dt><dd>Esc</dd>
      </dl>
      <p class="dialog-note">提示：单文档支持最大 10 MB，同目录及子目录本地图片会自动解析与嵌入。</p>
    </div>
  </dialog>
  <input type="file" id="file-input" accept=".md,.markdown,.txt" hidden>
`;

const clearSearch = () => {
  const input = $('.search');
  input.value = '';
  $('#search-clear').hidden = true;
  renderFiles();
  input.focus();
};

const tree = createDocumentTree({
  root: $('#files'),
  storage: localStorage,
  onSelect: id => {
    switchDoc(id);
    if (isCompact()) closeDrawer();
  },
  onClearSearch: clearSearch
});

for (const id of ['documents-section', 'recent-section', 'outline-section']) {
  const section = $('#' + id);
  section.open = tree.isOpen('section:' + id, id !== 'recent-section');
  section.querySelector('summary').onclick = event => {
    event.preventDefault();
    section.open = !section.open;
    tree.remember('section:' + id, section.open);
  };
  section.addEventListener('toggle', () => {
    tree.remember('section:' + id, section.open);
    if (id === 'recent-section' && section.open) renderRecent();
  });
}

let recentRequest = 0;
async function renderRecent() {
  const ticket = ++recentRequest, root = $('#recent-files');
  root.innerHTML = '<div class="empty-state"><span>正在加载…</span></div>';
  try {
    const paths = window.inkstone ? await window.inkstone.recent() : null;
    if (ticket !== recentRequest) return;
    root.replaceChildren();
    const rows = paths
      ? paths.map((path, index) => ({ id: docs.find(d => d.path === path)?.id, name: path.split('/').pop(), path, index }))
      : recentDrafts(docs);
    for (const row of rows) {
      root.append(documentRow(row, active, async () => {
        try {
          if (row.id && docs.some(d => d.id === row.id)) switchDoc(row.id);
          else await acceptFile(await window.inkstone.openRecent(row.index));
          if (isCompact()) closeDrawer();
        } catch (e) {
          notify('打开失败：' + e.message);
        }
      }, { showPath: true }));
    }
    if (!rows.length) root.innerHTML = '<div class="empty-state"><span>暂无最近打开的文件</span></div>';
  } catch {
    if (ticket !== recentRequest) return;
    root.replaceChildren();
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    const text = document.createElement('span');
    text.textContent = '最近文件加载失败';
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'empty-action';
    retry.textContent = '重试';
    retry.onclick = renderRecent;
    empty.append(text, retry);
    root.append(empty);
  }
}

function notify(text) {
  const el = $('#notice');
  el.textContent = text;
  el.classList.add('visible');
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => el.classList.remove('visible'), 4000);
}

function updateSaveIndicator() {
  const doc = current();
  const dirty = hasUnsavedChanges(doc);
  const bound = Boolean(doc.path);
  const dot = $('#dirty-dot');
  const saveBtn = $('#save');
  const stateEl = $('#save-state');

  dot.hidden = !dirty;

  if (bound && !dirty) {
    saveBtn.className = 'save-btn is-synced';
    saveBtn.innerHTML = `${icon('check')}<span class="save-label">已保存</span>`;
    saveBtn.title = '文档已与磁盘同步 (⌘S)';
  } else {
    saveBtn.className = 'save-btn is-prominent';
    saveBtn.innerHTML = `${icon('save')}<span class="save-label">保存</span>`;
    saveBtn.title = bound ? '保存修改到磁盘 (⌘S)' : '将草稿保存为磁盘文件 (⌘S)';
  }

  stateEl.classList.remove('is-error', 'is-synced');
  if (!draftSaved) {
    stateEl.textContent = '草稿未保存，请保存文件';
    stateEl.classList.add('is-error');
  } else if (bound && !dirty) {
    stateEl.textContent = '文件已保存';
    stateEl.classList.add('is-synced');
  } else if (bound && dirty) {
    stateEl.textContent = '草稿已保存 · 有未写入修改';
  } else {
    stateEl.textContent = '本地草稿已保存';
  }
}

function persist() {
  try {
    if (recoveryError) throw Error('原始草稿受保护，请先保存文件');
    localStorage.setItem('inkstone.docs', JSON.stringify(docs));
    localStorage.setItem('inkstone.active', active);
    draftSaved = true;
    updateSaveIndicator();
    return true;
  } catch {
    draftSaved = false;
    updateSaveIndicator();
    return false;
  }
}

function sync(value) {
  current().content = value;
  current().updated = Date.now();
  persist();
  renderFiles();
  renderOutline();
  stats();
}

function stats() {
  const content = current().content;
  const chars = content.replace(/\s/g, '').length;
  const lines = content.split('\n').length;
  const reading = chars > 0 ? ` · 约 ${Math.max(1, Math.round(chars / 400))} 分钟阅读` : '';
  $('#stats').textContent = `${chars.toLocaleString()} 字 · ${lines.toLocaleString()} 行${reading}`;
}

function renderFiles() {
  const query = $('.search').value;
  $('#search-clear').hidden = !query;
  $('#doc-count').textContent = docs.length;
  if (query) $('#documents-section').open = true;
  tree.render(docs, active, query);
}

function renderOutline() {
  const nav = $('#outline');
  nav.replaceChildren();
  const headings = outline(current().content);
  if (!headings.length) {
    nav.innerHTML = '<div class="empty-state"><span>暂无标题，输入 # 添加大纲</span></div>';
    return;
  }
  headings.forEach((h, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = h.text;
    b.title = h.text;
    if (h.level === 1) b.className = 'outline-h1';
    b.style.paddingLeft = (8 + (h.level - 1) * 12) + 'px';
    b.onclick = () => {
      const root = mode === 'read' ? $('#reader') : $('#editor .vditor-ir');
      const nodes = root?.querySelectorAll('h1,h2,h3,h4,h5,h6');
      if (nodes?.[i]) {
        nodes[i].scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (isCompact()) closeDrawer();
      } else {
        notify('请切换到即时编辑或阅读模式定位标题');
      }
    };
    nav.append(b);
  });
}

function refresh() {
  $('#title').value = current().name;
  updateSaveIndicator();
  renderFiles();
  renderOutline();
  stats();
  if ($('#recent-section').open) renderRecent();
}

function capture() {
  if (ready && mode !== 'read') current().content = editor.getValue();
}

function switchDoc(id) {
  capture();
  persist();
  active = id;
  current().lastOpened = Date.now();
  persist();
  refresh();
  mount();
  if ($('#recent-section').open) renderRecent();
}

function updateScrollEdge() {
  const mainEl = $('main');
  const canvas = $('#canvas');
  const inner = $('#editor .vditor-ir pre.vditor-reset') || $('#editor .vditor-sv');
  const scrolled = (canvas?.scrollTop || 0) > 4 || (inner?.scrollTop || 0) > 4;
  mainEl.classList.toggle('is-scrolled', scrolled);
}

$('#canvas').addEventListener('scroll', updateScrollEdge, { passive: true });

function mount() {
  const ticket = ++generation;
  ready = false;
  editor?.destroy();
  editor = null;
  $('#editor').innerHTML = '';
  $('#editor').hidden = mode === 'read';
  $('#reader').hidden = mode !== 'read';
  $('main').classList.remove('is-scrolled');
  if (mode === 'read') {
    renderReader();
    return;
  }
  editor = new Vditor('editor', {
    cdn: new URL('vendor/vditor', document.baseURI).href,
    lang: 'zh_CN',
    mode,
    theme: dark ? 'dark' : 'classic',
    height: '100%',
    value: current().content,
    cache: { enable: false },
    toolbar: ['headings', 'bold', 'italic', 'strike', '|', 'list', 'ordered-list', 'check', 'quote', 'code', 'inline-code', 'link', 'table', '|', 'undo', 'redo'],
    outline: { enable: false },
    preview: {
      markdown: { toc: false, linkBase: window.inkstone ? imageBase(current().id) : '' },
      hljs: { enable: true, style: dark ? 'github-dark' : 'github' },
      math: { engine: 'KaTeX' },
      theme: { current: dark ? 'dark' : 'light', path: new URL('vendor/vditor/dist/css/content-theme', document.baseURI).href }
    },
    input: value => {
      if (ticket === generation) sync(value);
    },
    after: () => {
      if (ticket === generation) {
        ready = true;
        editor.setTheme(dark ? 'dark' : 'classic', dark ? 'dark' : 'light', dark ? 'github-dark' : 'github');
        const inner = $('#editor .vditor-ir pre.vditor-reset') || $('#editor .vditor-sv');
        inner?.addEventListener('scroll', updateScrollEdge, { passive: true });
      }
    }
  });
}

async function html() {
  const doc = current();
  const body = DOMPurify.sanitize(
    await Vditor.md2html(doc.content, { cdn: new URL('vendor/vditor', document.baseURI).href }),
    { FORBID_TAGS: ['style', 'iframe'], FORBID_ATTR: ['style'] }
  );
  const highlighted = await highlightHTML(body);
  return window.inkstone ? embedLocalImages(highlighted, doc.id) : highlighted;
}

async function renderReader() {
  const ticket = generation;
  const reader = $('#reader');
  reader.innerHTML = '<div class="reader-status"><span>正在渲染阅读视图…</span></div>';
  try {
    const body = await html();
    if (ticket === generation) reader.innerHTML = body;
  } catch (e) {
    if (ticket === generation) {
      reader.replaceChildren();
      const box = document.createElement('div');
      box.className = 'reader-status';
      const msg = document.createElement('span');
      msg.textContent = '文档加载失败，请重试或切换编辑模式。';
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'empty-action';
      retry.textContent = '重新加载';
      retry.onclick = renderReader;
      box.append(msg, retry);
      reader.append(box);
      notify(e.message);
    }
  }
}

async function download(name, content, type) {
  if (window.inkstone && type.startsWith('text/html')) return window.inkstone.exportHTML(name, content);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function save(saveAs = false) {
  capture();
  persist();
  const doc = current(), savedContent = doc.content;
  try {
    if (window.inkstone) {
      const result = await window.inkstone.save({ id: doc.id, name: doc.name, content: savedContent, saveAs });
      if (!result) return false;
      doc.name = result.name;
      doc.path = result.path;
      doc.savedContent = savedContent;
      if (current().id === doc.id && result.pathChanged) mount();
    } else {
      download(doc.name, savedContent, 'text/markdown;charset=utf-8');
      doc.savedContent = savedContent;
    }
    refresh();
    persist();
    if ($('#recent-section').open) renderRecent();
    notify(window.inkstone ? '文件已保存' : 'Markdown 已下载');
    return true;
  } catch (e) {
    notify('保存失败：' + e.message);
    return false;
  }
}

async function exportDoc(format) {
  capture();
  try {
    const body = await html();
    if (format === 'html') {
      const title = current().name.replace(/\.md$/i, '');
      const exported = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title.replace(/[<&>]/g, '')}</title><style>${exportCodeStyle}:root{color-scheme:light dark}body{max-width:740px;margin:56px auto;padding:24px;font:16px/1.78 -apple-system,BlinkMacSystemFont,'SF Pro Text','PingFang SC',sans-serif;color:#1c1e24;background:#fff}pre,code{font-family:ui-monospace,'SF Mono',Menlo,monospace}pre{padding:16px;border-radius:10px;background:#f5f6f8;overflow:auto}blockquote{margin:1.2em 0;padding:.1em 0 .1em 1.1em;border-left:3px solid #c4cad6;color:#4b5160}table{border-collapse:collapse;margin:1.2em 0}td,th{padding:8px 12px;border:1px solid #dcdde2}img{max-width:100%;border-radius:8px}@media(prefers-color-scheme:dark){body{color:#eceef2;background:#1a1b1f}pre{background:#22242a}blockquote{border-color:#495060;color:#b5bcc9}td,th{border-color:#353842}}</style><body>${body}</body></html>`;
      await download(current().name.replace(/\.md$/i, '.html'), exported, 'text/html;charset=utf-8');
      notify('HTML 已导出');
    }
    if (format === 'pdf') {
      $('#reader').innerHTML = body;
      document.body.classList.add('printing');
      if (window.inkstone) await window.inkstone.print();
      else window.print();
      document.body.classList.remove('printing');
    }
  } catch (err) {
    notify('导出失败：' + err.message);
  }
}

async function acceptFile(file) {
  if (file.existingId && docs.some(d => d.id === file.existingId)) {
    switchDoc(file.existingId);
    notify('已切换到工作空间中的文档，保留当前草稿');
    return;
  }
  add(file.name, file.content);
  const doc = current();
  doc.savedContent = file.content;
  doc.path = file.path;
  doc.lastOpened = Date.now();
  await window.inkstone.bind({ id: doc.id, token: file.token });
  persist();
  renderFiles();
  if ($('#recent-section').open) renderRecent();
  if (current().id === doc.id) mount();
}

async function closeDoc() {
  capture();
  const doc = current();
  if (hasUnsavedChanges(doc)) {
    let decision;
    if (window.inkstone) decision = await window.inkstone.confirmClose({ name: doc.name });
    else decision = window.confirm('关闭文档会移除本地草稿，是否先下载保存？取消将保留文档。') ? 0 : 1;
    if (decision === 1) return;
    if (decision === 0 && !(await save())) return;
  }
  if (current().id !== doc.id) return;
  await window.inkstone?.close(doc.id);
  docs = docs.filter(d => d.id !== doc.id);
  if (!docs.length) docs = [makeDoc()];
  active = docs[0].id;
  persist();
  refresh();
  mount();
}

function add(name = '未命名.md', content = '') {
  capture();
  const d = makeDoc(name, content);
  docs.unshift(d);
  active = d.id;
  persist();
  refresh();
  mount();
}

async function open() {
  try {
    if (window.inkstone) {
      const file = await window.inkstone.open();
      if (file) await acceptFile(file);
    } else {
      $('#file-input').click();
    }
  } catch (e) {
    notify('打开失败：' + e.message);
  }
}

/* --- Popover Menu (More Actions) --- */
function closeMenu(restoreFocus = false) {
  const menu = $('#more-menu');
  if (menu.hidden) return;
  menu.hidden = true;
  $('#more-toggle').setAttribute('aria-expanded', 'false');
  if (restoreFocus) $('#more-toggle').focus();
}

function toggleMenu() {
  const menu = $('#more-menu');
  const nextOpen = menu.hidden;
  menu.hidden = !nextOpen;
  $('#more-toggle').setAttribute('aria-expanded', String(nextOpen));
  if (nextOpen) menu.querySelector('[role="menuitem"]')?.focus();
}

$('#more-toggle').onclick = e => {
  e.stopPropagation();
  toggleMenu();
};

$('#more-menu').addEventListener('keydown', e => {
  const items = [...$('#more-menu').querySelectorAll('[role="menuitem"]')];
  const idx = items.indexOf(document.activeElement);
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    items[(idx + 1) % items.length]?.focus();
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    items[(idx - 1 + items.length) % items.length]?.focus();
  } else if (e.key === 'Escape') {
    e.preventDefault();
    closeMenu(true);
  }
});

document.addEventListener('click', e => {
  if (!$('#more-menu').hidden && !e.target.closest('.menu-wrap')) closeMenu();
});

/* --- Sidebar Toggle & Compact Drawer --- */
function updateSidebarAria() {
  const visible = isCompact()
    ? document.body.classList.contains('drawer-open')
    : !document.body.classList.contains('hide-sidebar') && !document.body.classList.contains('focus');
  $('#sidebar-toggle').setAttribute('aria-expanded', String(visible));
}

function closeDrawer() {
  document.body.classList.remove('drawer-open');
  updateSidebarAria();
}

function toggleSidebar() {
  if (isCompact()) {
    document.body.classList.toggle('drawer-open');
  } else {
    document.body.classList.toggle('hide-sidebar');
  }
  updateSidebarAria();
}

$('#sidebar-toggle').onclick = toggleSidebar;
$('#sidebar-backdrop').onclick = closeDrawer;
window.matchMedia('(max-width: 720px)').addEventListener('change', () => {
  if (!isCompact()) document.body.classList.remove('drawer-open');
  updateSidebarAria();
});

/* --- Focus Mode --- */
function setFocusMode(enabled) {
  document.body.classList.toggle('focus', enabled);
  if (enabled) {
    closeMenu();
    document.body.classList.remove('drawer-open');
  }
  $('#focus').setAttribute('aria-pressed', String(enabled));
  $('#focus').title = enabled ? '退出专注模式 (Esc)' : '专注模式';
  updateSidebarAria();
}

$('#focus').onclick = () => setFocusMode(!document.body.classList.contains('focus'));
$('#focus-exit').onclick = () => setFocusMode(false);

/* --- Toolbar & Menu Action Bindings --- */
$('.new').onclick = () => {
  add();
  if (isCompact()) closeDrawer();
};
$('#open').onclick = open;
$('#save').onclick = () => save();
$('#save-as').onclick = () => { closeMenu(); save(true); };
$('#export-html').onclick = () => { closeMenu(); exportDoc('html'); };
$('#export-pdf').onclick = () => { closeMenu(); exportDoc('pdf'); };
$('#close-doc').onclick = () => { closeMenu(); closeDoc().catch(e => notify(e.message)); };

/* --- Keyboard Shortcuts Dialog --- */
const dialog = $('#shortcuts-dialog');
$('#shortcuts-open').onclick = () => {
  closeMenu();
  dialog.showModal();
};
$('#shortcuts-close').onclick = () => dialog.close();
dialog.addEventListener('click', e => {
  if (e.target === dialog) dialog.close();
});

$('#file-input').onchange = async e => {
  const f = e.target.files[0];
  if (f) {
    if (f.size > 10 * 1024 * 1024) {
      notify('当前支持 10 MB 以内的文档');
      return;
    }
    add(f.name, await f.text());
  }
  e.target.value = '';
};

$('#title').onchange = e => {
  current().name = safeName(e.target.value);
  e.target.value = current().name;
  persist();
  renderFiles();
};

$('.search').oninput = renderFiles;
$('#search-clear').onclick = clearSearch;

document.querySelectorAll('[data-mode]').forEach(b => {
  b.onclick = () => {
    if (mode === b.dataset.mode) return;
    capture();
    persist();
    mode = b.dataset.mode;
    document.querySelectorAll('[data-mode]').forEach(x => {
      const selected = x === b;
      x.classList.toggle('selected', selected);
      x.setAttribute('aria-pressed', String(selected));
    });
    mount();
  };
});

/* --- Theme Controller --- */
const theme = createTheme({
  storage: localStorage,
  media: window.matchMedia('(prefers-color-scheme: dark)'),
  apply: (resolved, preference) => {
    dark = resolved === 'dark';
    document.documentElement.dataset.theme = resolved;
    $('#theme').value = preference;
    $('#theme-icon').innerHTML = ICONS[preference === 'light' ? 'sun' : preference === 'dark' ? 'moon' : 'system'];
    Vditor.highlightRender({ enable: false, style: dark ? 'github-dark' : 'github' }, document, new URL('vendor/vditor', document.baseURI).href);
    if (ready && editor) editor.setTheme(dark ? 'dark' : 'classic', dark ? 'dark' : 'light', dark ? 'github-dark' : 'github');
  },
  onError: () => notify('主题已切换，但偏好未能保存')
});
$('#theme').onchange = e => theme.set(e.target.value);

/* --- Floating Find Bar --- */
function toggleFind(force) {
  const bar = $('#findbar');
  const nextHidden = typeof force === 'boolean' ? !force : !bar.hidden;
  bar.hidden = nextHidden;
  $('#find-toggle').setAttribute('aria-expanded', String(!nextHidden));
  if (!nextHidden) {
    $('#find-query').focus();
    $('#find-query').select();
  } else {
    window.inkstone?.find({ text: '' });
  }
}

function findNext() {
  const text = $('#find-query').value;
  if (text && !(window.inkstone ? window.inkstone.find({ text }) : window.find(text))) {
    notify('未找到匹配内容');
  }
}

$('#find-toggle').onclick = () => toggleFind();
$('#find-close').onclick = () => toggleFind(false);
$('#find-next').onclick = findNext;
$('#find-query').onkeydown = e => {
  if (e.key === 'Enter') findNext();
  if (e.key === 'Escape') {
    e.stopPropagation();
    toggleFind(false);
    $('#find-toggle').focus();
  }
};

/* --- Global Keyboard Shortcuts --- */
document.addEventListener('keydown', e => {
  if (!window.inkstone && (e.metaKey || e.ctrlKey) && ['s', 'o', 'n', 'f', 'p'].includes(e.key.toLowerCase())) {
    e.preventDefault();
    ({
      s: () => save(e.shiftKey),
      o: open,
      n: () => add(),
      f: () => toggleFind(true),
      p: () => exportDoc('pdf')
    })[e.key.toLowerCase()]();
  }
  if (e.key === 'Escape') {
    if (!$('#more-menu').hidden) {
      closeMenu(true);
    } else if (!$('#findbar').hidden) {
      toggleFind(false);
    } else if (document.body.classList.contains('drawer-open')) {
      closeDrawer();
    } else if (document.body.classList.contains('focus')) {
      setFocusMode(false);
    }
  }
});

window.addEventListener('beforeunload', e => {
  capture();
  if (!persist()) {
    e.preventDefault();
    e.returnValue = '';
  }
});

/* --- Native Tauri Command Bridge --- */
function showRecent() {
  setFocusMode(false);
  document.body.classList.remove('hide-sidebar');
  if (isCompact()) document.body.classList.add('drawer-open');
  updateSidebarAria();
  $('#recent-section').open = true;
  renderRecent();
  $('#recent-section').scrollIntoView({ block: 'nearest' });
}

if (window.inkstone) {
  window.inkstone.onOpen(file => acceptFile(file).catch(e => notify('打开失败：' + e.message)));
  window.inkstone.onCommand(action => {
    const commands = {
      recent: showRecent,
      new: () => add(),
      open,
      save: () => save(),
      'save-as': () => save(true),
      close: () => closeDoc().catch(e => notify(e.message)),
      find: () => toggleFind(true),
      focus: () => setFocusMode(!document.body.classList.contains('focus')),
      sidebar: toggleSidebar,
      print: () => exportDoc('pdf')
    };
    commands[action]?.();
  });
  window.inkstone.locations()
    .then(paths => {
      for (const doc of docs) if (paths[doc.id]) doc.path = paths[doc.id];
      persist();
      renderFiles();
    })
    .catch(e => notify(e.message));
  window.inkstone.ready().catch(e => notify(e.message));
}

updateSidebarAria();
refresh();
mount();
