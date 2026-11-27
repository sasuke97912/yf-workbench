import * as store from './store.js';
import { escapeHtml, today, daysBetween } from './utils.js';
import { cet4Completion, cet4PlanProgress, cet4MonthlyStats } from './rules.js';
import * as A from './actions.js';
import * as g from './glassUI.js';

const SKILLS = [['listening', '听力'], ['reading', '阅读'], ['writing', '写作'], ['translation', '翻译']];

// Soft Glass 学习计划进度：四项技能分解到一张 MiniChart，仅 Glass 主题显示。
function skillChart(state) {
  const skills = (state.cet4 || {}).skills || {};
  const bars = SKILLS.map(([key, label]) => ({
    value: Math.max(0, Math.min(100, Number(skills[key]) || 0)),
    cap: label.slice(0, 1),
  }));
  let best = 0;
  bars.forEach((b, i) => { if (b.value > bars[best].value) best = i; });
  bars[best].tone = 'alt';
  bars[best].mark = true;
  return '<section class="glass-learning-chart">' +
    '<div class="glass-learning-chart__head">' +
      '<span class="glass-learning-chart__title">学习计划进度 · 分项</span>' +
      '<span class="glass-learning-chart__hint">听 / 读 / 写 / 译</span>' +
    '</div>' +
    g.miniChart({ bars }) +
    '</section>';
}

export function render(state) {
  const s = state.settings.cet4;
  const completion = cet4Completion(state, today());
  const left = daysBetween(s.examDate, today());
  const wordTotal = (state.cet4.wordCheckins || []).reduce((sum, w) => sum + (w.count || 0), 0);
  const skillHtml = SKILLS.map(([key, label]) => {
    const val = Number(state.cet4.skills[key]) || 0;
    return '<div class="stat-line"><span class="label">' + label + '</span><div class="bar"><span style="width:' + val + '%"></span></div>' +
      '<span class="muted" data-skill-val="' + key + '">' + val + '%</span>' +
      '<button class="btn small" data-skill-minus="' + key + '" title="减少10%">−</button>' +
      '<button class="btn small" data-skill-plus="' + key + '" title="增加10%">+</button>' +
      '<input type="number" class="skill-input" data-skill-input="' + key + '" value="' + val + '" min="0" max="100" style="width:62px">' +
      '<button class="btn small primary" data-skill-set="' + key + '">设定</button></div>';
  }).join('');
  const planProgress = cet4PlanProgress(state);
  const milestones = (((state.cet4.plan || {}).milestones) || []).map(m =>
    '<li class="list-item"><input type="checkbox" class="checkbox" data-ms-toggle="' + m.id + '" ' + (m.done ? 'checked' : '') + '>' +
    '<span class="grow ' + (m.done ? 'done-text' : '') + '">' + escapeHtml(m.text) + '</span>' +
    '<button class="btn small danger" data-ms-del="' + m.id + '">删除</button></li>').join('') || '<div class="empty">还没有计划项，先添加一个目标吧。</div>';
  const words = (state.cet4.wordCheckins || []).slice().reverse().slice(0, 10).map(w =>
    '<li class="list-item"><span class="grow">' + w.date + '</span><strong>' + w.count + ' 个</strong></li>').join('') || '<div class="empty">还没有单词打卡。</div>';
  const mocks = (state.cet4.mockScores || []).slice().reverse().slice(0, 10).map(m =>
    '<li class="list-item"><span class="grow">' + m.date + '</span><strong>' + m.score + ' 分</strong></li>').join('') || '<div class="empty">还没有模考成绩。</div>';
  const papers = (state.cet4.pastPapers || []).slice().reverse().slice(0, 10).map(p =>
    '<li class="list-item"><span class="grow">' + p.date + ' ' + escapeHtml(p.setName) + '</span><strong>' + p.score + ' 分</strong></li>').join('') || '<div class="empty">还没有真题记录。</div>';
  const ms = cet4MonthlyStats(state, today());
  const monthCard = '<section class="card"><h3>月度总结（' + ms.month + '）</h3>' +
    '<div class="grid-3">' +
    '<div><div class="metric-label">本月单词</div><div class="metric">' + ms.monthWords + ' 个</div><div class="muted">' + ms.monthCheckinDays + ' 天打卡</div></div>' +
    '<div><div class="metric-label">本月模考</div><div class="metric">' + ms.monthMocks + ' 次</div><div class="muted">均分 ' + ms.monthMockAvg + ' 分</div></div>' +
    '<div><div class="metric-label">本月真题</div><div class="metric">' + ms.monthPapers + ' 套</div></div>' +
    '</div><div class="divider"></div><h3>学习数据统计（累计）</h3>' +
    '<div class="kv"><span>累计单词</span><strong>' + ms.totalWords + ' 个 / ' + ms.checkinDays + ' 天</strong></div>' +
    '<div class="kv"><span>连续打卡</span><strong>' + ms.streak + ' 天</strong></div>' +
    '<div class="kv"><span>模考记录</span><strong>' + ms.mockCount + ' 次 · 最高 ' + ms.mockBest + ' · 最近 ' + ms.mockLatest + '</strong></div>' +
    '<div class="kv"><span>真题记录</span><strong>' + ms.paperCount + ' 套</strong></div>' +
    '<div class="kv"><span>分项平均进度</span><strong>' + ms.skillAvg + '%</strong></div></section>';
  return '<div class="stack">' +
    '<section class="card"><div class="spread"><div><div class="metric-label">总体完成度</div><div class="metric">' + completion + '%</div></div>' +
    '<div class="muted">' + (s.examDate ? '距考试 ' + Math.max(0, left) + ' 天' : '未设置考试日期') + '</div></div>' +
    '<div class="bar" style="margin-top:10px"><span style="width:' + completion + '%"></span></div></section>' +
    skillChart(state) +
    monthCard +
    '<section class="card"><h3>目标设置</h3><div class="form-row">' +
    '<label>目标分</label><input type="number" id="cet-target" value="' + (s.targetScore || 425) + '" style="width:90px">' +
    '<label>考试日期</label><input type="date" id="cet-exam" value="' + escapeHtml(s.examDate || '') + '">' +
    '<button class="btn primary" id="cet-save-target">保存</button></div></section>' +
    '<section class="card"><div class="spread"><h3>备考总计划</h3><span class="muted">' + planProgress.done + ' / ' + planProgress.total + ' 项完成 · 总进度 ' + planProgress.percent + '%</span></div>' +
    '<div class="overview-progress"><div class="bar"><span style="width:' + planProgress.percent + '%"></span></div></div>' +
    '<div class="form-row"><input type="text" id="ms-input" placeholder="如：8月底背完核心词汇" style="flex:1">' +
    '<button class="btn primary" id="ms-add">添加目标</button></div>' +
    '<ul class="list" style="margin-top:10px">' + milestones + '</ul></section>' +
    '<div class="grid-2">' +
      '<section class="card"><h3>单词打卡（累计 ' + wordTotal + ' 个）</h3><div class="form-row">' +
      '<input type="number" id="word-count" placeholder="今日数量" style="width:120px"><button class="btn primary" id="word-add">打卡</button></div>' +
      '<ul class="list">' + words + '</ul></section>' +
      '<section class="card"><h3>分项进度</h3>' + skillHtml + '</section>' +
    '</div>' +
    '<div class="grid-2">' +
      '<section class="card"><h3>模考成绩趋势</h3><div class="form-row"><input type="number" id="mock-score" placeholder="分数" style="width:100px"><button class="btn primary" id="mock-add">录入</button></div><ul class="list">' + mocks + '</ul></section>' +
      '<section class="card"><h3>真题记录</h3><div class="form-row"><input type="text" id="paper-name" placeholder="如 2024年6月真题" style="flex:1"><input type="number" id="paper-score" placeholder="分数" style="width:90px"><button class="btn primary" id="paper-add">添加</button></div><ul class="list">' + papers + '</ul></section>' +
    '</div></div>';
}

