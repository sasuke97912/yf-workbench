// Soft Glass 组件库：返回 HTML 字符串的纯函数，沿用项目现有 render 模式。
// 全状态通过 state 参数注入 class（default/hover/pressed/disabled/loading）。
// 颜色全部走 tokens-glass.css 变量，SVG 图标统一 stroke 1.5px 线性风格。
import { escapeHtml } from './utils.js';

function stateClass(state) {
  const map = { hover: 'is-hover', pressed: 'is-pressed', disabled: 'is-disabled', loading: 'is-loading' };
  return map[state] || '';
}
function join() { return Array.prototype.filter.call(arguments, Boolean).join(' '); }
function cls(base, state) { return join('glass-comp', base, stateClass(state)); }

// 常用线性描边图标（stroke 1.5px，currentColor，无 http）
const ICONS = {
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1l2-1.6-2-3.4-2.4 1a7 7 0 0 0-1.7-1L14.5 3h-4l-.3 2.9a7 7 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7 7 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 1.7 1l.3 2.9h4l.3-2.9a7 7 0 0 0 1.7-1l2.4 1 2-3.4-2-1.6c.1-.3.1-.7.1-1z"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  attach: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M21 11l-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 6"/></svg>',
  image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="M21 16l-5-5-6 6"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/></svg>',
};
export function icon(name) { return ICONS[name] || ''; }

// ---------- StatusChip：三态 mint / rose / sun ----------
export function statusChip({ label = '', tone = 'mint', state = 'default', attrs = '' } = {}) {
  const valid = ['mint', 'rose', 'sun'].includes(tone) ? tone : 'mint';
  return '<span class="' + cls('g-status-chip g-status-chip--' + valid, state) + '" ' + attrs + '>' +
    '<span class="g-dot" aria-hidden="true"></span>' + escapeHtml(label) + '</span>';
}

// ---------- BigNumber：巨大数字 + 极小百分比 + 下方单位/趋势 ----------
export function bigNumber({ value = '', pct = '', unit = '', trend = '', state = 'default', attrs = '' } = {}) {
  return '<div class="' + cls('g-big-number', state) + '" ' + attrs + '>' +
    '<div class="g-big-number__row">' +
      '<span class="g-big-number__value">' + escapeHtml(value) + '</span>' +
      (pct ? '<span class="g-big-number__pct">' + escapeHtml(pct) + '</span>' : '') +
    '</div>' +
    (unit || trend ? '<div class="g-big-number__unit">' + escapeHtml(unit) + (unit && trend ? ' · ' : '') + escapeHtml(trend) + '</div>' : '') +
    '</div>';
}

// ---------- MiniChart：柱宽 8 圆角 4 间距 12，最多两种状态色 ----------
export function miniChart({ bars = [], state = 'default', attrs = '' } = {}) {
  // bars: [{ value: 0-100, cap: '', tone: 'mint'|'alt'|'warn', mark: bool }]
  const cells = bars.map(b => {
    const v = Math.max(0, Math.min(100, Number(b.value) || 0));
    const tone = b.tone === 'alt' ? ' g-mini-chart__bar--alt' : b.tone === 'warn' ? ' g-mini-chart__bar--warn' : '';
    const mark = b.mark ? '<span class="g-mini-chart__mark" aria-hidden="true"></span>' : '';
    return '<div class="g-mini-chart__col">' +
      '<div class="g-mini-chart__bar' + tone + '" style="height:' + v + '%">' + mark + '</div>' +
      '<span class="g-mini-chart__cap">' + escapeHtml(b.cap || '') + '</span>' +
      '</div>';
  }).join('');
  return '<div class="' + cls('g-mini-chart', state) + '" ' + attrs + '>' +
    '<div class="g-mini-chart__bars">' + cells + '</div></div>';
}

