# OneHTML 每日增长与优化迭代台账 (Daily Growth & Optimization Log)

> 机制目标：每天从内容优化、功能扩展、SEO、导量增长与商业化转化中筛选 1~3 项高 ROI 动作，报 `@香港老大` 审批后落地开发上线。
> 主站：`https://onehtmlapp.com` ｜ 备用节点：`https://onehtml.onehtml.workers.dev`

---

## 2026-11-19 (Day 1)
- **基线巡检数据**：
  - 已发布作品总数：12 款（`game`: 6, `visual`: 6, `tool`: **0**）
  - 今日全站访问：24h `127` / 总访问 `20,127`
  - 已完成基建：双域沙箱隔离（`onehtmlapp.com` + `sandbox.onehtmlapp.com`）、首页与 `/work/:id` Technical SEO、`/preview` HTML 实时预览工作台上线、导航顺序与排版修复。
- **今日报批提案（待 `@香港老大` 审批）**：
  1. **[内容补齐 · P0]** 消除 `tool`（实用工具）分类零库存：策展/构建并上线 2~3 款高实用性单文件工具（如 Markdown 思维导图生成器、JSON/正则/配色便携工作台），配齐封面图与防 Thin Content 中英文深度说明，接入 `collections/catalog.json` 并发布上线。
  2. **[SEO 增量 · P0]** 独立化 `/preview` 落地页 TDK 与 Sitemap 收录：为 `/preview` 增加专属 `renderPreview()`（独立 Title/Description、`canonical: https://onehtmlapp.com/preview`、`WebApplication` JSON-LD，承接 "Online HTML Preview / Claude Artifacts Runner" 搜索流量），并将 `/preview` 加入 `sitemap.xml`。
  3. **[功能与导量闭环 · P1]** 作品「在预览台打开调试 / Open in Preview」入口 + 外推文案域名规范化：支持从作品展示页/弹窗一键带源码跳入 `/preview` 进行二次编辑与试玩（安全沙箱内运行），同时将冷启动推广手册中遗留的 `onehtml.dev` 统一修正为 `https://onehtmlapp.com` 并产出今日可发的 Show HN / Reddit / X 物料包。

---

## 2026-11-20 (Day 2)
- **巡检快照与审批状态**：
  - 巡检基线：24h 访问 `83` / 累计访问 `20,195`；主站已发布 13 款（含社区投稿 `Gravity`），`tool` 分类为 0。
  - 审批人：`@香港老大` 批准执行 Day 2 全部 3 项提案。
  - 执行备注：巡检调度初始拉起子任务因系统会话超时（`Session/new timed out`）未产生实质改动，由 OneHTML 项目总负责人接管并全量闭环交付。
- **已落地交付项**：
  1. **消除 `tool` 分类零库存（上线 3 款零外部依赖单文件工具）**：
     - `markflow-mindmap`（MarkFlow · 思维导图生成器，26,955 bytes）：Markdown 缩进大纲实时转交互式 SVG 思维导图，支持折叠、缩放平移、主题切换与 SVG/PNG 导出。
     - `json-regex-lab`（JSON & 正则便携调试台，26,933 bytes）：JSON 格式化/压缩/报错定位/JSONPath 树形浏览 + 正则表达式实时高亮、捕获组拆解与替换预览。
     - `css-gradient-studio`（CSS 渐变与调色板生成器，23,584 bytes）：线性/径向/角向多色标调试、WCAG AA/AAA 文字对比度实时检测与 CSS/Tailwind/PNG/SVG 导出。
     - 配套补齐 3 张 `1200×630` 封面图及防 Thin Content 深度 SEO 元数据，写入 `collections/catalog.json`、`src/seo-meta.js`，同步导入本地 SQLite（已发布 16 款：`game`: 6, `visual`: 7, `tool`: 3）与 Cloudflare 生产 D1/KV（已发布 15 款：`game`: 6, `visual`: 6, `tool`: 3）。
  2. **Technical SEO 与分享图兜底**：
     - 新增独立 `renderPreview()` SSR 逻辑：`/preview` 拥有独立 Title/Description、`canonical`、OG/Twitter 卡片、`WebApplication` JSON-LD 与 `<noscript>` 引导；同步纳入 `/sitemap.xml`（`priority: 0.9`）。
     - 新增 `1200×630` 品牌默认分享图 `/covers/default-og.png`，替换 `resolveCoverUrl()` 与首页原本的 `/favicon.svg` 兜底（已验证无自定义封面的作品如 `Gravity` 已输出 `default-og.png`）。
  3. **「在预览台打开调试 / Open in Preview」与增长物料包**：
     - `/work/:id` SSR 与前端详情页均新增 `Open in Preview / 在预览台打开调试`（`/preview?work=:id`），`public/playground.js` 自动从归档源码 API 拉取代码载入编辑器，并内置 `localStorage` 本地草稿覆盖保护弹窗确认。
     - 彻底清理 `docs/GROWTH_AND_MONETIZATION_PLAYBOOK.md` 中的历史 `onehtml.dev` 与 `/w/:id` 残留引用，并生成今日可发的多渠道冷启动物料包 `docs/launch-pack-2026-11-20.md`（Show HN、`r/ClaudeAI`、`r/webdev`、`r/SideProject` 与 X 5-Tweet Thread）。
- **验证与发布**：
  - `npm run check`、`npm test`（46/46 全部通过）、`npm run cf:check` 均通过。
  - 主站 `https://onehtmlapp.com`（tmux `onehtml`）与 Cloudflare 生产边缘节点 `https://onehtml.onehtml.workers.dev`（含沙箱 `https://onehtml-play.onehtml.workers.dev`）均已上线并通过实测验证。

---

## 2026-11-21 (Day 3)
- **巡检快照与审批状态**：
  - 巡检基线：累计访问 `20,299` / 24h 访问 `107`；主站已发布 16 款（含社区投稿 `Gravity`，缺双语说明与专属封面且未同步至 Cloudflare 节点），Cloudflare 节点为 15 款；`openWork` 仍使用 `#work/:id` 分享链接且详情页相关推荐藏于 `<noscript>`；尚无 `/games`、`/experiments`、`/tools` 分类 SSR 页与 `/llms.txt`。
  - 审批人：`@香港老大` 批准执行 Day 3 全部 3 项提案（1+2 并行优先、3 同步闭环，暂缓 `plays` 表结构变更以保持零数据库迁移风险）。
