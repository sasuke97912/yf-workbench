// 电子宠物：直接使用用户提供的 7 张截图中裁出的小动物原图（纯本地资源，零联网）。
// 静态展示，不叠加表情、徽章或动画；可用“换一只”按钮在 22 只之间切换。

import { PET_IMAGES } from './petImages.js';

const sprite = (id, name, hint, file) => ({ id, name, hint, image: PET_IMAGES[file] });

export const PET_SPRITES = [
  sprite('lizard', '水龙', '戴着水手帽、抱着星星的小水龙', 'lizard'),
  sprite('pearl', '珍珠', '软软地挤在一起', 'pearl'),
  sprite('wrap', '裹布', '白熊的行李', 'wrap'),
  sprite('shrimp-tail', '炸虾尾', '炸虾最好的朋友', 'shrimp-tail'),
  sprite('graycat', '灰猫', '好奇心旺盛', 'graycat'),
  sprite('tigercat', '虎斑猫', '总是睡眼惺忪', 'tigercat'),
  sprite('yellowcat', '黄猫', '抱着肉垫饼干，脸颊有斑纹', 'yellowcat'),
  sprite('white-sugar', '白方糖', '梦想开点心店', 'white-sugar'),
  sprite('black-sugar', '黑方糖', '被糖邀请去开店', 'black-sugar'),
  sprite('snail', '伪蜗牛', '背着壳的舞虻', 'snail'),
  sprite('weed', '杂草', '想被包成花束', 'weed'),
  sprite('dust', '灰尘', '无忧无虑的小伙伴', 'dust'),
  sprite('ghost', '幽灵', '在咖啡店工作', 'ghost'),
  sprite('penguin-real', '真企鹅', '来自遥远的南方', 'penguin-real'),
  sprite('whitebear', '白熊', '怕冷又怕生', 'whitebear'),
  sprite('penguin', '企鹅', '头上好像有个盘子', 'penguin'),
  sprite('tonkatsu', '炸猪排', '肉1%，脂肪99%', 'tonkatsu'),
  sprite('lizard-real', '真蜥蜴', '住在森林里的真蜥蜴', 'lizard-real'),
  sprite('baguette', '法棍', '面包店店长', 'baguette'),
  sprite('bunny', '兔兔', '负责照看院子', 'bunny'),
  sprite('cotton', '棉花', '柔软的棉花', 'cotton'),
  sprite('mountain', '山', '憧憬富士山', 'mountain'),
];

export const DEFAULT_SPRITE_ID = PET_SPRITES[0].id;

// 已移除的形象：旧数据里若仍选中，展示与切换都回退到默认。
const REMOVED_IDS = new Set(['mole', 'owl', 'magic-child', 'coffee-bean', 'sparrow', 'otter', 'cat']);

export function spriteById(id) {
  if (REMOVED_IDS.has(id)) return PET_SPRITES[0];
  return PET_SPRITES.find(s => s.id === id) || PET_SPRITES[0];
}

export function nextSpriteId(id) {
  const current = spriteById(id).id;
  const index = PET_SPRITES.findIndex(s => s.id === current);
  return PET_SPRITES[(index + 1 + PET_SPRITES.length) % PET_SPRITES.length].id;
}

export const FOODS = [
  { id: 'grain', name: '杂粮', icon: '🌾', hunger: 22, mood: 2, desc: '日常主食，管饱' },
  { id: 'dessert', name: '甜品', icon: '🍰', hunger: 16, mood: 12, desc: '甜甜的开心加餐' },
  { id: 'milkTea', name: '奶茶', icon: '🧋', hunger: 12, mood: 16, desc: '快乐水，幸福感拉满' },
];

// 新添加的宠物按形象索引生成各不相同的初始状态（ Deterministic，便于测试复现）。
export function initialStats(spriteId) {
  const idx = Math.max(0, PET_SPRITES.findIndex(s => s.id === spriteId));
  return {
    hunger: 60 + (idx % 30),
    mood: 55 + ((idx * 7) % 35),
    energy: 65 + ((idx * 3) % 30),
  };
}

export const DEFAULT_PANTRY = { grain: 3, dessert: 1, milkTea: 2 };

// 旧版本猫粮/罐头/小鱼干 -> 新食物，保留用户原有库存数量。
export const LEGACY_FOOD_MAP = { kibble: 'grain', can: 'dessert', fish: 'milkTea' };

// 静态渲染：画面不随状态变化，但位置由 pos 数据驱动（可拖拽摆放）。
export function petPos(pet) {
  const pos = pet && pet.pos;
  const x = Number(pos && pos.x), y = Number(pos && pos.y);
  return {
    x: Number.isFinite(x) ? Math.min(100, Math.max(0, x)) : 50,
    y: Number.isFinite(y) ? Math.min(100, Math.max(0, y)) : 50,
  };
}

// opts.id: 舞台上每只宠物的 data-pet-id（独立拖拽用）；opts.scale: 同框多只时的缩放比例。
export function petSvg(pet, opts) {
  const s = spriteById(pet && pet.sprite);
  const pos = petPos(pet);
  const o = opts || {};
  const idAttr = o.id ? ' data-pet-id="' + o.id + '"' : '';
  const size = o.scale ? ';--pet-scale:' + Number(o.scale) : '';
  return '<div class="pet-scene" data-sprite="' + s.id + '"' + idAttr +
    ' style="left:' + pos.x + '%;top:' + pos.y + '%' + size + '">' +
    '<img class="pet-photo" src="' + s.image + '" alt="截图中的' + s.name + '" draggable="false">' +
    '</div>';
}
