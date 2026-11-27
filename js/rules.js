import { consecutiveDays, daysBetween } from './utils.js';

export const REWARD = { plan: 5, word: 3, python: 5, savings: 2 };
export const PET_FLOOR = 10;
export const PET_CEIL = 100;
export const EXP_PER_LEVEL = 100;
export const DECAY = { hunger: 10, mood: 5, energy: 8 };
export const RESTORE = { feed: 20, play: 15, rest: 20 };

export function grantExp(pet, amount, text, stamp) {
  pet.exp = (pet.exp || 0) + amount;
  pet.level = Math.floor(pet.exp / EXP_PER_LEVEL) + 1;
  pet.log = pet.log || [];
  pet.log.unshift({ date: stamp, text: text + ' +' + amount + '经验' });
  if (pet.log.length > 50) pet.log.length = 50;
  return pet;
}

export function decayPet(pet, referenceDate) {
  const last = (pet.lastInteraction || '').slice(0, 10);
  if (!last) { pet.lastInteraction = referenceDate; return pet; }
  const diff = daysBetween(referenceDate, last);
  if (diff == null || diff <= 0) return pet;
  pet.hunger = Math.max(PET_FLOOR, (pet.hunger || 0) - DECAY.hunger * diff);
  pet.mood = Math.max(PET_FLOOR, (pet.mood || 0) - DECAY.mood * diff);
  pet.energy = Math.max(PET_FLOOR, (pet.energy || 0) - DECAY.energy * diff);
  pet.lastInteraction = referenceDate;
  return pet;
}

export function interact(pet, action, stamp) {
  const map = { feed: 'hunger', play: 'mood', rest: 'energy' };
  const key = map[action];
  if (!key) throw new Error('未知互动');
  if (action === 'feed') {
    if ((pet.food || 0) <= 0) throw new Error('食物不足');
    pet.food -= 1;
  }
  pet[key] = Math.min(PET_CEIL, (pet[key] || 0) + RESTORE[action]);
  pet.lastInteraction = stamp.slice(0, 10);
  pet.log = pet.log || [];
  pet.log.unshift({ date: stamp, text: ({ feed: '喂食', play: '玩耍', rest: '休息' })[action] });
  if (pet.log.length > 50) pet.log.length = 50;
  return pet;
}

function weekdayOf(dateStr) {
  return new Date(dateStr + 'T00:00:00').getDay();
}

// 循环计划是否需要在指定日期出现。dateStr 不能早于计划创建日，避免回溯生成历史实例。
export function planRecursOn(plan, dateStr) {
  const repeat = plan.repeat || 'none';
  if (repeat === 'none' || !plan.date || !dateStr || dateStr < plan.date) return false;
  if (repeat === 'daily') return true;
  const wd = weekdayOf(dateStr);
  if (repeat === 'weekly') return weekdayOf(plan.date) === wd;
  if (repeat === 'weekdays') return wd >= 1 && wd <= 5;
  return false;
}

// 今日计划总览：完成数/进度百分比 + 预计时长统计（分钟）。
export function todayProgress(state, dateStr) {
  const plans = (state.todayPlans || []).filter(p => p.date === dateStr);
  const total = plans.length;
  const done = plans.filter(p => p.done).length;
  const estimateTotal = plans.reduce((s, p) => s + (Number(p.estimate) || 0), 0);
  const estimateDone = plans.filter(p => p.done).reduce((s, p) => s + (Number(p.estimate) || 0), 0);
  return {
    total,
    done,
    percent: total ? Math.round(done / total * 100) : 0,
    estimateTotal,
    estimateDone,
    recurring: plans.filter(p => (p.repeat || 'none') !== 'none').length
  };
}

