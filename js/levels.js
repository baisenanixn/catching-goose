const ITEM_TYPES = [
  { id: 'apple', emoji: '🍎', name: '苹果' },
  { id: 'banana', emoji: '🍌', name: '香蕉' },
  { id: 'orange', emoji: '🍊', name: '橙子' },
  { id: 'watermelon', emoji: '🍉', name: '西瓜' },
  { id: 'carrot', emoji: '🥕', name: '胡萝卜' },
  { id: 'broccoli', emoji: '🥦', name: '西兰花' },
  { id: 'egg', emoji: '🥚', name: '鸡蛋' },
  { id: 'garlic', emoji: '🧄', name: '大蒜' },
  { id: 'onion', emoji: '🧅', name: '洋葱' },
  { id: 'mushroom', emoji: '🍄', name: '蘑菇' },
  { id: 'corn', emoji: '🌽', name: '玉米' },
  { id: 'eggplant', emoji: '🍆', name: '茄子' },
  { id: 'avocado', emoji: '🥑', name: '牛油果' },
  { id: 'grape', emoji: '🍇', name: '葡萄' },
  { id: 'strawberry', emoji: '🍓', name: '草莓' },
  { id: 'peach', emoji: '🍑', name: '桃子' },
  { id: 'potato', emoji: '🥔', name: '土豆' },
  { id: 'chicken', emoji: '🍗', name: '鸡腿' },
  { id: 'meat', emoji: '🥩', name: '牛排' },
  { id: 'fish', emoji: '🐟', name: '鱼' },
  { id: 'shrimp', emoji: '🦐', name: '虾' },
  { id: 'crab', emoji: '🦀', name: '螃蟹' },
  { id: 'fries', emoji: '🍟', name: '薯条' },
  { id: 'burger', emoji: '🍔', name: '汉堡' },
  { id: 'pizza', emoji: '🍕', name: '披萨' },
  { id: 'hotdog', emoji: '🌭', name: '热狗' },
  { id: 'donut', emoji: '🍩', name: '甜甜圈' },
  { id: 'cookie', emoji: '🍪', name: '饼干' },
  { id: 'cake', emoji: '🎂', name: '蛋糕' },
  { id: 'icecream', emoji: '🍦', name: '冰淇淋' },
  { id: 'candy', emoji: '🍬', name: '糖果' },
  { id: 'chocolate', emoji: '🍫', name: '巧克力' },
];

const LEVELS = [
  { id: 1, name: '新手入门', types: 6, layers: 3, itemsPerType: 3, extraItems: 0, gridSize: { cols: 6, rows: 6 } },
  { id: 2, name: '小有难度', types: 8, layers: 4, itemsPerType: 3, extraItems: 3, gridSize: { cols: 7, rows: 7 } },
  { id: 3, name: '渐入佳境', types: 10, layers: 5, itemsPerType: 3, extraItems: 6, gridSize: { cols: 7, rows: 7 } },
  { id: 4, name: '挑战模式', types: 12, layers: 5, itemsPerType: 3, extraItems: 9, gridSize: { cols: 8, rows: 8 } },
  { id: 5, name: '终极考验', types: 14, layers: 6, itemsPerType: 3, extraItems: 12, gridSize: { cols: 8, rows: 8 } },
];

function generateLevel(levelId) {
  const level = LEVELS[Math.min(levelId - 1, LEVELS.length - 1)];
  const shuffled = [...ITEM_TYPES].sort(() => Math.random() - 0.5);
  const selectedTypes = shuffled.slice(0, level.types);

  const items = [];
  let itemId = 0;

  selectedTypes.forEach(type => {
    for (let i = 0; i < level.itemsPerType; i++) {
      items.push({ id: itemId++, typeId: type.id, emoji: type.emoji, name: type.name, layer: 0, x: 0, y: 0 });
    }
  });

  for (let i = 0; i < level.extraItems; i++) {
    const randomType = selectedTypes[Math.floor(Math.random() * selectedTypes.length)];
    items.push({ id: itemId++, typeId: randomType.id, emoji: randomType.emoji, name: randomType.name, layer: 0, x: 0, y: 0 });
  }

  const { cols, rows } = level.gridSize;
  const cellW = 100 / cols;
  const cellH = 100 / rows;

  items.forEach((item, index) => {
    const layer = Math.floor(index / (items.length / level.layers));
    const col = index % cols;
    const row = Math.floor((index % (cols * rows)) / cols);
    const offsetX = (Math.random() - 0.5) * 15;
    const offsetY = (Math.random() - 0.5) * 15;
    item.layer = layer;
    item.x = (col * cellW) + (cellW - 12) / 2 + offsetX;
    item.y = (row * cellH) + (cellH - 12) / 2 + offsetY;
    item.x = Math.max(2, Math.min(88, item.x));
    item.y = Math.max(2, Math.min(88, item.y));
  });

  items.sort(() => Math.random() - 0.5);
  return { ...level, items, totalItems: items.length };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ITEM_TYPES, LEVELS, generateLevel };
}