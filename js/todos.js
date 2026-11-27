import * as store from './store.js';
import { escapeHtml, today } from './utils.js';
import { todoNumbers } from './rules.js';
import * as A from './actions.js';

let filter = 'open';

export function render(state) {
  const n = todoNumbers(state, today());
  let todos = [...(state.todos || [])];
  if (filter === 'open') todos = todos.filter(t => !t.done);
  else if (filter === 'done') todos = todos.filter(t => t.done);
  else if (filter === 'today') todos = todos.filter(t => t.dueDate === today());
  todos.sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));
  const list = todos.map(t =>
    '<li class="list-item"><input type="checkbox" class="checkbox" data-toggle="' + t.id + '" ' + (t.done ? 'checked' : '') + '>' +
    '<span class="grow ' + (t.done ? 'done-text' : '') + '">' + escapeHtml(t.text) +
    '<div class="muted">' + (t.dueDate ? '截止 ' + t.dueDate : '无截止日') + ' · ' + escapeHtml((t.tags || []).join(' / ')) + '</div></span>' +
    '<span class="tag ' + t.priority + '">' + ({ high: '高', normal: '普通', low: '低' })[t.priority] + '</span>' +
    '<button class="btn small" data-edit="' + t.id + '">编辑</button>' +
    '<button class="btn small" data-today="' + t.id + '">加入今日</button>' +
    '<button class="btn small danger" data-del="' + t.id + '">删除</button></li>').join('') || '<div class="empty">没有符合条件的任务。</div>';
  return '<div class="stack">' +
    '<section class="card"><div class="spread"><div><div class="metric-label">未完成</div><div class="metric">' + n.open + ' 项</div></div><div class="muted">今天到期 ' + n.dueToday + ' 项 · 共 ' + n.total + ' 项</div></div></section>' +
    '<section class="card"><h3>新增任务</h3><div class="form-row">' +
      '<input type="text" id="t-text" placeholder="任务内容" style="flex:1">' +
      '<input type="date" id="t-due">' +
      '<select id="t-priority"><option value="normal">普通</option><option value="high">高</option><option value="low">低</option></select>' +
      '<input type="text" id="t-tags" placeholder="标签，逗号分隔" style="width:140px">' +
      '<button class="btn primary" id="t-add">添加</button></div></section>' +
    '<section class="card"><div class="tabs">' +
      [['open', '未完成'], ['today', '今天到期'], ['done', '已完成'], ['all', '全部']].map(([id, label]) =>
        '<button data-filter="' + id + '" class="' + (filter === id ? 'active' : '') + '">' + label + '</button>').join('') +
      '</div><ul class="list">' + list + '</ul></section></div>';
}

export function bind(root) {
  root.querySelectorAll('[data-filter]').forEach(el => el.onclick = () => {
    filter = el.dataset.filter;
    document.dispatchEvent(new Event('app:rerender'));
  });
  root.querySelector('#t-add').onclick = () => {
    const text = root.querySelector('#t-text').value;
    if (!text.trim()) return;
    const tags = root.querySelector('#t-tags').value.split(/[,，]/).map(s => s.trim()).filter(Boolean);
    store.update(d => A.addTodo(d, {
      text, dueDate: root.querySelector('#t-due').value,
      priority: root.querySelector('#t-priority').value, tags
    })).catch(e => alert(e.message));
  };
  root.querySelectorAll('[data-toggle]').forEach(el => el.onchange = () =>
    store.update(d => A.toggleTodo(d, el.dataset.toggle)).catch(e => alert(e.message)));
  root.querySelectorAll('[data-del]').forEach(el => el.onclick = () =>
    store.update(d => A.removeTodo(d, el.dataset.del)).catch(e => alert(e.message)));
  root.querySelectorAll('[data-today]').forEach(el => el.onclick = () =>
    store.update(d => A.todoToToday(d, el.dataset.today, today())).catch(e => alert(e.message)));
  root.querySelectorAll('[data-edit]').forEach(el => el.onclick = () => {
    const t = store.getState().todos.find(x => x.id === el.dataset.edit);
    if (!t) return;
    const text = prompt('修改任务内容', t.text);
    if (text == null || !text.trim()) return;
    const due = prompt('修改截止日期（YYYY-MM-DD，可留空）', t.dueDate || '');
    store.update(d => A.setTodoField(d, t.id, { text: text.trim(), dueDate: due || '' })).catch(e => alert(e.message));
  });
}
