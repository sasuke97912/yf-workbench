import * as store from './store.js';
import { escapeHtml, money, today } from './utils.js';
import { dietNumbers, savingsNumbers, inventoryNumbers, dietCalories } from './rules.js';
import * as A from './actions.js';

const MEALS = [['breakfast', '早餐'], ['lunch', '午餐'], ['dinner', '晚餐']];
const EXTRAS = [['teatime', '下午茶'], ['supper', '宵夜']];

function ingredientTags(key, ingredients) {
  return (ingredients || []).map((ing, i) => {
    const name = typeof ing === 'string' ? ing : ing.name;
    const qty = typeof ing === 'string' ? 1 : ing.quantity;
    return '<span class="tag">' + escapeHtml(name) + ' ×' + qty +
      ' <button class="btn small" data-ingdel="' + key + '|' + i + '" style="padding:0 4px">×</button></span>';
  }).join('');
}

export function render(state) {
  const d = today();
  const day = state.diet.days[d] || {};
  const n = dietNumbers(state, d);
  const inv = inventoryNumbers(state);
  const remaining = savingsNumbers(state, d).remaining;
  const overspend = n.budget > remaining;
  const inventoryRows = ((state.diet.inventory || []).map(x =>
    '<li class="list-item"><span class="grow">' + escapeHtml(x.name) + '</span>' +
    '<span class="muted">' + x.quantity + ' 份</span>' +
    '<button class="btn small" data-invminus="' + escapeHtml(x.name) + '">−</button>' +
    '<button class="btn small" data-invplus="' + escapeHtml(x.name) + '">+</button>' +
    '<button class="btn small danger" data-invdel="' + escapeHtml(x.name) + '">删除</button></li>').join('') ||
    '<div class="empty">还没有食材，先在下面添加。</div>');
  const mealHtml = MEALS.map(([key, label]) => {
    const m = day[key] || {};
    return '<section class="card"><div class="spread"><h3>' + label + '</h3><label class="row"><input type="checkbox" data-mealcheck="' + key + '" ' + (m.done ? 'checked' : '') + '> 按计划完成</label></div>' +
      '<div class="form-row"><input type="text" data-mealcontent="' + key + '" value="' + escapeHtml(m.content || '') + '" placeholder="吃什么" style="flex:1">' +
      '<input type="number" data-mealbudget="' + key + '" value="' + (m.budget || 0) + '" placeholder="预算" style="width:90px">' +
      '<input type="number" data-mealcal="' + key + '" value="' + (m.calories || 0) + '" placeholder="大卡" style="width:90px">' +
      '<button class="btn small primary" data-mealsave="' + key + '">保存</button></div>' +
      '<div class="form-row" style="margin-top:8px"><input type="text" data-inginput="' + key + '" placeholder="食材名称，回车" style="flex:1">' +
      '<input type="number" data-ingqty="' + key + '" value="1" min="1" placeholder="用量" style="width:70px">' +
      '<button class="btn small" data-ingadd="' + key + '">加食材</button></div>' +
      '<div class="row" style="margin-top:8px;flex-wrap:wrap">' + ingredientTags(key, m.ingredients) + '</div>' +
      '<div class="muted" style="margin-top:6px">勾选"完成"会按用量扣减库存，不足的食材自动进购物清单。</div></section>';
  }).join('');
  const cal = dietCalories(state, d);
  const calClass = cal.status === '正常' ? 'tag' : 'tag high';
  const calorieCard = '<section class="card"><div class="spread"><h3>每日热量摄入</h3><span class="' + calClass + '">' + cal.status + '</span></div>' +
    '<div class="metric">' + cal.total + ' 大卡</div>' +
    '<div class="muted">三餐 ' + cal.meals + ' · 加餐 ' + cal.snacks + ' · 正常范围 ' + cal.min + '–' + cal.max + ' 大卡</div>' +
    '<div class="bar" style="margin-top:10px"><span style="width:' + Math.min(100, Math.round(cal.total / cal.max * 100)) + '%"></span></div>' +
    '<div class="muted" style="margin-top:6px">' + (cal.recorded ? (cal.status === '正常' ? '摄入在正常范围内，保持得不错。' : (cal.status === '偏低' ? '摄入偏低，注意别吃太少。' : '摄入偏高，适当控制哦。')) : '填写每餐和加餐的大卡后自动汇总并判断是否正常。') + '</div>' +
    '<div class="form-row" style="margin-top:10px"><label>正常下限</label><input type="number" id="cal-min" value="' + cal.min + '" style="width:90px">' +
    '<label>正常上限</label><input type="number" id="cal-max" value="' + cal.max + '" style="width:90px">' +
    '<button class="btn small" id="cal-save">保存范围</button></div></section>';
  const extrasHtml = '<section class="card"><h3>加餐（不计入每日饮食计划）</h3>' + EXTRAS.map(([key, label]) => {
    const e = ((state.diet.extras || {})[d] || {})[key] || {};
    return '<div class="form-row" style="margin-bottom:8px"><label style="width:60px">' + label + '</label>' +
      '<input type="text" data-extracontent="' + key + '" value="' + escapeHtml(e.content || '') + '" placeholder="吃了什么" style="flex:1">' +
      '<input type="number" data-extr-cal="' + key + '" value="' + (e.calories || 0) + '" placeholder="大卡" style="width:90px">' +
      '<button class="btn small primary" data-extrasave="' + key + '">保存</button></div>';
  }).join('') + '</section>';
  const shopping = (state.diet.shoppingList || []).map(s =>
    '<li class="list-item"><input type="checkbox" class="checkbox" data-bought="' + s.id + '" ' + (s.bought ? 'checked' : '') + '>' +
    '<span class="grow ' + (s.bought ? 'done-text' : '') + '">' + escapeHtml(s.item) +
      (s.reason ? ' <span class="tag">' + escapeHtml(s.reason) + '</span>' : '') + '</span>' +
    '<span class="muted">' + money(s.budget) + '</span>' +
    '<button class="btn small danger" data-shopdel="' + s.id + '">删除</button></li>').join('') || '<div class="empty">购物清单为空。</div>';
  return '<div class="stack">' +
    '<section class="card"><div class="spread"><div><div class="metric-label">今日饮食计划（三餐）</div><div class="metric">' + n.done + ' / 3 已完成</div></div>' +
    '<div class="muted">已安排 ' + n.planned + ' 餐 · 预算合计 ' + money(n.budget) + '</div></div>' +
    (overspend ? '<div class="notice" style="margin-top:10px">饮食预算 ' + money(n.budget) + ' 超过本月剩余可花 ' + money(remaining) + '，建议调整。</div>' : '') +
    '</section>' +
    calorieCard +
    '<section class="card"><div class="spread"><h3>食材库存</h3><span class="muted">' + inv.kinds + ' 种 · 共 ' + inv.total + ' 份' +
      (inv.low.length ? ' · 即将用完：' + inv.low.map(escapeHtml).join('、') : '') + '</span></div>' +
      '<div class="form-row"><input type="text" id="inv-name" placeholder="食材名称" style="flex:1">' +
      '<input type="number" id="inv-qty" value="1" min="0" style="width:80px"><button class="btn primary" id="inv-add">入库</button></div>' +
      '<ul class="list" style="margin-top:10px">' + inventoryRows + '</ul></section>' +
    mealHtml +
    extrasHtml +
    '<section class="card"><div class="spread"><h3>购物清单</h3><div class="row"><button class="btn" id="diet-collect">从今日食材生成</button><button class="btn danger" id="diet-clear">清空</button></div></div>' +
      '<div class="muted" style="margin-bottom:8px">勾选"已买"会按预算记一笔"食材"支出到省钱进度，并自动补回库存 1 份；预算填 0 则只补库存不记账。</div>' +
      '<div class="form-row"><input type="text" id="shop-item" placeholder="物品" style="flex:1"><input type="number" id="shop-budget" placeholder="预算" style="width:90px"><button class="btn primary" id="shop-add">添加</button></div>' +
      '<ul class="list">' + shopping + '</ul></section></div>';
}

