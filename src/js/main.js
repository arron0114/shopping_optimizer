// ============================================
// Main App Logic
// ============================================

class ShoppingApp {
  constructor() {
    this.graph = new Graph(MAP_CONFIG.edges);
    this.cart = [];  // [{name, quantity}]
    this.renderer = null;
    this.fullMapRenderer = null;
    this.currentResult = null;
  }

  // --- Cart Operations ---
  addProduct(name) {
    const existing = this.cart.find(i => i.name === name);
    if (existing) {
      existing.quantity++;
    } else {
      this.cart.push({ name, quantity: 1 });
    }
    this._refreshCart();
    this._updateCartCount();
    this._updateQuickTags();
    const product = PRODUCTS.find(p => p.name === name);
    if (product) this._highlightProductCard(name);
    this._toast(`已添加 ${name}`, 'success');
  }

  updateQuantity(name, delta) {
    const item = this.cart.find(i => i.name === name);
    if (!item) return;
    item.quantity += delta;
    if (item.quantity <= 0) {
      this.cart = this.cart.filter(i => i.name !== name);
    }
    this._refreshCart();
    this._updateCartCount();
    this._updateQuickTags();
    this._updateOptimizeBtn();
  }

  removeProduct(name) {
    this.cart = this.cart.filter(i => i.name !== name);
    this._refreshCart();
    this._updateCartCount();
    this._updateQuickTags();
    this._updateOptimizeBtn();
    this._unhighlightProductCard(name);
  }

  clearCart() {
    this.cart = [];
    this._refreshCart();
    this._updateCartCount();
    this._updateQuickTags();
    this._updateOptimizeBtn();
    this._clearResult();
    this._clearHighlights();
    this._toast('购物清单已清空', 'info');
  }

  // --- Optimization ---
  optimize() {
    if (this.cart.length === 0) {
      this._toast('请先添加商品到购物清单', 'warning');
      return;
    }

    const result = this.graph.findBestRoute(this.cart);
    this.currentResult = result;

    // Set node names on SVG for path rendering
    this.renderer.setNodeNames(this.graph.names);

    // Render route on map
    this.renderer.clearRoute();
    this.renderer.highlightNode('入口');
    this.renderer.highlightNode('收银台');
    this.renderer.highlightNode('出口');
    this.renderer.renderRoute(result.path, null, null);

    // Show result panel
    this._showResult(result);

    // Animate steps
    this._animateRouteSteps(result.order);

    this._toast('路线优化完成！', 'success');
  }

  // --- Discount Calculation ---
  calcItemDiscount(name, qty) {
    const product = PRODUCTS.find(p => p.name === name);
    if (!product) return 0;
    let total = product.price * qty;

    for (const d of DISCOUNT_RULES) {
      if (d.product !== name) continue;
      if (d.type === 'percent') {
        total = product.price * qty * d.value / 10;
      } else if (d.type === 'buy2get1' && qty >= 3) {
        const free = Math.floor(qty / 3);
        total = product.price * (qty - free);
      }
    }
    return total;
  }

  calcFullReduce(subtotal) {
    let best = null;
    for (const d of DISCOUNT_RULES) {
      if (d.type === 'full_reduce' && subtotal >= d.threshold) {
        if (!best || d.value > best.value) best = d;
      }
    }
    return best ? best.value : 0;
  }

  // --- UI Refresh ---
  _refreshCart() {
    const container = document.getElementById('cartItems');
    const empty = document.getElementById('cartEmpty');

    if (this.cart.length === 0) {
      container.innerHTML = '';
      container.appendChild(this._createEmptyEl());
      return;
    }

    let html = '';
    for (const item of this.cart) {
      const product = PRODUCTS.find(p => p.name === item.name);
      if (!product) continue;
      const subtotal = (product.price * item.quantity).toFixed(1);
      const discountLabel = product.discount
        ? `<span class="cart-item-discount">${product.discount}</span>`
        : '';
      html += `
        <div class="cart-item" data-name="${item.name}">
          <div class="cart-item-info">
            <div class="cart-item-name">${item.name} ${discountLabel}</div>
            <div class="cart-item-meta">${product.shelf}</div>
          </div>
          <div class="cart-item-price">￥${subtotal}</div>
          <div class="qty-control">
            <button class="qty-btn minus" onclick="app.updateQuantity('${item.name}', -1)">−</button>
            <span class="qty-value">${item.quantity}</span>
            <button class="qty-btn plus" onclick="app.updateQuantity('${item.name}', 1)">+</button>
          </div>
          <button class="cart-item-remove" onclick="app.removeProduct('${item.name}')" title="移除">×</button>
        </div>
      `;
    }
    container.innerHTML = html;
  }

