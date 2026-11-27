import { uid, nowStamp } from './utils.js';
import { REWARD, grantExp, interact, planRecursOn } from './rules.js';
import { FOODS, DEFAULT_PANTRY, LEGACY_FOOD_MAP, DEFAULT_SPRITE_ID, nextSpriteId, initialStats, PET_SPRITES, spriteById } from './petSprite.js';

function ensureRewardMap(pet) {
  if (!pet.lastReward) pet.lastReward = {};
  return pet.lastReward;
}

function grantDaily(draft, key, label, stamp) {
  const pet = draft.pet;
  const map = ensureRewardMap(pet);
  const day = stamp.slice(0, 10);
  if (map[key] === day) return false;
  map[key] = day;
  grantExp(pet, REWARD[key] || 0, label, stamp);
  return true;
}

// ---------- 设计风格主题 ----------
// 仅接受 butter / glass 两种，写入 settings.ui.theme；其余值拒绝，避免脏数据。
export const THEME_IDS = ['butter', 'glass'];
export function setTheme(draft, theme) {
  const value = String(theme || '');
  if (!THEME_IDS.includes(value)) throw new Error('未知的设计风格');
  if (!draft.settings) draft.settings = {};
  if (!draft.settings.ui || typeof draft.settings.ui !== 'object') draft.settings.ui = {};
  draft.settings.ui.theme = value;
  return value;
}
export function getTheme(state) {
  const value = state && state.settings && state.settings.ui && state.settings.ui.theme;
  return THEME_IDS.includes(value) ? value : 'butter';
}

// ---------- 侧边栏导航 ----------
// 内置模块可改名、隐藏、恢复；新增项为自定义便签页，内容保存在导航项内。
export const DEFAULT_NAV = [
  { id: 'home', label: '首页总览', type: 'builtin' },
  { id: 'today', label: '今日计划', type: 'builtin' },
  { id: 'cet4', label: '四级英语', type: 'builtin' },
  { id: 'savings', label: '省钱进度', type: 'builtin' },
  { id: 'python', label: 'Python 学习', type: 'builtin' },
  { id: 'pet', label: '电子宠物', type: 'builtin' },
  { id: 'diet', label: '饮食计划', type: 'builtin' },
  { id: 'todos', label: '待办任务', type: 'builtin' },
  { id: 'settings', label: '数据与设置', type: 'builtin' },
];

function navUi(draft) {
  if (!draft.settings) draft.settings = {};
  if (!draft.settings.ui || typeof draft.settings.ui !== 'object') draft.settings.ui = {};
  return draft.settings.ui;
}

export function getNav(state) {
  const raw = state && state.settings && state.settings.ui && state.settings.ui.nav;
  if (!Array.isArray(raw)) return DEFAULT_NAV.map(item => ({ ...item }));
  return raw.filter(item => item && typeof item === 'object' && typeof item.id === 'string' && typeof item.label === 'string');
}

function validLabel(value) {
  const label = String(value || '').trim().slice(0, 24);
  if (!label) throw new Error('名称不能为空');
  return label;
}

export function addNotePage(draft, label) {
  const name = validLabel(label);
  const item = { id: uid('note'), label: name, type: 'note', content: '' };
  const list = getNav(draft);
  list.push(item);
  navUi(draft).nav = list;
  return item.id;
}

export function renameNavItem(draft, id, label) {
  const name = validLabel(label);
  const list = getNav(draft);
  const item = list.find(n => n.id === id);
  if (!item) throw new Error('侧栏项不存在');
  item.label = name;
  navUi(draft).nav = list;
  return item;
}

export function removeNavItem(draft, id) {
  const list = getNav(draft);
  const next = list.filter(n => n.id !== id);
  if (next.length === list.length) throw new Error('侧栏项不存在');
  navUi(draft).nav = next;
  return next;
}

export function moveNavItem(draft, id, delta) {
  const list = getNav(draft);
  const index = list.findIndex(n => n.id === id);
  const target = index + (delta < 0 ? -1 : 1);
  if (index < 0 || target < 0 || target >= list.length) return list;
  const [item] = list.splice(index, 1);
  list.splice(target, 0, item);
  navUi(draft).nav = list;
  return list;
}

export function restoreBuiltinNav(draft) {
  const list = getNav(draft);
  const existing = new Set(list.map(n => n.id));
  for (const item of DEFAULT_NAV) {
    if (!existing.has(item.id)) list.push({ ...item });
  }
  navUi(draft).nav = list;
  return list;
}

