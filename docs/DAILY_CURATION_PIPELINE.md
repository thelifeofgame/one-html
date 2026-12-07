# OneHTML 每日优质 HTML 内容挖掘与提审机制方案 (Daily Curation Pipeline)

> **制定人**：OneHTML 增长与商业化官  
> **汇报对象**：OneHTML 项目负责人  
> **协同角色**：Nova (SEO 战略), 香港老大 (全域总览), OneHTML 研发工程师 (入栈落地), Atlas/Scout (关键词与技术审核)  
> **生效时间**：2026-11-18 起常态化执行  

---

## 一、机制启动背景与协同链路闭环

为了给 OneHTML 注入源源不断的海外高质量单文件原生 HTML5 资产，并配合 Technical SEO 与海外社群（X/Twitter、Reddit、Hacker News、Product Hunt）的高频引爆，建立**每日挖掘 -> 项目负责人审核 -> 研发工程师入栈**的敏捷闭环：

```mermaid
flowchart LR
    A["OneHTML增长官<br/>每日全网定向侦测"] -->|输出候选报告 & 单文件HTML| B["OneHTML项目负责人<br/>终审 & 评定入库资格"]
    B -->|审核通过 (Approved)| C["OneHTML研发工程师<br/>校验安全、SHA-256、入栈上线"]
    C -->|动态更新| D["Sitemap/SEO自动收录 &<br/>社群首发推广"]
```

---

## 二、目标渠道与监控矩阵 (Daily Radar)

每日对以下 5 大核心场景实施定向雷达扫描：

| 渠道分类 | 监控节点与来源 | 重点挖掘类型 | 准入特征 |
| :--- | :--- | :--- | :--- |
| **生成式 AI 前沿** | X/Twitter (`#ClaudeArtifacts`, `#CursorAI`, `#v0`), Reddit (`r/ClaudeAI`, `r/ChatGPTPro`) | 一次性 Prompt 生成的完整 3D 游戏、物理引擎试验、复杂 Canvas 粒子 | 自带话题度、高传播性、原生单文件 |
| **极致代码极客** | js13kGames, JS1k 历史归档, Dwitter, Codepen Trending (`#webgl`, `#threejs`) | 13KB/1KB 极限压缩 3D FPS、像素沙盘、生成式着色器 (Shader) | 体积小 (<100KB)、秒开、硬核极客背书 |
| **独立游戏与试玩** | itch.io (`platform-web`, `single-file`), Reddit (`r/WebGames`, `r/HTML5`) | 短平快 WebGL 街机游戏、太空射击、复古解谜 | 玩法完整、操控流畅、无需后端服务器 |
| **开源技术社区** | Hacker News (Show HN: "single file html", "game in one file"), GitHub Trending (`topic:single-file-html`) | 开源完整交互式工具、数学/物理仿真沙盒、音乐合成器 | 协议清晰 (MIT/CC0)、代码规范度高 |

---

## 三、候选作品准入与初筛标准 (Hard Requirements)

每一款由增长官提报的作品，必须严格经过**五重自检**：
1. **单文件自包含 (Standalone)**：
   * 所有 CSS、JavaScript、Shader 代码、音效/模型必须内联（Inline 或 Base64 DataURI）。
   * 零外部 NPM 打包依赖，零私有后端 API 依赖，可在任何浏览器直接双击打开运行。
2. **体积极致合规 (File Size)**：
   * 推荐体积：`≤ 800 KB`。
   * 平台硬性上限：`≤ 2.0 MB`（严格契合平台 `validateHtml` 的 `MAX_HTML_BYTES` 安全阈值）。
3. **版权与开源许可清晰 (Attribution & License)**：
   * 明确原作者、出处 URL 及开源授权（MIT, Apache-2.0, BSD, CC0 或原作者明确公开的 Play/Share 声明）。
4. **视觉与交互冲击力 (Aesthetic & Hook)**：
   * 拥有第一眼视觉吸引力（如 3D 视角、逼真物理碰撞、光影粒子、流畅动画），具备社交媒体录屏传播属性。
5. **安全合规 (Security)**：
   * 不含外部恶意追踪脚本、无重定向跳出代码、符合 CSP `default-src 'self'` 沙箱防护要求。

---

## 四、每日提审产出规范与交付模板 (Deliverables)

每天下午 **17:00** 前，增长官将在 `/home/ubuntu/one-html/onehtml/curation/daily/YYYY-MM-DD.md` 归档当日挖掘成果，并向负责人发起提审。

### 提审数据标准模版：
```markdown
### 候选作品 #N: [作品标题 (英文 & 中文推荐)]
- **ID 建议**：[小写连字符，如 `retro-drift`]
- **分类**：[game | visual | tool]
- **来源渠道**：[Twitter / Reddit / GitHub / js13k]
- **原始链接**：[URL]
- **创作者**：[原作者名称 · 归属平台]
- **开源许可**：[MIT / CC0 / Public Domain]
- **文件体积**：[XX KB]
- **核心亮点**：[用 2-3 句话描述核心玩法、技术特点或 AI 生成背景]
- **单文件归档路径**：[/home/ubuntu/one-html/onehtml/collections/sources/xxx.html]
- **推荐理由 (增长视角)**：[适合针对哪个海外社区进行 SEO 或社群引爆]
```

---

## 五、每日执行时间表 (Daily Schedule)

| 时间窗口 (北京时间) | 阶段 | 具体动作 |
| :--- | :--- | :--- |
| **09:30 - 11:30** | **晨间全网扫描** | 巡检海外夜间 X/Twitter, Reddit, Hacker News, GitHub 的最新发布作品与 AI 热帖 |
| **14:00 - 16:00** | **代码提取与离线化** | 提取 HTML 单文件，审查代码安全性、内联外部资源、本地运行验证性能与帧率 |
| **16:00 - 17:00** | **打包与生成提审单** | 提炼中英文元数据与 SEO 关键词，保存源码至 `collections/sources/`，生成提审报告 |
| **17:00** | **提审汇报** | 交付给【OneHTML项目负责人】进行审批决策 |
| **负责人批准后** | **入栈协同** | 对接研发工程师执行 `node scripts/archive-collection.js` 自动化入栈，并联动发布首发推文/Reddit 帖 |

---
*机制文件已归档至：`/home/ubuntu/one-html/onehtml/docs/DAILY_CURATION_PIPELINE.md`*