- **已落地交付项**：
  1. **提案 1：`/work/:id` 规范分享链接与可见相关作品推荐（P0）**：
     - `public/app.js` 改造 `openWork` 与关闭弹窗逻辑为规范路径 `/work/:id`（完整保留 `#work/:id` 向下兼容与 `previousPath` 平滑回退），Share 按钮固定复制 `https://onehtmlapp.com/work/:id`。
     - `src/worker.js`（`renderWorkDetail`）移除 `<noscript>` 包裹，按同分类优先 SQL 渲染可见的 6 款「Related Creations」推荐卡片；前端弹窗底部同步渲染 6 款同分类优先推荐卡片并支持弹窗内无缝切换；修复 `#showcase-player-stage` 与弹窗 `#player-stage` ID 冲突。
  2. **提案 2：分类 SSR 落地页 + `/llms.txt` + Sitemap 扩容（P0）**：
     - 新增 `/games`（`game`）、`/experiments`（`visual`）、`/tools`（`tool`）三大分类 SSR 落地页，输出专属 TDK、Canonical、OG/Twitter 卡片、`CollectionPage` + `ItemList` JSON-LD 与可见作品列表，并与前端 `parseCategoryFromPathname` 及分类 Tab 路由联动；`wrangler.json` 的 `run_worker_first` 同步纳入上述路由。
     - 新增 `GET /llms.txt` 动态输出站点定位、核心入口与全部已发布作品直链；`/sitemap.xml` 扩展至 24 条 URL（首页 + `/preview` + 3 个分类页 + 19 款作品）；沙盒域访问 `/games`、`/experiments`、`/tools`、`/llms.txt` 均返回 `404` + `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet`。
  3. **提案 3：3 款零依赖新作品 + 社区投稿 `Gravity` 归档优化 + 周六外推包（P1）**：
     - 新增上线 3 款零外部依赖单文件作品：`cellular-automata-sandbox`（`visual`，36,566 bytes）、`web-audio-synth-studio`（`tool`，36,915 bytes）、`svg-path-bezier-editor`（`tool`，29,322 bytes）及 3 张 `1200×630` PNG 封面图。
     - 升级 `scripts/import-collection.mjs` 支持 `preserve_author` 与已有 `work_versions` SHA-256 复用，原样归档社区投稿 `Gravity`（`7ff64f93-a1a6-4f4c-9618-23763484e1f2`），完整保留原作者 `author_id` 与署名 `credit: "孙猛"` 及现有版本 ID，补齐中英双语标题/深度介绍与 `1200×630` 封面图 `/covers/gravity.png`，并同步至 Cloudflare D1/KV。
     - 产出周六 Showoff Saturday 多渠道推广文案包 `docs/launch-pack-2026-11-21.md`（Show HN、Reddit 4 板块、X 6-Tweet Thread）。
- **验证与发布**：
  - `npm run check`、`npm test`（50/50 全部通过）、`npm run cf:check` 均通过。
  - 本地主站（`https://onehtmlapp.com`，tmux `onehtml`）与 Cloudflare 生产节点（`https://onehtml.onehtml.workers.dev` / `https://onehtml-play.onehtml.workers.dev`）均已同步上线并实测通过：双端均返回 **19 款**作品（`game: 6, visual: 8, tool: 5`）、`/sitemap.xml` **24 条** URL、`/llms.txt` 正常返回且沙盒试玩正常，真机无头浏览器实测 `/games`、`/tools`、`/work/:id` 与弹窗沙盒加载均无异常。

---

## 2026-11-22 (Day 4 · 周日)
- **巡检快照与审批状态**：
  - 巡检基线：24h 访问回落至 `30`（累计 `20,329`），全站点赞 `0`；已发布 `19` 款（`game: 6, visual: 8, tool: 5`），`game` 自 Day 1 起停滞于 6 款且偏重桌面键鼠射击；`/work/:id` 点击 Play 会二次弹出 `#app-modal`、缺少可见社会证明与 Sponsor 推广入口；`/preview` 投稿按钮未带 Remix 元数据预填；缺少 `/embed/:id` 嵌入载体与 `/feed.xml` RSS 订阅源；`wrangler.json` 仍残留 `onehtml.dev` 默认变量。
  - 审批人：`@香港老大` 批准执行 Day 4 全部 3 项提案（含帧安全策略、原地直玩全屏生命周期兼容、Sponsor 非作者友好引导及 `wrangler.json` 规范化约束）。
- **已落地交付项**：
  1. **提案 1：周日游戏品类补齐（Weekend Gaming Drop）+ 全量元数据规范化（P0）**：
     - 新增上线 3 款零外部依赖、全端触控友好的单文件 HTML5 游戏：`neon-pinball-physics`（Neon Cyber Pinball，44,539 B）、`dungeon-rogue-13k`（Crypt of 13K 微肉鸽，38,539 B）、`suika-merge-drop`（Orbital Merge 星体合成大西瓜，32,059 B），配套 3 张 `1200×630` PNG 封面图。
     - 全量补齐 `collections/catalog.json` 22 款作品的顶层 `license`（`MIT` / `Creator Archived` 等）与双语 `controls` / `controls_zh` 操作说明，`src/seo-meta.js` 同步补充 3 款新作 5 句式英文深度介绍与 `#Tags`；前端新增 4 个水平滚动技术专题胶囊（Topic Pills）。
  2. **提案 2：`/work/:id` 原地直玩 + Remix 预填 + 社会证明与 Sponsor 钩子（P0）**：
     - `public/app.js` 改造 `/work/:id` 点击 `#showcase-player-stage [data-launch]` 时直接在容器内挂载沙盒 `iframe`（不重复弹出 `#app-modal`），配套 `Fullscreen` / `End play` / 乐观更新点赞与 `getActiveStage()` 兼容。
     - `public/playground.js` 打通 `/preview?work=:id` 点击「一键投稿」自动预填 Remix 标题、原分类、`variant="adapted"`、`source_url` 与改编说明（未登录时先拉起登录态）。
     - `src/worker.js` 详情页 SQL 与 `renderWorkDetail` 聚合 `likes`、`comment_count`、`content_bytes`（KB）与 `sponsor_amount_cents`，同步输出可见数据、JSON-LD `interactionStatistic`/`fileSize` 与 `✳ Promote this work`（`$5 / 7 天` 首页置顶）自助引导入口。
  3. **提案 3：`/embed/:id` 嵌入裂变 + `/feed.xml` + Share 升级 + 周日外推包（P0）**：
     - 新增 `GET /embed/:id`（`public/embed.js` + `public/embed.css`）轻量外部嵌入播放器，响应头设置 `frame-ancestors *` 与 `frame-src 'self' ${SANDBOX_ORIGIN}` 兼顾第三方网站嵌套与零信任沙箱隔离；沙箱域访问 `/embed/*` 与 `/feed.xml` 严格返回 `404` + `X-Robots-Tag: noindex`。
     - 新增 `GET /feed.xml`（RSS 2.0 XML + `<atom:link rel="self">`）、全站 SSR `<head>` RSS 自动发现标签、`/robots.txt` 补充 `# LLMs` 与 `# Feed` 指引、`/llms.txt` 补充 `/feed.xml` 入口；Share 按钮升级为「Canonical Link / Responsive Iframe Embed（含反向外链）/ Markdown Badge」三合一面板；规范化 `wrangler.json` 为 `https://onehtmlapp.com` 并把 `/embed/*`、`/feed.xml` 纳入 `run_worker_first`。
     - 产出周日主题多渠道冷启动物料包 `docs/launch-pack-2026-11-22.md`（Reddit `r/WebGames`/`r/html5`/`r/ClaudeAI`、IndieHackers、Dev.to、V2EX `/go/create` 与 X 5-Tweet Thread）。