  _createEmptyEl() {
    const div = document.createElement('div');
    div.className = 'cart-empty';
    div.id = 'cartEmpty';
    div.innerHTML = `
      <div class="empty-icon">🛒</div>
      <p>点击商品列表添加商品</p>
      <small>或搜索商品名称快速添加</small>
    `;
    return div;
  }

  _updateCartCount() {
    const total = this.cart.reduce((s, i) => s + i.quantity, 0);
    document.getElementById('cartCount').textContent = `${total} 件`;
  }

  _updateQuickTags() {
    const container = document.getElementById('quickTags');
    // Show top 6 random popular items not in cart
    const notInCart = PRODUCTS.filter(p => !this.cart.find(i => i.name === p.name));
    const shuffled = notInCart.sort(() => Math.random() - 0.5).slice(0, 6);
    let html = '';
    for (const p of shuffled) {
      html += `<button class="quick-tag" onclick="app.addProduct('${p.name}')">${p.name}</button>`;
    }
    container.innerHTML = html;
  }

  _updateOptimizeBtn() {
    const btn = document.getElementById('optimizeBtn');
    btn.disabled = this.cart.length === 0;
  }

  // --- Result Display ---
  _showResult(result) {
    document.getElementById('resultPlaceholder').style.display = 'none';
    document.getElementById('resultContent').style.display = 'block';

    // Summary cards
    const totalOriginal = this.cart.reduce((s, i) => {
      const p = PRODUCTS.find(pr => pr.name === i.name);
      return s + (p ? p.price * i.quantity : 0);
    }, 0);

    let itemDiscountTotal = 0;
    this.cart.forEach(i => {
      const product = PRODUCTS.find(p => p.name === i.name);
      if (product) {
        itemDiscountTotal += product.price * i.quantity - this.calcItemDiscount(i.name, i.quantity);
      }
    });

    const subtotal = totalOriginal - itemDiscountTotal;
    const fullReduce = this.calcFullReduce(subtotal);
    const finalTotal = subtotal - fullReduce;
    const totalSaved = totalOriginal - finalTotal;

    document.getElementById('summaryDistance').textContent = result.distance;
    document.getElementById('summaryStops').textContent = result.order.length;
    document.getElementById('summarySavings').textContent = '￥' + totalSaved.toFixed(1);
    document.getElementById('summaryTotal').textContent = '￥' + finalTotal.toFixed(1);

    // Route timeline
    this._buildRouteTimeline(result);

    // Cost detail
    this._buildCostDetail({ totalOriginal, itemDiscountTotal, fullReduce, finalTotal, totalSaved });

    // Savings bar
    const savingsBarContainer = document.getElementById('savingsBarContainer');
    if (totalSaved > 0) {
      savingsBarContainer.style.display = 'block';
      const percent = Math.round((totalSaved / totalOriginal) * 100);
      document.getElementById('savingsPercent').textContent = `${percent}% 优惠力度`;
      setTimeout(() => {
        document.getElementById('savingsBarFill').style.width = percent + '%';
      }, 100);
    } else {
      savingsBarContainer.style.display = 'none';
    }
  }

  _buildRouteTimeline(result) {
    const container = document.getElementById('routeTimeline');
    // Build readable steps from path
    const stepNames = [];
    const visited = new Set();
    for (const nodeId of result.path) {
      const name = this.graph.getNodeName(nodeId);
      if (!visited.has(name)) {
        visited.add(name);
        stepNames.push(name);
      }
    }

    let html = '<div class="route-step">';
    html += `<div class="route-node start">🏠 入口</div>`;
    for (let i = 1; i < stepNames.length; i++) {
      const name = stepNames[i];
      let cls = 'route-node';
      if (name === '收银台') cls += ' checkout-node';
      else if (name === '出口') cls += ' exit-node';
      else if (name.includes('通道口')) cls += ' aisle-node';
      html += `<span class="route-arrow">→</span>`;
      html += `<div class="${cls}">${name}</div>`;
    }
    html += '</div>';
    container.innerHTML = html;
  }