export function cet4Completion(state, refDate) {
  const target = (state.settings.cet4.targetScore || 425);
  const dailyWordGoal = 30;
  const checkins = state.cet4.wordCheckins || [];
  const activeDays = checkins.length || 1;
  const avgWords = checkins.reduce((s, x) => s + (x.count || 0), 0) / activeDays;
  const wordRate = Math.min(1, avgWords / dailyWordGoal);
  const skills = state.cet4.skills || {};
  const skillRate = ['listening', 'reading', 'writing', 'translation'].reduce((s, k) => s + (Number(skills[k]) || 0), 0) / 400;
  const mocks = state.cet4.mockScores || [];
  const mockRate = mocks.length ? Math.min(1, (mocks[mocks.length - 1].score || 0) / target) : 0;
  return Math.round((wordRate * 0.4 + Math.min(1, skillRate) * 0.4 + mockRate * 0.2) * 100);
}

// 四级备考总计划进度：按里程碑完成比例计算。
export function cet4PlanProgress(state) {
  const milestones = ((state.cet4 || {}).plan || {}).milestones || [];
  const total = milestones.length;
  const done = milestones.filter(m => m.done).length;
  return { total, done, percent: total ? Math.round(done / total * 100) : 0 };
}

export function savingsNumbers(state, refDate) {
  const s = state.settings.savings || {};
  const budget = Number(s.monthlyBudget) || 0;
  const goal = Number(s.savingsGoal) || 0;
  const saved = Number(s.currentSaved) || 0;
  const month = (refDate || new Date().toISOString().slice(0, 10)).slice(0, 7);
  let spent = 0;
  for (const r of state.savings.records || []) {
    if ((r.date || '').slice(0, 7) === month && r.type === 'expense') spent += Number(r.amount) || 0;
  }
  const byCategory = {};
  for (const r of state.savings.records || []) {
    if ((r.date || '').slice(0, 7) === month && r.type === 'expense') {
      const c = r.category || '未分类';
      byCategory[c] = (byCategory[c] || 0) + (Number(r.amount) || 0);
    }
  }
  const dates = [...new Set((state.savings.records || []).map(r => r.date).filter(Boolean))];
  return {
    budget, goal, saved, spent,
    remaining: budget - spent,
    gap: Math.max(0, goal - saved),
    byCategory,
    streak: consecutiveDays(dates, refDate)
  };
}

// 按月/按年汇总收支：收入、支出、结余、支出分类排行、笔数。
export function savingsSummary(state, refDate, period) {
  const prefix = period === 'year' ? (refDate || todayStr()).slice(0, 4) : (refDate || todayStr()).slice(0, 7);
  let income = 0, expense = 0, count = 0;
  const byCategory = {};
  for (const r of state.savings.records || []) {
    if ((r.date || '').slice(0, prefix.length) !== prefix) continue;
    count++;
    const amount = Number(r.amount) || 0;
    if (r.type === 'income') income += amount;
    else {
      expense += amount;
      const c = r.category || '未分类';
      byCategory[c] = (byCategory[c] || 0) + amount;
    }
  }
  const topCategories = Object.entries(byCategory).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return { label: prefix, income, expense, balance: income - expense, count, topCategories };
}

function todayStr() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

export function pythonNumbers(state, refDate) {
  const logs = state.python.studyLogs || [];
  const dates = [...new Set(logs.map(l => l.date).filter(Boolean))];
  const chapters = state.python.chapters || [];
  let current = '未开始';
  const ordered = chapters.filter(c => c.name);
  if (ordered.length) {
    const next = ordered.find(c => c.status !== '已掌握');
    current = next ? next.name : ordered[ordered.length - 1].name;
  }
  const mastered = ordered.filter(c => c.status === '已掌握').length;
  return {
    current,
    streak: consecutiveDays(dates, refDate),
    chapterCount: ordered.length,
    mastered,
    completion: ordered.length ? Math.round(mastered / ordered.length * 100) : 0
  };
}

