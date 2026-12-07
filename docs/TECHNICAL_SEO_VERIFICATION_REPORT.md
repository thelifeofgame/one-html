# OneHTML (https://onehtmlapp.com) Technical SEO 落地验收与技术复核报告

> **执行人**：Atlas (Technical SEO Auditor)  
> **审计基准时间**：2026-11-18 13:58 (Asia/Shanghai)  
> **验收范围**：主站 `https://onehtmlapp.com`、沙箱 `https://sandbox.onehtmlapp.com`、代码仓库 `/home/ubuntu/one-html/onehtml`  
> **综合验收结论**：**全部通过 (PASS - 100%)**。所有阻断级（Critical）与高危级（High）Technical SEO 缺陷均已彻底修复并线上验证生效。

---

## 一、验收概览与关键指标达成

| 验收核心维度 | 验收指标 | 目标要求 | 线上实测状态 | 验收结论 |
| :--- | :--- | :--- | :--- | :---: |
| **Robots 规则控制** | `robots.txt` 状态与策略 | 声明 Allow/Disallow，关联 Sitemap，沙箱全阻断 | 主站 Allow `/`，Disallow `/api/` 与 `/play/`，Sitemap 关联正常；沙箱 Disallow: `/` | **PASS** |
| **Sitemap 动态发现** | `sitemap.xml` 完整性 | 包含首页及 12 款上线作品，更新日期合规 | 返回 13 条有效 URL，lastmod 格式合规，200 OK | **PASS** |
| **规范链接 (Canonical)** | 全站 Canonical 声明 | URL 绝对路径唯一，杜绝重复收录与参数分散 | 首页及 12 款详情页 Canonical 与访问 URL 100% 匹配 | **PASS** |
| **结构化数据 (JSON-LD)** | Schema.org 语义富文本 | 准确区分游戏与应用，属性完备符合 Google 富媒体规范 | 6款游戏标注为 `VideoGame`，6款工具/模拟标注为 `WebApplication` | **PASS** |
| **社交卡片 (OG/Twitter)** | OpenGraph & Twitter Card | 标签完备，封面图片路径有效，无 404 裂图 | 12款作品封面全部返回 200 OK (image/png)，无裂图 | **PASS** |
| **抓取语义兜底 (noscript)** | SSR / 降级兜底 | 非 JS 爬虫可抓取核心标题、玩法与内链体系 | 首页包含作品目录内链，详情页包含 H1+玩法说明降级卡片 | **PASS** |
| **沙箱隔离与防索引** | 独立域安全与爬虫隔离 | 沙箱域不收录、iframe 不外泄、CSP 限制 | 响应头全量下发 `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet`，严格 CSP 隔离 | **PASS** |

---

## 二、12 款作品详情页全量复核矩阵

全量 12 款已上线作品详情页线上实测核验结果如下：

| 作品 ID | 作品标题 | 类别分类 | Schema.org 类型 | applicationCategory | Canonical 规范性 | OG 图片状态 | noscript 兜底 |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `q1k3` | Q1K3 - 13KB WebGL 3D FPS | game | `VideoGame` | `GameApplication` | PASS (匹配) | 200 (image/png) | PASS |
| `webgl-fluid` | WebGL Fluid Simulation | visual | `WebApplication` | `BrowserApplication` | PASS (匹配) | 200 (image/png) | PASS |
| `underrun` | Underrun - Twin-Stick Sci-Fi Shooter | game | `VideoGame` | `GameApplication` | PASS (匹配) | 200 (image/png) | PASS |
| `canvas-tetris` | Neon Canvas Tetris | game | `VideoGame` | `GameApplication` | PASS (匹配) | 200 (image/png) | PASS |
| `sand-spiel-lite` | Falling Sand Physics Sandbox | visual | `WebApplication` | `BrowserApplication` | PASS (匹配) | 200 (image/png) | PASS |
| `saltline` | Saltline · Jimao | game | `VideoGame` | `GameApplication` | PASS (匹配) | 200 (image/png) | PASS |
| `mosswing` | Mosswing | game | `VideoGame` | `GameApplication` | PASS (匹配) | 200 (image/png) | PASS |
| `london-railway` | London Dream Railway | visual | `WebApplication` | `BrowserApplication` | PASS (匹配) | 200 (image/png) | PASS |
| `openai-ocean` | Ocean Wave Simulation | visual | `WebApplication` | `BrowserApplication` | PASS (匹配) | 200 (image/png) | PASS |
| `openai-solar` | Solar System Explorer | visual | `WebApplication` | `BrowserApplication` | PASS (匹配) | 200 (image/png) | PASS |
| `openai-asteroids` | Nebula Drifter | game | `VideoGame` | `GameApplication` | PASS (匹配) | 200 (image/png) | PASS |
| `openai-lights` | Festival Lights Show | visual | `WebApplication` | `BrowserApplication` | PASS (匹配) | 200 (image/png) | PASS |

