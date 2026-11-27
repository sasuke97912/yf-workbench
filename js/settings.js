import * as store from './store.js';
import * as api from './api.js';
import { escapeHtml, confirmDialog } from './utils.js';
import * as A from './actions.js';

export async function render(state) {
  const status = await api.getStatus().catch(() => ({}));
  return '<div class="stack">' +
    '<section class="card"><h3>浏览器本地数据</h3>' +
      '<div class="kv"><span>数据位置</span><strong>' + escapeHtml(status.dataFile || '浏览器本地存储') + '</strong></div>' +
      '<div class="kv"><span>最近一次导出</span><strong>' + escapeHtml(status.lastBackup || '尚无备份') + '</strong></div>' +
      '<div class="muted" style="margin-top:10px">网页版数据保存在当前浏览器里，不上传云端。换设备、换浏览器或清理浏览器数据前，请先导出备份文件。</div>' +
      '<div class="muted" style="margin-top:6px">自动每日备份只在电脑桌面版提供；网页版请用下方「导出备份文件」手动保存。</div></section>' +
    '<section class="card"><h3>备份与恢复</h3><div class="form-row">' +
      '<button class="btn primary" id="set-backup">导出备份文件</button>' +
      '<label class="btn" for="set-file">选择备份文件恢复</label><input type="file" id="set-file" accept=".json" style="display:none">' +
      '<button class="btn danger" id="set-reset">清空并重置数据</button></div>' +
      '<div id="set-result" class="muted" style="margin-top:10px"></div></section>' +
    '<section class="card"><h3>目标设置</h3><div class="form-row">' +
      '<label>四级目标分</label><input type="number" id="set-cet-score" value="' + (state.settings.cet4.targetScore || 425) + '" style="width:90px">' +
      '<label>考试日期</label><input type="date" id="set-cet-date" value="' + escapeHtml(state.settings.cet4.examDate || '') + '">' +
      '<button class="btn" id="set-cet-save">保存四级目标</button></div>' +
      '<div class="form-row" style="margin-top:10px"><label>宠物名字</label><input type="text" id="set-pet-name" value="' + escapeHtml(state.pet.name) + '" style="width:120px">' +
      '<button class="btn" id="set-pet-save">保存</button></div></section></div>';
}

export function bind(root) {
  const result = root.querySelector('#set-result');
  const reloadSettings = () => document.dispatchEvent(new Event('app:rerender'));
  root.querySelector('#set-backup').onclick = async () => {
    try {
      const file = await api.backup('manual');
      result.textContent = '已导出备份文件：' + file;
      reloadSettings();
    } catch (e) { result.textContent = '备份失败：' + e.message; }
  };
  root.querySelector('#set-file').onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    const content = await file.text();
    const ok = await confirmDialog('恢复会覆盖当前全部数据，确定继续吗？');
    if (!ok) { e.target.value = ''; return; }
    try {
      await api.restore(content);
      await store.refreshFromServer();
      result.textContent = '恢复成功，数据已更新。';
      reloadSettings();
    } catch (err) { result.textContent = '恢复失败：' + err.message; }
    e.target.value = '';
  };
  root.querySelector('#set-reset').onclick = async () => {
    const ok = await confirmDialog('清空并重置会删除当前全部数据，确定继续吗？');
    if (!ok) return;
    try {
      await api.reset();
      await store.refreshFromServer();
      result.textContent = '已重置为初始数据。';
      reloadSettings();
    } catch (e) { result.textContent = '重置失败：' + e.message; }
  };
  root.querySelector('#set-cet-save').onclick = () =>
    store.update(d => A.setCet4Target(d, root.querySelector('#set-cet-score').value, root.querySelector('#set-cet-date').value)).catch(e => alert(e.message));
  root.querySelector('#set-pet-save').onclick = () =>
    store.update(d => A.renamePet(d, root.querySelector('#set-pet-name').value)).catch(e => alert(e.message));
}
