#include <iostream>
#include <vector>
#include <string>
#include <unordered_map>
#include <queue>
#include <algorithm>
#include <limits>
#include <iomanip>
#include <functional>
#include <sstream>
#include <windows.h>

using namespace std;

const int INF = 1e9;

struct Position {
    int x, y;
    bool operator==(const Position& o) const { return x == o.x && y == o.y; }
};

struct Product {
    string name;
    string category;
    double price;
    Position pos;
    int shelfId;
};

struct Discount {
    string type;       // "percent", "buy2get1", "full_reduce"
    double value;      // 折扣值: 百分比/满减额
    int minQuantity;   // 最低数量
    double threshold;  // 满减门槛
    string productName; // 适用商品，空表示全场
};

struct ShoppingItem {
    string productName;
    int quantity;
    bool operator<(const ShoppingItem& o) const { return productName < o.productName; }
};

struct PathResult {
    vector<int> path;
    int distance;
};

class SupermarketMap {
private:
    int numNodes;
    vector<vector<pair<int, int>>> adj; // {neighbor, distance}
    vector<string> nodeNames;
    unordered_map<string, int> nameToNode;

public:
    SupermarketMap() : numNodes(0), adj() {}

    int addNode(const string& name) {
        if (nameToNode.count(name)) return nameToNode[name];
        int id = numNodes++;
        adj.emplace_back();
        nodeNames.push_back(name);
        nameToNode[name] = id;
        return id;
    }

    void addEdge(const string& from, const string& to, int dist) {
        int u = addNode(from);
        int v = addNode(to);
        adj[u].push_back({v, dist});
        adj[v].push_back({u, dist});
    }

    int getNodeCount() const { return numNodes; }
    string getNodeName(int id) const { return nodeNames[id]; }
    int getNode(const string& name) const {
        auto it = nameToNode.find(name);
        return it != nameToNode.end() ? it->second : -1;
    }
//寻找最短路径
    PathResult dijkstra(int src, int dest) {
        vector<int> dist(numNodes, INF);
        vector<int> prev(numNodes, -1);
        priority_queue<pair<int, int>, vector<pair<int, int>>, greater<>> pq;

        dist[src] = 0;
        pq.push({0, src});

        while (!pq.empty()) {
            auto [d, u] = pq.top(); pq.pop();//d当前预估到起点的距离，u图的顶点编号
            if (d > dist[u]) continue;
            if (u == dest) break;
            for (auto [v, w] : adj[u]) {//v，相邻节点，w，边u->v的权重,adj[u]是一个pair<int,int>的邻接表，存储了u的所有邻居节点和对应的边权重
                if (dist[u] + w < dist[v]) {
                    dist[v] = dist[u] + w;
                    prev[v] = u;
                    pq.push({dist[v], v});
                }
            }
        }
//路径重建
        PathResult result;
        result.distance = dist[dest];//dest目标节点
        if (dist[dest] == INF) return result;

        for (int v = dest; v != -1; v = prev[v])
            result.path.push_back(v);
        reverse(result.path.begin(), result.path.end());
        return result;
    }
//多点重载
    PathResult dijkstra(int src, const vector<int>& dests) {
        if (dests.empty()) return {{}, 0};

        vector<int> order = dests;
        vector<int> fullPath;
        int totalDist = 0;
        int current = src;

        for (int dest : order) {
            auto pr = dijkstra(current, dest);//pr局部临时变量
            if (pr.distance == INF) return {{}, INF};
            if (!fullPath.empty()) {
                fullPath.insert(fullPath.end(), pr.path.begin() + 1, pr.path.end());
            } else {
                fullPath = pr.path;
            }
            totalDist += pr.distance;
            current = dest;
        }
        return {fullPath, totalDist};
    }

    void printPath(const vector<int>& path) {
        for (int i = 0; i < (int)path.size(); i++) {
            cout << nodeNames[path[i]];
            if (i < (int)path.size() - 1) cout << " -> ";
        }
    }
};

class ShoppingOptimizer {
private:
    SupermarketMap map;
    unordered_map<string, Product> products;
    vector<Discount> discounts;
    int entranceNode;//入口节点

