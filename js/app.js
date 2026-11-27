import * as store from './store.js';
import { getStatus } from './api.js';
import { today, nowStamp, escapeHtml, confirmDialog } from './utils.js';
import { render as renderHome, bind as bindHome } from './home.js';
import { render as renderToday, bind as bindToday } from './today.js';
import { render as renderCet4, bind as bindCet4 } from './cet4.js';
import { render as renderSavings, bind as bindSavings } from './savings.js';
import { render as renderPython, bind as bindPython } from './python.js';
import { render as renderPet, bind as bindPet } from './pet.js';
import { render as renderDiet, bind as bindDiet } from './diet.js';
import { render as renderTodos, bind as bindTodos } from './todos.js';
import { render as renderSettings, bind as bindSettings } from './settings.js';
import { render as renderNote, bind as bindNote } from './note.js';
import {
  getTheme, setTheme, getNav, DEFAULT_NAV, addNotePage, renameNavItem,
  removeNavItem, moveNavItem, restoreBuiltinNav, getNavCollapsed, setNavCollapsed,
} from './actions.js';

const ROUTES = [
  { id: 'home', label: '首页总览', title: '首页总览', render: renderHome, bind: bindHome },
  { id: 'today', label: '今日计划', title: '今日计划', render: renderToday, bind: bindToday },
  { id: 'cet4', label: '四级英语', title: '四级英语进度', render: renderCet4, bind: bindCet4 },
  { id: 'savings', label: '省钱进度', title: '省钱进度', render: renderSavings, bind: bindSavings },
  { id: 'python', label: 'Python 学习', title: 'Python 学习进度', render: renderPython, bind: bindPython },
  { id: 'pet', label: '电子宠物', title: '电子宠物', render: renderPet, bind: bindPet },
  { id: 'diet', label: '饮食计划', title: '饮食计划', render: renderDiet, bind: bindDiet },
  { id: 'todos', label: '待办任务', title: '待办任务', render: renderTodos, bind: bindTodos },
  { id: 'settings', label: '数据与设置', title: '数据与设置', render: renderSettings, bind: bindSettings },
];

let current = 'home';
let managing = false;

function navItems() {
  return getNav(store.getState());
}

// 折叠状态：用户明确选择优先；未设置时小屏（<=720px）自动收起。
function navCollapsed() {
  const explicit = getNavCollapsed(store.getState());
  if (explicit !== null) return explicit;
  return typeof window !== 'undefined' && window.innerWidth <= 720;
}

function applyNavCollapse() {
  const collapsed = navCollapsed();
  document.body.setAttribute('data-nav-collapsed', collapsed ? 'true' : 'false');
  const btn = document.getElementById('nav-collapse-toggle');
  if (btn) {
    btn.textContent = collapsed ? '»' : '«';
    btn.title = collapsed ? '展开侧边栏' : '收起侧边栏';
    btn.setAttribute('aria-expanded', String(!collapsed));
  }
  if (collapsed && managing) {
    managing = false;
    const toggle = document.getElementById('nav-manage-toggle');
    if (toggle) toggle.textContent = '管理';
    renderNavManager();
  }
}

function bindNavCollapse() {
  const btn = document.getElementById('nav-collapse-toggle');
  if (!btn) return;
  btn.onclick = () => {
    const next = !navCollapsed();
    if (next) {
      managing = false;
      const toggle = document.getElementById('nav-manage-toggle');
      if (toggle) toggle.textContent = '管理';
      renderNavManager();
    }
    store.update(d => setNavCollapsed(d, next)).catch(e => alert(e.message));
  };
}

export function navigate(id) {
  const items = navItems();
  current = items.some(n => n.id === id) ? id : (items[0] ? items[0].id : '');
  const nav = document.getElementById('nav');
  nav.querySelectorAll('button[data-nav-id]').forEach(b => {
    b.classList.toggle('active', b.dataset.navId === current);
  });
  syncMobileNavActive();
  if (managing) renderNavManager();
  renderCurrent();
}