// ---------- HeroCard：渐变底 + 白字标题 + 斜置玻璃板 ----------
export function heroCard({ logo = 'yf.', title = '', sub = '', icons = ['bell', 'settings', 'user'],
  glass = true, state = 'default', attrs = '' } = {}) {
  const iconHtml = (icons || []).map(n => icon(n)).join('');
  const deco = glass ? '<div class="g-hero-card__glass" aria-hidden="true"></div>' +
    '<div class="g-hero-card__glass two" aria-hidden="true"></div>' : '';
  return '<section class="' + cls('g-hero-card', state) + '" ' + attrs + '>' +
    '<div class="g-hero-card__top"><span class="g-hero-card__logo">' + escapeHtml(logo) + '</span>' +
    '<span class="g-hero-card__icons">' + iconHtml + '</span></div>' +
    deco +
    '<h2 class="g-hero-card__title">' + escapeHtml(title) + '</h2>' +
    (sub ? '<p class="g-hero-card__sub">' + escapeHtml(sub) + '</p>' : '') +
    '</section>';
}

// ---------- ChatBubble：用户玻璃气泡 + AI 白卡气泡 + 浮起胶囊输入区 ----------
export function chatBubble({ role = 'ai', text = '', state = 'default', attrs = '' } = {}) {
  const side = role === 'user' ? 'user' : 'ai';
  return '<div class="' + cls('g-chat__row g-chat__row--' + side, state) + '" ' + attrs + '>' +
    '<div class="g-chat__bubble">' + escapeHtml(text) + '</div></div>';
}
export function chatComposer({ placeholder = '', state = 'default', attrs = '' } = {}) {
  const disabled = state === 'disabled' || state === 'loading' ? ' disabled' : '';
  const tools = ['attach', 'image', 'mic'].map(n =>
    '<button class="g-icon-btn" type="button" aria-label="' + n + '">' + icon(n) + '</button>').join('');
  return '<div class="' + cls('g-chat__composer', state) + '" ' + attrs + '>' +
    tools +
    '<input type="text" placeholder="' + escapeHtml(placeholder) + '"' + disabled + '>' +
    '<button class="g-icon-btn" type="button" aria-label="发送">' + icon('send') + '</button>' +
    '</div>';
}
export function chat({ messages = [], placeholder = '', state = 'default', attrs = '' } = {}) {
  const rows = messages.map(m => chatBubble({ role: m.role, text: m.text })).join('');
  return '<div class="' + cls('g-chat', state) + '" ' + attrs + '>' + rows + chatComposer({ placeholder, state }) + '</div>';
}

// ---------- IconButton：圆角 16，玻璃底 + 1.5px 描边图标 ----------
export function iconButton({ name = '', label = '', state = 'default', attrs = '' } = {}) {
  const disabled = state === 'disabled' || state === 'loading' ? ' disabled' : '';
  return '<button class="' + cls('g-icon-btn', state) + '" type="button" aria-label="' + escapeHtml(label || name) + '"' +
    disabled + ' ' + attrs + '>' + (state === 'loading' ? '' : icon(name)) + '</button>';
}

// ---------- GlassNav：浮动底栏（FAB + 4 描边图标） ----------
export function glassNav({ items = [], activeId = '', state = 'default', attrs = '' } = {}) {
  const cells = (items || []).map(it => {
    const active = it.id === activeId;
    return '<button class="' + join('g-glass-nav__item', active && 'is-active', state === 'disabled' && 'is-disabled') +
      '" data-nav="' + escapeHtml(it.id) + '" aria-label="' + escapeHtml(it.label || it.id) + '">' +
      icon(it.icon || 'home') + '</button>';
  }).join('');
  const fabCls = join('g-glass-nav__fab', state === 'disabled' && 'is-disabled', state === 'loading' && 'is-loading');
  return '<nav class="' + cls('g-glass-nav', state) + '" aria-label="底部导航" ' + attrs + '>' +
    '<button class="' + fabCls + '" aria-label="主行动">' + (state === 'loading' ? '' : icon('plus')) + '</button>' +
    '<span class="g-glass-nav__items">' + cells + '</span>' +
    '</nav>';
}