    void initSupermarket() {
        entranceNode = map.addNode("入口");

        // 主通道 (水平)
        map.addEdge("入口", "A通道口", 3);
        map.addEdge("A通道口", "B通道口", 8);
        map.addEdge("B通道口", "C通道口", 8);
        map.addEdge("C通道口", "D通道口", 8);

        // A通道 (零食饮料)
        map.addEdge("A通道口", "A1-薯片区", 4);
        map.addEdge("A1-薯片区", "A2-饼干区", 5);
        map.addEdge("A2-饼干区", "A3-饮料区", 5);
        map.addEdge("A3-饮料区", "A4-乳品区", 5);

        // B通道 (日用品)
        map.addEdge("B通道口", "B1-洗护区", 4);
        map.addEdge("B1-洗护区", "B2-纸品区", 5);
        map.addEdge("B2-纸品区", "B3-清洁区", 5);
        map.addEdge("B3-清洁区", "B4-厨具区", 5);

        // C通道 (生鲜)
        map.addEdge("C通道口", "C1-水果区", 4);
        map.addEdge("C1-水果区", "C2-蔬菜区", 5);
        map.addEdge("C2-蔬菜区", "C3-肉类区", 5);
        map.addEdge("C3-肉类区", "C4-水产区", 5);

        // D通道 (粮油调味)
        map.addEdge("D通道口", "D1-米面区", 4);
        map.addEdge("D1-米面区", "D2-食用油区", 5);
        map.addEdge("D2-食用油区", "D3-调味品区", 5);
        map.addEdge("D3-调味品区", "D4-干货区", 5);

        // 收银台 (从各通道口连接)
        string checkout = "收银台";
        map.addNode(checkout);
        map.addEdge("A通道口", checkout, 6);
        map.addEdge("B通道口", checkout, 6);
        map.addEdge("C通道口", checkout, 6);
        map.addEdge("D通道口", checkout, 6);
        map.addEdge(checkout, "出口", 3);
        map.addNode("出口");
    }

    void initProducts() {
        auto addProduct = [&](const string& name, const string& cat, double price, const string& shelf) {
            Product p;
            p.name = name;
            p.category = cat;
            p.price = price;
            p.shelfId = map.getNode(shelf);//将货架字符串名称转化为节点编号存入shelfId
            p.pos = {0, 0};
            products[name] = p;
        };

        addProduct("乐事薯片", "零食", 8.9, "A1-薯片区");
        addProduct("品客薯片", "零食", 12.5, "A1-薯片区");
        addProduct("奥利奥饼干", "零食", 9.9, "A2-饼干区");
        addProduct("趣多多饼干", "零食", 8.5, "A2-饼干区");
        addProduct("可口可乐", "饮料", 3.5, "A3-饮料区");
        addProduct("百事可乐", "饮料", 3.5, "A3-饮料区");
        addProduct("农夫山泉", "饮料", 2.0, "A3-饮料区");
        addProduct("蒙牛纯牛奶", "乳品", 59.9, "A4-乳品区");
        addProduct("伊利酸奶", "乳品", 45.0, "A4-乳品区");

        addProduct("海飞丝洗发水", "洗护", 39.9, "B1-洗护区");
        addProduct("舒肤佳沐浴露", "洗护", 25.5, "B1-洗护区");
        addProduct("维达纸巾", "纸品", 29.9, "B2-纸品区");
        addProduct("清风纸巾", "纸品", 22.5, "B2-纸品区");
        addProduct("蓝月亮洗衣液", "清洁", 35.0, "B3-清洁区");
        addProduct("威猛先生", "清洁", 18.9, "B3-清洁区");

        addProduct("苹果", "水果", 6.5, "C1-水果区");
        addProduct("香蕉", "水果", 3.9, "C1-水果区");
        addProduct("西红柿", "蔬菜", 4.5, "C2-蔬菜区");
        addProduct("西兰花", "蔬菜", 5.8, "C2-蔬菜区");
        addProduct("猪五花肉", "肉类", 19.9, "C3-肉类区");
        addProduct("鸡胸肉", "肉类", 12.9, "C3-肉类区");
        addProduct("大虾", "水产", 39.9, "C4-水产区");

        addProduct("东北大米", "粮油", 49.9, "D1-米面区");
        addProduct("金龙鱼调和油", "粮油", 69.9, "D2-食用油区");
        addProduct("海天酱油", "调味品", 12.9, "D3-调味品区");
        addProduct("老干妈辣椒酱", "调味品", 9.9, "D3-调味品区");
        addProduct("香菇", "干货", 15.8, "D4-干货区");
        addProduct("木耳", "干货", 12.5, "D4-干货区");
    }

    void initDiscounts() {
        discounts.push_back({"percent", 8.0, 1, 0, "可口可乐"});
        discounts.push_back({"percent", 8.0, 1, 0, "百事可乐"});
        discounts.push_back({"buy2get1", 0, 3, 0, "乐事薯片"});
        discounts.push_back({"buy2get1", 0, 3, 0, "品客薯片"});
        discounts.push_back({"full_reduce", 20, 1, 100, ""});
        discounts.push_back({"full_reduce", 10, 1, 60, ""});
        discounts.push_back({"percent", 9.0, 1, 0, "奥利奥饼干"});
        discounts.push_back({"percent", 8.5, 1, 0, "趣多多饼干"});
        discounts.push_back({"buy2get1", 0, 3, 0, "苹果"});
        discounts.push_back({"buy2get1", 0, 3, 0, "香蕉"});
    }