// 侧栏折叠偏好：null 表示未设置，由小屏自动决定；一旦用户点击即写入明确选择。
export function getNavCollapsed(state) {
  const value = state && state.settings && state.settings.ui && state.settings.ui.navCollapsed;
  return typeof value === 'boolean' ? value : null;
}

export function setNavCollapsed(draft, collapsed) {
  if (typeof collapsed !== 'boolean') throw new Error('折叠状态必须是布尔值');
  navUi(draft).navCollapsed = collapsed;
  return collapsed;
}

// 电子宠物显示缩放：0.5 ~ 1.5，每只宠物各自保存，互不干扰。
// 旧版本存在 settings.ui.petScale 的全局值只作为没有单独设置时的回退，不再写入。
const PET_SCALE_MIN = 0.5;
const PET_SCALE_MAX = 1.5;
function clampPetScale(n, fallback) {
  const value = n == null ? NaN : Number(n);
  if (!Number.isFinite(value)) return fallback;
  return Math.round(Math.min(PET_SCALE_MAX, Math.max(PET_SCALE_MIN, value)) * 100) / 100;
}
function legacyPetScale(state) {
  const raw = state && state.settings && state.settings.ui && state.settings.ui.petScale;
  return clampPetScale(raw, 1);
}
// 传 id 读取花名册中某只；不传或传当前宠物 id 时读取实时 state.pet。
export function getPetScale(state, id) {
  const s = state || {};
  const fallback = legacyPetScale(s);
  const activeId = (s.pet && s.pet.id) || 'pet-1';
  let entry = null;
  if (!id || id === activeId) entry = s.pet;
  else if (Array.isArray(s.pets)) entry = s.pets.find(p => p && (p.id || 'pet-1') === id);
  return clampPetScale(entry ? entry.scale : NaN, fallback);
}
export function setPetScale(draft, scale, id) {
  const value = clampPetScale(scale, NaN);
  if (!Number.isFinite(value)) throw new Error('缩放比例必须是数字');
  const activeId = (draft.pet && draft.pet.id) || 'pet-1';
  const targetId = id || activeId;
  if (targetId === activeId) {
    draft.pet.scale = value;
    syncActive(draft);
  } else {
    const roster = syncActive(draft);
    const entry = roster.find(p => (p.id || 'pet-1') === targetId);
    if (!entry) throw new Error('找不到这只宠物');
    entry.scale = value;
  }
  return value;
}

export function setNoteContent(draft, id, content) {
  const list = getNav(draft);
  const item = list.find(n => n.id === id && n.type === 'note');
  if (!item) throw new Error('便签页不存在');
  item.content = String(content || '');
  navUi(draft).nav = list;
  return item;
}

// ---------- today plans ----------
export function addPlan(draft, { date, time, title, priority, repeat, estimate }, stamp = nowStamp()) {
  const plan = {
    id: uid('p'), date, time: time || '', title: String(title || '').trim(),
    priority: priority || 'normal', done: false, petRewarded: false,
    repeat: repeat || 'none', estimate: Math.max(0, Number(estimate) || 0),
    sourceId: null,
  };
  if (!plan.title) throw new Error('计划内容不能为空');
  if (!['none', 'daily', 'weekly'].includes(plan.repeat)) throw new Error('循环类型不合法');
  draft.todayPlans.push(plan);
  return plan.id;
}

// 根据循环模板，为指定日期生成当日实例（已存在则不重复生成）。
// 循环计划保留一个模板记录（date 为起始日，repeat != none），每天的实例 repeat='none'、sourceId=模板id。
export function materializeRecurring(draft, date, stamp = nowStamp()) {
  const templates = (draft.todayPlans || []).filter(p => p.repeat && p.repeat !== 'none');
  let created = 0;
  for (const t of templates) {
    if (!planRecursOn(t, date)) continue;
    const exists = draft.todayPlans.some(p => p.date === date && p.sourceId === t.id);
    if (exists) continue;
    draft.todayPlans.push({
      id: uid('p'), date, time: t.time || '', title: t.title,
      priority: t.priority || 'normal', done: false, petRewarded: false,
      repeat: 'none', estimate: Number(t.estimate) || 0, sourceId: t.id,
    });
    created++;
  }
  return created;
}

