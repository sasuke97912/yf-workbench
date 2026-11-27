import * as store from './store.js';
import { escapeHtml } from './utils.js';
import { PET_FLOOR, PET_CEIL } from './rules.js';
import { petSvg, FOODS, spriteById } from './petSprite.js';
import * as A from './actions.js';

// 花名册：列出全部宠物，可切换/删除/添加；当前宠物用实时数据，其余用快照。
function rosterSection(state) {
  const list = A.petRoster(state);
  const rows = list.map(p => {
    const s = spriteById(p.sprite);
    const tag = p.isActive ? '<span class="tag">当前</span>' : '';
    const stageTag = p.onStage ? '<span class="tag">舞台上</span>' : '<span class="tag muted">已收起</span>';
    return '<div class="pet-roster-item' + (p.isActive ? ' active' : '') + '">' +
      '<img class="pet-roster-thumb" src="' + s.image + '" alt="' + s.name + '">' +
      '<div class="grow"><div class="pet-roster-name">' + escapeHtml(p.name || s.name) + ' ' + tag + ' ' + stageTag + '</div>' +
      '<div class="muted">饥饿 ' + p.hunger + ' · 心情 ' + p.mood + ' · 精力 ' + p.energy + '</div>' +
      '<div class="pet-scale-row"><span>大小</span>' +
      '<input type="range" class="pet-scale-range" data-scale="' + escapeHtml(p.id) + '" min="50" max="150" step="5" value="' + Math.round(p.scale * 100) + '" aria-label="' + escapeHtml(p.name || s.name) + ' 的显示大小">' +
      '<span class="pet-scale-val">' + Math.round(p.scale * 100) + '%</span></div></div>' +
      '<button class="btn small" data-stage="' + p.id + '" data-stage-on="' + (p.onStage ? '1' : '0') + '">' + (p.onStage ? '收起' : '上舞台') + '</button>' +
      (p.isActive ? '' : '<button class="btn small" data-switch="' + p.id + '">切换</button>') +
      '<button class="btn small" data-rename-pet="' + p.id + '" data-rename-name="' + escapeHtml(p.name || s.name) + '">改名</button>' +
      '<button class="btn small danger" data-remove="' + p.id + '"' + (list.length <= 1 ? ' disabled title="至少保留一只"' : '') + '>删除</button>' +
      '</div>';
  }).join('');
  const available = A.availableSprites(state);
  const options = available.map(s => '<option value="' + s.id + '">' + s.name + '</option>').join('');
  const addRow = available.length
    ? '<div class="form-row" style="margin-top:8px"><input type="text" id="pet-add-name" placeholder="自定义名字（可不填，默认用形象名）" maxlength="20">' +
      '<select id="pet-add-sprite">' + options + '</select>' +
      '<button class="btn small" id="pet-add">添加宠物</button></div>'
    : '<div class="muted" style="margin-top:8px">所有小动物都已经在你的列表里了。</div>';
  return '<section class="card"><h3>我的宠物们（' + list.length + '）</h3>' +
    '<div class="pet-roster">' + rows + '</div>' + addRow + '</section>';
}

function statBar(label, value) {
  return '<div class="stat-line"><span class="label">' + label + '</span><div class="bar"><span style="width:' + value + '%"></span></div><span class="muted">' + value + '</span></div>';
}

// 展示层兼容旧库存键，不直接修改传入的 state。
function pantryOf(pet) {
  const raw = (pet && pet.foodPantry) || {};
  const result = { grain: 0, dessert: 0, milkTea: 0 };
  for (const f of FOODS) result[f.id] = Number(raw[f.id]) || 0;
  result.grain += Number(raw.kibble) || 0;
  result.dessert += Number(raw.can) || 0;
  result.milkTea += Number(raw.fish) || 0;
  return result;
}

function moodText(pet) {
  if (pet.energy < 30) return '困了想睡觉';
  if (pet.hunger < 35) return '肚子饿了';
  if (pet.mood >= 70) return '心情很好';
  return '还不错';
}