    double calcItemDiscount(const string& name, int qty, double unitPrice) {
        double total = unitPrice * qty;
        for (auto& d : discounts) {
            if (!d.productName.empty() && d.productName != name) continue;
            if (d.type == "percent") {
                total = unitPrice * qty * d.value / 10.0;
            } else if (d.type == "buy2get1" && qty >= d.minQuantity) {
                int free = qty / d.minQuantity;
                total = unitPrice * (qty - free);
            }
        }
        return total;
    }

    double calcFullReduce(double total) {
        double result = total;
        for (auto& d : discounts) {
            if (d.type == "full_reduce" && !d.productName.empty()) continue;
            if (d.type == "full_reduce" && total >= d.threshold) {
                result = total - d.value;
                break;
            }
        }
        return result;
    }

    vector<int> findBestRoute(const vector<string>& shoppingList) {
        vector<int> shelfNodes;
        for (auto& name : shoppingList) {
            if (products.count(name)) {
                int node = products[name].shelfId;
                if (find(shelfNodes.begin(), shelfNodes.end(), node) == shelfNodes.end()) {
                    shelfNodes.push_back(node);
                }
            }
        }

        // 穷举所有排列找最短路径 (商品少时可行)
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

public:
    ShoppingOptimizer() {
        initSupermarket();
        initProducts();
        initDiscounts();
    }

    void showAllProducts() {
        cout << "\n========================================" << endl;
        cout << "           商品信息一览" << endl;
        cout << "========================================" << endl;

        string lastCat;
        for (auto& [name, p] : products) {
            if (p.category != lastCat) {
                lastCat = p.category;
                cout << "\n  【" << p.category << "】" << endl;
            }
            cout << "  " << setw(16) << left << name
                 << " ￥" << setw(6) << fixed << setprecision(1) << p.price
                 << "  [" << map.getNodeName(p.shelfId) << "]" << endl;
        }
        cout << "========================================" << endl;
    }

    void showDiscounts() {
        cout << "\n========================================" << endl;
        cout << "           当前优惠活动" << endl;
        cout << "========================================" << endl;
        for (auto& d : discounts) {
            cout << "  ";
            if (d.type == "percent") {
                cout << d.productName << " 享 " << d.value << " 折优惠";
            } else if (d.type == "buy2get1") {
                cout << d.productName << " 买二送一 (满" << d.minQuantity << "件)";
            } else if (d.type == "full_reduce") {
                if (d.productName.empty())
                    cout << "全场满" << d.threshold << "减" << d.value;
                else
                    cout << d.productName << " 满" << d.threshold << "减" << d.value;
            }
            cout << endl;
        }
        cout << "========================================" << endl;
    }

    void showMap() {
        cout << "\n========================================" << endl;
        cout << "           超市地图" << endl;
        cout << "========================================" << endl;
        cout << endl;
        cout << "[入口]--[A通道]--[B通道]--[C通道]--[D通道]--[收银台]--[出口]" << endl;
        cout << "  |        |        |        |        |" << endl;
        cout << "[A1-薯片] [B1-洗护] [C1-水果] [D1-米面]" << endl;
        cout << "[A2-饼干] [B2-纸品] [C2-蔬菜] [D2-食用油]" << endl;
        cout << "[A3-饮料] [B3-清洁] [C3-肉类] [D3-调味品]" << endl;
        cout << "[A4-乳品] [B4-厨具] [C4-水产] [D4-干货]" << endl;
        cout << endl;
        cout << "  通道口之间距离: 8米  |  通道内货架间距: 5米  |  入口到A通道: 3米" << endl;
        cout << "========================================" << endl;
    }

    void optimizeShopping() {
        cout << "\n========================================" << endl;
        cout << "        购物清单智能优化器" << endl;
        cout << "========================================" << endl;

        cout << "\n请输入购物清单 (每行一个商品名，输入空行结束):" << endl;
        cout << "提示: 可选商品有: ";
        for (auto& [name, _] : products) cout << name << "、";
        cout << endl;

        vector<string> shoppingList;
        string input;
        while (true) {
            cout << "> ";
            getline(cin, input);
            if (input.empty()) break;
            if (products.count(input)) {
                shoppingList.push_back(input);
                cout << "  已添加: " << input << " (￥" << products[input].price << ")" << endl;
            } else {
                cout << "  未找到商品 \"" << input << "\"，请重新输入" << endl;
            }
        }

        if (shoppingList.empty()) {
            cout << "购物清单为空，退出优化。" << endl;
            return;
        }

        // 去重统计数量
        unordered_map<string, int> itemCount;
        for (auto& name : shoppingList) itemCount[name]++;

        cout << "\n--- 购物清单 ---" << endl;
        double originalTotal = 0;
        for (auto& [name, qty] : itemCount) {
            double sub = products[name].price * qty;
            originalTotal += sub;
            cout << "  " << setw(16) << left << name
                 << " x" << qty
                 << "  ￥" << fixed << setprecision(1) << sub << endl;
        }

        // 计算优惠
        double itemDiscountTotal = 0;
        cout << "\n--- 优惠明细 ---" << endl;
        bool hasDiscount = false;
        for (auto& [name, qty] : itemCount) {
            double original = products[name].price * qty;
            double discounted = calcItemDiscount(name, qty, products[name].price);
            if (discounted < original) {
                hasDiscount = true;
                double saved = original - discounted;
                itemDiscountTotal += saved;
                cout << "  " << name << " 优惠: -￥" << fixed << setprecision(1) << saved;
                for (auto& d : discounts) {
                    if (d.productName == name && d.type == "percent") {
                        cout << " (" << d.value << "折)";
                    } else if (d.productName == name && d.type == "buy2get1") {
                        cout << " (买二送一)";
                    }
                }
                cout << endl;
            }
        }

        double subtotal = originalTotal - itemDiscountTotal;//subtotal满减计算基数
        double fullReduceSavings = 0;
        double afterFullReduce = calcFullReduce(subtotal);//满减后价格
        if (afterFullReduce < subtotal) {
            fullReduceSavings = subtotal - afterFullReduce;
            cout << "  全场满减: -￥" << fixed << setprecision(1) << fullReduceSavings << endl;
        }

        if (!hasDiscount && fullReduceSavings == 0) {
            cout << "  暂无可用优惠" << endl;
        }

        double finalTotal = afterFullReduce;
        double totalSaved = originalTotal - finalTotal;

        // 计算最优路线
        vector<int> bestOrder = findBestRoute(shoppingList);//最优货架访问顺序
        auto routeResult = map.dijkstra(entranceNode, bestOrder);//生成路径

        cout << "\n--- 最优购物路线 ---" << endl;
        cout << "  步行距离: " << routeResult.distance << " 米" << endl;
        cout << "  路线: ";
        map.printPath(routeResult.path);
        cout << endl;

        cout << "\n--- 购物顺序建议 ---" << endl;
        int step = 1;
        for (int nodeId : bestOrder) {
            string shelfName = map.getNodeName(nodeId);
            cout << "  第" << step++ << "站: " << shelfName << " -> ";
            for (auto& [name, p] : products) {
                if (p.shelfId == nodeId && itemCount.count(name)) {
                    cout << name << " x" << itemCount[name] << "  ";
                }
            }
            cout << endl;
        }
        cout << "  最后: 前往收银台结账 -> 出口" << endl;

        cout << "\n--- 费用汇总 ---" << endl;
        cout << "  商品原价合计:  ￥" << fixed << setprecision(1) << originalTotal << endl;
        if (totalSaved > 0) {
            cout << "  单品优惠:      -￥" << itemDiscountTotal << endl;
            if (fullReduceSavings > 0)
                cout << "  满减优惠:      -￥" << fullReduceSavings << endl;
            cout << "  ─────────────────────" << endl;
            cout << "  总共节省:      ￥" << totalSaved << endl;
        }
        cout << "  实付金额:      ￥" << finalTotal << endl;
        cout << "\n========================================" << endl;
    }
};

int main() {
    SetConsoleOutputCP(65001);
    SetConsoleCP(65001);
    ShoppingOptimizer optimizer;
    int choice;

    do {
        cout << "\n╔══════════════════════════════════════╗" << endl;
        cout << "║     购物清单智能优化器 v1.0          ║" << endl;
        cout << "╠══════════════════════════════════════╣" << endl;
        cout << "║  1. 查看超市地图                     ║" << endl;
        cout << "║  2. 查看全部商品                     ║" << endl;
        cout << "║  3. 查看优惠活动                     ║" << endl;
        cout << "║  4. 开始购物优化                     ║" << endl;
        cout << "║  0. 退出                             ║" << endl;
        cout << "╚══════════════════════════════════════╝" << endl;
        cout << "请选择 > ";
        cin >> choice;
        cin.ignore();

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