export function bind(root) {
  const d = today();
  MEALS.forEach(([key]) => {
    root.querySelector('[data-mealsave="' + key + '"]').onclick = () => {
      const content = root.querySelector('[data-mealcontent="' + key + '"]').value;
      const budget = root.querySelector('[data-mealbudget="' + key + '"]').value;
      const cal = root.querySelector('[data-mealcal="' + key + '"]').value;
      store.update(s => A.setMeal(s, d, key, { content, budget: Number(budget) || 0, calories: Math.max(0, Number(cal) || 0) })).catch(e => alert(e.message));
    };
    root.querySelector('[data-mealcheck="' + key + '"]').onchange = (e) => {
      if (e.target.checked) {
        // 勾选完成：消耗库存并自动补货
        store.update(s => A.consumeMeal(s, d, key)).catch(err => alert(err.message));
      } else {
        store.update(s => A.setMeal(s, d, key, { done: false })).catch(err => alert(err.message));
      }
    };
    const addIngredient = () => {
      const nameEl = root.querySelector('[data-inginput="' + key + '"]');
      const qtyEl = root.querySelector('[data-ingqty="' + key + '"]');
      if (!nameEl.value.trim()) return;
      store.update(s => {
        const day = s.diet.days[d] || {};
        const m = day[key] || { content: '', ingredients: [], budget: 0, done: false };
        m.ingredients = [...(m.ingredients || []), { name: nameEl.value.trim(), quantity: Math.max(1, Number(qtyEl.value) || 1) }];
        A.setMeal(s, d, key, m);
      }).catch(err => alert(err.message));
    };
    root.querySelector('[data-ingadd="' + key + '"]').onclick = addIngredient;
    root.querySelector('[data-inginput="' + key + '"]').onkeydown = e => { if (e.key === 'Enter') addIngredient(); };
  });
  EXTRAS.forEach(([key]) => {
    root.querySelector('[data-extrasave="' + key + '"]').onclick = () => {
      const content = root.querySelector('[data-extracontent="' + key + '"]').value;
      const cal = root.querySelector('[data-extr-cal="' + key + '"]').value;
      store.update(s => A.setExtra(s, d, key, { content: content.trim(), calories: Math.max(0, Number(cal) || 0) })).catch(e => alert(e.message));
    };
  });
  root.querySelector('#cal-save').onclick = () => {
    const min = Math.max(0, Number(root.querySelector('#cal-min').value) || 0);
    const max = Math.max(min, Number(root.querySelector('#cal-max').value) || 0);
    store.update(s => { s.settings.diet = Object.assign({}, s.settings.diet, { calorieMin: min, calorieMax: max }); }).catch(e => alert(e.message));
  };
  root.querySelectorAll('[data-ingdel]').forEach(el => el.onclick = () => {
    const [key, index] = el.dataset.ingdel.split('|');
    store.update(s => {
      const m = s.diet.days[d][key];
      m.ingredients.splice(Number(index), 1);
    }).catch(e => alert(e.message));
  });
  const invName = root.querySelector('#inv-name');
  const invQty = root.querySelector('#inv-qty');
  const addInv = () => {
    if (!invName.value.trim()) return;
    store.update(s => A.addInventory(s, invName.value, invQty.value)).catch(e => alert(e.message));
  };
  root.querySelector('#inv-add').onclick = addInv;
  invName.onkeydown = e => { if (e.key === 'Enter') addInv(); };
  root.querySelectorAll('[data-invplus]').forEach(el => el.onclick = () =>
    store.update(s => A.addInventory(s, el.dataset.invplus, 1)).catch(e => alert(e.message)));
  root.querySelectorAll('[data-invminus]').forEach(el => el.onclick = () =>
    store.update(s => {
      const item = s.diet.inventory.find(x => x.name === el.dataset.invminus);
      if (item) item.quantity = Math.max(0, item.quantity - 1);
    }).catch(e => alert(e.message)));
  root.querySelectorAll('[data-invdel]').forEach(el => el.onclick = () =>
    store.update(s => { s.diet.inventory = s.diet.inventory.filter(x => x.name !== el.dataset.invdel); }).catch(e => alert(e.message)));
  root.querySelector('#shop-add').onclick = () => {
    const item = root.querySelector('#shop-item').value;
    if (!item.trim()) return;
    store.update(s => A.addShopping(s, item, root.querySelector('#shop-budget').value)).catch(e => alert(e.message));
  };
  root.querySelector('#diet-collect').onclick = () =>
    store.update(s => A.collectIngredients(s, d)).catch(e => alert(e.message));
  root.querySelector('#diet-clear').onclick = () =>
    store.update(s => A.clearShopping(s)).catch(e => alert(e.message));
  root.querySelectorAll('[data-bought]').forEach(el => el.onchange = (e) => {
    if (e.target.checked) {
      store.update(s => A.purchaseShoppingItem(s, el.dataset.bought)).catch(err => alert(err.message));
    } else {
      store.update(s => {
        const item = s.diet.shoppingList.find(x => x.id === el.dataset.bought);
        if (item) item.bought = false;
      }).catch(err => alert(err.message));
    }
  });
  root.querySelectorAll('[data-shopdel]').forEach(el => el.onclick = () =>
    store.update(s => { s.diet.shoppingList = s.diet.shoppingList.filter(x => x.id !== el.dataset.shopdel); }).catch(e => alert(e.message)));
}