// 四级英语：月度小结 + 累计学习数据统计。全部按记录日期筛选，不改动原数据。
export function cet4MonthlyStats(state, refDate) {
  const ref = refDate || todayStr();
  const month = ref.slice(0, 7);
  const words = state.cet4.wordCheckins || [];
  const mocks = state.cet4.mockScores || [];
  const papers = state.cet4.pastPapers || [];
  const inMonth = x => (x.date || '').slice(0, 7) === month;
  const monthWords = words.filter(inMonth);
  const monthMocks = mocks.filter(inMonth);
  const monthPapers = papers.filter(inMonth);
  const monthMockScores = monthMocks.map(m => Number(m.score) || 0);
  const allMockScores = mocks.map(m => Number(m.score) || 0);
  const skills = state.cet4.skills || {};
  const skillVals = ['listening', 'reading', 'writing', 'translation'].map(k => Number(skills[k]) || 0);
  const avg = arr => arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0;
  return {
    month,
    monthWords: monthWords.reduce((s, w) => s + (Number(w.count) || 0), 0),
    monthCheckinDays: new Set(monthWords.map(w => w.date).filter(Boolean)).size,
    monthMocks: monthMocks.length,
    monthMockAvg: avg(monthMockScores),
    monthPapers: monthPapers.length,
    // 累计统计
    totalWords: words.reduce((s, w) => s + (Number(w.count) || 0), 0),
    checkinDays: new Set(words.map(w => w.date).filter(Boolean)).size,
    streak: consecutiveDays(words.map(w => w.date).filter(Boolean), ref),
    mockCount: mocks.length,
    mockBest: allMockScores.length ? Math.max(...allMockScores) : 0,
    mockLatest: allMockScores.length ? allMockScores[allMockScores.length - 1] : 0,
    paperCount: papers.length,
    skillAvg: avg(skillVals),
    completion: cet4Completion(state, ref)
  };
}

// Python 学习：月度小结 + 累计学习数据统计。
export function pythonMonthlyStats(state, refDate) {
  const ref = refDate || todayStr();
  const month = ref.slice(0, 7);
  const logs = state.python.studyLogs || [];
  const notes = state.python.notes || [];
  const chapters = state.python.chapters || [];
  const projects = state.python.projects || [];
  const monthLogs = logs.filter(l => (l.date || '').slice(0, 7) === month);
  const monthNotes = notes.filter(n => (n.date || '').slice(0, 7) === month);
  const knowledge = chapters.flatMap(c => c.knowledge || []);
  const exercises = chapters.flatMap(c => c.exercises || []);
  return {
    month,
    monthMinutes: monthLogs.reduce((s, l) => s + (Number(l.minutes) || 0), 0),
    monthDays: new Set(monthLogs.map(l => l.date).filter(Boolean)).size,
    monthNotes: monthNotes.length,
    // 累计统计
    totalMinutes: logs.reduce((s, l) => s + (Number(l.minutes) || 0), 0),
    studyDays: new Set(logs.map(l => l.date).filter(Boolean)).size,
    streak: consecutiveDays(logs.map(l => l.date).filter(Boolean), ref),
    notesCount: notes.length,
    projectCount: projects.length,
    chapterCount: chapters.length,
    masteredChapters: chapters.filter(c => c.status === '已掌握').length,
    knowledgeTotal: knowledge.length,
    knowledgeMastered: knowledge.filter(k => k.status === '已掌握').length,
    exerciseTotal: exercises.length,
    exerciseDone: exercises.filter(e => e.done).length
  };
}

export function inventoryNumbers(state) {
  const inv = (state.diet && state.diet.inventory) || [];
  return {
    kinds: inv.length,
    total: inv.reduce((s, x) => s + (Number(x.quantity) || 0), 0),
    low: inv.filter(x => (Number(x.quantity) || 0) <= 1).map(x => x.name),
  };
}

export function dietNumbers(state, refDate) {
  const day = (state.diet.days || {})[refDate] || {};
  // 每日饮食计划只包含三餐；下午茶/宵夜作为加餐单独记录，不计入计划完成度。
  const meals = ['breakfast', 'lunch', 'dinner'];
  const done = meals.filter(k => day[k] && day[k].done).length;
  const planned = meals.filter(k => day[k] && day[k].content).length;
  const budget = meals.reduce((s, k) => s + ((day[k] && Number(day[k].budget)) || 0), 0);
  return { done, planned, budget };
}