  _buildCostDetail(costs) {
    const container = document.getElementById('costDetail');
    let html = '';

    // Per-item breakdown
    for (const item of this.cart) {
      const product = PRODUCTS.find(p => p.name === item.name);
      if (!product) continue;
      const original = product.price * item.quantity;
      const discounted = this.calcItemDiscount(item.name, item.quantity);
      const saved = original - discounted;

      html += `<div class="cost-row">
        <span class="cost-label">${item.name} ×${item.quantity}</span>
        <span class="cost-value">￥${original.toFixed(1)}</span>
      </div>`;

      if (saved > 0) {
        html += `<div class="cost-row discount">
          <span class="cost-label">  └ 单品优惠</span>
          <span class="cost-value">-￥${saved.toFixed(1)}</span>
        </div>`;
      }
    }

    html += `<div class="cost-row">
      <span class="cost-label">单品优惠后小计</span>
      <span class="cost-value">￥${(costs.totalOriginal - costs.itemDiscountTotal).toFixed(1)}</span>
    </div>`;

    if (costs.fullReduce > 0) {
      html += `<div class="cost-row discount">
        <span class="cost-label">  └ 满减优惠 (满100减20)</span>
        <span class="cost-value">-￥${costs.fullReduce.toFixed(1)}</span>
      </div>`;
    }

    if (costs.totalSaved > 0) {
      html += `<div class="cost-row savings">
        <span class="cost-label">总共节省</span>
        <span class="cost-value">￥${costs.totalSaved.toFixed(1)}</span>
      </div>`;
    }

    html += `<div class="cost-row total">
      <span class="cost-label">实付金额</span>
      <span class="cost-value">￥${costs.finalTotal.toFixed(1)}</span>
    </div>`;

    container.innerHTML = html;
  }

  _clearResult() {
    document.getElementById('resultPlaceholder').style.display = 'flex';
    document.getElementById('resultContent').style.display = 'none';
  }

  _animateRouteSteps(order) {
    // Highlight each shelf in order with delay
    order.forEach((shelf, i) => {
      setTimeout(() => {
        this.renderer.highlightNode(shelf);
      }, 300 + i * 200);
    });
  }

  _clearHighlights() {
    this.renderer.clearHighlights();
    this.renderer.clearRoute();
  }

