import * as store from './store.js';
import { escapeHtml, money, today } from './utils.js';
import { savingsNumbers, savingsSummary } from './rules.js';
import * as A from './actions.js';

export function render(state) {
  const n = savingsNumbers(state, today());
  const s = state.settings.savings;
  const records = (state.savings.records || []).slice().reverse().slice(0, 20).map(r =>
    '<li class="list-item"><span class="grow">' + r.date + ' · ' + escapeHtml(r.category) + ' <span class="muted">' + escapeHtml(r.note) + '</span></span>' +
    '<strong style="color:' + (r.type === 'expense' ? 'var(--danger)' : 'var(--success)') + '">' + (r.type === 'expense' ? '-' : '+') + money(r.amount) + '</strong></li>').join('') || '<div class="empty">还没有收支记录。</div>';
  const categories = Object.keys(n.byCategory).map(c =>
    '<div class="kv"><span>' + escapeHtml(c) + '</span><strong>' + money(n.byCategory[c]) + '</strong></div>').join('') || '<div class="empty">本月还没有支出。</div>';
  const ref = today();
  const month = savingsSummary(state, ref, 'month');
  const year = savingsSummary(state, ref, 'year');
  const summaryCard = item =>
    '<section class="card"><h3>' + (item.label.length === 4 ? item.label + ' 年总结' : item.label + ' 月总结') + '</h3>' +
    '<div class="kv"><span>收入</span><strong style="color:var(--success)">' + money(item.income) + '</strong></div>' +
    '<div class="kv"><span>支出</span><strong style="color:var(--danger)">' + money(item.expense) + '</strong></div>' +
    '<div class="kv"><span>结余</span><strong>' + money(item.balance) + '</strong></div>' +
    '<div class="kv"><span>记录</span><strong>' + item.count + ' 笔</strong></div>' +
    '<div class="muted" style="margin-top:8px">支出前项：' +
      (item.topCategories.length ? item.topCategories.map(([c, v]) => escapeHtml(c) + ' ' + money(v)).join(' · ') : '暂无支出') + '</div></section>';
  return '<div class="stack">' +
    '<div class="grid-3">' +
      '<section class="card"><div class="metric-label">本月已花</div><div class="metric">' + money(n.spent) + '</div><div class="muted">预算 ' + money(n.budget) + '</div></section>' +
      '<section class="card"><div class="metric-label">还能花</div><div class="metric">' + money(n.remaining) + '</div><div class="muted">' + (n.remaining < 0 ? '已超预算' : '预算内') + '</div></section>' +
      '<section class="card"><div class="metric-label">离存款目标还差</div><div class="metric">' + money(n.gap) + '</div><div class="muted">已存 ' + money(n.saved) + ' / 目标 ' + money(n.goal) + ' · 连续记账 ' + n.streak + ' 天</div></section>' +
    '</div>' +
    '<section class="card"><h3>预算与目标设置</h3><div class="form-row">' +
      '<label>月预算</label><input type="number" id="s-budget" value="' + (s.monthlyBudget || 0) + '" style="width:100px">' +
      '<label>存款目标</label><input type="number" id="s-goal" value="' + (s.savingsGoal || 0) + '" style="width:100px">' +
      '<label>当前已存</label><input type="number" id="s-saved" value="' + (s.currentSaved || 0) + '" style="width:100px">' +
      '<button class="btn primary" id="s-save">保存设置</button></div></section>' +
    '<section class="card"><h3>记一笔</h3><div class="form-row">' +
      '<select id="r-type"><option value="expense">支出</option><option value="income">收入</option></select>' +
      '<input type="number" id="r-amount" placeholder="金额" style="width:100px">' +
      '<input type="text" id="r-category" placeholder="分类" style="width:110px">' +
      '<input type="text" id="r-note" placeholder="备注" style="flex:1">' +
      '<input type="date" id="r-date" value="' + today() + '">' +
      '<button class="btn primary" id="r-add">记录</button></div></section>' +
    '<h3>月 / 年总结</h3><div class="grid-2">' + summaryCard(month) + summaryCard(year) + '</div>' +
    '<div class="grid-2"><section class="card"><h3>最近收支</h3><ul class="list">' + records + '</ul></section>' +
    '<section class="card"><h3>本月支出分类</h3>' + categories + '</section></div></div>';
}

export function bind(root) {
  root.querySelector('#s-save').onclick = () =>
    store.update(d => A.setSavingsGoal(d, {
      monthlyBudget: root.querySelector('#s-budget').value,
      savingsGoal: root.querySelector('#s-goal').value,
      currentSaved: root.querySelector('#s-saved').value
    })).catch(e => alert(e.message));
  root.querySelector('#r-add').onclick = () => {
    const amount = root.querySelector('#r-amount').value;
    if (!amount) return;
    store.update(d => A.addRecord(d, {
      date: root.querySelector('#r-date').value,
      type: root.querySelector('#r-type').value,
      amount,
      category: root.querySelector('#r-category').value,
      note: root.querySelector('#r-note').value
    })).catch(e => alert(e.message));
  };
}
