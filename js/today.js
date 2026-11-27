import * as store from './store.js';
import { escapeHtml, today } from './utils.js';
import { todayProgress } from './rules.js';
import * as A from './actions.js';

const REPEAT_LABEL = { none: '单次', daily: '每天', weekly: '每周' };

function weekdayOf(dateStr) {
  return new Date(dateStr + 'T00:00:00').getDay();
}
function weekdayLabel(dateStr) {
  return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][weekdayOf(dateStr)];
}

let viewDate = today();

export function render(state) {
  const date = viewDate;
  const plans = (state.todayPlans || []).filter(p => p.date === date).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const prog = todayProgress(state, date);
  const list = plans.length ? plans.map(p => {
    const isTemplate = p.repeat && p.repeat !== 'none';
    const repeatTag = isTemplate ? '<span class="tag repeat" title="循环计划">🔁 ' + (REPEAT_LABEL[p.repeat] || p.repeat) + '</span>' : '';
    const estimateTag = (Number(p.estimate) || 0) > 0 ? '<span class="muted">⏱ ' + p.estimate + ' 分钟</span>' : '';
    return '<li class="list-item"><input type="checkbox" class="checkbox" data-toggle="' + p.id + '" ' + (p.done ? 'checked' : '') + '>' +
      '<span class="grow ' + (p.done ? 'done-text' : '') + '"><strong>' + escapeHtml(p.time || '全天') + '</strong> ' + escapeHtml(p.title) + '</span>' +
      estimateTag + repeatTag +
      '<span class="tag ' + p.priority + '">' + ({ high: '高', normal: '普通', low: '低' })[p.priority] + '</span>' +
      '<button class="btn small" data-edit="' + p.id + '">编辑</button>' +
      '<button class="btn small danger" data-del="' + p.id + '">删除</button></li>';
  }).join('') : '<div class="empty">这一天还没有计划。</div>';
  return '<div class="stack">' +
    '<section class="card"><div class="spread"><div class="form-row"><label>查看日期</label><input type="date" id="plan-date" value="' + date + '">' +
    '<button class="btn" id="plan-today">回到今天</button><span class="muted">' + weekdayLabel(date) + '</span></div>' +
    '<span class="muted">' + prog.done + ' / ' + prog.total + ' 已完成</span></div>' +
    '<div class="overview-progress"><div class="bar"><span style="width:' + prog.percent + '%"></span></div>' +
    '<div class="spread"><span class="muted">总览进度 ' + prog.percent + '%</span>' +
    '<span class="muted">预计 ' + prog.estimateDone + ' / ' + prog.estimateTotal + ' 分钟' + (prog.recurring ? ' · ' + prog.recurring + ' 项循环' : '') + '</span></div></div></section>' +
    '<section class="card"><h3>新增计划</h3><div class="form-row">' +
    '<input type="time" id="np-time"><input type="text" id="np-title" placeholder="事项内容" style="flex:1">' +
    '<input type="number" id="np-estimate" placeholder="预计分钟" min="0" style="width:100px">' +
    '<select id="np-repeat"><option value="none">单次</option><option value="daily">每天循环</option><option value="weekly">每周循环</option></select>' +
    '<select id="np-priority"><option value="normal">普通</option><option value="high">高</option><option value="low">低</option></select>' +
    '<button class="btn primary" id="np-add">添加计划</button></div>' +
    '<div class="muted" style="margin-top:8px">循环计划会在对应日期自动生成当日实例，每周循环按添加当天是' + weekdayLabel(date) + '生成。</div></section>' +
    '<section class="card"><h3>计划列表</h3><ul class="list">' + list + '</ul></section></div>';
}

export function bind(root) {
  const dateInput = root.querySelector('#plan-date');
  const rerender = () => document.dispatchEvent(new Event('app:rerender'));
  const setDate = d => {
    viewDate = d;
    store.update(draft => { A.materializeRecurring(draft, d); }).then(rerender).catch(e => alert(e.message));
  };
  dateInput.onchange = () => setDate(dateInput.value || today());
  root.querySelector('#plan-today').onclick = () => setDate(today());
  const title = root.querySelector('#np-title');
  const time = root.querySelector('#np-time');
  const priority = root.querySelector('#np-priority');
  const repeat = root.querySelector('#np-repeat');
  const estimate = root.querySelector('#np-estimate');
  const add = () => {
    if (!title.value.trim()) return;
    store.update(d => A.addPlan(d, {
      date: viewDate, time: time.value, title: title.value,
      priority: priority.value, repeat: repeat.value, estimate: estimate.value,
    })).catch(e => alert(e.message));
  };
  root.querySelector('#np-add').onclick = add;
  title.onkeydown = e => { if (e.key === 'Enter') add(); };
  root.querySelectorAll('[data-toggle]').forEach(el => el.onchange = () =>
    store.update(d => A.togglePlan(d, el.dataset.toggle)).catch(e => alert(e.message)));
  root.querySelectorAll('[data-del]').forEach(el => el.onclick = () =>
    store.update(d => {
      const target = d.todayPlans.find(p => p.id === el.dataset.del);
      A.removePlan(d, el.dataset.del);
      if (target && target.repeat && target.repeat !== 'none') {
        d.todayPlans = d.todayPlans.filter(p => p.sourceId !== target.id);
      }
    }).catch(e => alert(e.message)));
  root.querySelectorAll('[data-edit]').forEach(el => el.onclick = () => {
    const plan = store.getState().todayPlans.find(p => p.id === el.dataset.edit);
    if (!plan) return;
    const t = prompt('修改事项内容', plan.title);
    if (t == null || !t.trim()) return;
    const tm = prompt('修改时间（如 08:30，可留空）', plan.time || '');
    const est = prompt('预计完成时间（分钟，0 表示不设定）', String(plan.estimate || 0));
    const patch = { title: t.trim(), time: (tm || '').trim() };
    if (est != null) patch.estimate = Math.max(0, Number(est) || 0);
    if (plan.repeat && plan.repeat !== 'none') {
      const rp = prompt('循环方式：none 单次 / daily 每天 / weekly 每周', plan.repeat);
      if (rp != null && ['none', 'daily', 'weekly'].includes(rp.trim())) {
        patch.repeat = rp.trim();
        if (rp.trim() === 'none') {
          store.update(d => {
            d.todayPlans = d.todayPlans.filter(p => p.sourceId !== plan.id);
            A.updatePlan(d, plan.id, patch);
          }).catch(e => alert(e.message));
          return;
        }
      }
    }
    store.update(d => A.updatePlan(d, plan.id, patch)).catch(e => alert(e.message));
  });
}
