# 购物清单智能优化器 - 代码详解与答辩指南

## 目录
1. [头文件与基础定义](#1-头文件与基础定义)
2. [数据结构定义](#2-数据结构定义)
3. [超市地图类 (SupermarketMap)](#3-超市地图类)
4. [购物优化器类 (ShoppingOptimizer)](#4-购物优化器类)
5. [主函数与交互](#5-主函数与交互)
6. [答辩常见问题](#6-答辩常见问题)

---

## 1. 头文件与基础定义

### 1.1 头文件引入
```cpp
#include <iostream>     // 输入输出流，用于cout/cin
#include <vector>       // 动态数组，存储列表数据
#include <string>       // 字符串处理
#include <unordered_map>// 哈希表，O(1)快速查找
#include <queue>        // 队列和优先队列
#include <algorithm>    // 算法库，排序、查找等
#include <limits>       // 数值极限，用于定义INF
#include <iomanip>      // 输出格式化，setw/setprecision
#include <functional>   // 函数对象，用于priority_queue比较器
#include <sstream>      // 字符串流（备用）
```

**答辩要点**：为什么选择这些头文件？
- `unordered_map` 而非 `map`：哈希表查找O(1)，红黑树查找O(log n)
- `priority_queue`：Dijkstra算法需要每次取最小距离节点
- `vector` 而非数组：动态扩容，适应不确定的节点数量

### 1.2 全局常量
```cpp
const int INF = 1e9;  // 定义无穷大 = 10亿
```

**原理**：INF用于初始化距离数组，表示"尚未到达"或"不可达"。选择1e9是因为实际距离不可能超过这个值。

---

## 2. 数据结构定义

### 2.1 Position 结构体
```cpp
struct Position {
    int x, y;  // 二维坐标
    bool operator==(const Position& o) const { 
        return x == o.x && y == o.y; 
    }
};
```

**作用**：表示超市内的位置坐标，便于扩展为图形化界面。
**重载运算符**：`operator==` 允许直接用 `==` 比较两个Position对象。

### 2.2 Product 结构体
```cpp
struct Product {
    string name;      // 商品名称，如"乐事薯片"
    string category;  // 分类，如"零食"、"饮料"
    double price;     // 单价
    Position pos;     // 位置坐标（备用）
    int shelfId;      // 货架节点ID（对应图中的节点编号）
};
```

**设计思想**：
- `shelfId` 是核心字段，将商品与图节点关联
- 通过 `products[name].shelfId` 可以快速找到商品所在位置

### 2.3 Discount 结构体
```cpp
struct Discount {
    string type;       // 优惠类型："percent"(折扣), "buy2get1"(买二送一), "full_reduce"(满减)
    double value;      // 优惠值：折扣力度/满减金额
    int minQuantity;   // 最低数量要求
    double threshold;  // 满减门槛（如满100减20）
    string productName;// 适用商品名，空字符串表示全场
};
```

**优惠类型说明**：
| 类型 | value含义 | 使用场景 |
|------|----------|---------|
| percent | 折扣数（8.0=8折） | 指定商品打折 |
| buy2get1 | 不使用 | 买N送1，minQuantity=3 |
| full_reduce | 减免金额 | 满threshold减value |

### 2.4 PathResult 结构体
```cpp
struct PathResult {
    vector<int> path;  // 路径节点序列
    int distance;      // 总距离
};
```

**作用**：封装Dijkstra算法的返回结果，包含完整路径和距离。

---

## 3. 超市地图类 (SupermarketMap)

### 3.1 类成员变量
```cpp
class SupermarketMap {
private:
    int numNodes;                                    // 节点总数
    vector<vector<pair<int, int>>> adj;              // 邻接表：adj[u] = {(v, w), ...}
    vector<string> nodeNames;                        // 节点名称：nodeNames[id] = "入口"
    unordered_map<string, int> nameToNode;           // 名称到ID的映射：nameToNode["入口"] = 0
};
```

**数据结构选择**：
- **邻接表** `adj`：稀疏图存储，空间复杂度O(V+E)
- **哈希表** `nameToNode`：名称查找O(1)，快速定位节点

**邻接表示例**：
```
假设: addEdge("入口", "A通道口", 3)
则: adj[0] = {(1, 3)}   // 节点0(入口)连接到节点1(A通道口)，距离3
    adj[1] = {(0, 3)}   // 节点1(A通道口)连接到节点0(入口)，距离3（无向图）
```

### 3.2 构造函数
```cpp
SupermarketMap() : numNodes(0), adj() {}
```

**初始化列表**：`numNodes(0)` 初始化节点数为0，`adj()` 初始化空邻接表。

### 3.3 addNode 方法
```cpp
int addNode(const string& name) {
    if (nameToNode.count(name)) return nameToNode[name];  // 已存在则返回ID
    int id = numNodes++;           // 分配新ID
    adj.emplace_back();            // 邻接表增加空向量
    nodeNames.push_back(name);     // 记录名称
    nameToNode[name] = id;         // 建立名称->ID映射
    return id;
}
```

**原理**：
1. 先检查节点是否已存在，避免重复添加
2. 新节点ID为当前numNodes，然后自增
3. `emplace_back()` 比 `push_back()` 更高效，直接在末尾构造

**时间复杂度**：O(1)（哈希表插入）

### 3.4 addEdge 方法
```cpp
void addEdge(const string& from, const string& to, int dist) {
    int u = addNode(from);  // 获取起点ID（不存在则创建）
    int v = addNode(to);    // 获取终点ID（不存在则创建）
    adj[u].push_back({v, dist});  // u -> v
    adj[v].push_back({u, dist});  // v -> u（无向图）
}
```

**原理**：
- 无向图：每条边需要添加两次（u->v 和 v->u）
- 自动创建节点：调用 `addNode` 确保节点存在

**示例流程**：
```
addEdge("入口", "A通道口", 3)
1. addNode("入口") -> id=0
2. addNode("A通道口") -> id=1
3. adj[0].push_back({1, 3})  // 入口 -> A通道口，距离3
4. adj[1].push_back({0, 3})  // A通道口 -> 入口，距离3
```

### 3.5 Dijkstra算法（核心）

```cpp
PathResult dijkstra(int src, int dest) {
    // 1. 初始化距离数组，所有节点距离设为无穷大
    vector<int> dist(numNodes, INF);
    
    // 2. 前驱数组，用于重建路径
    vector<int> prev(numNodes, -1);
    
    // 3. 优先队列（最小堆），存储 {距离, 节点ID}
    priority_queue<pair<int, int>, vector<pair<int, int>>, greater<>> pq;
    
    // 4. 起点距离设为0
    dist[src] = 0;
    pq.push({0, src});
    
    // 5. 主循环：每次取出距离最小的节点
    while (!pq.empty()) {
        auto [d, u] = pq.top();  // 结构化绑定，d=距离, u=节点ID
        pq.pop();
        
        // 6. 跳过已处理的旧记录（重要优化）
        if (d > dist[u]) continue;
        
        // 7. 到达终点，提前结束
        if (u == dest) break;
        
        // 8. 松弛操作：尝试更新邻居距离
        for (auto [v, w] : adj[u]) {  // v=邻居节点, w=边权重
            if (dist[u] + w < dist[v]) {  // 发现更短路径
                dist[v] = dist[u] + w;    // 更新距离
                prev[v] = u;              // 记录前驱
                pq.push({dist[v], v});    // 加入优先队列
            }
        }
    }
    
    // 9. 重建路径
    PathResult result;
    result.distance = dist[dest];
    if (dist[dest] == INF) return result;  // 不可达
    
    // 从终点回溯到起点
    for (int v = dest; v != -1; v = prev[v])
        result.path.push_back(v);
    
    // 反转得到正序路径
    reverse(result.path.begin(), result.path.end());
    return result;
}
```

**Dijkstra算法原理**：
1. **贪心策略**：每次选择距离最小的未访问节点
2. **松弛操作**：如果通过当前节点u到达v更短，则更新v的距离
3. **优先队列**：保证每次取到的是当前最短距离节点

**时间复杂度分析**：
- 朴素实现：O(V²)
- 优先队列优化：O((V+E) log V)
- 本项目：使用 `priority_queue`，适合稀疏图

**关键点解释**：
- `if (d > dist[u]) continue;`：跳过过时的记录，因为节点u可能被多次加入队列
- `prev` 数组：记录每个节点的前驱，用于最后重建路径

### 3.6 多点路径优化
```cpp
PathResult dijkstra(int src, const vector<int>& dests) {
    if (dests.empty()) return {{}, 0};
    
    vector<int> order = dests;  // 复制一份用于排列
    vector<int> fullPath;       // 完整路径
    int totalDist = 0;          // 总距离
    int current = src;          // 当前位置
    
    // 按顺序计算每段路径
    for (int dest : order) {
        auto pr = dijkstra(current, dest);  // 计算当前到下一个目标的最短路径
        if (pr.distance == INF) return {{}, INF};
        
        // 拼接路径（避免重复起点）
        if (!fullPath.empty()) {
            fullPath.insert(fullPath.end(), pr.path.begin() + 1, pr.path.end());
        } else {
            fullPath = pr.path;
        }
        
        totalDist += pr.distance;
        current = dest;  // 移动到下一个起点
    }
    return {fullPath, totalDist};
}
```

**原理**：将多点路径分解为多个单点路径的组合。
- `pr.path.begin() + 1`：跳过每段的起点，避免重复

---

## 4. 购物优化器类 (ShoppingOptimizer)

### 4.1 类成员变量
```cpp
class ShoppingOptimizer {
private:
    SupermarketMap map;                    // 超市地图（图结构）
    unordered_map<string, Product> products; // 商品信息（哈希表）
    vector<Discount> discounts;            // 优惠列表
    int entranceNode;                      // 入口节点ID
};
```

### 4.2 初始化超市地图
```cpp
void initSupermarket() {
    entranceNode = map.addNode("入口");
    
    // 主通道 (水平方向)
    map.addEdge("入口", "A通道口", 3);
    map.addEdge("A通道口", "B通道口", 8);
    map.addEdge("B通道口", "C通道口", 8);
    map.addEdge("C通道口", "D通道口", 8);
    
    // A通道 (零食饮料) - 垂直方向
    map.addEdge("A通道口", "A1-薯片区", 4);
    map.addEdge("A1-薯片区", "A2-饼干区", 5);
    map.addEdge("A2-饼干区", "A3-饮料区", 5);
    map.addEdge("A3-饮料区", "A4-乳品区", 5);
    
    // ... 其他通道类似 ...
    
    // 收银台 - 连接到所有通道口
    map.addEdge("A通道口", "收银台", 6);
    map.addEdge("B通道口", "收银台", 6);
    map.addEdge("C通道口", "收银台", 6);
    map.addEdge("D通道口", "收银台", 6);
    map.addEdge("收银台", "出口", 3);
}
```

**设计思想**：
- 通道口之间距离8米，通道内货架间距5米
- 收银台连接所有通道口，方便结账
- 形成一个连通图，任意两点可达

### 4.3 初始化商品信息
```cpp
void initProducts() {
    // Lambda表达式：简化商品添加
    auto addProduct = [&](const string& name, const string& cat, 
                          double price, const string& shelf) {
        Product p;
        p.name = name;
        p.category = cat;
        p.price = price;
        p.shelfId = map.getNode(shelf);  // 获取货架节点ID
        p.pos = {0, 0};
        products[name] = p;  // 存入哈希表
    };
    
    addProduct("乐事薯片", "零食", 8.9, "A1-薯片区");
    addProduct("可口可乐", "饮料", 3.5, "A3-饮料区");
    // ... 其他商品 ...
}
```

**Lambda表达式**：
- `[&]`：捕获所有外部变量的引用
- 作用：封装重复的添加逻辑，避免代码冗余

**哈希表操作**：
- `products[name] = p`：如果name不存在则插入，存在则覆盖
- 时间复杂度：O(1)

### 4.4 初始化优惠活动
```cpp
void initDiscounts() {
    discounts.push_back({"percent", 8.0, 1, 0, "可口可乐"});      // 可乐8折
    discounts.push_back({"buy2get1", 0, 3, 0, "乐事薯片"});       // 薯片买二送一
    discounts.push_back({"full_reduce", 20, 1, 100, ""});          // 全场满100减20
    discounts.push_back({"full_reduce", 10, 1, 60, ""});           // 全场满60减10
    // ...
}
```

**优惠数据结构**：
- `percent` 类型：value=8.0 表示8折（乘以0.8）
- `buy2get1` 类型：minQuantity=3 表示买3件送1件
- `full_reduce` 类型：threshold=100, value=20 表示满100减20

### 4.5 单品优惠计算
```cpp
double calcItemDiscount(const string& name, int qty, double unitPrice) {
    double total = unitPrice * qty;  // 原价
    
    for (auto& d : discounts) {
        // 跳过不适用的优惠
        if (!d.productName.empty() && d.productName != name) continue;
        
        if (d.type == "percent") {
            // 折扣：总价 = 单价 × 数量 × 折扣率
            total = unitPrice * qty * d.value / 10.0;
        } else if (d.type == "buy2get1" && qty >= d.minQuantity) {
            // 买二送一：免费数量 = 购买数量 / 最低数量
            int free = qty / d.minQuantity;
            total = unitPrice * (qty - free);
        }
    }
    return total;
}
```

**算法原理**：
- **折扣计算**：`d.value / 10.0` 将8.0转换为0.8
- **买二送一**：买3送1，即买4件只付3件钱
  - 例：买5件，`free = 5/3 = 1`，实付4件钱

### 4.6 满减优惠计算
```cpp
double calcFullReduce(double total) {
    double result = total;
    
    for (auto& d : discounts) {
        // 跳过指定商品的满减（只处理全场满减）
        if (d.type == "full_reduce" && !d.productName.empty()) continue;
        
        if (d.type == "full_reduce" && total >= d.threshold) {
            result = total - d.value;  // 减去优惠金额
            break;  // 只应用一次满减
        }
    }
    return result;
}
```

**设计要点**：
- `break` 确保只应用一次满减（实际中可能有多档满减）
- `productName.empty()` 判断是否为全场优惠

### 4.7 最优路线搜索
```cpp
vector<int> findBestRoute(const vector<string>& shoppingList) {
    // 1. 收集需要访问的货架节点（去重）
    vector<int> shelfNodes;
    for (auto& name : shoppingList) {
        if (products.count(name)) {
            int node = products[name].shelfId;
            if (find(shelfNodes.begin(), shelfNodes.end(), node) == shelfNodes.end()) {
                shelfNodes.push_back(node);
            }
        }
    }
    
    // 2. 穷举所有排列，找最短路径
    vector<int> bestOrder = shelfNodes;
    int bestDist = INF;
    
    sort(shelfNodes.begin(), shelfNodes.end());
    do {
        auto result = map.dijkstra(entranceNode, shelfNodes);
        if (result.distance < bestDist) {
            bestDist = result.distance;
            bestOrder = shelfNodes;
        }
    } while (next_permutation(shelfNodes.begin(), shelfNodes.end()));
    
    return bestOrder;
}
```

**算法分析**：
- **时间复杂度**：O(n! × Dijkstra)，n为货架数量
- **空间复杂度**：O(n)
- **适用条件**：n ≤ 8（否则排列数爆炸）

**next_permutation 原理**：
- 生成下一个字典序排列
- 配合 `do-while` 遍历所有排列
- 示例：[1,2,3] → [1,3,2] → [2,1,3] → [2,3,1] → [3,1,2] → [3,2,1]

---

## 5. 主函数与交互

### 5.1 主菜单
```cpp
int main() {
    ShoppingOptimizer optimizer;  // 创建优化器对象
    int choice;
    
    do {
        cout << "╔══════════════════════════════════════╗" << endl;
        cout << "║     购物清单智能优化器 v1.0          ║" << endl;
        // ... 菜单选项 ...
        cout << "请选择 > ";
        cin >> choice;
        cin.ignore();  // 清除输入缓冲区的换行符
        
        switch (choice) {
            case 1: optimizer.showMap(); break;
            case 2: optimizer.showAllProducts(); break;
            case 3: optimizer.showDiscounts(); break;
            case 4: optimizer.optimizeShopping(); break;
            case 0: cout << "感谢使用，再见！" << endl; break;
            default: cout << "无效选择，请重试" << endl;
        }
    } while (choice != 0);
    
    return 0;
}
```

**cin.ignore() 的作用**：
- `cin >> choice` 只读取数字，留下换行符在缓冲区
- 下一个 `getline(cin, input)` 会读到空字符串
- `cin.ignore()` 清除这个换行符

### 5.2 购物优化流程
```cpp
void optimizeShopping() {
    // 1. 读取购物清单
    vector<string> shoppingList;
    string input;
    while (true) {
        cout << "> ";
        getline(cin, input);  // 读取整行
        if (input.empty()) break;  // 空行结束
        
        if (products.count(input)) {
            shoppingList.push_back(input);
        } else {
            cout << "未找到商品" << endl;
        }
    }
    
    // 2. 去重统计数量
    unordered_map<string, int> itemCount;
    for (auto& name : shoppingList) itemCount[name]++;
    
    // 3. 计算优惠
    double originalTotal = 0;
    for (auto& [name, qty] : itemCount) {
        originalTotal += products[name].price * qty;
    }
    
    // 4. 计算最优路线
    vector<int> bestOrder = findBestRoute(shoppingList);
    auto routeResult = map.dijkstra(entranceNode, bestOrder);
    
    // 5. 输出结果
    // ...
}
```

**数据流**：
```
用户输入 → shoppingList(原始列表) → itemCount(去重统计) → 路线优化 → 结果输出
```

---

## 6. 答辩常见问题

### Q1: 为什么选择邻接表而不是邻接矩阵？
**A**: 超市地图是稀疏图（边数远小于V²），邻接表空间复杂度O(V+E)，邻接矩阵O(V²)。本项目有22个节点、40+条边，邻接表更高效。

### Q2: Dijkstra算法的时间复杂度是多少？
**A**: 使用优先队列优化后为O((V+E)logV)。本项目V=22，E≈40，实际运行很快。

### Q3: 全排列优化的时间复杂度如何？
**A**: O(n!×Dijkstra)。当商品少于8个时可行（8!=40320），超过则需要启发式算法（如模拟退火、遗传算法）。

### Q4: 哈希表的作用是什么？
**A**: 两个核心用途：
1. `nameToNode`：O(1)将节点名称转换为ID
2. `products`：O(1)根据商品名查找信息

### Q5: 为什么使用优先队列？
**A**: Dijkstra算法每次需要取距离最小的节点，优先队列（最小堆）支持O(logn)的插入和取最小值操作。

### Q6: 优惠系统如何扩展？
**A**: 可以添加：
1. 优惠券系统（Discount增加couponId字段）
2. 会员折扣（增加用户等级）
3. 时段优惠（增加时间条件）

### Q7: 项目有什么局限性？
**A**:
1. 全排列优化只适合少量商品
2. 地图是静态的，不支持动态更新
3. 优惠规则比较简单，未实现组合优化

### Q8: 如何进一步优化？
**A**:
1. 大量商品时使用遗传算法/模拟退火
2. 添加图形界面（Qt/SFML）
3. 实现数据持久化（文件存储）
4. 支持动态地图和实时优惠

---

## 附录：数据结构总结

| 数据结构 | 用途 | 时间复杂度 |
|---------|------|-----------|
| 邻接表 | 图存储 | 空间O(V+E) |
| 哈希表 | 快速查找 | 查找O(1) |
| 优先队列 | Dijkstra | 插入/删除O(logV) |
| 动态数组 | 路径存储 | 随机访问O(1) |
| 结构体 | 数据封装 | - |

---

## 附录：算法总结

| 算法 | 用途 | 时间复杂度 |
|------|------|-----------|
| Dijkstra | 最短路径 | O((V+E)logV) |
| 全排列 | 路线优化 | O(n!×Dijkstra) |
| 贪心算法 | 优惠计算 | O(D) |
| 松弛操作 | 路径更新 | O(1) |

---

*本文档用于数据结构课程设计学习和答辩准备*