export function togglePlan(draft, id, stamp = nowStamp()) {
  const plan = draft.todayPlans.find(p => p.id === id);
  if (!plan) throw new Error('计划不存在');
  plan.done = !plan.done;
  if (plan.done && !plan.petRewarded) {
    grantExp(draft.pet, REWARD.plan, '完成计划：' + plan.title, stamp);
    plan.petRewarded = true;
    return { done: true, rewarded: true };
  }
  return { done: plan.done, rewarded: false };
}

export function removePlan(draft, id) {
  draft.todayPlans = draft.todayPlans.filter(p => p.id !== id);
}

export function updatePlan(draft, id, patch) {
  const plan = draft.todayPlans.find(p => p.id === id);
  if (!plan) throw new Error('计划不存在');
  Object.assign(plan, patch);
}

// ---------- quick notes ----------
export function addNote(draft, text) {
  const value = String(text || '').trim();
  if (!value) throw new Error('便签不能为空');
  const note = { id: uid('n'), text: value, createdAt: nowStamp(), pinned: false };
  draft.quickNotes.unshift(note);
  return note.id;
}

export function removeNote(draft, id) {
  draft.quickNotes = draft.quickNotes.filter(n => n.id !== id);
}

export function togglePinNote(draft, id) {
  const note = draft.quickNotes.find(n => n.id === id);
  if (note) note.pinned = !note.pinned;
}

// ---------- cet4 ----------
export function setCet4Target(draft, targetScore, examDate) {
  draft.settings.cet4.targetScore = Number(targetScore) || 425;
  draft.settings.cet4.examDate = examDate || '';
}

export function addWordCheckin(draft, count, stamp = nowStamp()) {
  const day = stamp.slice(0, 10);
  const n = Number(count) || 0;
  if (n <= 0) throw new Error('数量必须大于 0');
  const existing = draft.cet4.wordCheckins.find(w => w.date === day);
  if (existing) existing.count += n;
  else draft.cet4.wordCheckins.push({ date: day, count: n });
  grantDaily(draft, 'word', '单词打卡', stamp);
}

export function setSkill(draft, skill, value) {
  if (!(skill in draft.cet4.skills)) throw new Error('分项不存在');
  draft.cet4.skills[skill] = Math.max(0, Math.min(100, Number(value) || 0));
}

export function adjustSkill(draft, skill, delta) {
  if (!(skill in draft.cet4.skills)) throw new Error('分项不存在');
  const step = Number(delta) || 0;
  draft.cet4.skills[skill] = Math.max(0, Math.min(100, (Number(draft.cet4.skills[skill]) || 0) + step));
}

// ---------- cet4 备考总计划 ----------
function ensureCet4Plan(draft) {
  if (!draft.cet4.plan) draft.cet4.plan = { milestones: [] };
  if (!Array.isArray(draft.cet4.plan.milestones)) draft.cet4.plan.milestones = [];
  return draft.cet4.plan;
}

export function addMilestone(draft, text) {
  const value = String(text || '').trim();
  if (!value) throw new Error('计划内容不能为空');
  const plan = ensureCet4Plan(draft);
  const item = { id: uid('m'), text: value, done: false };
  plan.milestones.push(item);
  return item.id;
}

export function toggleMilestone(draft, id) {
  const plan = ensureCet4Plan(draft);
  const item = plan.milestones.find(m => m.id === id);
  if (!item) throw new Error('计划项不存在');
  item.done = !item.done;
  return item.done;
}

export function removeMilestone(draft, id) {
  const plan = ensureCet4Plan(draft);
  plan.milestones = plan.milestones.filter(m => m.id !== id);
}

export function addPaper(draft, setName, score, stamp = nowStamp()) {
  draft.cet4.pastPapers.push({ date: stamp.slice(0, 10), setName: String(setName || ''), score: Number(score) || 0 });
}

export function addMock(draft, score, stamp = nowStamp()) {
  draft.cet4.mockScores.push({ date: stamp.slice(0, 10), score: Number(score) || 0 });
}

// ---------- savings ----------
export function setSavingsGoal(draft, { monthlyBudget, savingsGoal, currentSaved }) {
  draft.settings.savings.monthlyBudget = Number(monthlyBudget) || 0;
  draft.settings.savings.savingsGoal = Number(savingsGoal) || 0;
  draft.settings.savings.currentSaved = Number(currentSaved) || 0;
}

