import * as store from './store.js';
import { escapeHtml, today } from './utils.js';
import { summaries, todayProgress, homeTodos } from './rules.js';
import * as A from './actions.js';
import * as ui from './ui.js';
import * as g from './glassUI.js';

function money(n) { return '¥' + (Number(n) || 0).toLocaleString('zh-CN'); }

// Soft Glass 学习计划进度：四级与 Python 合并到一张 MiniChart，仅 Glass 主题显示。
function learningChart(s) {
  const cet4 = Number(s.cet4.completion) || 0;
  const python = Number(s.python.completion) || 0;
  const markCet4 = cet4 >= python;
  return '<section class="glass-learning-chart">' +
    '<div class="glass-learning-chart__head">' +
      '<span class="glass-learning-chart__title">学习计划进度</span>' +
      '<span class="glass-learning-chart__hint">四级 / Python</span>' +
    '</div>' +
    g.miniChart({ bars: [
      { value: cet4, cap: '四级', tone: 'alt', mark: markCet4 },
      { value: python, cap: 'Python', mark: !markCet4 },
    ] }) +
    '</section>';
}

// 模块摘要：用 Card 组件渲染，关键数字 ink-900，卡片保持白底，强调色不铺开。
function summaryCards(s) {
  const SUMMARY_CARDS = [
    { id: 'cet4', label: '四级英语', value: s.cet4.completion + '%',
      delta: s.cet4.daysLeft == null ? '未设置考试日期' : '距考试 ' + Math.max(0, s.cet4.daysLeft) + ' 天' },
    { id: 'savings', label: '省钱进度', value: money(s.savings.saved),
      delta: '已存 / 目标 ' + money(s.savings.goal) + ' · 本月可花 ' + money(s.savings.remaining) },
    { id: 'python', label: 'Python 学习', value: s.python.current,
      delta: '连续学习 ' + s.python.streak + ' 天 · ' + s.python.chapterCount + ' 章' },
    { id: 'pet', label: '电子宠物', value: 'Lv.' + s.pet.level,
      delta: s.pet.moodText + ' · 精力 ' + s.pet.energy },
    { id: 'diet', label: '饮食计划', value: s.diet.done + ' / 3', delta: '今日三餐已完成' },
    { id: 'todos', label: '待办任务', value: s.todos.open + ' 项',
      delta: '其中 ' + s.todos.dueToday + ' 项今天到期' },
  ];
  return SUMMARY_CARDS.map(c =>
    '<div class="bs-summary" data-goto="' + c.id + '" role="button" tabindex="0">' +
      ui.card({ label: c.label, value: c.value, delta: c.delta, interactive: true }) +
    '</div>').join('');
}