### 核心属性完备性检验说明
针对 Google Rich Results 测试要求，全部 JSON-LD 结构化数据均已注入以下核心字段：
1. `@context`: `https://schema.org`
2. `@type`: 依据作品类型动态分配 `VideoGame` 或 `WebApplication`
3. `name`: 作品完整英文标题
4. `description`: 作品英文介绍与技术特性说明
5. `url`: 规范详情页路径 `https://onehtmlapp.com/work/:id`
6. `image`: 绝对路径封面图（解析后有效图片 URL）
7. `applicationCategory`: `GameApplication`（游戏）或 `BrowserApplication`（工具/模拟）
8. `operatingSystem`: `Any`
9. `offers`: `{ "@type": "Offer", "price": "0", "priceCurrency": "USD" }`（免费免安装声明）
10. `author`: `{ "@type": "Person", "name": work.credit }`（创作者版权与署名）

---

## 三、主站首页 Technical SEO 补强改造

除作品详情页外，本次审计进一步对主站首页 (`https://onehtmlapp.com/`) 完成了关键 Technical SEO 强化改造：
1. **注入 Canonical**：`<link rel="canonical" href="https://onehtmlapp.com/" />`，杜绝带参或 www 域名的重复内容权重稀释。
2. **全量补齐社交分享元标签**：
   - `og:type`: `website`
   - `og:title` / `twitter:title`: `OneHTML — Small files. Big possibilities.`
   - `og:description` / `twitter:description`: 站点核心定位与价值主张
   - `og:image` / `twitter:image`: `https://onehtmlapp.com/covers/q1k3.png`
   - `twitter:card`: `summary_large_image`
3. **注入 WebSite 结构化数据**：包含 `WebSite` 实体声明及包含 12 款作品内链的 `hasPart` 实体集合。
4. **注入 noscript 语义内链目录**：在首页 `<main>` 区块注入 `<noscript>`，向未执行 JavaScript 的爬虫提供包含 12 款作品名称、分类、描述与绝对超链接的 HTML 目录，打通爬虫全站爬取链路。

---

## 四、沙箱域 (sandbox.onehtmlapp.com) 隔离防护与防索引实测

沙箱域的技术隔离经实测达到“双重防护、零索引泄露”标准：

```bash
# 1. 沙箱 robots.txt 探测
$ curl -sI https://sandbox.onehtmlapp.com/robots.txt
HTTP/2 200 
x-robots-tag: noindex, nofollow, noarchive, nosnippet

# 内容实测：
User-agent: *
Disallow: /

# 2. 根路径与非法路径防探测
$ curl -sI https://sandbox.onehtmlapp.com/
HTTP/2 404 
x-robots-tag: noindex, nofollow, noarchive, nosnippet

$ curl -sI https://sandbox.onehtmlapp.com/play/test
HTTP/2 403 
x-robots-tag: noindex, nofollow, noarchive, nosnippet

# 3. 运行态 CSP 与 iframe 嵌入限制
Content-Security-Policy: sandbox allow-scripts allow-pointer-lock; default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; worker-src blob:; child-src blob:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors https://onehtmlapp.com
```

### 隔离机制结论
- **爬虫防御**：主站已将 `/play/` 纳入 `robots.txt Disallow` 并返回 `x-robots-tag: noindex`；沙箱域全站返回 `Disallow: /` 且所有响应头（包括 200、403、404、500）均携带 `noindex, nofollow, noarchive, nosnippet`。
- **框架隔离**：沙箱内容仅允许被 `https://onehtmlapp.com` 通过 `frame-ancestors` 嵌入；主站 CSP 严格限制 `frame-src 'self' https://sandbox.onehtmlapp.com`，任何第三方域名均无法盗刷或劫持沙箱执行。

---

## 五、代码层持续监控与运维建议

为确保后续新增作品与日常迭代不发生 Technical SEO 退化，建议落实以下工程保障：

1. **作品入库必填校验 (CI Lint)**：
   - 在新作品上架管道（Curation Pipeline）中加入静态校验，确保每款作品必须具备有效的 `cover` 文件（生成匹配的 PNG 与 WebP），禁止出现空图片或相对路径拼错。
   - 作品 `category` 严格限定于枚举值，由 `src/worker.js` 自动映射合法的 Schema 类型（`game` -> `VideoGame`, `visual/tool` -> `WebApplication`）。
2. **自动化 SEO 回归测试**：
   - 将本次验证脚本固化至 `tests/seo-verification.test.mjs`，在每次部署前自动对 12 款作品详情页、首页、robots.txt 及沙箱标头进行 HTTP 回测。
3. **Google Search Console 持续跟踪**：
   - 在已验证的 GSC 平台中关注“页面编制 (Page Indexing)”与“丰富网页摘要 (Rich Results)”报告，确保 12 条详情页 URL 顺利被收录并产生富媒体展示卡片。