- **验证与发布**：
  - `npm run check`、`npm test`（53/53 全部通过）、`npm run cf:check` 均通过。
  - 已完成 `npm run collection:import`（22 款作品 / 30 个版本）、Cloudflare KV 3 个新作源码对象上传与 D1 28 条 SQL 同步，本地主站（`https://onehtmlapp.com`，tmux `onehtml`）与 Cloudflare 生产节点（`https://onehtml.onehtml.workers.dev` / `https://onehtml-play.onehtml.workers.dev`）双端部署上线并通过接口与内置浏览器实测：双端均返回 **22 款**作品（`game: 9, visual: 8, tool: 5`）、`/sitemap.xml` **27 条** URL、`/feed.xml`、`/embed/:id` 沙盒挂载、`/work/neon-pinball-physics` 原地直玩与分享嵌入面板均正常无报错。

## 2026-11-23 (Day 5 · 周一)
- **巡检快照与审批状态**：
  - 巡检基线：24h 访问 `30`（累计 `20,359`），全站总点赞 `1`、评论 `1`、Sponsored `0`；已发布 `22` 款（`game: 9, visual: 8, tool: 5`），`tool` 类明显偏少且缺少开发者高频刚需场景；`collections/catalog.json` 前 15 款缺少显式 `cover`、12 张历史封面未达 `1200×630` 标准 OG 比例；`TOPIC_PILLS` 仅做前端内存过滤且遗留死 ID `little-piano`；详情页缺少双语深度解析、`plays` 真实游玩热度统计与一键下载 `.html` / `Copy AI Prompt` 裂变钩子；尚未接入 IndexNow 主动收录推送。
  - 审批人：`@香港老大` 批准执行 Day 5 全部 3 项提案（含零外部依赖红线、`wrangler.json` 路由放行、`<!DOCTYPE html>` 后置溯源注释规范、双语防 Thin Content 与双端部署实测约束）。
- **已落地交付项**：
  1. **提案 1：周一生产力工具矩阵扩容（`tool: 5 → 8`）与全量 25 款资产规范化（P0）**：
     - 新增上线 3 款零外部依赖单文件 HTML5 开发者工具：`mermaid-flow-studio`（FlowCanvas 文本转架构图与流程图工作台，35,423 B）、`csv-sql-pivot-bench`（DataSlice CSV/JSON 本地数据透视与查询分析台，31,349 B）、`jwt-diff-cron-swissknife`（DevKnife JWT/Myers Diff/Cron/Crypto 全栈瑞士军刀，31,356 B），配套 3 张 `1200×630` PNG 封面图。
     - 将 12 张历史非标封面图统一升级重制为 `1200×630` 标准 OG 尺寸（全库 26 张含 `default-og.png` 均通过 IHDR `1200×630` 校验，原历史封面备份移至 `.data/covers_backup`）；`collections/catalog.json` 全量 25 款补齐显式 `cover`；`src/seo-meta.js` 全量补齐 25 款作品的 `sentences_zh`、`highlights` 与 `highlights_zh`。
  2. **提案 2：`/topics/:slug` 5 大专题与 `/leaderboard` 双轨 SSR + 双语防 Thin Content 升级（P0）**：
     - 新增 `src/topics-meta.js` 统一维护 5 个高搜索意图专题（`ai-artifacts`、`13kb-demoscene`、`physics-simulation`、`webaudio-synth`、`dev-productivity`）与 `/leaderboard` 元数据，清理死 ID `little-piano` 并修正正则边界防止跨专题误匹配；`wrangler.json` 的 `run_worker_first` 同步纳入 `/topics/*` 与 `/leaderboard`。
     - `src/worker.js` 新增 `renderTopicsLanding` 与 `renderLeaderboard` SSR 路由（独立 TDK、Canonical、OG/Twitter、`CollectionPage` + `ItemList` JSON-LD 与可见卡片；未知 slug 返回 `404`；沙箱域严格返回 `404` + `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet`）；详情页双语切换与 JSON-LD `featureList` / `PlayAction` 同步增强；`/sitemap.xml` 准确扩容至 **36 条** URL，`/llms.txt` 同步纳新。
  3. **提案 3：免改表 `plays` 热度闭环、单文件溯源下载、`/preview` 模板与 IndexNow + 周一外推（P0）**：
     - 复用 `visit_counts`（`id = "play:" || workId`）在 `POST /api/works/:id/play` 中原子递增真实试玩热度，并在列表、榜单、详情页与 SSR 中实时展示；新增 `GET /api/works/:id/download` 在 `<!DOCTYPE html>` 之后注入精简溯源注释导出 `.html`；详情页与弹窗同步新增 `⬇ Download .html` 与 `✨ Copy AI Prompt` 按钮；`public/playground.js` 新增 `Mini Arcade Game Starter` 与 `Local Utility Tool Starter` 起步模板。
     - 落地 IndexNow 静态密钥文件 `public/9f4c8a2e1b7d4c6f8a0e3d5b7c9a1f2e.txt` 与零依赖推送脚本 `scripts/ping-indexnow.mjs`（向 `api.indexnow.org` 推送 36 条 URL 返回 `HTTP 202 Accepted`），并产出周一主题多渠道冷启动物料包 `docs/launch-pack-2026-11-23.md`（Hacker News Show HN、Reddit `r/webdev`/`r/ClaudeAI`/`r/ProgrammerHumor`、Dev.to、X 5-Tweet Thread 与 V2EX `/go/create`）。