export function render(state, refDate) {
  const d = refDate || today();
  const s = summaries(state, d);
  const plans = (state.todayPlans || []).filter(p => p.date === d).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const prog = todayProgress(state, d);
  const notes = [...(state.quickNotes || [])].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
  const focusTodos = homeTodos(state, d);

  const planHtml = plans.length ? '<ul class="bs-list">' + plans.map(p =>
    '<li class="bs-list-item">' +
      '<input type="checkbox" class="bs-checkbox" data-plan="' + p.id + '" ' + (p.done ? 'checked' : '') + '>' +
      '<span class="bs-list-item__body"><div class="bs-list-item__title ' + (p.done ? 'bs-done' : '') + '">' +
        escapeHtml(p.time) + ' ' + escapeHtml(p.title) + '</div></span>' +
      '<span class="bs-tag bs-tag--' + p.priority + '">' + ({ high: '高', normal: '普通', low: '低' })[p.priority] + '</span>' +
    '</li>').join('') + '</ul>' : ui.emptyState({ text: '今天还没有计划', hint: '去「今日计划」添加第一项吧。' });

  const noteHtml = notes.length ? '<ul class="bs-list">' + notes.map(n =>
    '<li class="bs-list-item">' +
      '<span class="bs-list-item__body"><div class="bs-list-item__title">' + escapeHtml(n.text) + '</div></span>' +
      '<button class="bs-chip" data-pin="' + n.id + '">' + (n.pinned ? '取消置顶' : '置顶') + '</button>' +
      '<button class="bs-chip" data-delnote="' + n.id + '">删除</button>' +
    '</li>').join('') + '</ul>' : ui.emptyState({ text: '还没有便签', hint: '上面写一句，随手记下来。' });

  const todoHtml = focusTodos.length ? '<ul class="bs-list">' + focusTodos.map(t =>
    '<li class="bs-list-item">' +
      '<input type="checkbox" class="bs-checkbox" data-hometodo="' + t.id + '">' +
      '<span class="bs-list-item__body">' +
        '<div class="bs-list-item__title">' + escapeHtml(t.text) + '</div>' +
        '<div class="bs-list-item__desc">' + escapeHtml(t.reason) +
          (t.dueDate ? ' · 截止 ' + escapeHtml(t.dueDate) : '') +
          (t.tags.length ? ' · ' + escapeHtml(t.tags.join(' / ')) : '') + '</div>' +
      '</span>' +
      '<span class="bs-tag bs-tag--' + t.priority + '">' + ({ high: '高', normal: '普通', low: '低' })[t.priority] + '</span>' +
    '</li>').join('') + '</ul>' : ui.emptyState({ text: '没有高优先级或今天到期的待办任务', hint: '其他任务在「待办任务」里查看。' });

  return '<div class="bs-page">' +
    // 品牌区：手写体点缀 + 一处黄色圆点，唯一的"主视觉"引导
    '<header class="bs-hero">' +
      '<div class="bs-hero-title">首页总览<span class="bs-hero-dot" aria-hidden="true"></span></div>' +
      '<p class="bs-hero-sub">慢慢来，今天是 ' + escapeHtml(d) + '，把日子过成喜欢的样子。</p>' +
    '</header>' +

    // 主视觉：今日计划（整屏只此一处强调色进度条与主按钮）
    '<section class="bs-card bs-card--lg bs-focus">' +
      '<div class="bs-focus-head">' +
        '<div><div class="bs-card__label">今日计划</div>' +
        '<div class="bs-focus-count">' + s.today.done + ' / ' + s.today.total + ' 已完成</div></div>' +
        '<span class="bs-tag bs-tag--progress">' + prog.percent + '%</span>' +
      '</div>' +
      '<div class="bs-progress overview-progress"><span style="width:' + prog.percent + '%"></span></div>' +
      '<div class="bs-progress-meta"><span>总览进度 ' + prog.percent + '%</span><span>预计 ' + prog.estimateDone + ' / ' + prog.estimateTotal + ' 分钟</span></div>' +
      '<div class="bs-focus-list">' + planHtml + '</div>' +
      '<div class="bs-quick-add">' +
        '<input type="text" id="home-plan-title" placeholder="快速添加今日计划">' +
        '<input type="time" id="home-plan-time">' +
        ui.button({ label: '添加', attrs: 'id="home-plan-add"' }) +
      '</div>' +
    '</section>' +

    // 次级区块：便签 + 待办提醒
    '<div class="bs-grid-2">' +
      '<section class="bs-card"><div class="bs-card__label">快速备忘录</div>' +
        '<div class="bs-quick-add">' +
          '<input type="text" id="note-input" placeholder="随手记一句，回车保存">' +
          ui.button({ label: '保存', attrs: 'id="note-add"' }) +
        '</div>' +
        '<div class="bs-card-list">' + noteHtml + '</div>' +
      '</section>' +
      '<section class="bs-card">' +
        '<div class="bs-spread"><div class="bs-card__label">待办任务提醒</div>' +
        '<a href="#" data-goto="todos" class="bs-link">查看全部</a></div>' +
        '<p class="bs-card__hint">高优先级或今天到期 · 其他任务在「待办任务」查看。</p>' +
        '<div class="bs-card-list">' + todoHtml + '</div>' +
      '</section>' +
    '</div>' +

    // 模块摘要：白底卡片 + 12 圆角，关键数字 ink-900
    '<div class="bs-section-title">模块摘要</div>' +
    '<div class="bs-grid-3">' + summaryCards(s) + '</div>' +
    learningChart(s) +
    '</div>';
}

export function bind(root, navigate) {
  root.querySelectorAll('[data-plan]').forEach(el => el.onchange = () =>
    store.update(d => A.togglePlan(d, el.dataset.plan)).catch(e => alert(e.message)));
  root.querySelectorAll('[data-goto]').forEach(el => el.onclick = (e) => {
    e.preventDefault();
    navigate(el.dataset.goto);
  });
  root.querySelectorAll('[data-goto]').forEach(el => el.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate(el.dataset.goto); }
  });
  root.querySelectorAll('[data-hometodo]').forEach(el => el.onchange = () =>
    store.update(d => A.toggleTodo(d, el.dataset.hometodo)).catch(e => alert(e.message)));
  const noteInput = root.querySelector('#note-input');
  const addNote = () => {
    if (!noteInput.value.trim()) return;
    store.update(d => A.addNote(d, noteInput.value)).catch(e => alert(e.message));
  };
  root.querySelector('#note-add').onclick = addNote;
  noteInput.onkeydown = e => { if (e.key === 'Enter') addNote(); };
  root.querySelectorAll('[data-pin]').forEach(el => el.onclick = () =>
    store.update(d => A.togglePinNote(d, el.dataset.pin)).catch(e => alert(e.message)));
  root.querySelectorAll('[data-delnote]').forEach(el => el.onclick = () =>
    store.update(d => A.removeNote(d, el.dataset.delnote)).catch(e => alert(e.message)));
  const title = root.querySelector('#home-plan-title');
  const time = root.querySelector('#home-plan-time');
  const addPlan = () => {
    if (!title.value.trim()) return;
    store.update(d => A.addPlan(d, { date: today(), time: time.value, title: title.value, priority: 'normal' })).catch(e => alert(e.message));
  };
  root.querySelector('#home-plan-add').onclick = addPlan;
  title.onkeydown = e => { if (e.key === 'Enter') addPlan(); };
}