async function renderCurrent() {
  const route = ROUTES.find(r => r.id === current);
  const view = document.getElementById('view');
  const state = store.getState();
  const items = getNav(state);
  const item = items.find(n => n.id === current) || items[0] || null;
  if (!item) {
    view.dataset.token = '';
    view.dataset.page = 'empty';
    view.innerHTML = '<h1 class="page-title">侧边栏</h1>' +
      '<div class="empty">侧栏还没有页面。点击左侧「管理」，添加便签页或恢复默认模块。</div>';
    return;
  }
  const token = String(item.id) + ':' + String(Date.now()) + ':' + Math.random();
  view.dataset.token = token;
  // 页面标识供 Soft Glass 业务页样式层逐页套用；不参与任何业务逻辑。
  if (route) view.dataset.page = route.id;
  else view.dataset.page = 'note';
  const body = route ? await route.render(state, today()) : renderNote(state, today(), item);
  if (view.dataset.token !== token) return;
  view.innerHTML = '<h1 class="page-title">' + escapeHtml(item.label) + '</h1>' + body;
  if (route) route.bind(view, navigate, store);
  else bindNote(view, navigate, store, item);
}

function buildNav() {
  const nav = document.getElementById('nav');
  const items = navItems();
  const collapsed = navCollapsed();
  nav.innerHTML = items.map(item => {
    const full = escapeHtml(item.label);
    const short = escapeHtml(Array.from(item.label)[0] || '页');
    return '<button type="button" data-nav-id="' + escapeHtml(item.id) + '" title="' + full + '"' +
      (collapsed ? ' class="nav-collapsed-item"' : '') + '>' + (collapsed ? short : full) + '</button>';
  }).join('') || '<div class="nav-empty">暂无页面</div>';
  nav.querySelectorAll('button[data-nav-id]').forEach(b => {
    b.onclick = () => navigate(b.dataset.navId);
  });
  nav.querySelectorAll('button[data-nav-id]').forEach(b => {
    b.classList.toggle('active', b.dataset.navId === current);
  });
  buildMobileNav(items);
}

// 手机端底部导航：侧栏在小屏完全隐藏，改由这里切换页面。
// 图标用首字，不引入任何外部资源；页面多时横向滚动，自定义便签页同样可见。
function buildMobileNav(items) {
  const host = document.getElementById('mobile-nav');
  if (!host) return;
  host.innerHTML = items.map(item => {
    const label = escapeHtml(item.label);
    const short = escapeHtml(Array.from(item.label)[0] || '页');
    return '<button type="button" class="mobile-nav-item" data-mobile-nav="' + escapeHtml(item.id) + '"' +
      ' aria-label="' + label + '"><span class="mobile-nav-icon">' + short + '</span>' +
      '<span class="mobile-nav-label">' + label + '</span></button>';
  }).join('');
  host.querySelectorAll('button[data-mobile-nav]').forEach(b => {
    b.onclick = () => navigate(b.dataset.mobileNav);
  });
  syncMobileNavActive();
}

function syncMobileNavActive() {
  const host = document.getElementById('mobile-nav');
  if (!host) return;
  host.querySelectorAll('button[data-mobile-nav]').forEach(b => {
    b.classList.toggle('active', b.dataset.mobileNav === current);
  });
}

function renderNavManager() {
  const host = document.getElementById('nav-manager');
  if (!host) return;
  host.hidden = !managing;
  if (!managing) { host.innerHTML = ''; return; }
  const items = navItems();
  const missing = DEFAULT_NAV.filter(d => !items.some(n => n.id === d.id)).length;
  host.innerHTML =
    '<div class="nav-manager-title">侧栏管理</div>' +
    '<div class="nav-manager-list">' + items.map((item, index) =>
      '<div class="nav-manager-item">' +
        '<span class="nav-manager-label" title="' + escapeHtml(item.label) + '">' + escapeHtml(item.label) + '</span>' +
        '<span class="nav-manager-ops">' +
          '<button class="btn small" type="button" data-nav-act="rename" data-nav-id="' + escapeHtml(item.id) + '" title="改名">改名</button>' +
          '<button class="btn small" type="button" data-nav-act="up" data-nav-id="' + escapeHtml(item.id) + '" title="上移"' + (index === 0 ? ' disabled' : '') + '>↑</button>' +
          '<button class="btn small" type="button" data-nav-act="down" data-nav-id="' + escapeHtml(item.id) + '" title="下移"' + (index === items.length - 1 ? ' disabled' : '') + '>↓</button>' +
          '<button class="btn small danger" type="button" data-nav-act="delete" data-nav-id="' + escapeHtml(item.id) + '" title="删除">删</button>' +
        '</span>' +
      '</div>'
    ).join('') + '</div>' +
    '<div class="nav-manager-add">' +
      '<input id="nav-new-label" type="text" maxlength="24" placeholder="新便签页名称">' +
      '<button class="btn primary small" type="button" data-nav-act="add">添加</button>' +
    '</div>' +
    '<button class="btn small nav-manager-restore" type="button" data-nav-act="restore"' + (missing ? '' : ' disabled') + '>恢复已删模块' + (missing ? '（' + missing + '）' : '') + '</button>';
}

