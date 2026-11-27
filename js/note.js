import { escapeHtml } from './utils.js';
import { setNoteContent } from './actions.js';

// 自定义侧栏便签页：标题来自导航项，正文保存在 data.json，无联网、无本地缓存。
export function render(state, date, item) {
  const content = item && item.type === 'note' ? (item.content || '') : '';
  return '<section class="card note-card">' +
    '<div class="note-toolbar">' +
      '<span class="muted">内容会自动保存在本机 data.json</span>' +
      '<button id="note-save" class="btn primary small" type="button">保存便签</button>' +
    '</div>' +
    '<label class="note-label" for="note-content">便签内容</label>' +
    '<textarea id="note-content" class="note-editor" rows="16" placeholder="写点什么吧…">' + escapeHtml(content) + '</textarea>' +
  '</section>';
}

export function bind(view, navigate, store, item) {
  const editor = view.querySelector('#note-content');
  const save = view.querySelector('#note-save');
  if (!editor || !save || !item) return;
  save.onclick = async () => {
    try {
      await store.update(d => setNoteContent(d, item.id, editor.value));
      save.textContent = '已保存';
      setTimeout(() => { if (save.isConnected) save.textContent = '保存便签'; }, 1200);
    } catch (err) {
      alert(err.message);
    }
  };
}
