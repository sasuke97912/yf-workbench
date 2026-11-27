import * as store from './store.js';
import { escapeHtml, today } from './utils.js';
import { pythonNumbers, pythonMonthlyStats } from './rules.js';
import * as A from './actions.js';
import * as g from './glassUI.js';

const STATUS = ['未学', '学习中', '已掌握'];

// Soft Glass 学习计划进度：章节状态分布到一张 MiniChart，仅 Glass 主题显示。
function chapterChart(state) {
  const chapters = (state.python || {}).chapters || [];
  const total = chapters.length;
  const count = s => chapters.filter(c => (c.status || '未学') === s).length;
  const bars = STATUS.map((label, i) => ({
    value: total ? Math.round(count(label) / total * 100) : 0,
    cap: label,
    tone: i === 0 ? 'warn' : i === 1 ? 'alt' : 'mint',
  }));
  let best = 0;
  bars.forEach((b, i) => { if (b.value > bars[best].value) best = i; });
  bars[best].mark = true;
  return '<section class="glass-learning-chart">' +
    '<div class="glass-learning-chart__head">' +
      '<span class="glass-learning-chart__title">学习计划进度 · 章节</span>' +
      '<span class="glass-learning-chart__hint">' + (total ? total + ' 章' : '尚未添加章节') + '</span>' +
    '</div>' +
    g.miniChart({ bars }) +
    '</section>';
}

function chapterHtml(c) {
  const knowledge = (c.knowledge || []).map(k =>
    '<div class="row" style="padding:4px 0"><span class="grow">' + escapeHtml(k.name) + '</span>' +
    '<select data-know="' + c.id + '|' + k.id + '">' + STATUS.map(s => '<option ' + (k.status === s ? 'selected' : '') + '>' + s + '</option>').join('') + '</select></div>').join('') || '<div class="muted">暂无知识点</div>';
  const exercises = (c.exercises || []).map(e =>
    '<div class="row" style="padding:4px 0"><input type="checkbox" data-ex="' + c.id + '|' + e.id + '" ' + (e.done ? 'checked' : '') + '><span class="grow ' + (e.done ? 'done-text' : '') + '">' + escapeHtml(e.name) + '</span></div>').join('') || '<div class="muted">暂无练习</div>';
  return '<section class="card"><div class="spread"><h3>' + escapeHtml(c.name) + '</h3><div class="row">' +
    '<select data-chstatus="' + c.id + '">' + STATUS.map(s => '<option ' + (c.status === s ? 'selected' : '') + '>' + s + '</option>').join('') + '</select>' +
    '<button class="btn small danger" data-delch="' + c.id + '">删除章节</button></div></div>' +
    '<div class="grid-2" style="margin-top:10px"><div><div class="muted">知识点</div>' + knowledge +
    '<div class="form-row"><input type="text" data-knowinput="' + c.id + '" placeholder="新增知识点" style="flex:1"><button class="btn small" data-knowadd="' + c.id + '">添加</button></div></div>' +
    '<div><div class="muted">练习题</div>' + exercises +
    '<div class="form-row"><input type="text" data-exinput="' + c.id + '" placeholder="新增练习" style="flex:1"><button class="btn small" data-exadd="' + c.id + '">添加</button></div></div></div></section>';
}