export function render(state) {
  const p = state.pet;
  const pantry = pantryOf(p);
  const sprite = spriteById(p.sprite);
  const roster = A.petRoster(state);
  const staged = roster.filter(x => x.onStage);
  const autoScale = staged.length <= 1 ? 1 : Math.max(0.42, 0.62 - (staged.length - 2) * 0.06);
  const userScale = A.getPetScale(state);
  const stageHtml = staged.map(x =>
    petSvg(x, { id: x.id, scale: Math.round(autoScale * A.getPetScale(state, x.id) * 100) / 100 })).join('');
  const stageHint = staged.length > 1
    ? '舞台上共 ' + staged.length + ' 只，按住任意一只即可单独拖动摆放。'
    : '按住小动物即可拖动摆放，松手后自动记住位置。';
  const logs = (p.log || []).slice(0, 15).map(l => '<li class="list-item"><span class="grow">' + l.date + '</span>' + escapeHtml(l.text) + '</li>').join('') || '<div class="empty">还没有成长记录。</div>';
  const foodButtons = FOODS.map(f =>
    '<button class="btn small" data-food="' + f.id + '" title="' + f.desc + ' · 饥饿+' + f.hunger + ' 心情+' + f.mood + '">' +
    f.icon + ' ' + f.name + ' ×' + (pantry[f.id] || 0) + '</button>').join('');
  const pantryRows = FOODS.map(f =>
    '<div class="kv"><span>' + f.icon + ' ' + f.name + '</span><span class="muted">' + (pantry[f.id] || 0) + ' 份 · 饥饿+' + f.hunger + ' 心情+' + f.mood + '</span>' +
    '<button class="btn small" data-buy="' + f.id + '">补充+1</button></div>').join('');
  return '<div class="stack">' +
    '<div class="grid-2 pet-grid">' +
      '<section class="card pet-stage pet-stage-wide"><div class="spread"><h3 style="margin:0">' + escapeHtml(p.name) + '</h3>' +
      '<span class="tag">Lv.' + p.level + ' · ' + moodText(p) + '</span></div>' +
      '<div class="pet-canvas"><div class="pet-room" aria-hidden="true">' +
      '<span class="pet-room-floor"></span><span class="pet-room-window"></span>' +
      '<span class="pet-room-bed"></span><span class="pet-room-lamp"></span></div>' + stageHtml + '</div>' +
      '<div class="muted" style="text-align:center">经验 ' + p.exp + ' / ' + (p.level * 100) + ' · 当前：' + escapeHtml(p.name) + '（' + sprite.name + '），静态原样展示</div>' +
      '<div class="form-row" style="margin-top:8px;justify-content:center"><button class="btn small" id="pet-next-sprite">换一只（当前：' + sprite.name + '）</button>' +
      '<button class="btn small" id="pet-pos-reset">复位位置</button></div>' +
      '<div class="pet-zoom"><label for="pet-zoom-range">当前宠物大小</label>' +
      '<input type="range" id="pet-zoom-range" min="50" max="150" step="5" value="' + Math.round(userScale * 100) + '">' +
      '<span id="pet-zoom-value">' + Math.round(userScale * 100) + '%</span>' +
      '<button class="btn small" id="pet-zoom-reset" title="恢复默认大小">默认</button></div>' +
      '<div class="muted" style="text-align:center">' + stageHint + ' 每只大小可在下方「我的宠物们」里单独调整；多只同框时会自动留出间距。</div>' +
      '<div style="margin-top:14px">' + statBar('饥饿', p.hunger) + statBar('心情', p.mood) + statBar('精力', p.energy) + '</div>' +
      '<div class="pet-name-field"><div class="form-row"><label>它的名字</label><input type="text" id="pet-name" value="' + escapeHtml(p.name) + '" placeholder="给它起个名字" maxlength="20"><button class="btn small" id="pet-name-save">保存名字</button></div></div>' +
      '<div class="pet-intro"><div class="pet-intro-text">' + (p.intro ? escapeHtml(p.intro) : '还没有写简介，在下面给它加一句吧。') + '</div>' +
      '<div class="form-row" style="margin-top:8px"><input type="text" id="pet-intro" value="' + escapeHtml(p.intro || '') + '" placeholder="写一句自定义简介" maxlength="200"><button class="btn small" id="pet-intro-save">保存简介</button></div></div>' +
      '</section>' +
      '<section class="card"><h3>互动</h3>' +
      '<div class="muted" style="margin-bottom:8px">选一种食物喂它（共 ' + (p.food || 0) + ' 份）：</div>' +
      '<div class="form-row">' + foodButtons + '</div>' +
      '<div class="form-row" style="margin-top:10px"><button class="btn" data-act="feed">通用喂食</button>' +
      '<button class="btn" data-act="play">玩耍（心情+15）</button><button class="btn" data-act="rest">休息（精力+20）</button></div>' +
      '<h3 style="margin-top:18px">食物库存</h3>' + pantryRows +
      '<div class="muted" style="margin-top:10px">状态每天自动下降，下限 ' + PET_FLOOR + '，上限 ' + PET_CEIL + '；完成计划和学习打卡可获得经验，不会死亡。</div>' +
      '</section>' +
    '</div>' +
    rosterSection(state) +
    '<section class="card"><h3>成长日志</h3><ul class="list">' + logs + '</ul></section>' +
    '</div>';
}