- **验证与发布**：
  - `npm run check`、`npm test`（**57/57** 全部通过）与 `npm run cf:check`（Wrangler Dry-Run 打包校验）全绿通过。
  - 已完成 `npm run collection:import`（25 款作品 / 33 个版本）、Cloudflare KV 3 个新作源码对象上传与 D1 31 条 SQL 同步，本地主站（`https://onehtmlapp.com`，tmux `onehtml`）与 Cloudflare 生产节点（`https://onehtml.onehtml.workers.dev` / `https://onehtml-play.onehtml.workers.dev`）双端部署上线并通过内置浏览器与接口实测：双端均返回 **25 款**作品（`game: 9, visual: 8, tool: 8`）、`/sitemap.xml` **36 条** URL、`/topics/dev-productivity` 精准展示 8 款工具、`/leaderboard` 实时排序、3 款工具沙箱直玩与 `plays` 自增（0→1）、`Copy AI Prompt`、`Download .html` 与 IndexNow 推送均正常无报错。

---

## 2026-11-25 (Day 7 · 周三)
- **巡检快照与审批状态**：
  - 巡检基线：24h 访问 `10`（累计 `20,391`），总试玩 `5`、点赞 `1`、Sponsored `0`；主站已发布 `26` 款（`game: 9, visual: 8, tool: 9`，含 `reap`），Cloudflare 节点停留在 `25` 款（缺 `reap`）；`onehtml.onehtml.workers.dev/google13c2a8532ddca97f.html` 因 CF Assets `.html` 规则返回 `307`；首页卡片需二次点击 `Let's play` 才能启动沙盒且缺少作者聚合筛选与 `/preview` 免登录分享链接。
  - 审批人：`@香港老大` 批准执行 Day 7 全部 3 项提案（含 `wrangler.json` 显式放行 GSC 验证文件、弹窗 `Reload` 防重复计数、`credit` 筛选一键清除、零改表 Sponsor 文案引导、仅上 1 款精品 `visual` 拉齐 `9/9/9`、以及最后统一执行 IndexNow 全量推送与 Git 推送归档）。
- **已落地交付项**：
  1. **提案 1：双端同步 + GSC 边缘直出 + IndexNow 全量推送（P0）**：
     - `wrangler.json` 将 `"/google13c2a8532ddca97f.html"` 纳入 `assets.run_worker_first`，`src/worker.js` 新增边缘直出 `GET/HEAD` 返回 `200 OK` 与验证文本；将 `public/google13c2a8532ddca97f.html` 正式纳入版本库。
     - 完成 `reap` 与新作 `micro-transformer-viz` 的 Cloudflare KV 源码上传与 D1 数据同步，彻底消除双端 Drift；执行 `scripts/ping-indexnow.mjs` 向 IndexNow 推送全站 **38 条**最新 URL（`HTTP 200 OK` 接收）。
  2. **提案 2：弹窗「零二次点击」直玩 + 作者筛选 + `/preview#code=...` 分享与拖放导入 + 首发月零门槛置顶引导（P0）**：
     - `public/app.js`、`src/worker.js`：`openWork()` 打开弹窗立即挂载隔离沙箱启动运行，新增 `Reload`（携带 `POST /api/works/:id/play?count=0` 仅重签票据不重复刷量）与 `🎲 Random` 快捷切换。
     - `public/app.js`、`public/styles.css`：卡片署名与弹窗署名支持一键按创作者筛选（`.author-inline-filter`），顶部工具栏呈现 `.author-filter-bar` 高亮胶囊与一键清除按钮。
     - `public/playground.js`：基于原生 `CompressionStream('deflate-raw')` / `DecompressionStream('deflate-raw')` + Base64URL 实现 `encodePlaygroundCode` / `decodePlaygroundCode`（带 `try/catch` 畸形拦截与未保存草稿覆盖保护），新增 `Share Link / 分享链接` 生成 `/preview#code=...` 及 `.pg-drop-hint` 本地 `.html` 拖放导入。
     - 首页与详情弹窗 Sponsor 文案升级为「首发月限时免费认领 / \$5 7 天置顶，提交暂不扣款由管理员人工审核」（零表结构改动）。
  3. **提案 3：`micro-transformer-viz` 补齐 `9/9/9` 矩阵 + 周三美东黄金窗口外推包（P1）**：
     - 研制并上线零外部依赖单文件交互作品 `micro-transformer-viz`（`NanoGPT Attention Lens · 注意力机制实时透视沙盒`，53,091 B，0 外链），涵盖 4 头因果自注意力连线束、`A = softmax(QKᵀ/√dₖ)` 热力图、16 维 `Q/K/V` 投影、Temperature / Top-P 核采样单步推演与 2x PNG 导出；配套 `1200×630` 封面图 `/covers/micro-transformer-viz.png`、双语 SEO 元数据与 `ai-artifacts` 专题收录，全站精确拉齐至 **27 款（`game: 9, visual: 9, tool: 9`）**。
     - 产出周三美东黄金窗口可执行外推物料包 `docs/launch-pack-2026-11-25.md`（覆盖 Show HN、Reddit `r/ClaudeAI` / `r/LocalLLaMA` / `r/webdev` / `r/SideProject`、X 6-Tweet Thread 与 10 秒录屏脚本、GitHub Awesome PR 模板，全部 66 条规范主站链接 100% 附带 UTM 参数）。
- **验证与发布**：
  - `npm run check`、`node --check public/playground.js`、`npm test`（**65/65** 全部通过）与 `npm run cf:check` 全绿通过。
  - 本地主站（`https://onehtmlapp.com`，tmux `onehtml`）与 Cloudflare 生产节点（`https://onehtml.onehtml.workers.dev` / `https://onehtml-play.onehtml.workers.dev`）双端部署上线并通过实测：双端均返回 **27 款**（9/9/9）、`/sitemap.xml` **38 条** URL、`/work/reap` 与 `/work/micro-transformer-viz` 均 `200 OK`、`/google13c2a8532ddca97f.html` 双端均直接 `200 OK`（无 307）、Cloudflare KV 沙盒播放 `200 OK`；内置浏览器实测首页 27 张卡片、弹窗 1 次点击直玩、`Reload` 不重复计数、作者筛选与清除、`/preview#code=...` 还原渲染均正常。

---

## 2026-11-27 (Day 8 · 周五；2026-11-29 补齐双端部署与归档)
- **巡检快照与审批状态**：
  - 巡检基线：主站与 Cloudflare 双端 27 款作品（`game: 9, visual: 9, tool: 9`），总访问 `20,433` / 24h 访问 `19` / 总试玩 `10` / 点赞 `1` / Sponsored `0`。
  - 审批人：`@香港老大` 批准执行 Day 8 全部 3 项提案（因 11-27 当轮触达 60 分钟运行上限，代码开发与 66/66 单测已在本地完成，2026-11-29 巡检接管完成双端同步部署、IndexNow 推送与 Git 归档）。