async function navAction(act, id) {
  try {
    if (act === 'add') {
      const input = document.getElementById('nav-new-label');
      const label = (input && input.value.trim()) || '新便签页';
      const newId = await store.update(d => addNotePage(d, label));
      navigate(newId);
      return;
    }
    if (act === 'rename') {
      const item = navItems().find(n => n.id === id);
      if (!item) return;
      const label = prompt('请输入新的侧栏名称（最多 24 字）：', item.label);
      if (label === null) return;
      await store.update(d => renameNavItem(d, id, label));
      return;
    }
    if (act === 'delete') {
      const item = navItems().find(n => n.id === id);
      if (!item) return;
      const ok = await confirmDialog('确定删除「' + item.label + '」吗？删除后便签内容也会一起清除。');
      if (!ok) return;
      await store.update(d => removeNavItem(d, id));
      if (current === id) current = '';
      navigate(current);
      return;
    }
    if (act === 'up' || act === 'down') {
      await store.update(d => moveNavItem(d, id, act === 'up' ? -1 : 1));
      return;
    }
    if (act === 'restore') {
      await store.update(d => restoreBuiltinNav(d));
    }
  } catch (err) {
    alert(err.message);
  }
}

function bindNavManager() {
  const toggle = document.getElementById('nav-manage-toggle');
  const host = document.getElementById('nav-manager');
  if (toggle) toggle.onclick = () => {
    managing = !managing;
    toggle.textContent = managing ? '完成' : '管理';
    renderNavManager();
    if (managing) {
      const input = document.getElementById('nav-new-label');
      if (input) input.focus();
    }
  };
  if (host) host.onclick = event => {
    const btn = event.target.closest('button[data-nav-act]');
    if (!btn || btn.disabled) return;
    navAction(btn.dataset.navAct, btn.dataset.navId);
  };
}

// 设计风格切换：body[data-theme] 驱动 CSS，偏好写入 data.json 长期保存。
const THEME_LABEL = { butter: 'Butter Soft', glass: 'Soft Glass' };
function applyTheme() {
  const theme = getTheme(store.getState());
  document.body.setAttribute('data-theme', theme);
  const label = document.getElementById('theme-toggle-label');
  const btn = document.getElementById('theme-toggle');
  if (label) label.textContent = THEME_LABEL[theme];
  if (btn) btn.title = '当前风格：' + THEME_LABEL[theme] + '（点击切换）';
}

function bindThemeToggle() {
  const btn = document.getElementById('theme-toggle');
  if (!btn) return;
  btn.onclick = () => {
    const next = getTheme(store.getState()) === 'butter' ? 'glass' : 'butter';
    store.update(d => setTheme(d, next))
      .then(() => applyTheme())
      .catch(e => alert(e.message));
  };
}

function formatDate(str) {
  const d = new Date(str + 'T00:00:00');
  const week = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
  return str + ' 周' + week;
}

export async function boot() {
  document.getElementById('today-label').textContent = formatDate(today());
  applyNavCollapse();
  buildNav();
  bindNavCollapse();
  bindNavManager();
  await store.init();
  applyNavCollapse();
  buildNav();
  applyTheme();
  bindThemeToggle();
  store.subscribe(() => {
    applyNavCollapse();
    buildNav();
    if (managing) renderNavManager();
    renderCurrent();
  });
  document.addEventListener('app:rerender', () => renderCurrent());
  navigate('home');
}

if (typeof document !== 'undefined') boot();