export function addRecord(draft, { date, type, amount, category, note }, stamp = nowStamp()) {
  const value = Number(amount) || 0;
  if (value <= 0) throw new Error('金额必须大于 0');
  if (type !== 'income' && type !== 'expense') throw new Error('类型错误');
  draft.savings.records.push({ id: uid('r'), date: date || stamp.slice(0, 10), type, amount: value, category: category || '未分类', note: note || '' });
  grantDaily(draft, 'savings', '记账', stamp);
}

// ---------- python ----------
export function addChapter(draft, name) {
  const value = String(name || '').trim();
  if (!value) throw new Error('章节名不能为空');
  const chapter = { id: uid('c'), name: value, status: '未学', knowledge: [], exercises: [] };
  draft.python.chapters.push(chapter);
  return chapter.id;
}

export function removeChapter(draft, id) {
  draft.python.chapters = draft.python.chapters.filter(c => c.id !== id);
}

export function setChapterStatus(draft, id, status) {
  const c = draft.python.chapters.find(x => x.id === id);
  if (c) c.status = status;
}

export function addKnowledge(draft, chapterId, name) {
  const c = draft.python.chapters.find(x => x.id === chapterId);
  if (!c) throw new Error('章节不存在');
  c.knowledge.push({ id: uid('k'), name: String(name || '').trim(), status: '未学' });
}

export function setKnowledgeStatus(draft, chapterId, kid, status) {
  const k = draft.python.chapters.find(x => x.id === chapterId)?.knowledge.find(x => x.id === kid);
  if (k) k.status = status;
}

export function addExercise(draft, chapterId, name) {
  const c = draft.python.chapters.find(x => x.id === chapterId);
  if (!c) throw new Error('章节不存在');
  c.exercises.push({ id: uid('e'), name: String(name || '').trim(), done: false });
}

export function toggleExercise(draft, chapterId, eid) {
  const e = draft.python.chapters.find(x => x.id === chapterId)?.exercises.find(x => x.id === eid);
  if (e) e.done = !e.done;
}

export function addPythonNote(draft, title, content, stamp = nowStamp()) {
  draft.python.notes.unshift({ id: uid('note'), title: String(title || ''), content: String(content || ''), date: stamp.slice(0, 10) });
}

export function removePythonNote(draft, id) {
  draft.python.notes = draft.python.notes.filter(n => n.id !== id);
}

export function addProject(draft, name) {
  draft.python.projects.push({ id: uid('proj'), name: String(name || ''), progress: 0 });
}

export function setProjectProgress(draft, id, progress) {
  const p = draft.python.projects.find(x => x.id === id);
  if (p) p.progress = Math.max(0, Math.min(100, Number(progress) || 0));
}

export function addStudyLog(draft, minutes, stamp = nowStamp()) {
  const value = Number(minutes) || 0;
  if (value <= 0) throw new Error('时长必须大于 0');
  draft.python.studyLogs.push({ date: stamp.slice(0, 10), minutes: value });
  grantDaily(draft, 'python', 'Python 学习打卡', stamp);
}

// ---------- pet ----------
// 兼容旧数据：猫粮/罐头/小鱼干映射到杂粮/甜品/奶茶，库存数量平移。
function ensurePantry(pet) {
  const hadPantry = !!(pet.foodPantry && typeof pet.foodPantry === 'object');
  const pantry = hadPantry ? pet.foodPantry : {};
  let legacyFound = false;
  for (const [oldId, newId] of Object.entries(LEGACY_FOOD_MAP)) {
    if (oldId in pantry) {
      legacyFound = true;
      pantry[newId] = (Number(pantry[newId]) || 0) + (Number(pantry[oldId]) || 0);
      delete pantry[oldId];
    }
  }
  if (!hadPantry) {
    for (const f of FOODS) pantry[f.id] = Number(DEFAULT_PANTRY[f.id]) || 0;
  } else {
    for (const f of FOODS) if (!(f.id in pantry)) pantry[f.id] = 0;
  }
  pet.foodPantry = pantry;
  // 新格式数据保留原有 food 计数；只有发生旧键迁移或首次初始化时才重建总数。
  if (!hadPantry || legacyFound) {
    pet.food = FOODS.reduce((sum, f) => sum + (Number(pantry[f.id]) || 0), 0);
  }
  return pantry;
}

export function petAction(draft, action, stamp = nowStamp()) {
  ensurePantry(draft.pet);
  return interact(draft.pet, action, stamp);
}