  // --- Search ---
  _initSearch() {
    const input = document.getElementById('searchInput');
    const clearBtn = document.getElementById('searchClear');
    const suggestions = document.getElementById('searchSuggestions');

    input.addEventListener('input', () => {
      const keyword = input.value.trim().toLowerCase();
      clearBtn.style.display = keyword ? 'block' : 'none';

      if (!keyword) {
        suggestions.style.display = 'none';
        return;
      }

      const matches = PRODUCTS.filter(p =>
        p.name.toLowerCase().includes(keyword) ||
        p.shelf.toLowerCase().includes(keyword) ||
        p.category.toLowerCase().includes(keyword)
      );

      if (matches.length === 0) {
        suggestions.style.display = 'none';
        return;
      }

      suggestions.style.display = 'block';
      let html = '';
      for (const p of matches.slice(0, 8)) {
        const inCart = this.cart.find(i => i.name === p.name);
        html += `
          <div class="suggestion-item">
            <div>
              <div class="suggestion-name">${p.name}</div>
              <div class="suggestion-meta">${p.category} · ${p.shelf} · ￥${p.price}</div>
            </div>
            <button class="suggestion-add-btn" onclick="app.addProduct('${p.name}');document.getElementById('searchSuggestions').style.display='none';input.value=''">+</button>
          </div>
        `;
      }
      suggestions.innerHTML = html;
    });

    input.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        suggestions.style.display = 'none';
        input.blur();
      }
    });

    document.addEventListener('click', e => {
      if (!e.target.closest('.search-section')) {
        suggestions.style.display = 'none';
      }
    });

    clearBtn.addEventListener('click', () => {
      input.value = '';
      clearBtn.style.display = 'none';
      suggestions.style.display = 'none';
      input.focus();
    });
  }

  // --- Product Cards (Products tab) ---
  _initProductsTab() {
    const searchInput = document.getElementById('productSearch');
    const categoryTabs = document.getElementById('categoryTabs');
    const grid = document.getElementById('productsGrid');

    // Category tabs
    let tabHtml = `<button class="category-tab active" data-cat="all">全部</button>`;
    for (const cat of CATEGORIES) {
      tabHtml += `<button class="category-tab" data-cat="${cat}">${cat}</button>`;
    }
    categoryTabs.innerHTML = tabHtml;

    categoryTabs.addEventListener('click', e => {
      if (!e.target.classList.contains('category-tab')) return;
      categoryTabs.querySelectorAll('.category-tab').forEach(t => t.classList.remove('active'));
      e.target.classList.add('active');
      this._renderProductCards(e.target.dataset.cat === 'all' ? '' : e.target.dataset.cat, searchInput.value);
    });

    searchInput.addEventListener('input', () => {
      const activeCat = categoryTabs.querySelector('.category-tab.active')?.dataset.cat || 'all';
      this._renderProductCards(
        activeCat === 'all' ? '' : activeCat,
        searchInput.value
      );
    });

    this._renderProductCards('', '');
  }

  _renderProductCards(category, search) {
    const grid = document.getElementById('productsGrid');
    let filtered = PRODUCTS;
    if (category) filtered = filtered.filter(p => p.category === category);
    if (search) {
      const kw = search.toLowerCase();
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(kw) ||
        p.shelf.toLowerCase().includes(kw)
      );
    }

    let html = '';
    for (const p of filtered) {
      const inCart = this.cart.find(i => i.name === p.name);
      const discountBadge = p.discount
        ? `<span class="product-card-discount">${p.discount}</span>`
        : '';
      html += `
        <div class="product-card ${inCart ? 'in-cart' : ''}" data-name="${p.name}">
          <div class="product-card-category">${p.category}</div>
          <div class="product-card-name">${p.name} ${discountBadge}</div>
          <div class="product-card-shelf">📍 ${p.shelf}</div>
          <div class="product-card-bottom">
            <span class="product-card-price">￥${p.price}</span>
            <button class="product-card-add" onclick="event.stopPropagation();app.addProduct('${p.name}')" title="添加到清单">+</button>
          </div>
        </div>
      `;
    }
    grid.innerHTML = html;
  }

  _highlightProductCard(name) {
    const card = document.querySelector(`.product-card[data-name="${name}"]`);
    if (card) {
      card.classList.add('in-cart');
    }
  }

  _unhighlightProductCard(name) {
    const card = document.querySelector(`.product-card[data-name="${name}"]`);
    if (card) {
      card.classList.remove('in-cart');
    }
  }

  // --- Discounts Tab ---
  _initDiscountsTab() {
    const container = document.getElementById('discountCards');
    let html = '';

    const percentDiscounts = DISCOUNT_RULES.filter(d => d.type === 'percent');
    const buy2get1Discounts = DISCOUNT_RULES.filter(d => d.type === 'buy2get1');
    const fullReduceDiscounts = DISCOUNT_RULES.filter(d => d.type === 'full_reduce');

    // Group percent discounts by product
    for (const d of percentDiscounts) {
      html += `
        <div class="discount-card">
          <div class="discount-card-icon percent">🏷️</div>
          <div class="discount-card-content">
            <div class="discount-card-title">${d.product} 享 ${d.value} 折</div>
            <div class="discount-card-desc">单价 × ${d.value / 10} 计算</div>
          </div>
        </div>
      `;
    }

    for (const d of buy2get1Discounts) {
      html += `
        <div class="discount-card">
          <div class="discount-card-icon buy2get1">🎁</div>
          <div class="discount-card-content">
            <div class="discount-card-title">${d.product} 买二送一</div>
            <div class="discount-card-desc">每满3件免费1件</div>
          </div>
        </div>
      `;
    }

    for (const d of fullReduceDiscounts) {
      html += `
        <div class="discount-card">
          <div class="discount-card-icon full_reduce">💸</div>
          <div class="discount-card-content">
            <div class="discount-card-title">全场满${d.threshold}减${d.value}</div>
            <div class="discount-card-desc">单品优惠后，总价达标即可享受</div>
          </div>
        </div>
      `;
    }

    container.innerHTML = html;
  }

  // --- Full Map Tab ---
  _initFullMap() {
    this.fullMapRenderer = new MapRenderer('fullMapSvg');
    this.fullMapRenderer.renderEdges();
    this.fullMapRenderer.renderNodes();
  }

  // --- Toast ---
  _toast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icons = { success: '✅', info: 'ℹ️', warning: '⚠️' };
    toast.innerHTML = `<span>${icons[type] || ''}</span><span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }

  // --- Export ---
  _exportResult() {
    if (!this.currentResult) return;

    const totalOriginal = this.cart.reduce((s, i) => {
      const p = PRODUCTS.find(pr => pr.name === i.name);
      return s + (p ? p.price * i.quantity : 0);
    }, 0);

    let itemDiscountTotal = 0;
    for (const item of this.cart) {
      const product = PRODUCTS.find(p => p.name === item.name);
      if (product) {
        itemDiscountTotal += product.price * item.quantity - this.calcItemDiscount(item.name, item.quantity);
      }
    }
    const subtotal = totalOriginal - itemDiscountTotal;
    const fullReduce = this.calcFullReduce(subtotal);
    const finalTotal = subtotal - fullReduce;
    const totalSaved = totalOriginal - finalTotal;

    const stepNames = [];
    const visited = new Set();
    for (const nodeId of this.currentResult.path) {
      const name = this.graph.getNodeName(nodeId);
      if (!visited.has(name)) {
        visited.add(name);
        stepNames.push(name);
      }
    }

    let text = `购物清单智能优化方案\n`;
    text += `${'═'.repeat(30)}\n\n`;
    text += `【购物清单】\n`;
    for (const item of this.cart) {
      const p = PRODUCTS.find(pr => pr.name === item.name);
      text += `  ${item.name} ×${item.quantity}  ￥${(p ? p.price * item.quantity : 0).toFixed(1)}\n`;
    }
    text += `\n【最优路线】\n`;
    text += `  步行距离: ${this.currentResult.distance} 米\n`;
    text += `  路线: ${stepNames.join(' → ')}\n`;
    text += `\n【费用明细】\n`;
    text += `  商品原价合计:  ￥${totalOriginal.toFixed(1)}\n`;
    if (itemDiscountTotal > 0) text += `  单品优惠:      -￥${itemDiscountTotal.toFixed(1)}\n`;
    if (fullReduce > 0) text += `  满减优惠:      -￥${fullReduce.toFixed(1)}\n`;
    if (totalSaved > 0) text += `  总共节省:      ￥${totalSaved.toFixed(1)}\n`;
    text += `  实付金额:      ￥${finalTotal.toFixed(1)}\n`;

    document.getElementById('exportContent').value = text;
    document.getElementById('exportModal').style.display = 'flex';
  }

  // --- Init ---
  init() {
    this.renderer = new MapRenderer('supermarketSvg');
    this.renderer.renderEdges();
    this.renderer.renderNodes();
    this._initSearch();
    document.getElementById('optimizeBtn').addEventListener('click', () => this.optimize());
    document.getElementById('clearCart').addEventListener('click', () => this.clearCart());
    document.getElementById('resetBtn').addEventListener('click', () => {
      this._clearResult();
      this._clearHighlights();
      this.currentResult = null;
    });
    document.getElementById('exportBtn').addEventListener('click', () => this._exportResult());
    document.getElementById('resetViewBtn').addEventListener('click', () => {
      this._clearHighlights();
      this.renderer.clearRoute();
    });
    document.getElementById('highlightBtn').addEventListener('click', () => {
      if (this.currentResult) {
        this.renderer.clearRoute();
        this.renderer.setNodeNames(this.graph.names);
        this.renderer.renderRoute(this.currentResult.path, null, null);
      } else {
        this._toast('请先优化路线', 'warning');
      }
    });
    document.getElementById('closeModal').addEventListener('click', () => {
      document.getElementById('exportModal').style.display = 'none';
    });
    document.getElementById('copyBtn').addEventListener('click', () => {
      const ta = document.getElementById('exportContent');
      ta.select();
      navigator.clipboard.writeText(ta.value).then(() => {
        this._toast('已复制到剪贴板', 'success');
      });
    });
    document.getElementById('downloadBtn').addEventListener('click', () => {
      const ta = document.getElementById('exportContent');
      const blob = new Blob([ta.value], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = '购物优化方案.txt';
      a.click();
      URL.revokeObjectURL(url);
      this._toast('已下载方案文件', 'success');
    });

    // Nav tabs
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const tab = btn.dataset.tab;
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
        document.getElementById('tab-' + tab).classList.add('active');

        if (tab === 'map' && !this.fullMapRenderer) {
          this._initFullMap();
        }
      });
    });

    this._initProductsTab();
    this._initDiscountsTab();
    this._updateCartCount();
    this._updateQuickTags();
    this._updateOptimizeBtn();
  }
}

const app = new ShoppingApp();
document.addEventListener('DOMContentLoaded', () => app.init());