// 每日热量：三餐 + 加餐（下午茶/宵夜）的 calories 求和，并判断是否在正常范围。
// 正常范围参考成年人每日 1500-2500 大卡，可在设置中调整。
export const CALORIE_RANGE = { min: 1500, max: 2500 };

export function dietCalories(state, refDate) {
  const settings = (state.settings && state.settings.diet) || {};
  const min = Number(settings.calorieMin) || CALORIE_RANGE.min;
  const max = Number(settings.calorieMax) || CALORIE_RANGE.max;
  const day = ((state.diet && state.diet.days) || {})[refDate] || {};
  const extras = ((state.diet && state.diet.extras) || {})[refDate] || {};
  const mealKeys = ['breakfast', 'lunch', 'dinner'];
  const extraKeys = ['teatime', 'supper'];
  const value = k => Math.max(0, Number((day[k] || {}).calories) || 0);
  const extraValue = k => Math.max(0, Number((extras[k] || {}).calories) || 0);
  const meals = mealKeys.reduce((s, k) => s + value(k), 0);
  const snacks = extraKeys.reduce((s, k) => s + extraValue(k), 0);
  const total = meals + snacks;
  const recorded = mealKeys.some(k => day[k] && day[k].calories) || extraKeys.some(k => extras[k] && extras[k].calories);
  let status = '未记录';
  if (recorded) {
    if (total < min) status = '偏低';
    else if (total > max) status = '偏高';
    else status = '正常';
  }
  return { meals, snacks, total, min, max, status, recorded };
}

export function todoNumbers(state, refDate) {
  const todos = state.todos || [];
  const open = todos.filter(t => !t.done);
  const dueToday = open.filter(t => t.dueDate === refDate).length;
  return { open: open.length, dueToday, total: todos.length };
}

// 首页待办摘要：未完成且「高优先级 或 今日到期」的任务，显示具体内容。
export function homeTodos(state, refDate) {
  const list = (state.todos || []).filter(t =>
    !t.done && (t.priority === 'high' || t.dueDate === refDate));
  // 高优先级优先，其次按截止日期排序
  list.sort((a, b) => {
    const hp = (b.priority === 'high' ? 1 : 0) - (a.priority === 'high' ? 1 : 0);
    if (hp) return hp;
    return (a.dueDate || '9999').localeCompare(b.dueDate || '9999');
  });
  return list.map(t => ({
    id: t.id,
    text: t.text,
    priority: t.priority || 'normal',
    dueDate: t.dueDate || '',
    tags: t.tags || [],
    reason: t.priority === 'high' && t.dueDate === refDate ? '高优先级 · 今日到期'
      : (t.priority === 'high' ? '高优先级' : '今日到期')
  }));
}

export function summaries(state, refDate) {
  const d = refDate || new Date().toISOString().slice(0, 10);
  const pet = state.pet || {};
  const savings = savingsNumbers(state, d);
  return {
    cet4: {
      completion: cet4Completion(state, d),
      daysLeft: daysBetween((state.settings.cet4 || {}).examDate, d)
    },
    savings: {
      saved: savings.saved,
      goal: savings.goal,
      remaining: savings.remaining
    },
    python: pythonNumbers(state, d),
    pet: {
      level: pet.level || 1,
      mood: pet.mood || 0,
      energy: pet.energy || 0,
      moodText: (pet.mood || 0) >= 70 ? '心情不错' : (pet.mood || 0) >= 40 ? '一般' : '有点低落'
    },
    diet: dietNumbers(state, d),
    todos: todoNumbers(state, d),
    today: {
      total: (state.todayPlans || []).filter(p => p.date === d).length,
      done: (state.todayPlans || []).filter(p => p.date === d && p.done).length
    }
  };
}