// 按具体食物喂食。食物定义统一来自 petSprite，避免与视觉模块重复定义。
export function feedPet(draft, foodId, stamp = nowStamp()) {
  const food = FOODS.find(f => f.id === foodId);
  if (!food) throw new Error('未知食物');
  const pet = draft.pet;
  const pantry = ensurePantry(pet);
  if ((pantry[food.id] || 0) <= 0) throw new Error(food.name + ' 不够了');
  if ((pet.food || 0) <= 0) throw new Error('食物不足');
  pantry[food.id] -= 1;
  pet.food -= 1;
  pet.hunger = Math.min(100, (pet.hunger || 0) + food.hunger);
  pet.mood = Math.min(100, (pet.mood || 0) + food.mood);
  pet.lastInteraction = stamp.slice(0, 10);
  pet.log = pet.log || [];
  pet.log.unshift({ date: stamp, text: '喂食' + food.name });
  if (pet.log.length > 50) pet.log.length = 50;
  return { name: food.name, hunger: food.hunger, mood: food.mood };
}

export function addFood(draft, foodId, amount = 1) {
  const pantry = ensurePantry(draft.pet);
  if (!(foodId in pantry)) throw new Error('未知食物');
  pantry[foodId] = Math.max(0, (pantry[foodId] || 0) + Number(amount));
  draft.pet.food = FOODS.reduce((sum, f) => sum + (pantry[f.id] || 0), 0);
}

export function setPetSprite(draft, spriteId) {
  draft.pet.sprite = spriteId || DEFAULT_SPRITE_ID;
  return draft.pet.sprite;
}

export function cyclePetSprite(draft) {
  return setPetSprite(draft, nextSpriteId(draft.pet.sprite));
}

// 改名：默认改当前宠物；传入 id 可改花名册中任意一只，并同步回花名册快照。
export function renamePet(draft, name, id) {
  const value = String(name || '').trim().slice(0, 20);
  if (!value) throw new Error('名字不能为空');
  const currentId = draft.pet.id || 'pet-1';
  const targetId = id || currentId;
  if (targetId === currentId) {
    draft.pet.name = value;
    draft.settings.pet.name = value;
    syncActive(draft);
  } else {
    const roster = syncActive(draft);
    const entry = roster.find(p => (p.id || 'pet-1') === targetId);
    if (!entry) throw new Error('找不到这只宠物');
    entry.name = value;
  }
  return value;
}

// 宠物自定义简介：可为空（表示清除），最长 200 字。
export function setPetIntro(draft, intro) {
  const value = String(intro || '').trim().slice(0, 200);
  draft.pet.intro = value;
  return value;
}

// 宠物位置：0-100 的百分比坐标，越界自动夹取，来回传原始数值做校验。
// 传入第 4 个参数 id 可摆放花名册中任意一只；不传则摆放当前宠物（兼容旧调用）。
// 摆放任意一只前先把当前宠物状态同步回花名册，避免覆盖。
export function setPetPos(draft, x, y, id) {
  const clamp = n => Math.min(100, Math.max(0, Number(n)));
  const nx = clamp(x), ny = clamp(y);
  if (!Number.isFinite(nx) || !Number.isFinite(ny)) throw new Error('位置无效');
  const pos = { x: nx, y: ny };
  if (!id) {
    draft.pet.pos = pos;
    return pos;
  }
  const roster = syncActive(draft);
  const entry = roster.find(p => (p.id || 'pet-1') === id);
  if (!entry) throw new Error('找不到这只宠物');
  entry.pos = pos;
  if (id === (draft.pet.id || 'pet-1')) draft.pet.pos = pos;
  return pos;
}

// 舞台开关：控制某只宠物是否显示在同框舞台中。至少要留一只在舞台上。
export function setPetOnStage(draft, id, onStage) {
  const roster = syncActive(draft);
  const targetId = id || (draft.pet.id || 'pet-1');
  const entry = roster.find(p => (p.id || 'pet-1') === targetId);
  if (!entry) throw new Error('找不到这只宠物');
  if (!onStage && roster.filter(p => p.onStage !== false).length <= 1) {
    throw new Error('舞台上至少要留一只宠物');
  }
  entry.onStage = !!onStage;
  if (targetId === (draft.pet.id || 'pet-1')) draft.pet.onStage = !!onStage;
  return entry.onStage;
}

