// ============================================
// Graph: Dijkstra + Permutation Optimization
// ============================================

class Graph {
  constructor(edges) {
    this.adj = {};
    this.names = [];
    this.nameToId = {};
    this.numNodes = 0;
    this.edges = edges;
    this._build();
  }

  _build() {
    for (const [from, to, dist] of this.edges) {
      this.addEdge(from, to, dist);
    }
  }

  addNode(name) {
    if (this.nameToId.hasOwnProperty(name)) return this.nameToId[name];
    const id = this.numNodes++;
    this.adj[id] = [];
    this.names.push(name);
    this.nameToId[name] = id;
    return id;
  }

  addEdge(from, to, dist) {
    const u = this.addNode(from);
    const v = this.addNode(to);
    this.adj[u].push({ node: v, dist });
    this.adj[v].push({ node: u, dist });
  }

  getNodeName(id) {
    return this.names[id];
  }

  dijkstra(src, dest) {
    const INF = Infinity;
    const dist = new Array(this.numNodes).fill(INF);
    const prev = new Array(this.numNodes).fill(-1);
    const visited = new Array(this.numNodes).fill(false);

    dist[src] = 0;
    const pq = [{ dist: 0, node: src }];

    while (pq.length > 0) {
      pq.sort((a, b) => a.dist - b.dist);
      const { dist: d, node: u } = pq.shift();
      if (visited[u]) continue;
      visited[u] = true;
      if (u === dest) break;
      for (const { node: v, dist: w } of this.adj[u]) {
        if (!visited[v] && dist[u] + w < dist[v]) {
          dist[v] = dist[u] + w;
          prev[v] = u;
          pq.push({ dist: dist[v], node: v });
        }
      }
    }

    if (dist[dest] === INF) return { path: [], distance: INF };

    const path = [];
    for (let v = dest; v !== -1; v = prev[v]) path.push(v);
    path.reverse();
    return { path, distance: dist[dest] };
  }

  dijkstraMulti(src, dests) {
    if (dests.length === 0) return { path: [], distance: 0 };
    let fullPath = [];
    let totalDist = 0;
    let current = src;
    for (const dest of dests) {
      const r = this.dijkstra(current, dest);
      if (r.distance === INF) return { path: [], distance: INF };
      if (fullPath.length > 0) {
        fullPath = fullPath.concat(r.path.slice(1));
      } else {
        fullPath = r.path;
      }
      totalDist += r.distance;
      current = dest;
    }
    return { path: fullPath, distance: totalDist };
  }

  getAllPermutations(arr) {
    if (arr.length <= 1) return [arr];
    const result = [];
    for (let i = 0; i < arr.length; i++) {
      const rest = [...arr.slice(0, i), ...arr.slice(i + 1)];
      const perms = this.getAllPermutations(rest);
      for (const p of perms) result.push([arr[i], ...p]);
    }
    return result;
  }

  findBestRoute(shoppingList) {
    // collect unique shelf nodes from shopping list
    const shelfNodes = [];
    for (const item of shoppingList) {
      const product = PRODUCTS.find(p => p.name === item.name);
      if (product && !shelfNodes.includes(product.shelf)) {
        shelfNodes.push(product.shelf);
      }
    }
    if (shelfNodes.length === 0) return { path: [], distance: 0, order: [] };

    const permutations = this.getAllPermutations(shelfNodes);
    const entranceId = this.nameToId['入口'];
    let bestOrder = shelfNodes;
    let bestDist = Infinity;

    for (const order of permutations) {
      const destIds = order.map(s => this.nameToId[s]);
      const result = this.dijkstraMulti(entranceId, destIds);
      if (result.distance < bestDist) {
        bestDist = result.distance;
        bestOrder = order;
      }
    }

    // Build full path: entrance → shelves in bestOrder → checkout → exit
    const destIds = bestOrder.map(s => this.nameToId[s]);
    const routeToCheckouts = this.dijkstraMulti(entranceId, destIds);
    const checkoutId = this.nameToId['收银台'];
    const exitId = this.nameToId['出口'];

    const pathToCheckout = routeToCheckouts.path;
    const fromCheckout = this.dijkstra(checkoutId, exitId);

    const fullPath = [...pathToCheckout, ...fromCheckout.path];
    const totalDist = routeToCheckouts.distance + fromCheckout.distance;

    return {
      path: fullPath,
      distance: totalDist,
      order: bestOrder
    };
  }
}