export function bind(root) {
  root.querySelectorAll('[data-act]').forEach(el => el.onclick = () =>
    store.update(d => A.petAction(d, el.dataset.act)).catch(e => alert(e.message)));
  root.querySelectorAll('[data-food]').forEach(el => el.onclick = () =>
    store.update(d => A.feedPet(d, el.dataset.food)).catch(e => alert(e.message)));
  root.querySelectorAll('[data-buy]').forEach(el => el.onclick = () =>
    store.update(d => A.addFood(d, el.dataset.buy, 1)).catch(e => alert(e.message)));
  const nextSprite = root.querySelector('#pet-next-sprite');
  if (nextSprite) nextSprite.onclick = () =>
    store.update(d => A.cyclePetSprite(d)).catch(e => alert(e.message));
  const nameSave = root.querySelector('#pet-name-save');
  if (nameSave) nameSave.onclick = () => {
    const value = root.querySelector('#pet-name').value;
    store.update(d => A.renamePet(d, value)).catch(e => alert(e.message));
  };
  const introSave = root.querySelector('#pet-intro-save');
  if (introSave) introSave.onclick = () => {
    const value = root.querySelector('#pet-intro').value;
    store.update(d => A.setPetIntro(d, value)).catch(e => alert(e.message));
  };
  const posReset = root.querySelector('#pet-pos-reset');
  if (posReset) posReset.onclick = () =>
    store.update(d => A.setPetPos(d, 50, 50)).catch(e => alert(e.message));
  bindZoom(root);
  bindRosterScale(root);
  root.querySelectorAll('[data-stage]').forEach(el => el.onclick = () =>
    store.update(d => A.setPetOnStage(d, el.dataset.stage, el.dataset.stageOn !== '1')).catch(e => alert(e.message)));
  root.querySelectorAll('[data-switch]').forEach(el => el.onclick = () =>
    store.update(d => A.switchPet(d, el.dataset.switch)).catch(e => alert(e.message)));
  root.querySelectorAll('[data-remove]').forEach(el => el.onclick = () => {
    if (!confirm('确定要删除这只宠物吗？删除后无法恢复。')) return;
    store.update(d => A.removePet(d, el.dataset.remove)).catch(e => alert(e.message));
  });
  root.querySelectorAll('[data-rename-pet]').forEach(el => el.onclick = () => {
    const current = el.dataset.renameName || '';
    const value = prompt('给它起个新名字（最多 20 字，不能为空）：', current);
    if (value === null) return;
    store.update(d => A.renamePet(d, value, el.dataset.renamePet)).catch(e => alert(e.message));
  });
  const addPet = root.querySelector('#pet-add');
  if (addPet) addPet.onclick = () => {
    const select = root.querySelector('#pet-add-sprite');
    if (!select || !select.value) return;
    const nameInput = root.querySelector('#pet-add-name');
    store.update(d => A.addPetNamed(d, select.value, nameInput ? nameInput.value : '')).catch(e => alert(e.message));
  };
  bindDrag(root);
}

