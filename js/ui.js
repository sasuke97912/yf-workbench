// Butter Soft 组件库：返回 HTML 字符串的纯函数，沿用项目现有 render 模式。
// 状态通过 state 参数注入 class（default/hover/pressed/disabled/loading）。
import { escapeHtml } from './utils.js';

// 把状态映射为附加 class；default 不加类。
function stateClass(state) {
  const map = { hover: 'is-hover', pressed: 'is-pressed', disabled: 'is-disabled', loading: 'is-loading' };
  return map[state] || '';
}
function join() { return Array.prototype.filter.call(arguments, Boolean).join(' '); }

// ---------- Button ----------
export function button({
  label = '', variant = 'primary', size = '', state = 'default', block = false,
  icon = '', attrs = '',
} = {}) {
  const cls = join('bs-btn', 'bs-btn--' + variant, size && 'bs-btn--' + size, block && 'bs-btn--block', stateClass(state));
  const spinner = state === 'loading' ? '<span class="bs-spinner" aria-hidden="true"></span>' : '';
  const disabled = state === 'disabled' || state === 'loading' ? ' disabled' : '';
  return '<button class="' + cls + '"' + disabled + ' ' + attrs + '>' + spinner + escapeHtml(label) + (icon ? ' ' + icon : '') + '</button>';
}

// ---------- Card ----------
export function card({
  label = '', value = '', unit = '', delta = '', deltaUp = false, size = '',
  interactive = false, state = 'default', attrs = '',
} = {}) {
  const cls = join('bs-card', size === 'lg' && 'bs-card--lg', interactive && 'bs-card--interactive', stateClass(state));
  const deltaCls = join('bs-card__delta', deltaUp && 'bs-card__delta--up');
  return '<div class="' + cls + '" ' + attrs + '>' +
    '<div class="bs-card__label">' + escapeHtml(label) + '</div>' +
    '<div class="bs-card__value">' + escapeHtml(value) + (unit ? ' <span class="bs-card__unit">' + escapeHtml(unit) + '</span>' : '') + '</div>' +
    (delta ? '<div class="' + deltaCls + '">' + escapeHtml(delta) + '</div>' : '') +
    '</div>';
}

// ---------- ListItem ----------
export function listItem({
  icon = '', title = '', desc = '', value = '', clickable = false, state = 'default', attrs = '',
} = {}) {
  const cls = join('bs-list-item', clickable && 'bs-list-item--clickable', stateClass(state));
  return '<li class="' + cls + '" ' + attrs + '>' +
    (icon ? '<span class="bs-list-item__icon">' + icon + '</span>' : '') +
    '<span class="bs-list-item__body">' +
      '<div class="bs-list-item__title">' + escapeHtml(title) + '</div>' +
      (desc ? '<div class="bs-list-item__desc">' + escapeHtml(desc) + '</div>' : '') +
    '</span>' +
    (value ? '<span class="bs-list-item__value">' + escapeHtml(value) + '</span>' : '') +
    '</li>';
}
export function list(items = [], { grouped = false, attrs = '' } = {}) {
  const wrap = grouped ? 'bs-list__group' : 'bs-list';
  return '<' + (grouped ? 'div' : 'ul') + ' class="' + wrap + '" ' + attrs + '>' +
    items.join('') + '</' + (grouped ? 'div' : 'ul') + '>';
}

// ---------- Chip ----------
export function chip({ label = '', active = false, state = 'default', attrs = '' } = {}) {
  const cls = join('bs-chip', active && 'is-active', stateClass(state));
  return '<button class="' + cls + '" ' + attrs + '>' + escapeHtml(label) + '</button>';
}

// ---------- InputRow ----------
export function inputRow({
  label = '', name = '', value = '', placeholder = '', state = 'default', type = 'text',
} = {}) {
  const cls = join('bs-input-row', stateClass(state));
  const disabled = state === 'disabled' || state === 'loading' ? ' disabled' : '';
  return '<div class="' + cls + '">' +
    '<label class="bs-input-row__label">' + escapeHtml(label) + '</label>' +
    '<input class="bs-input-row__input" type="' + type + '" name="' + escapeHtml(name) + '" value="' + escapeHtml(value) +
      '" placeholder="' + escapeHtml(placeholder) + '"' + disabled + '>' +
    '</div>';
}

// ---------- EmptyState ----------
// 手绘涂鸦 SVG：2px 线条、略抖、单色 ink-400 + 一处奶油黄，颜色走变量。
export function emptyDoodle() {
  return '<svg class="bs-empty__art" viewBox="0 0 120 96" fill="none" aria-hidden="true">' +
    '<path d="M28 58c1-1 2-1 3 0l7 6c1 1 1 2 0 3-1 1-2 1-3 0l-7-6c-1-1-1-2 0-3z" stroke="var(--ink-400)" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M34 46c0-13 11-23 25-24 15-1 27 9 27 23 0 12-10 22-23 23-14 1-29-9-29-22z" stroke="var(--ink-400)" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M46 52c4 3 9 4 14 3" stroke="var(--ink-400)" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M50 36c1-1 2-1 3 0M68 37c1-1 2-1 3 0" stroke="var(--ink-400)" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M60 8l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5z" fill="var(--butter-300)"/>' +
    '</svg>';
}
export function emptyState({
  text = '', hint = '', action = '', state = 'default', art = null,
} = {}) {
  const cls = join('bs-empty', stateClass(state));
  return '<div class="' + cls + '">' +
    (art || emptyDoodle()) +
    '<div class="bs-empty__text">' + escapeHtml(text) + '</div>' +
    (hint ? '<div class="bs-empty__hint">' + escapeHtml(hint) + '</div>' : '') +
    (action ? action : '') +
    '</div>';
}

// ---------- BottomNav ----------
// items: [{ id, label, icon }]，共 5 项，index 2 为中间主行动按钮。
export function bottomNav({ items = [], activeId = '', state = 'default' } = {}) {
  const cells = items.map((it, i) => {
    if (i === 2) {
      const fabCls = join('bs-nav__fab', state === 'disabled' && 'is-disabled', state === 'loading' && 'is-loading');
      return '<button class="' + fabCls + '" data-nav="' + escapeHtml(it.id) + '" aria-label="' + escapeHtml(it.label) + '">' +
        (state === 'loading' ? '<span class="bs-spinner" aria-hidden="true"></span>' : it.icon) + '</button>';
    }
    const active = it.id === activeId;
    const cls = join('bs-nav__item', active && 'is-active', state === 'disabled' && 'is-disabled');
    return '<button class="' + cls + '" data-nav="' + escapeHtml(it.id) + '">' +
      '<span>' + it.icon + '</span><span>' + escapeHtml(it.label) + '</span>' +
      (active ? '<span class="bs-nav__dot"></span>' : '') + '</button>';
  }).join('');
  return '<nav class="bs-nav" aria-label="底部导航">' + cells + '</nav>';
}

// ---------- Dialog ----------
export function dialog({ title = '', body = '', actions = '', state = 'default', enter = false } = {}) {
  const cls = join('bs-dialog', enter && 'bs-dialog--enter', stateClass(state));
  return '<div class="bs-dialog-mask"><div class="bs-dialog ' + cls + '" role="dialog" aria-modal="true">' +
    '<h3 class="bs-dialog__title">' + escapeHtml(title) + '</h3>' +
    '<p class="bs-dialog__body">' + escapeHtml(body) + '</p>' +
    '<div class="bs-dialog__actions">' + (actions || '') + '</div>' +
    '</div></div>';
}
