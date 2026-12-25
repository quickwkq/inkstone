import { hasUnsavedChanges } from './model.js';

export function groupDocuments(docs, query = '') {
  const groups = new Map();
  for (const doc of docs) {
    if (!`${doc.name}\n${doc.content}`.toLowerCase().includes(query.toLowerCase())) continue;
    const path = typeof doc.path === 'string' ? doc.path : '';
    const directory = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) || '/' : '';
    const key = directory || 'drafts';
    if (!groups.has(key)) groups.set(key, { key, path: directory, name: directory ? directory.split('/').pop() || '/' : '草稿', docs: [] });
    groups.get(key).docs.push(doc);
  }
  return [...groups.values()];
}

export function recentDrafts(docs) {
  return [...docs].sort((a, b) => (b.lastOpened ?? b.updated ?? 0) - (a.lastOpened ?? a.updated ?? 0)).slice(0, 12);
}

const CHEVRON_SVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5L10.5 8L6 12.5"/></svg>';
const FOLDER_SVG = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2.75 6.25V5a1.5 1.5 0 0 1 1.5-1.5h3.9l1.6 2h6a1.5 1.5 0 0 1 1.5 1.5v7.5a1.5 1.5 0 0 1-1.5 1.5H4.25a1.5 1.5 0 0 1-1.5-1.5Z"/><path d="M2.75 7.5h14.5"/></svg>';
const DRAFTS_SVG = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3.25h6.75L15.5 7v9.75a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5V4.75a1.5 1.5 0 0 1 1.5-1.5Z"/><path d="M11.5 3.5V7h3.75"/><path d="M6.75 11h6.5M6.75 14h4.25"/></svg>';

export function createDocumentTree({ root, storage, onSelect, onClearSearch }) {
  let state = {};
  try {
    const saved = JSON.parse(storage.getItem('inkstone.sidebar') || '{}');
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) state = saved;
  } catch {}
  const expanded = new Set();
  const remember = (key, open) => {
    state[key] = open;
    try { storage.setItem('inkstone.sidebar', JSON.stringify(state)); } catch {}
  };
  return {
    remember,
    isOpen: (key, fallback = true) => (typeof state[key] === 'boolean' ? state[key] : fallback),
    render(docs, active, query = '') {
      root.replaceChildren();
      for (const group of groupDocuments(docs, query)) {
        const details = document.createElement('details');
        details.className = 'folder-group';
        details.open = query ? true : state[group.key] !== false;

        const summary = document.createElement('summary');
        summary.title = group.path || '尚未保存为磁盘文件的本地草稿';

        const chevron = document.createElement('span');
        chevron.className = 'folder-chevron';
        chevron.setAttribute('aria-hidden', 'true');
        chevron.innerHTML = CHEVRON_SVG;

        const icon = document.createElement('span');
        icon.className = 'folder-icon';
        icon.setAttribute('aria-hidden', 'true');
        icon.innerHTML = group.key === 'drafts' ? DRAFTS_SVG : FOLDER_SVG;

        const label = document.createElement('span');
        label.className = 'folder-name';
        label.textContent = group.name;

        const count = document.createElement('span');
        count.className = 'folder-count';
        count.textContent = group.docs.length;

        summary.append(chevron, icon, label, count);
        details.append(summary);

        summary.onclick = event => {
          event.preventDefault();
          details.open = !details.open;
          if (!query) remember(group.key, details.open);
        };
        details.ontoggle = () => {
          if (!query && root.contains(details)) remember(group.key, details.open);
        };

        const list = document.createElement('div');
        list.className = 'folder-files';
        const all = expanded.has(group.key) || Boolean(query);
        for (const doc of group.docs.slice(0, all ? undefined : 5)) {
          list.append(documentRow(doc, active, () => onSelect(doc.id)));
        }
        if (group.docs.length > 5 && !query) {
          const more = document.createElement('button');
          more.type = 'button';
          more.className = 'show-more';
          more.textContent = all ? '收起其余文档' : `展开其余 ${group.docs.length - 5} 篇`;
          more.onclick = () => {
            all ? expanded.delete(group.key) : expanded.add(group.key);
            this.render(docs, active, query);
            root.querySelectorAll('.show-more').forEach(button => {
              if (button.closest('details')?.querySelector('summary')?.title === summary.title) button.focus();
            });
          };
          list.append(more);
        }
        details.append(list);
        root.append(details);
      }

      if (!root.children.length) {
        const empty = document.createElement('div');
        empty.className = 'empty-state';
        const msg = document.createElement('span');
        msg.textContent = query ? '没有匹配的文档，试试其他关键词。' : '当前工作空间还没有文档。';
        empty.append(msg);
        if (query && onClearSearch) {
          const clear = document.createElement('button');
          clear.type = 'button';
          clear.className = 'empty-action';
          clear.textContent = '清除搜索';
          clear.onclick = onClearSearch;
          empty.append(clear);
        }
        root.append(empty);
      }
    }
  };
}

export function documentRow(doc, active, onClick, { showPath = false } = {}) {
  const isActive = Boolean(doc.id && doc.id === active);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'file' + (isActive ? ' active' : '');
  if (isActive) button.setAttribute('aria-current', 'page');

  const dirty = typeof doc.content === 'string' && hasUnsavedChanges(doc);
  const preview = doc.content?.replace(/[#*`>\n]/g, ' ').trim().slice(0, 100);
  button.title = [
    doc.path || doc.name,
    dirty ? '有尚未保存到磁盘的修改' : '',
    preview
  ].filter(Boolean).join('\n');

  const textWrap = document.createElement('span');
  textWrap.className = 'file-text';

  const label = document.createElement('span');
  label.className = 'file-name';
  label.textContent = doc.name.replace(/\.md$/i, '');
  textWrap.append(label);

  if (showPath && typeof doc.path === 'string' && doc.path.includes('/')) {
    const dir = doc.path.slice(0, doc.path.lastIndexOf('/')) || '/';
    const sub = document.createElement('span');
    sub.className = 'file-sub';
    sub.textContent = dir.split('/').slice(-2).join('/') || '/';
    textWrap.append(sub);
  }

  button.append(textWrap);

  if (dirty) {
    const dot = document.createElement('span');
    dot.className = 'file-dirty';
    dot.setAttribute('aria-label', '未保存');
    button.append(dot);
  }

  button.onclick = onClick;
  return button;
}