- **已落地交付项**：
  1. **提案 1：SSR 首页/分类/专题/榜单可见作品矩阵 + 语义化 `<a href>` 导航 + 多维排序器**：
     - `src/worker.js` 新增 `injectSsrWorksIntoGrid()`，首页、`/games`、`/experiments`、`/tools`、`/topics/*` 与 `/leaderboard` 直接在 `#works` 内输出带 `data-ssr-work` 的完整作品卡片，彻底消除爬虫与首屏 `Loading...` 空窗期；同步修补 `content_bytes` 从 `work_versions` 兜底。
     - `public/index.html`、`public/app.js`、`public/styles.css` 将顶部主导航、分类 Tab、专题胶囊与页脚全部升级为语义化 `<a href>` 链接，并新增多维排序选择器（Featured / Most Played / Most Liked / Newest / Smallest KB）。
  2. **提案 2：`/work/:id` 落地直玩 + 免登录防刷游客点赞 + `Prev / Next` 连续试玩**：
     - `src/worker.js` 新增免登录游客点赞聚合（`visit_counts` `guest_like:` 键 + 单 IP+作品防刷限流），`public/app.js` 支持未登录一键点赞与本地状态持久化，详情弹窗与展示页支持 `Prev / Next` 连续切换作品。
  3. **提案 3：第 28 款作品 `daily-grid-tactics`（ChronoGrid）+ 4 大专题策展元数据 + 周五/周末外推包**：
     - 新增零外部依赖 8×8 每日 UTC 同种子微缩战棋游戏 `daily-grid-tactics`（`54,939 B`、Mulberry32 每日同题、Wordle 风格 Emoji 战报分享）及 `1200×630` 封面图 `/covers/daily-grid-tactics.png`。
     - `collections/catalog.json` 全量 28 款作品补齐 `collections`、`featured_rank`、`related_ids`、`tags_en`、`tags_zh` 策展元数据；产出周末外推物料包 `docs/launch-pack-2026-11-27.md`。
- **验证与发布**：
  - `npm run check`、`npm test`（**66/66** 全部通过）与 `npm run cf:check` 全绿通过。
  - 本地主站（`https://onehtmlapp.com`，tmux `onehtml`）与 Cloudflare 生产节点（`https://onehtml.onehtml.workers.dev` / `https://sandbox.onehtmlapp.com`）双端部署完成：双端均返回 **28 款**（`game: 10, visual: 9, tool: 9`）、首页 SSR 输出 `28` 张 `data-ssr-work` 卡片、`/sitemap.xml` **39 条** URL、`/work/daily-grid-tactics` 返回 `200 OK`，IndexNow 全量推送 39 条 URL 返回 `200 OK`。

---

## 2026-11-29 (Day 9 · 周日；2026-12-07 随 Day 10 一并归档推送至 `origin/main`)
- **已落地交付项（含当晚代码修改功能增强与 12/07 上午周度技术 SEO 修复）**：
  1. **第 29 款作品 `glsl-raymarching-studio`（ShaderToy Studio）**：零外部依赖 `<40KB` WebGL2/WebGL1 SDF 光线步进工作台（6 套 3D 数学场景、实时 GLSL 编辑器、内置 Web Audio FFT 合成器、沙箱安全 4KB 动态壁纸源码复制与 PNG 渲染帧导出），配 `1200×630` 封面图 `/covers/glsl-raymarching-studio.png` 与双语 SEO 元数据。
  2. **`/launch` 首发商业化直达大厅 + `/collections/:slug` 301 重定向 + `/preview` AI Artifact 智能剥离**：支持游客免登录认领首发月免费 7 天置顶及 Pro 候补登记（零扣款），`/preview` 支持自动剥离 Markdown 代码块并预填发布表单，`/embed/:id` 新增底部裂变复制与 Remix 栏，新增 `scripts/sync-catalog-meta.mjs` 与 `src/catalog-meta.js`。
  3. **全链路「修改代码与作品信息」与弹窗修复**：新增 `PATCH /api/works/:id`、管理员 `publish_now` 直发通道、表单 `data-work-id` 防回跳修复、`.player-actions` 排版防溢出及外链 CDN CSP 告警；12/07 上午周度 SEO 巡检补充 155 字符精准 `metaDescription` 与低质投稿质量门禁（`noindex, nofollow` + 移出 Sitemap/RSS/llms.txt）。
  4. **外发战包**：`docs/launch-pack-2026-11-29.md`。

---

## 2026-12-07 (Day 10 · 周一)
- **巡检快照与审批状态**：
  - 巡检基线：主站（`https://onehtmlapp.com`）与 Cloudflare 节点（`https://onehtml.onehtml.workers.dev`）均 `200 OK` 且对齐（29 款精选作品，`game: 10, visual: 10, tool: 9`，45 条 Sitemap URL，待审与举报均为 0）；累计访问 `20,674`（7 日 `+180`）、累计试玩 `107`（7 日 `+60`）、点赞 `1`、收藏 `0`。
  - 审批人：`@香港老大` 批准执行 Day 10 全部 3 项提案（含沙箱导出降级、`badge` 保留字与 `wrangler.json` 路由放行、SVG 严格 XML 转义与 `X-Robots-Tag: noindex`、游客本地收藏边界及成员模型异常接管授权）。
  - 团队异常记录：本轮同步派单的 `OneHTML内容策展官`、`OneHTML研发工程师`、`OneHTML增长官` 仍因绑定模型 `gemini-4-argon` 在当前认证方式下不可用（`0` 次工具调用）而启动失败，按批示由 `OneHTML项目负责人` 全链路接管开发、验证与双端部署闭环。