export function render(state) {
  const n = pythonNumbers(state, today());
  const chapters = (state.python.chapters || []).map(chapterHtml).join('') || '<div class="empty">还没有章节，先添加一个。</div>';
  const notes = (state.python.notes || []).map(note =>
    '<li class="list-item"><div class="grow"><strong>' + escapeHtml(note.title) + '</strong><div class="muted">' + escapeHtml(note.content).replace(/\n/g, '<br>') + '</div><div class="muted">' + note.date + '</div></div>' +
    '<button class="btn small danger" data-delnote="' + note.id + '">删除</button></li>').join('') || '<div class="empty">还没有代码笔记。</div>';
  const projects = (state.python.projects || []).map(p =>
    '<div class="list-item"><span class="grow">' + escapeHtml(p.name) + '</span><input type="range" min="0" max="100" value="' + p.progress + '" data-proj="' + p.id + '" style="width:140px"><strong>' + p.progress + '%</strong></div>').join('') || '<div class="empty">还没有项目。</div>';
  const studyLogs = (state.python.studyLogs || []).slice().reverse().slice(0, 15).map(l =>
    '<li class="list-item"><span class="grow">' + l.date + '</span><strong>' + l.minutes + ' 分钟</strong></li>').join('') || '<div class="empty">还没有学习打卡记录。</div>';
  const ps = pythonMonthlyStats(state, today());
  const monthCard = '<section class="card"><h3>月度总结（' + ps.month + '）</h3>' +
    '<div class="grid-3">' +
    '<div><div class="metric-label">本月学习</div><div class="metric">' + ps.monthMinutes + ' 分钟</div><div class="muted">' + ps.monthDays + ' 天</div></div>' +
    '<div><div class="metric-label">本月笔记</div><div class="metric">' + ps.monthNotes + ' 篇</div></div>' +
    '<div><div class="metric-label">连续学习</div><div class="metric">' + ps.streak + ' 天</div></div>' +
    '</div><div class="divider"></div><h3>学习数据统计（累计）</h3>' +
    '<div class="kv"><span>累计时长</span><strong>' + ps.totalMinutes + ' 分钟 / ' + ps.studyDays + ' 天</strong></div>' +
    '<div class="kv"><span>章节进度</span><strong>已掌握 ' + ps.masteredChapters + ' / ' + ps.chapterCount + ' 章</strong></div>' +
    '<div class="kv"><span>知识点</span><strong>掌握 ' + ps.knowledgeMastered + ' / ' + ps.knowledgeTotal + '</strong></div>' +
    '<div class="kv"><span>练习题</span><strong>完成 ' + ps.exerciseDone + ' / ' + ps.exerciseTotal + '</strong></div>' +
    '<div class="kv"><span>笔记 / 项目</span><strong>' + ps.notesCount + ' 篇 / ' + ps.projectCount + ' 个</strong></div></section>';
  return '<div class="stack">' +
    '<div class="grid-3">' +
      '<section class="card"><div class="metric-label">当前章节</div><div class="metric">' + escapeHtml(n.current) + '</div></section>' +
      '<section class="card"><div class="metric-label">连续学习</div><div class="metric">' + n.streak + ' 天</div><div class="muted">已掌握 ' + n.mastered + ' / ' + n.chapterCount + ' 章</div></section>' +
      '<section class="card"><div class="metric-label">章节完成度</div><div class="metric">' + n.completion + '%</div></section>' +
    '</div>' +
    chapterChart(state) +
    monthCard +
    '<section class="card"><h3>新增内容</h3><div class="form-row">' +
      '<input type="text" id="py-chapter" placeholder="新章节名称" style="flex:1"><button class="btn primary" id="py-addchapter">添加章节</button>' +
      '<input type="text" id="py-project" placeholder="新项目名称" style="flex:1"><button class="btn" id="py-addproject">添加项目</button>' +
      '<input type="number" id="py-minutes" placeholder="学习分钟" style="width:100px"><button class="btn" id="py-checkin">打卡</button>' +
    '</div><div class="form-row" style="margin-top:10px"><input type="text" id="py-goal" placeholder="课程目标" value="' + escapeHtml(state.settings.python.courseGoal || '') + '" style="flex:1"><button class="btn" id="py-savegoal">保存目标</button></div></section>' +
    chapters +
    '<section class="card"><h3>学习时长记录</h3><ul class="list">' + studyLogs + '</ul></section>' +
    '<section class="card"><h3>项目进度</h3>' + projects + '</section>' +
    '<section class="card"><h3>代码笔记</h3><div class="form-row"><input type="text" id="py-note-title" placeholder="标题" style="flex:1"></div>' +
      '<textarea id="py-note-content" placeholder="记录代码、坑点和思路" style="margin-top:8px"></textarea>' +
      '<button class="btn primary" id="py-addnote" style="margin-top:8px">保存笔记</button><ul class="list">' + notes + '</ul></section></div>';
}

export function bind(root) {
  root.querySelector('#py-addchapter').onclick = () => {
    const el = root.querySelector('#py-chapter');
    if (!el.value.trim()) return;
    store.update(d => A.addChapter(d, el.value)).catch(e => alert(e.message));
  };
  root.querySelector('#py-addproject').onclick = () => {
    const el = root.querySelector('#py-project');
    if (!el.value.trim()) return;
    store.update(d => A.addProject(d, el.value)).catch(e => alert(e.message));
  };
  root.querySelector('#py-checkin').onclick = () => {
    const el = root.querySelector('#py-minutes');
    if (!el.value) return;
    store.update(d => A.addStudyLog(d, el.value)).catch(e => alert(e.message));
  };
  root.querySelector('#py-savegoal').onclick = () =>
    store.update(d => A.setCourseGoal(d, root.querySelector('#py-goal').value)).catch(e => alert(e.message));
  root.querySelector('#py-addnote').onclick = () => {
    const title = root.querySelector('#py-note-title').value;
    const content = root.querySelector('#py-note-content').value;
    if (!title && !content) return;
    store.update(d => A.addPythonNote(d, title, content)).catch(e => alert(e.message));
  };
  root.querySelectorAll('[data-delch]').forEach(el => el.onclick = () =>
    store.update(d => A.removeChapter(d, el.dataset.delch)).catch(e => alert(e.message)));
  root.querySelectorAll('[data-chstatus]').forEach(el => el.onchange = () =>
    store.update(d => A.setChapterStatus(d, el.dataset.chstatus, el.value)).catch(e => alert(e.message)));
  root.querySelectorAll('[data-knowadd]').forEach(el => el.onclick = () => {
    const id = el.dataset.knowadd;
    const input = root.querySelector('[data-knowinput="' + id + '"]');
    if (!input.value.trim()) return;
    store.update(d => A.addKnowledge(d, id, input.value)).catch(e => alert(e.message));
  });
  root.querySelectorAll('[data-know]').forEach(el => el.onchange = () => {
    const [cid, kid] = el.dataset.know.split('|');
    store.update(d => A.setKnowledgeStatus(d, cid, kid, el.value)).catch(e => alert(e.message));
  });
  root.querySelectorAll('[data-exadd]').forEach(el => el.onclick = () => {
    const id = el.dataset.exadd;
    const input = root.querySelector('[data-exinput="' + id + '"]');
    if (!input.value.trim()) return;
    store.update(d => A.addExercise(d, id, input.value)).catch(e => alert(e.message));
  });
  root.querySelectorAll('[data-ex]').forEach(el => el.onchange = () => {
    const [cid, eid] = el.dataset.ex.split('|');
    store.update(d => A.toggleExercise(d, cid, eid)).catch(e => alert(e.message));
  });
  root.querySelectorAll('[data-proj]').forEach(el => el.onchange = () =>
    store.update(d => A.setProjectProgress(d, el.dataset.proj, el.value)).catch(e => alert(e.message)));
  root.querySelectorAll('[data-delnote]').forEach(el => el.onclick = () =>
    store.update(d => A.removePythonNote(d, el.dataset.delnote)).catch(e => alert(e.message)));
}