// 显示大小滑杆：拖动时只实时预览数字，松手才保存一次，避免频繁写盘。
function bindZoom(root) {
  const range = root.querySelector('#pet-zoom-range');
  const value = root.querySelector('#pet-zoom-value');
  if (!range) return;
  range.addEventListener('input', () => {
    if (value) value.textContent = range.value + '%';
  });
  range.addEventListener('change', () => {
    store.update(d => A.setPetScale(d, Number(range.value) / 100)).catch(e => alert(e.message));
  });
  const reset = root.querySelector('#pet-zoom-reset');
  if (reset) reset.onclick = () => {
    range.value = '100';
    if (value) value.textContent = '100%';
    store.update(d => A.setPetScale(d, 1)).catch(e => alert(e.message));
  };
}

// 花名册里每只宠物各有一个滑杆：按 data-scale 的 id 保存到对应宠物，不传 id 的舞台滑杆只改当前宠物。
function bindRosterScale(root) {
  root.querySelectorAll('.pet-scale-range[data-scale]').forEach(range => {
    const value = range.parentElement.querySelector('.pet-scale-val');
    range.addEventListener('input', () => {
      if (value) value.textContent = range.value + '%';
    });
    range.addEventListener('change', () => {
      store.update(d => A.setPetScale(d, Number(range.value) / 100, range.dataset.scale)).catch(e => alert(e.message));
    });
  });
}

// 按住小动物拖动摆放：拖拽过程只改样式，松手才保存一次位置。
// 舞台上每只宠物各自绑定，保存时带上自己的 data-pet-id，实现多只独立摆放。
function bindDrag(root) {
  const canvas = root.querySelector('.pet-canvas');
  if (!canvas) return;
  canvas.querySelectorAll('.pet-scene').forEach(scene => {
    const petId = scene.dataset.petId; // 无 id 时不传，落到当前宠物（兼容旧调用）
    let dragging = false, startX = 0, startY = 0, startLeft = 0, startTop = 0, lastPos = null;

    scene.addEventListener('pointerdown', e => {
      e.preventDefault();
      dragging = true;
      lastPos = null;
      startX = e.clientX; startY = e.clientY;
      startLeft = scene.offsetLeft; startTop = scene.offsetTop;
      scene.classList.add('dragging');
      if (scene.setPointerCapture) scene.setPointerCapture(e.pointerId);
    });

    scene.addEventListener('pointermove', e => {
      if (!dragging) return;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const sw = scene.offsetWidth, sh = scene.offsetHeight;
      let cx = startLeft + (e.clientX - startX);
      let cy = startTop + (e.clientY - startY);
      if (w >= sw) cx = Math.min(w - sw / 2, Math.max(sw / 2, cx)); else cx = w / 2;
      if (h >= sh) cy = Math.min(h - sh / 2, Math.max(sh / 2, cy)); else cy = h / 2;
      scene.style.left = cx + 'px';
      scene.style.top = cy + 'px';
      lastPos = { x: cx / w * 100, y: cy / h * 100 };
    });

    const finish = () => {
      if (!dragging) return;
      dragging = false;
      scene.classList.remove('dragging');
      if (!lastPos) return;
      const pos = lastPos;
      lastPos = null;
      store.update(d => A.setPetPos(d, pos.x, pos.y, petId)).catch(e => alert(e.message));
    };
    scene.addEventListener('pointerup', finish);
    scene.addEventListener('pointercancel', finish);
  });
}