// ---------- 宠物花名册：每只宠物独立状态，可添加/删除/切换 ----------
// state.pet 始终是"当前选中的那只"，所有既有互动函数照常作用于它；
// state.pets 是全部宠物的快照数组，任何花名册操作前先把当前状态同步回去。
function clonePet(pet) {
  return JSON.parse(JSON.stringify(pet));
}

export function ensureRoster(draft) {
  if (!draft.pet.id) draft.pet.id = 'pet-1';
  if (!Array.isArray(draft.pets) || draft.pets.length === 0) {
    draft.pets = [clonePet(draft.pet)];
  }
  // 老数据没有单独缩放值时，沿用旧的全局设置，之后各只独立保存。
  const legacy = legacyPetScale(draft);
  for (const p of draft.pets) {
    if (!p || typeof p !== 'object') continue;
    p.scale = clampPetScale(p.scale, legacy);
  }
  return draft.pets;
}

function syncActive(draft) {
  const roster = ensureRoster(draft);
  const id = draft.pet.id || 'pet-1';
  draft.pet.id = id;
  draft.pet.scale = clampPetScale(draft.pet.scale, legacyPetScale(draft));
  const snapshot = clonePet(draft.pet);
  const idx = roster.findIndex(p => (p.id || 'pet-1') === id);
  if (idx >= 0) roster[idx] = snapshot; else roster.push(snapshot);
  return roster;
}

function loadIntoActive(draft, entry) {
  draft.pet = clonePet(entry);
  return draft.pet;
}

// 舞台展位：多只同框时依次摆放，避免堆叠。
const STAGE_SPOTS = [
  { x: 26, y: 50 }, { x: 74, y: 50 }, { x: 50, y: 30 },
  { x: 24, y: 72 }, { x: 76, y: 72 }, { x: 50, y: 70 },
];

// 只读选择器：当前宠物用实时 state.pet，其余用花名册快照。
export function petRoster(state) {
  const roster = (Array.isArray(state.pets) && state.pets.length) ? state.pets : [state.pet];
  const activeId = state.pet.id || 'pet-1';
  return roster.map(p => {
    const isActive = (p.id || 'pet-1') === activeId;
    const view = isActive ? state.pet : p;
    return {
      id: view.id || 'pet-1', sprite: view.sprite, name: view.name,
      level: view.level, exp: view.exp, hunger: view.hunger, mood: view.mood,
      energy: view.energy, isActive,
      onStage: view.onStage !== false,
      pos: view.pos,
      scale: getPetScale(state, view.id),
    };
  });
}

export function availableSprites(state) {
  const roster = (Array.isArray(state.pets) && state.pets.length) ? state.pets : [state.pet];
  const used = new Set(roster.map(p => p.sprite));
  return PET_SPRITES.filter(s => !used.has(s.id));
}

export function addPet(draft, spriteId, stamp = nowStamp()) {
  const target = spriteById(spriteId);
  if (!spriteId || target.id !== spriteId) throw new Error('未知的宠物形象');
  const roster = syncActive(draft);
  if (roster.some(p => p.sprite === spriteId)) throw new Error('这只宠物已经在你的列表里了');
  const stats = initialStats(spriteId);
  const pantry = {};
  for (const f of FOODS) pantry[f.id] = Number(DEFAULT_PANTRY[f.id]) || 0;
  const onStage = roster.filter(p => p.onStage !== false);
  const spot = STAGE_SPOTS[onStage.length % STAGE_SPOTS.length];
  const entry = {
    id: uid('pet'), sprite: spriteId, name: target.name, intro: '',
    level: 1, exp: 0, food: FOODS.reduce((s, f) => s + pantry[f.id], 0), foodPantry: pantry,
    hunger: stats.hunger, mood: stats.mood, energy: stats.energy,
    pos: { x: spot.x, y: spot.y }, onStage: true, scale: 1, lastInteraction: stamp.slice(0, 10),
    log: [{ date: stamp, text: '加入了你的宠物家族' }], lastReward: {},
  };
  roster.push(entry);
  loadIntoActive(draft, entry);
  return entry.id;
}

// 添加宠物时直接指定自定义名字（留空则用形象默认名）。
export function addPetNamed(draft, spriteId, name, stamp = nowStamp()) {
  const id = addPet(draft, spriteId, stamp);
  const value = String(name || '').trim();
  if (value) renamePet(draft, value, id);
  return id;
}