- **已落地交付项**：
  1. **提案 1：第 30 款零依赖单文件精品工具 `oklch-wcag-palette-lab`（拉齐 `10/10/10` 里程碑）**：
     - 开发并上线 `collections/sources/oklch-wcag-palette-lab.html`（`48,546 B`，`0` 外链，MIT）：纯原生 Oklab/OKLCH 11 阶感知色板生成器（`50–950`）与 18 步二分 sRGB 色域钳位、WCAG 2.1 AA/AAA + APCA Lc 实时对比度矩阵、4 种内联 SVG 色盲视觉模拟（CVD）、明暗主题 UI 实时预览，以及沙箱安全的页内代码预览 + 一键复制（含 `<textarea>` 选区降级）导出 `Tailwind v4 @theme` / `CSS :root` / `Tailwind v3` / `JSON Design Tokens`。
     - 配齐 `1200×630` PNG 封面图 `/covers/oklch-wcag-palette-lab.png`、双语 SEO 元数据（`metaDescription` 151 字符 `<= 155`）、收录入 `/topics/dev-productivity` 与 `/topics/zero-upload-devkit`，同步更新 `collections/catalog.json`、`src/catalog-meta.js` 与 `curation/daily/2026-12-07-oklch-wcag-palette-lab.json`。
     - 全库精选作品精确达成 **30 款（`game: 10, visual: 10, tool: 10`）**，`/sitemap.xml` 扩容至 **46 条** URL，已通过 `scripts/ping-indexnow.mjs` 向 IndexNow 推送全量 46 条 URL（返回 `HTTP 200 OK`）。
  2. **提案 2：自有动态 SVG 徽章（`GET/HEAD /badge/:id.svg`）+ 游客免登录本地收藏夹**：
     - `src/worker.js` 将 `"badge"` 加入 `RESERVED_WORK_SLUGS`，`wrangler.json` 将 `"/badge/*"` 加入 `assets.run_worker_first`；新增 `GET/HEAD /badge/:id.svg` 路由，仅面向已发布作品动态渲染含实时试玩数与 KB 体积的扁平圆角 SVG（全字段 `xmlEscape` 防注入，返回 `Content-Type: image/svg+xml; charset=utf-8`、`Cache-Control: public, max-age=300`、`X-Robots-Tag: noindex`，兼容历史 UUID 301 重定向，沙盒域严格返回 `404` + `noindex`）。
     - `public/app.js`、`public/styles.css` 将分享面板的 `img.shields.io` 全面替换为同源 `/badge/:id.svg` 并内置 `<img class="share-badge-preview">` 实时预览（完全满足 `mainCsp` 的 `img-src 'self' data:`）。
     - `public/app.js` 新增 `onehtml.guest_saves` 本地收藏读写封装，放开游客状态下的 `interact(workId, "save")` 与 `/#saved`（`favorites` 标签）展示与计数，仅对「我的投稿 / 赞助申请」保留登录引导；静态资源版本同步刷新至 `?v=20261207a`。
  3. **提案 3：周一 30 款里程碑外发战包与 `origin/main` 工程收口**：
     - 产出即贴即用周一外发战包 `docs/launch-pack-2026-12-07.md`（Show HN、Reddit `r/webdev`/`r/Frontend`/`r/ClaudeAI`/`r/SideProject`、X 5-Tweet Thread、V2EX，仅落盘交付，未自动外发）。
     - 补齐 Day 9 & Day 10 台账并完成全量代码与资产规整提交推送至 GitHub `main` 分支。
- **验证与发布**：
  - `npm run check`、`node --check public/playground.js`、`npm test`（**75/75** 全部通过）与 `npm run cf:check` 全绿通过。
  - 本地主站（`https://onehtmlapp.com`，`onehtml.service`）与 Cloudflare 生产节点（`https://onehtml.onehtml.workers.dev` / `https://sandbox.onehtmlapp.com`）双端更新上线并完成真机内置浏览器实测：30 款作品（`10/10/10`）、`/badge/oklch-wcag-palette-lab.svg` 实时同源预览（`203×22` 零 CSP 报错）、`oklch-wcag-palette-lab` 隔离沙箱正常启动、游客收藏刷新 `/#saved` 持久化均验证无误。

---

## 2026-12-21（首页可玩性与置顶文案）
- **起因**：老板要求先做能做的改进，并问有没有能合法批量引进的大型开源单文件作品。主列表排序不变：赞助金额、点赞、提交时间从旧到新。
- **已上线的页面改动**：
  1. 首页首屏可以拖入一个不超过 2 MB 的 `.html` 文件，下一屏在预览台打开。非 HTML 会提示，不会公开。
  2. 主列表上方增加「本周新作」（7 天内没有新作品时改为「最新入库」，最多 8 个）。这条不改变下面的原有顺序。筛选、搜索、作者、作品详情页会藏起这条。
  3. 点作者名字会得到可分享的 `/?author=` 链接。
  4. 若作品来源指向站内另一件作品，卡片会显示「改编自」。当前库里还没有这种来源，所以页面上暂时看不到这枚标记。
  5. 置顶文案改为留言申请、人工确认、页面不收款。金额仍至少 5 美元，只用来给申请排序，接口低于这个数仍会拒绝。页面不再写「$5 起」或「首发免费」。
- **验证**：
  - `npm test` 85/85 通过。
  - 浏览器打开主站：拖入非 HTML 被拒绝；拖入 HTML 后预览台编辑器里是该文件；作者筛选会改地址并藏起新作条；作品页按钮为「留言申请置顶」和「申请 7 天置顶。这个页面不收款。」
  - Cloudflare 节点 `https://onehtml.onehtml.workers.dev` 首页源码已有拖放区和 “New this week”，作品页源码已是不收款按钮，且没有「$5 起」。
- **未完成**：
  - 本机主站第一屏仍由 12 月 21 日 10:15 拉起的旧进程输出。启动脚本已加上 `--watch`，并写好一次性安装脚本 `scripts/install-openbot-restart.sh`。老板用 sudo 跑一次后，这次会重启，之后改源码会自己重新加载，OpenBot 也能自己重启 `onehtml` 和 `tokencost-wrapped`。
  - 没有批量引进作品。js13kGames 是唯一成规模、许可清楚的单文件比赛库，但每件上限约 13 KB，解决不了「看起来单薄」。网上那些 GPT 大作多数没有可引用的开源许可，没有抓取。冠军作 Spectral Horn 已在馆内。
  - 没有向 Reddit、HN、X、V2EX 发帖。

## 2026-12-21（手机全屏与移动端布局）
- **起因**：老板在手机上点全屏，只是弹窗里的框变大。希望直接像用浏览器打开这份 HTML。窄屏上导航、标题和按钮也叠在一起。
- **已上线的页面改动**：
  1. 手机上点「全屏」会离开站点，在沙箱域把这份 HTML 当作整个页面打开。浏览器的返回键回到作品页。已经开始播放的不再重复计次。桌面仍用系统全屏；系统全屏不可用时，同样打开这份 HTML。
  2. 预览台里尚未发布的代码不能当成顶层页面打开，否则会脱离沙箱。手机上点全屏会铺满整屏，左上角有「返回」。
  3. 窄屏只留底部五个导航，顶栏收成一行。标题可以换行。专题标签和播放按钮横向滑动，全屏按钮放在最前。弹窗铺满屏幕，作品画面贴边。首页卡片在手机上不再倾斜。