export function bind(root) {
  root.querySelector('#cet-save-target').onclick = () =>
    store.update(d => A.setCet4Target(d, root.querySelector('#cet-target').value, root.querySelector('#cet-exam').value)).catch(e => alert(e.message));
  const addWord = () => {
    const el = root.querySelector('#word-count');
    if (!el.value) return;
    store.update(d => A.addWordCheckin(d, el.value)).catch(e => alert(e.message));
  };
  root.querySelector('#word-add').onclick = addWord;
  root.querySelectorAll('[data-skill-minus]').forEach(el => el.onclick = () =>
    store.update(d => A.adjustSkill(d, el.dataset.skillMinus, -10)).catch(e => alert(e.message)));
  root.querySelectorAll('[data-skill-plus]').forEach(el => el.onclick = () =>
    store.update(d => A.adjustSkill(d, el.dataset.skillPlus, 10)).catch(e => alert(e.message)));
  root.querySelectorAll('[data-skill-set]').forEach(el => el.onclick = () => {
    const key = el.dataset.skillSet;
    const input = root.querySelector('[data-skill-input="' + key + '"]');
    store.update(d => A.setSkill(d, key, input.value)).catch(e => alert(e.message));
  });
  const msInput = root.querySelector('#ms-input');
  const addMs = () => {
    if (!msInput.value.trim()) return;
    store.update(d => A.addMilestone(d, msInput.value)).catch(e => alert(e.message));
  };
  root.querySelector('#ms-add').onclick = addMs;
  msInput.onkeydown = e => { if (e.key === 'Enter') addMs(); };
  root.querySelectorAll('[data-ms-toggle]').forEach(el => el.onclick = () =>
    store.update(d => A.toggleMilestone(d, el.dataset.msToggle)).catch(e => alert(e.message)));
  root.querySelectorAll('[data-ms-del]').forEach(el => el.onclick = () =>
    store.update(d => A.removeMilestone(d, el.dataset.msDel)).catch(e => alert(e.message)));
  const addMock = () => {
    const el = root.querySelector('#mock-score');
    if (!el.value) return;
    store.update(d => A.addMock(d, el.value)).catch(e => alert(e.message));
  };
  root.querySelector('#mock-add').onclick = addMock;
  root.querySelector('#paper-add').onclick = () => {
    const name = root.querySelector('#paper-name').value;
    const score = root.querySelector('#paper-score').value;
    if (!name || !score) return;
    store.update(d => A.addPaper(d, name, score)).catch(e => alert(e.message));
  };
}