export function removePet(draft, id) {
  const roster = syncActive(draft);
  const idx = roster.findIndex(p => (p.id || 'pet-1') === id);
  if (idx < 0) throw new Error('找不到这只宠物');
  if (roster.length <= 1) throw new Error('至少要保留一只宠物');
  const wasActive = (draft.pet.id || 'pet-1') === id;
  roster.splice(idx, 1);
  if (wasActive) loadIntoActive(draft, roster[Math.min(idx, roster.length - 1)]);
  return id;
}

export function switchPet(draft, id) {
  const roster = syncActive(draft);
  const target = roster.find(p => (p.id || 'pet-1') === id);
  if (!target) throw new Error('找不到这只宠物');
  loadIntoActive(draft, target);
  return draft.pet.id;
}

// ---------- diet ----------
export function setMeal(draft, date, meal, patch) {
  if (!draft.diet.days[date]) draft.diet.days[date] = {};
  const current = draft.diet.days[date][meal] || { content: '', ingredients: [], budget: 0, done: false };
  draft.diet.days[date][meal] = Object.assign(current, patch);
}

export function toggleMeal(draft, date, meal) {
  if (!draft.diet.days[date]) draft.diet.days[date] = {};
  const m = draft.diet.days[date][meal] || { content: '', ingredients: [], budget: 0, done: false };
  m.done = !m.done;
  draft.diet.days[date][meal] = m;
}

// 下午茶/宵夜加餐：与三餐计划分离，单独记录，不计入每日饮食计划完成度。
export function setExtra(draft, date, kind, patch) {
  if (kind !== 'teatime' && kind !== 'supper') throw new Error('未知加餐类型');
  if (!draft.diet.extras) draft.diet.extras = {};
  if (!draft.diet.extras[date]) draft.diet.extras[date] = {};
  const current = draft.diet.extras[date][kind] || { content: '', calories: 0 };
  draft.diet.extras[date][kind] = Object.assign(current, patch);
}

// 设置每餐热量（三餐存 days，加餐存 extras）。
export function setMealCalories(draft, date, meal, calories) {
  const value = Math.max(0, Number(calories) || 0);
  if (meal === 'teatime' || meal === 'supper') {
    setExtra(draft, date, meal, { calories: value });
  } else {
    setMeal(draft, date, meal, { calories: value });
  }
}

export function addShopping(draft, item, budget) {
  const value = String(item || '').trim();
  if (!value) throw new Error('物品不能为空');
  draft.diet.shoppingList.push({ id: uid('s'), item: value, budget: Number(budget) || 0, bought: false });
}

export function toggleBought(draft, id) {
  const s = draft.diet.shoppingList.find(x => x.id === id);
  if (s) s.bought = !s.bought;
}

export function clearShopping(draft) {
  draft.diet.shoppingList = [];
}

export function collectIngredients(draft, date) {
  const day = draft.diet.days[date] || {};
  let added = 0;
  for (const meal of ['breakfast', 'lunch', 'dinner', 'snack']) {
    const m = day[meal];
    if (!m) continue;
    for (const ing of (m.ingredients || [])) {
      if (!ing || !ing.trim()) continue;
      draft.diet.shoppingList.push({ id: uid('s'), item: ing.trim(), budget: 0, bought: false });
      added++;
    }
  }
  return added;
}

// ---------- 食材库存与消耗 ----------
function ensureInventory(draft) {
  if (!Array.isArray(draft.diet.inventory)) draft.diet.inventory = [];
  return draft.diet.inventory;
}

export function addInventory(draft, name, quantity) {
  const value = String(name || '').trim();
  if (!value) throw new Error('食材名称不能为空');
  const inv = ensureInventory(draft);
  const qty = Math.max(0, Number(quantity) || 0);
  const item = inv.find(x => x.name === value);
  if (item) item.quantity += qty;
  else inv.push({ name: value, quantity: qty });
  return value;
}

export function setInventoryQuantity(draft, name, quantity) {
  const inv = ensureInventory(draft);
  const item = inv.find(x => x.name === String(name).trim());
  if (!item) throw new Error('食材不存在');
  item.quantity = Math.max(0, Number(quantity) || 0);
}

// 设置某餐的食材用量。ingredients 支持字符串数组（每样1份）或 [{name, quantity}]。
export function setMealIngredients(draft, date, meal, ingredients) {
  const list = (ingredients || []).map(x =>
    typeof x === 'string' ? { name: x.trim(), quantity: 1 } : { name: String(x.name || '').trim(), quantity: Math.max(1, Number(x.quantity) || 1) }
  ).filter(x => x.name);
  setMeal(draft, date, meal, { ingredients: list });
}

