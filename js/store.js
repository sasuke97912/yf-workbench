import * as api from './api.js';
import { nowStamp } from './utils.js';
import { decayPet } from './rules.js';

let state = null;
let statusEl = null;
let listeners = [];

export function getState() { return state; }
export function setState(s) { state = s; notify(); }
export function subscribe(fn) { listeners.push(fn); return () => { listeners = listeners.slice(); listeners.splice(listeners.indexOf(fn), 1); }; }
function notify() { for (const fn of listeners.slice()) fn(state); }

function setStatus(text, kind) {
  if (statusEl) {
    statusEl.textContent = text;
    statusEl.setAttribute('data-state', kind);
  }
}

export async function init() {
  statusEl = document.getElementById('save-status');
  state = await api.getState();
  const today = nowStamp().slice(0, 10);
  let changed = false;
  if (Array.isArray(state.pets)) {
    for (const p of state.pets) if (decayPet(p, today)) changed = true;
  }
  if (decayPet(state.pet, today)) changed = true;
  if (changed) {
    await api.saveState(state);
  }
  setStatus('已保存', 'saved');
  return state;
}

export async function update(mutator) {
  setStatus('保存中', 'saving');
  const draft = JSON.parse(JSON.stringify(state));
  const result = mutator(draft);
  try {
    await api.saveState(draft);
    state = draft;
    setStatus('已保存', 'saved');
    notify();
    return result;
  } catch (err) {
    setStatus('保存失败', 'error');
    throw err;
  }
}

export async function refreshFromServer() {
  state = await api.getState();
  notify();
  return state;
}
