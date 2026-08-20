// ============================================
// Renderer: SVG Map Drawing
// ============================================

class MapRenderer {
  constructor(svgId) {
    this.svg = document.getElementById(svgId);
    this.nodes = MAP_CONFIG.nodes;
    this.edges = MAP_CONFIG.edges;
    this._init();
  }

  _init() {
    this.svg.innerHTML = this._getDefs();
  }

  _getDefs() {
    return `
      <defs>
        <filter id="glow-${this.svg.id}">
          <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
          <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <filter id="shadow-${this.svg.id}">
          <feDropShadow dx="0" dy="2" stdDeviation="4" flood-opacity="0.12"/>
        </filter>
        <linearGradient id="pathGrad-${this.svg.id}" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" style="stop-color:#6366f1"/>
          <stop offset="100%" style="stop-color:#8b5cf6"/>
        </linearGradient>
        <marker id="arrow-${this.svg.id}" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
          <polygon points="0 0, 8 3, 0 6" fill="#6366f1"/>
        </marker>
      </defs>
    `;
  }

  // Color for node type
  _typeColor(type) {
    switch (type) {
      case 'entrance': return '#10b981';
      case 'aisle':    return '#6366f1';
      case 'shelf':    return '#f59e0b';
      case 'checkout': return '#ef4444';
      default: return '#94a3b8';
    }
  }