// 购物清单：若同名未购项已存在则返回 false，避免缺货重复入单。
function addShoppingOnce(draft, item, budget, reason) {
  const value = String(item || '').trim();
  if (!value) return false;
  const exists = (draft.diet.shoppingList || []).some(s => s.item === value && !s.bought);
  if (exists) return false;
  if (!draft.diet.shoppingList) draft.diet.shoppingList = [];
  draft.diet.shoppingList.push({ id: uid('s'), item: value, budget: Number(budget) || 0, bought: false, reason: reason || '' });
  return true;
}

// 完成一餐：按食材用量扣库存；不足的食材自动加入购物清单（缺货补货）。
// 返回 { consumed:[{name, quantity}], shortfalls:[name], createdShopping:数量 }。
export function consumeMeal(draft, date, meal, stamp = nowStamp()) {
  const day = draft.diet.days[date] || {};
  const m = day[meal] || {};
  const inv = ensureInventory(draft);
  const consumed = [];
  const shortfalls = [];
  let createdShopping = 0;
  for (const ing of (m.ingredients || [])) {
    const name = typeof ing === 'string' ? ing.trim() : String(ing.name || '').trim();
    const need = typeof ing === 'string' ? 1 : Math.max(1, Number(ing.quantity) || 1);
    if (!name) continue;
    const item = inv.find(x => x.name === name);
    const have = item ? (item.quantity || 0) : 0;
    if (have >= need) {
      item.quantity = have - need;
      consumed.push({ name, quantity: need });
    } else {
      // 库存不足：能扣多少扣多少，缺口部分进购物清单
      if (item) item.quantity = 0;
      shortfalls.push(name);
      if (addShoppingOnce(draft, name, 0, '食材用完')) createdShopping++;
    }
  }
  // 标记用餐完成
  m.done = true;
  draft.diet.days[date][meal] = m;
  return { consumed, shortfalls, createdShopping };
}

// 购买购物清单项：按预算联动记一笔"食材"支出，并把食材补回库存。
// 返回 { recorded:boolean, restored:number }。
export function purchaseShoppingItem(draft, id, stamp = nowStamp()) {
  const item = (draft.diet.shoppingList || []).find(x => x.id === id);
  if (!item) throw new Error('购物项不存在');
  if (item.bought) return { recorded: false, restored: 0 };
  item.bought = true;
  const amount = Number(item.budget) || 0;
  let recorded = false;
  if (amount > 0) {
    draft.savings.records.push({
      id: uid('r'), date: stamp.slice(0, 10), type: 'expense',
      amount, category: '食材', note: '购买 ' + item.item,
    });
    recorded = true;
  }
  addInventory(draft, item.item, 1);
  return { recorded, restored: 1 };
}

// ---------- todos ----------
export function addTodo(draft, { text, dueDate, priority, tags }, stamp = nowStamp()) {
  const value = String(text || '').trim();
  if (!value) throw new Error('任务不能为空');
  const todo = { id: uid('t'), text: value, dueDate: dueDate || '', priority: priority || 'normal', tags: Array.isArray(tags) ? tags : [], done: false, createdAt: stamp };
  draft.todos.push(todo);
  return todo.id;
}

export function toggleTodo(draft, id) {
  const t = draft.todos.find(x => x.id === id);
  if (t) t.done = !t.done;
}

export function removeTodo(draft, id) {
  draft.todos = draft.todos.filter(t => t.id !== id);
}

export function setTodoField(draft, id, patch) {
  const t = draft.todos.find(x => x.id === id);
  if (t) Object.assign(t, patch);
}

export function todoToToday(draft, id, date) {
  const t = draft.todos.find(x => x.id === id);
  if (!t) throw new Error('任务不存在');
  return addPlan(draft, { date, time: '', title: t.text, priority: t.priority }, nowStamp());
}

// ---------- settings ----------
export function setBackupTime(draft, time) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time || '')) throw new Error('时间格式应为 HH:mm');
  draft.settings.backup.time = time;
}

export function setBackupEnabled(draft, enabled) {
  draft.settings.backup.enabled = !!enabled;
}

export function setCourseGoal(draft, goal) {
  draft.settings.python.courseGoal = String(goal || '');
}
