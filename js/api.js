// Static (GitHub Pages) storage adapter.
// Replaces the local Python API with browser localStorage so the page can run
// without a computer-side service. No network calls, no login, no cloud data.
import { DEFAULT_STATE } from './defaultState.js';

const KEY = 'yf-workbench-state-v1';
const BACKUP_KEY = 'yf-workbench-last-backup';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function isObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function mergeDefaults(defaults, raw) {
  if (!isObject(raw)) return clone(defaults);
  const result = clone(defaults);
  for (const [key, value] of Object.entries(raw)) {
    if (value === undefined) continue;
    result[key] = isObject(value) && isObject(result[key])
      ? mergeDefaults(result[key], value)
      : value;
  }
  return result;
}

function sanitizeNav(raw) {
  const source = Array.isArray(raw) ? raw : DEFAULT_STATE.settings.ui.nav;
  const builtin = DEFAULT_STATE.settings.ui.nav;
  const result = [];
  const seen = new Set();
  for (const entry of source) {
    if (!isObject(entry)) continue;
    const id = String(entry.id || '').trim();
    if (!id || seen.has(id)) continue;
    const rawLabel = String(entry.label || '').trim().slice(0, 24);
    if (builtin.some(item => item.id === id)) {
      const fallback = builtin.find(item => item.id === id).label;
      result.push({ id, label: rawLabel || fallback, type: 'builtin' });
    } else if (entry.type === 'note' && id.startsWith('note_')) {
      result.push({ id, label: rawLabel || '便签页', type: 'note', content: typeof entry.content === 'string' ? entry.content : '' });
    } else {
      continue;
    }
    seen.add(id);
  }
  return result;
}

function migrate(raw) {
  const state = mergeDefaults(DEFAULT_STATE, raw);
  if (!isObject(state.settings)) state.settings = clone(DEFAULT_STATE.settings);
  if (!isObject(state.settings.ui)) state.settings.ui = clone(DEFAULT_STATE.settings.ui);
  const ui = state.settings.ui;
  if (ui.theme !== 'butter' && ui.theme !== 'glass') ui.theme = 'butter';
  ui.nav = sanitizeNav(ui.nav);
  if (typeof ui.navCollapsed !== 'boolean') delete ui.navCollapsed;
  if (!isObject(state.pet)) state.pet = clone(DEFAULT_STATE.pet);
  if (typeof state.pet.onStage !== 'boolean') state.pet.onStage = true;
  if (typeof state.pet.intro !== 'string') state.pet.intro = '';
  if (!isObject(state.pet.pos)) state.pet.pos = clone(DEFAULT_STATE.pet.pos);
  state.pet.pos.x = Math.max(0, Math.min(100, Number(state.pet.pos.x) || 0));
  state.pet.pos.y = Math.max(0, Math.min(100, Number(state.pet.pos.y) || 0));
  if (!isObject(state.pet.foodPantry)) state.pet.foodPantry = clone(DEFAULT_STATE.pet.foodPantry);
  for (const [key, value] of Object.entries(DEFAULT_STATE.pet.foodPantry)) {
    state.pet.foodPantry[key] = Number(state.pet.foodPantry[key]) || value;
  }
  if (!Array.isArray(state.pets)) state.pets = [];
  return state;
}

function readState() {
  let raw = null;
  try {
    const text = localStorage.getItem(KEY);
    if (text) raw = JSON.parse(text);
  } catch (_) {
    raw = null;
  }
  return migrate(raw);
}

export async function getState() {
  const state = readState();
  localStorage.setItem(KEY, JSON.stringify(state));
  return state;
}

export async function saveState(state) {
  localStorage.setItem(KEY, JSON.stringify(migrate(state)));
  return { ok: true };
}

export async function getStatus() {
  const state = readState();
  const backup = state.settings && state.settings.backup ? state.settings.backup : {};
  return {
    dataFile: '浏览器本地存储（仅此设备）',
    lastBackup: localStorage.getItem(BACKUP_KEY) || '尚无备份',
    autoBackup: false,
    backupTime: backup.time || '23:59'
  };
}

export async function backup() {
  const state = readState();
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  const stamp = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) + '-' + pad(now.getHours()) + pad(now.getMinutes());
  const name = 'yf工作台-backup-' + stamp + '.json';
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  localStorage.setItem(BACKUP_KEY, stamp);
  return name;
}

export async function restore(content) {
  const parsed = JSON.parse(content);
  if (!parsed || typeof parsed !== 'object') throw new Error('备份文件格式不正确');
  localStorage.setItem(KEY, JSON.stringify(migrate(parsed)));
  return { ok: true };
}

export async function reset() {
  localStorage.removeItem(KEY);
  return { ok: true };
}