- **验证**：
  - `npm test` 85/85 通过。
  - 390×844 打开作品页，点全屏后地址进入 `sandbox.onehtmlapp.com/play/`，画面是作品自己的加载页，没有站点头部。首页和预览台没有横向溢出，顶栏和底栏不重复。桌面宽度仍显示顶部导航。
- **未完成**：
  - 本机 `onehtml` 若仍是旧进程，作品页服务端第一屏的按钮顺序要等页面脚本跑完才把「全屏」挪到最前。样式和脚本从磁盘读取，已经生效。
  - 没有向 Reddit、HN、X、V2EX 发帖。

## 2026-12-22（手机按钮可点与顶栏热度）
- **起因**：老板在手机上打开作品，底部按钮左右被切掉，「全屏」在最左侧，点不到。手机顶栏也不显示 24 小时和总访问。
- **已改**：
  1. 窄屏上「全屏」单独占一整行，其余按钮按两列换行，不再横向挤出屏幕。
  2. 顶栏第二行显示「24小时 / 总访问」。作品弹窗盖住顶栏时，弹窗顶部同样显示这一行。
- **验证**：
  - `npm test` 85/85 通过。
  - 390×844：首页顶栏第二行显示「24小时 / 总访问」，页面没有横向溢出，顶部导航收起。
  - 同一宽度打开作品弹窗：「全屏」单独一行，宽约一屏、高 48，点在按钮中间能点中它。上一个、下一个、收藏、重载、随机试玩、分享左右都在屏幕内。弹窗顶部同样有 24 小时和总访问。
  - 主站与 Cloudflare 备用站首页都已换成这版样式。
- **未完成**：没有向 Reddit、HN、X、V2EX 发帖。

## 2026-12-22（上架 Fractal Explorer）
- **起因**：老板批准把 Fabrice-breizh 的 Fractal Explorer 作为已发布精选作品上架。沙箱里收藏存不住，已知并接受，这次不改沙箱策略，也不改分形程序。
- **已上线**（提交 `9f1527f`）：
  1. 作品 id `fractal-explorer`。来源固定为仓库 Fractales-Explorer 的提交 `9923aab9064fc5d9bd5781ab21640cc4d4b4651f`。文件最上方加了完整 MIT 许可注释，其余字节与该提交的 `fractales.html` 一致。
  2. 封面用该提交里的 `assets/mandelbrot.png`，本地裁成 1200×630，不外链 GitHub。登记进已有专题 physics-simulation 与 geek-miracles。主列表仍按赞助金额、点赞、再按提交从旧到新。
  3. 公开页：https://onehtmlapp.com/work/fractal-explorer
- **验证**：
  - `npm test` 85/85 通过。
  - 本地 `http://127.0.0.1:4391/work/fractal-explorer`、Cloudflare `https://onehtml.onehtml.workers.dev/work/fractal-explorer`、主站公开页均为 200。本机 `systemctl --user restart onehtml.service` 失败：当前账号没有 ubuntu 的用户 systemd。运行中的 `node --watch` 已能读到这件作品，没有改用别的办法重启别人的服务。
  - 浏览器：桌面打开作品页并进入沙箱，2D 拖动后地址里的视图坐标有变化。约 390 宽（工具视口 375）点「全屏」离开主站，进入 `sandbox.onehtmlapp.com/play/` 整页。点开 Mandelbulb 3D 后页面进入三维，画面画出金色 Mandelbulb。点收藏出现原文：Save failed. Browser storage is unavailable or full. Export your favorites before freeing space.
- **未完成**：没有向 Reddit、HN、X、V2EX 发帖。收藏仍失败，按约定不修。

## 2026-12-23（备用站补齐 6 件已发布作品）
- **起因**：主站已发布的 6 件作品在 Cloudflare 备用站打不开。主站为准，只补数据，不改作品、排序规则、置顶文案和沙箱。
- **已补到备用站的 id**：`ai-photoshoot-prompt-builder-mindlyflow`、`dawat-deck-relay-powerpoint-slide-compare`、`mime-picnic-christmas-charades`、`nebular-hyper-lane-dreadnought`、`fuxxugxuxuu`、`game-hub`。待审的 `apple-of-fortune` 没有发布。
- **验证**：
  - `npm test` 85/85 通过。
  - 备用站这 6 个 `/work/<id>` 都是 200。前 4 件没有 noindex，出现在首页、网址图和订阅源。后 2 件是 `noindex, nofollow`，首页能看到，网址图和订阅源都没有。
  - 主站与备用站首页都是 41 张卡，网址图都是 60 条，订阅源都是 39 条，路径差集为零。
  - 浏览器打开备用站的 AI Photoshoot Prompt Builder 和 GAME HUB，都是作品页，不是 404。
- **未对齐**：备用站没有这 6 位作者的会员记录，所以没有拷贝会员号。页面仍显示原署名。Dawat 的 5 美元已联系赞助、NEBULAR 的 1 个赞没有跟着过去。没有向 Reddit、HN、X、V2EX 发帖。

## 2026-12-25（备用站补上 costa-neon）
- **起因**：主站已发布的 `costa-neon` 在 Cloudflare 备用站打不开。主站为准，只补这一件的数据和封面，不改作品、说明、署名、许可证、排序、置顶文案和沙箱。说明太短，继续不收录。
- **已补**：作品 id `costa-neon`（游戏，署名 Otávio，说明 Simply game）。源文件按原版本写入备用站存储。封面 `/covers/costa-neon.png` 随 Workers 资源发布。待审的 `apple-of-fortune` 没有发布。
- **验证**：
  - `npm test` 85/85 通过。
  - 主站、本机 `127.0.0.1:4391`、备用站的 `/work/costa-neon` 都是 200，响应头都是 `X-Robots-Tag: noindex, nofollow`。三端封面都是 200，体积 291282 字节。
  - 主站与备用站首页都是 42 张卡，都能看到这一件。网址图都是 60 条，路径差集为零，都没有 `costa-neon`。订阅源体积一致，也都没有这一条。
  - 浏览器打开备用站作品页，标题是 Costa neon — OneHTML，页面上有署名 Otávio 和 Play Costa neon，不是 404。
  - 本机 `systemctl --user restart onehtml.service` 失败：当前账号是 openbot，用户级 systemd 连不上 ubuntu 的服务。主站这一页本来就能打开，没有改用别的办法重启。
- **未对齐**：备用站没有这位作者的会员记录，所以没有拷贝会员号。页面仍显示 Otávio。没有向 Reddit、HN、X、V2EX 发帖。