  renderEdges() {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'map-edges');
    for (const [from, to] of this.edges) {
      const a = this.nodes[from];
      const b = this.nodes[to];
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', a.x);
      line.setAttribute('y1', a.y);
      line.setAttribute('x2', b.x);
      line.setAttribute('y2', b.y);
      line.setAttribute('stroke', '#cbd5e1');
      line.setAttribute('stroke-width', '3');
      line.setAttribute('stroke-linecap', 'round');
      g.appendChild(line);
    }
    this.svg.appendChild(g);
    return g;
  }

  renderNodes(highlighted = new Set()) {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'map-nodes');

    for (const [name, node] of Object.entries(this.nodes)) {
      const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      group.setAttribute('class', 'map-node-group');
      group.setAttribute('data-name', name);
      group.setAttribute('transform', `translate(${node.x}, ${node.y})`);

      const w = name.length > 4 ? 72 : 56;
      const h = name.length > 4 ? 52 : 44;
      const color = this._typeColor(node.type);

      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('class', 'map-node-rect');
      rect.setAttribute('x', -w / 2);
      rect.setAttribute('y', -h / 2);
      rect.setAttribute('width', w);
      rect.setAttribute('height', h);
      rect.setAttribute('rx', '10');
      rect.setAttribute('ry', '10');
      rect.setAttribute('fill', highlighted.has(name) ? '#8b5cf6' : color);
      rect.setAttribute('filter', 'url(#shadow-' + this.svg.id + ')');
      if (highlighted.has(name)) {
        rect.setAttribute('stroke', '#fff');
        rect.setAttribute('stroke-width', '3');
      }

      const label = name.replace(/-(.+)$/, '\n$1');
      const lines = label.split('\n');
      const textG = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      textG.setAttribute('text-anchor', 'middle');
      textG.setAttribute('dominant-baseline', 'middle');
      textG.setAttribute('fill', '#ffffff');
      textG.setAttribute('font-size', name.length > 4 ? '10' : '11');
      textG.setAttribute('font-weight', '600');
      textG.setAttribute('font-family', "'Inter', 'Noto Sans SC', sans-serif");

      lines.forEach((line, i) => {
        const tspan = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
        tspan.setAttribute('x', '0');
        tspan.setAttribute('dy', i === 0 ? '-0.3em' : '1.1em');
        tspan.textContent = line;
        textG.appendChild(tspan);
      });

      group.appendChild(rect);
      group.appendChild(textG);

      // Click to add product (if shelf node)
      if (node.type === 'shelf') {
        group.addEventListener('click', () => {
          const product = PRODUCTS.find(p => p.shelf === name);
          if (product) {
            window.optimizer.addProduct(product.name);
          }
        });
        group.style.cursor = 'pointer';
      }

      g.appendChild(group);
    }
    this.svg.appendChild(g);
    return g;
  }

  renderRoute(path, edgeGroup, nodeGroup) {
    // Remove old route
    this.svg.querySelectorAll('.map-route').forEach(el => el.remove());

    if (!path || path.length < 2) return;

    const routeG = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    routeG.setAttribute('class', 'map-route');

    // Draw path lines
    let d = '';
    for (let i = 0; i < path.length; i++) {
      const nodeId = path[i];
      const name = this.svg._nodeNames[nodeId];
      const node = this.nodes[name];
      if (!node) continue;
      if (i === 0) {
        d += `M ${node.x} ${node.y}`;
      } else {
        d += ` L ${node.x} ${node.y}`;
      }
    }

    const pathEl = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    pathEl.setAttribute('d', d);
    pathEl.setAttribute('fill', 'none');
    pathEl.setAttribute('stroke', 'url(#pathGrad-' + this.svg.id + ')');
    pathEl.setAttribute('stroke-width', '5');
    pathEl.setAttribute('stroke-linecap', 'round');
    pathEl.setAttribute('stroke-linejoin', 'round');
    pathEl.setAttribute('filter', 'url(#glow-' + this.svg.id + ')');
    pathEl.style.strokeDasharray = '1000';
    pathEl.style.strokeDashoffset = '1000';
    pathEl.style.transition = 'stroke-dashoffset 1s ease';
    routeG.appendChild(pathEl);

    // Animate
    requestAnimationFrame(() => {
      pathEl.style.strokeDashoffset = '0';
    });

    // Draw step markers
    const stepNames = [];
    for (const nodeId of path) {
      const name = this.svg._nodeNames[nodeId];
      if (name && !stepNames.includes(name)) stepNames.push(name);
    }

    stepNames.forEach((name, i) => {
      const node = this.nodes[name];
      if (!node) return;

      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', node.x);
      circle.setAttribute('cy', node.y);
      circle.setAttribute('r', '8');
      circle.setAttribute('fill', '#6366f1');
      circle.setAttribute('stroke', '#fff');
      circle.setAttribute('stroke-width', '2');
      routeG.appendChild(circle);

      // Step number badge
      const badge = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      badge.setAttribute('cx', node.x);
      badge.setAttribute('cy', node.y - 22);
      badge.setAttribute('r', '11');
      badge.setAttribute('fill', i === 0 ? '#10b981' : i === stepNames.length - 1 ? '#ef4444' : '#6366f1');
      routeG.appendChild(badge);

      const badgeText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      badgeText.setAttribute('x', node.x);
      badgeText.setAttribute('y', node.y - 18);
      badgeText.setAttribute('text-anchor', 'middle');
      badgeText.setAttribute('fill', 'white');
      badgeText.setAttribute('font-size', '10');
      badgeText.setAttribute('font-weight', '700');
      badgeText.textContent = i + 1;
      routeG.appendChild(badgeText);
    });

    this.svg.appendChild(routeG);
  }

  clearRoute() {
    this.svg.querySelectorAll('.map-route').forEach(el => el.remove());
  }

  highlightNode(name) {
    const group = this.svg.querySelector(`[data-name="${name}"]`);
    if (group) {
      group.querySelector('.map-node-rect').setAttribute('stroke', '#8b5cf6');
      group.querySelector('.map-node-rect').setAttribute('stroke-width', '3');
    }
  }

  clearHighlights() {
    this.svg.querySelectorAll('.map-node-group').forEach(g => {
      const rect = g.querySelector('.map-node-rect');
      rect.removeAttribute('stroke');
      rect.removeAttribute('stroke-width');
      const node = g.getAttribute('data-name');
      const color = this._typeColor(this.nodes[node]?.type);
      rect.setAttribute('fill', color);
    });
  }

  setNodeNames(names) {
    this.svg._nodeNames = names;
  }
}
