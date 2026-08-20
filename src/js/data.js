// ============================================
// Data: Products, Discounts, Map Structure
// ============================================

const MAP_CONFIG = {
  nodes: {
    '入口':   { x: 50,  y: 60,  type: 'entrance',  label: '入口' },
    'A通道口': { x: 150, y: 60,  type: 'aisle',     label: 'A通道口' },
    'B通道口': { x: 290, y: 60,  type: 'aisle',     label: 'B通道口' },
    'C通道口': { x: 430, y: 60,  type: 'aisle',     label: 'C通道口' },
    'D通道口': { x: 570, y: 60,  type: 'aisle',     label: 'D通道口' },
    'A1-薯片区':   { x: 80,  y: 140, type: 'shelf',   label: 'A1\n薯片区' },
    'A2-饼干区':   { x: 80,  y: 220, type: 'shelf',   label: 'A2\n饼干区' },
    'A3-饮料区':   { x: 80,  y: 300, type: 'shelf',   label: 'A3\n饮料区' },
    'A4-乳品区':   { x: 80,  y: 380, type: 'shelf',   label: 'A4\n乳品区' },
    'B1-洗护区':   { x: 220, y: 140, type: 'shelf',   label: 'B1\n洗护区' },
    'B2-纸品区':   { x: 220, y: 220, type: 'shelf',   label: 'B2\n纸品区' },
    'B3-清洁区':   { x: 220, y: 300, type: 'shelf',   label: 'B3\n清洁区' },
    'B4-厨具区':   { x: 220, y: 380, type: 'shelf',   label: 'B4\n厨具区' },
    'C1-水果区':   { x: 360, y: 140, type: 'shelf',   label: 'C1\n水果区' },
    'C2-蔬菜区':   { x: 360, y: 220, type: 'shelf',   label: 'C2\n蔬菜区' },
    'C3-肉类区':   { x: 360, y: 300, type: 'shelf',   label: 'C3\n肉类区' },
    'C4-水产区':   { x: 360, y: 380, type: 'shelf',   label: 'C4\n水产区' },
    'D1-米面区':   { x: 500, y: 140, type: 'shelf',   label: 'D1\n米面区' },
    'D2-食用油区': { x: 500, y: 220, type: 'shelf',   label: 'D2\n食用油区' },
    'D3-调味品区': { x: 500, y: 300, type: 'shelf',   label: 'D3\n调味品区' },
    'D4-干货区':   { x: 500, y: 380, type: 'shelf',   label: 'D4\n干货区' },
    '收银台':      { x: 430, y: 460, type: 'checkout', label: '收银台' },
    '出口':        { x: 570, y: 460, type: 'entrance', label: '出口' }
  },
  edges: [
    ['入口',   'A通道口', 3],
    ['A通道口','B通道口', 8],
    ['B通道口','C通道口', 8],
    ['C通道口','D通道口', 8],
    ['A通道口','A1-薯片区', 4],
    ['A1-薯片区','A2-饼干区', 5],
    ['A2-饼干区','A3-饮料区', 5],
    ['A3-饮料区','A4-乳品区', 5],
    ['B通道口','B1-洗护区', 4],
    ['B1-洗护区','B2-纸品区', 5],
    ['B2-纸品区','B3-清洁区', 5],
    ['B3-清洁区','B4-厨具区', 5],
    ['C通道口','C1-水果区', 4],
    ['C1-水果区','C2-蔬菜区', 5],
    ['C2-蔬菜区','C3-肉类区', 5],
    ['C3-肉类区','C4-水产区', 5],
    ['D通道口','D1-米面区', 4],
    ['D1-米面区','D2-食用油区', 5],
    ['D2-食用油区','D3-调味品区', 5],
    ['D3-调味品区','D4-干货区', 5],
    ['A通道口','收银台', 6],
    ['B通道口','收银台', 6],
    ['C通道口','收银台', 6],
    ['D通道口','收银台', 6],
    ['收银台','出口', 3]
  ]
};