## 2026-12-28（Echoes of the Void 文档标题）
- **改动**：只给 `echoes-of-the-void` 加了具体文档标题 `Echoes of the Void — Particle Constellation — OneHTML`。短标题的通用拼接规则没改，其他作品没改。库里的说明保持原文，105 字。
- **备用站**：改标题前这一页是 404。已按主站原样补上作品和封面，没有改说明、署名、许可证或 HTML。备用站没有这位作者的会员记录，没有拷贝会员号，页面仍显示 Artist abhi Chauhan。
- **验证**：
  - `npm test` 86/86 通过。
  - 主站与备用站文档标题都是 `Echoes of the Void — Particle Constellation — OneHTML`。两边 meta description 原文都是 `Play Echoes of the Void: Particle Constellation — an interactive single-file HTML5 creation... Free 17KB single-file HTML5 game in OneHTML sandbox.`，147 字。浏览器打开备用站后，标签标题也是这一句。
  - `costa-neon`、`fuxxugxuxuu`、`game-hub` 在主站和备用站都是 200，响应头与页面都是 `noindex, nofollow`，网址图里都没有。沙箱首页仍是 404，`/play/` 试探仍是 403，都带 noindex。
  - 本机 `node --watch` 已读到改动。没有重启 ubuntu 的用户级 systemd。

## 2026-12-28（Fractal Explorer 数量更正）
- **改动**：只改 `fractal-explorer` 这一页的旧数字和三维名单。作品文件没动。目录标题和中英文说明，以及这一页的文档标题、简介、正文和要点，改为目录 46 项、三维组 5 项：Mandelbulb 3D、Mandelbox 3D、Menger Sponge、Sierpiński Tetrahedron、Quaternion Julia 3D。拖拽缩放、六种语言、MIT 和沙箱那几句留着。薄内容闸门和沙箱没放宽。中文副标题 `title_zh` 不在这次范围内，中文「关于」标题里仍是「40 种」。
- **验证**：
  - `npm test` 86/86 通过。
  - 主站与 `https://onehtml.onehtml.workers.dev/work/fractal-explorer` 的文档标题都是 `Fractal Explorer — 46 Fractals, 5 in 3D — OneHTML`。浏览器在中文和英文下，标签标题都是这一句。
  - 英文正文前两句、中文正文前两句与给定原文一致。页面上不再出现 `40 Fractals`、`36`、`36 个` 或「4 个三维」。
  - 没有发帖。没有重启 ubuntu 的用户级 systemd。本机 `node --watch` 已读到改动。

## 2026-12-28（Fractal Explorer 中文标题与操作说明）
- **改动**：只改 `fractal-explorer`。中文标题改为「分形探索器 · 目录 46 项，三维 5 项」。操作说明改为拖拽缩放，三维组 5 项：Mandelbulb 3D、Mandelbox 3D、Menger Sponge、Sierpiński Tetrahedron、Quaternion Julia 3D。作品文件、收录闸门和沙箱没动。作品表没有操作说明这两栏，所以操作说明写在这一页自己的文案里。中文标题已写入本地库和备用站。
- **验证**：
  - `npm test` 86/86 通过。
  - 浏览器切到中文后，主站和备用站的「关于」标题都是「关于《分形探索器 · 目录 46 项，三维 5 项》」，页面上不再出现「40 种」。
  - 中文操作说明原文是：平面分形可拖拽平移，滚轮或双指缩放。三维组 5 项：Mandelbulb 3D、Mandelbox 3D、Menger Sponge、Sierpiński Tetrahedron、Quaternion Julia 3D。
  - 没有发帖。没有重启 ubuntu 的用户级 systemd。

## 2026-12-29（备用站补上 car-racing 与抽屉间距工具）
- **起因**：主站已发布的 `car-racing` 和 `will-the-drawer-still-open-beside-the-bed` 在备用站打不开。主站为准，只补这两件的数据和缺的封面，不改作品、说明、署名、许可证、排序、置顶文案和沙箱。
- **已补**：
  - `car-racing`（游戏，署名 Govind Chaudhari，说明 Car racing game hai，5214 字节）。说明太短，继续不收录。封面 `/covers/car-racing.png` 随 Workers 资源发布，67539 字节。
  - `will-the-drawer-still-open-beside-the-bed`（工具，署名 Jamie Mercer from Capable Group Design Build Renovations，说明 335 字，18082 字节）。来源仍是原链接。封面两边本来就是 200，没有换。这一件跟主站一样可收录。
  - 备用站没有这两位作者的会员记录，没有拷贝会员号。页面仍显示原来的署名。待审和已拒绝的封面没有发布。
- **验证**：
  - `npm test` 86/86 通过。
  - 主站与备用站这两件作品页都是 200。`car-racing` 两边响应头都是 `X-Robots-Tag: noindex, nofollow`，网址图和订阅源都没有它。封面两边都是 200，67539 字节。
  - 抽屉这一件两边作品页都是 200，没有 noindex。网址图两边都是 62 条，都有这一条。订阅源两边都是 41 条，都有这一条。封面两边都是 200，110764 字节。
  - 首页两边都是 45 张卡，差集为空。`echoes-of-the-void` 两边仍是 200。
  - 浏览器打开备用站，看到 Car racing（署名 Govind Chaudhari）和 Will the drawer still open beside the bed?，都不是 404。
  - 没有发帖。没有重启 ubuntu 的用户级 systemd。

## 2026-12-31（备用站补上 stalker）
- **起因**：主站已发布的 `stalker` 在备用站打不开。主站为准，只补这一件的数据和封面，不改作品、说明、署名、许可证、排序、置顶文案和沙箱。
- **已补**：`stalker`（游戏，标题 ستوكر | STALKER，署名 محمد الحربي，说明 64 字，21515 字节）。许可证字段仍为空。封面 `/covers/stalker.png` 随 Workers 资源发布，195972 字节。备用站没有这位作者的会员记录，没有拷贝会员号。页面仍显示原来的署名。待审和已拒绝的封面没有发布。
- **验证**：
  - `npm test` 86/86 通过。
  - 主站与备用站作品页都是 200，响应头都没有 noindex。网址图两边都是 63 条，都有这一条。订阅源两边都是 42 条，都有这一条。封面两边都是 200，195972 字节。
  - 首页两边都是 46 张卡，差集为空。`echoes-of-the-void` 两边仍是 200。
  - 浏览器打开备用站，看到 ستوكر | STALKER，署名 محمد الحربي，不是 404。
  - 没有发帖。没有重启 ubuntu 的用户级 systemd。