const PRODUCTS = [
  { name: '乐事薯片',   category: '零食', price: 8.9,  shelf: 'A1-薯片区', discount: '买二送一' },
  { name: '品客薯片',   category: '零食', price: 12.5, shelf: 'A1-薯片区', discount: '买二送一' },
  { name: '奥利奥饼干', category: '零食', price: 9.9,  shelf: 'A2-饼干区', discount: '9折' },
  { name: '趣多多饼干', category: '零食', price: 8.5,  shelf: 'A2-饼干区', discount: '8.5折' },
  { name: '可口可乐',   category: '饮料', price: 3.5,  shelf: 'A3-饮料区', discount: '8折' },
  { name: '百事可乐',   category: '饮料', price: 3.5,  shelf: 'A3-饮料区', discount: '8折' },
  { name: '农夫山泉',   category: '饮料', price: 2.0,  shelf: 'A3-饮料区' },
  { name: '蒙牛纯牛奶', category: '乳品', price: 59.9, shelf: 'A4-乳品区' },
  { name: '伊利酸奶',   category: '乳品', price: 45.0, shelf: 'A4-乳品区' },
  { name: '海飞丝洗发水', category: '洗护', price: 39.9, shelf: 'B1-洗护区' },
  { name: '舒肤佳沐浴露', category: '洗护', price: 25.5, shelf: 'B1-洗护区' },
  { name: '维达纸巾',   category: '纸品', price: 29.9, shelf: 'B2-纸品区' },
  { name: '清风纸巾',   category: '纸品', price: 22.5, shelf: 'B2-纸品区' },
  { name: '蓝月亮洗衣液', category: '清洁', price: 35.0, shelf: 'B3-清洁区' },
  { name: '威猛先生',   category: '清洁', price: 18.9, shelf: 'B3-清洁区' },
  { name: '苹果',       category: '水果', price: 6.5,  shelf: 'C1-水果区', discount: '买二送一' },
  { name: '香蕉',       category: '水果', price: 3.9,  shelf: 'C1-水果区', discount: '买二送一' },
  { name: '西红柿',     category: '蔬菜', price: 4.5,  shelf: 'C2-蔬菜区' },
  { name: '西兰花',     category: '蔬菜', price: 5.8,  shelf: 'C2-蔬菜区' },
  { name: '猪五花肉',   category: '肉类', price: 19.9, shelf: 'C3-肉类区' },
  { name: '鸡胸肉',     category: '肉类', price: 12.9, shelf: 'C3-肉类区' },
  { name: '大虾',       category: '水产', price: 39.9, shelf: 'C4-水产区' },
  { name: '东北大米',   category: '粮油', price: 49.9, shelf: 'D1-米面区' },
  { name: '金龙鱼调和油', category: '粮油', price: 69.9, shelf: 'D2-食用油区' },
  { name: '海天酱油',   category: '调味品', price: 12.9, shelf: 'D3-调味品区' },
  { name: '老干妈辣椒酱', category: '调味品', price: 9.9, shelf: 'D3-调味品区' },
  { name: '香菇',       category: '干货', price: 15.8, shelf: 'D4-干货区' },
  { name: '木耳',       category: '干货', price: 12.5, shelf: 'D4-干货区' }
];

const CATEGORIES = [...new Set(PRODUCTS.map(p => p.category))];

const DISCOUNT_RULES = [
  { type: 'percent', value: 8.0, product: '可口可乐' },
  { type: 'percent', value: 8.0, product: '百事可乐' },
  { type: 'percent', value: 9.0, product: '奥利奥饼干' },
  { type: 'percent', value: 8.5, product: '趣多多饼干' },
  { type: 'buy2get1', product: '乐事薯片' },
  { type: 'buy2get1', product: '品客薯片' },
  { type: 'buy2get1', product: '苹果' },
  { type: 'buy2get1', product: '香蕉' },
  { type: 'full_reduce', value: 20, threshold: 100 },
  { type: 'full_reduce', value: 10, threshold: 60 }
];
