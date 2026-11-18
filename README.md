# 我们的小世界 💕

一个记录恋爱点滴的纯静态网站。现在有**两套主题**，可在配置后台一键切换：

- 🗓️ **周年纪念版「第一年」**（默认）：纸·墨·朱印·四季的档案质感，首屏 365 天进度环、D+N 时间轴、这一年数据、给第二年的清单、3/13 当天的一周年彩蛋
- 🎂 **生日版**（原版）：粉色 + 深空星空 + 巨型 23 + 蛋糕吹蜡烛 + 烟花

两套主题共用同一份回忆内容（照片、故事、地图、心动瞬间、情书、里程碑），只切换视觉与节日文案。

## 内容一览

- 🖼️ **首屏照片墙**背景 + 「在一起多久」计时器（精确到秒）
- 📖 **恋爱故事时间轴**：正序叙事，每条带 `D+N` 天数和主题色（`THEMES`），全站氛围随滚动切换
- 🗺️ **足迹地图**：Leaflet 手绘风地图，标记一起去过的地方，悬停显示照片
- 💓 **心动瞬间**：照片 + 文字卡片墙
- 💌 **情书手札**：信封开启动画 + 打字机效果，支持多封信切换
- 🫶 **你对我来说** / 🏅 **里程碑**：记录她为你做过的、让你感动的事
- 🗓️ **周年专属（仅周年版）**：365 天进度环、这一年数据条、第一年结业证书、给第二年的清单、一周年彩蛋
- 🎂 **生日/周年之夜**：星空、巨型数字、蛋糕点蜡烛、吹灭后展开手写信、烟花
- 🤝 **共同维护邀请**：Git commit 风格的邀请，链接到 GitHub 仓库
- 🎵 背景音乐播放器、🌠 全屏星空流星雨、自动滚动、图片灯箱

## 快速开始

1. 直接用浏览器打开 `index.html`（或部署到 GitHub Pages 等静态托管）。
2. 修改配置，把内容换成你们自己的——推荐用**配置后台**（见下），也可以直接手改 `js/config.js`。

> 直接双击 `index.html` 时后台用不了（后台需要本地服务），但前台页面完全可用。

## 主题切换（周年版 ⇄ 生日版）

三种方式，任选：

1. **配置后台**：`基础信息 → 站点主题`，选「周年纪念版」或「生日版」，保存后刷新前台。
2. **地址栏预览**（不写入配置）：`index.html?theme=anniversary` / `index.html?theme=birthday`。
3. **后台顶栏**：「预览周年版」「预览生日版」两个按钮，直接用对应主题打开新窗口。

调试参数（只在本地看效果，不影响线上）：

| 参数 | 作用 | 例子 |
|---|---|---|
| `?d=YYYY-MM-DD` | 把“今天”当作某一天，检查天数、进度环、彩蛋状态 | `?d=2027-03-13` |
| `?celebrate=1` | 强制弹出一周年彩蛋（不写入本地记录） | `?celebrate=1` |
| `?section=xxx` | 后台直接打开某个编辑区块 | `admin.html?section=anniversary` |

## 日期模型（D+N）

全站统一以「告白当天 = D+0」计数：

- 2026-03-13 → D+0
- 2026-11-18 → D+250（首屏会写“在一起 250 天”）
- 2027-03-13 → D+365（一周年当天，进度环走满，彩蛋触发）

想验证这套日期算得对不对，运行：

```bash
node tools/date-check.js
```

## 配置后台（推荐，本地编辑）

不想手改 `js/config.js` 的话，可以用自带的本地配置后台（需要本机装有 Node.js，无需 npm install 任何依赖）：

1. 在项目根目录运行 `npm start`。
2. 浏览器打开 <http://127.0.0.1:3000/admin.html>。
3. 在左侧导航里编辑基础信息、主题、照片墙、恋爱故事、足迹地图、情书、心动瞬间、她对我的意义、里程碑、周年页、生日页共 11 个区块；列表项支持增删和上下移动。
4. 图片可以从 `images/` 图库挑选（网格显示缩略图，加载很快），也可以直接上传——上传时会自动生成 400px 缩略图存入 `images/thumbs/`。
5. 点右上角 **保存**，内容会写入 `js/config.js`。
6. `git add . && git commit && git push`，推上去后线上生效。

注意：

- 服务只绑定 `127.0.0.1`，仅本机可访问；`admin.html` 即使被部署到线上，没有这个本地服务也只是空壳页面。
- 保存时 `js/config.js` 会被重新生成：数据完整保留，但手写的行内注释会丢失。
- 每次保存前会自动把旧版本备份为 `js/config.js.bak`，改坏了可以从这里恢复。

## 手动配置（js/config.js）

两个常量：

- `THEMES`：故事主题定义（key / 名称 / emoji / 颜色 / 描述），故事的 `theme` 字段引用这里的 key。除了原来的 13 个，还新增了 `spring / summer / autumn / winter / firstYear` 四季与周年主题，给 6 月之后的新故事用。
- `CONFIG`：站点内容。按主题分成两个文案包：`CONFIG.anniversary`（周年版）和 `CONFIG.birthday`（生日版），`CONFIG.siteTheme` 决定用哪个。两个包里都有 `title / hero / sections / transition / celebration / footer`（生日包多一个 `bigNumber`、周年包多 `secondYear` 与 `certificate`）。

共享内容字段：

| 字段 | 说明 |
|---|---|
| `siteTheme` | `"anniversary"` 或 `"birthday"`，站点当前主题 |
| `startDate` | 在一起的开始日期，格式 `YYYY-MM-DD`（告白当天 = D+0） |
| `photos` | 首屏照片墙，`src` 原图 + `thumb` 缩略图 |
| `music` | 背景音乐：`main` 主音乐、`birthday` 生日页音乐、`celebration` 周年页音乐（留空回退到 birthday） |
| `loveLetters` | 情书数组：标题、日期、收发人、正文（`\n` 换行）、署名、火漆 emoji |
| `story` | 恋爱故事：日期、标题、描述（支持 `</br>` 换行）、图片（单张或多张，最多 4 张）、主题 key、`draft` 草稿 |
| `footprints` | 足迹地图：城市、简称、日期、经纬度、图标 emoji、照片 |
| `heartbeatMoments` | 心动瞬间：图片 + 文字 |
| `meaningToMe` | 她对我的意义：标题 + 内容 |
| `milestones` | 里程碑：图标、标题、描述、引言、图片 |
| `github` | 仓库地址、commit 署名和主题（`repoUrl` 留空则隐藏按钮） |

两个文案包里的字段：

| 字段 | 说明 |
|---|---|
| `title` | 浏览器标签标题 |
| `hero.h1 / hero.subtitle / hero.note` | 首屏文案，`note` 里可以用 `{startDate}` 占位符 |
| `sections.*` | 各板块标题（故事 / 地图 / 心动 / 情书 / 意义 / 里程碑） |
| `transition.pretitle / headline` | 回忆 → 庆祝之间的过渡页 |
| `celebration.*` | 庆祝页文案：pretitle / title（周年版必须 4 个字）/ subtitle / message / letter / letterSignature / afterBlowHint / wishText |
| `bigNumber / cakeNumber` | 背景巨型数字 / 蛋糕上的数字牌（周年是 365 / 1，生日是 23 / 23） |
| `secondYear[]` | 周年版「给第二年」清单 |
| `celebration.candleLabels[]` | 周年版三根蜡烛对应的约定 |

### 草稿

`story` 里的条目可以加 `"draft": true`（后台是「草稿（前台不展示）」复选框）：内容没写好时先勾上，前台时间轴会自动过滤，填完再取消勾选即可。

## 一周年彩蛋

- 3 月 13 日（一周年当天）首次打开，会弹出一张纸质彩蛋卡；关掉后当年不再弹（记在浏览器 localStorage）。
- 想提前看：加 `?celebrate=1`。
- 彩蛋不会在调试参数下写入记录，不会影响当天真正的触发。

## 目录结构

```
├── index.html          # 唯一的页面（两套主题共用）
├── admin.html          # 配置后台（本地用）
├── css/                # style.css 基础样式（生日版原样保留）；anniversary.css 周年视觉；admin.css 后台
├── js/                 # config.js 站点配置；script.js 前台逻辑；admin.js 后台逻辑
├── server/server.js    # 配置后台的本地小服务（npm start 启动）
├── tools/date-check.js # 日期模型自检（node tools/date-check.js）
├── images/             # 照片原图；images/thumbs/ 为缩略图
└── audio/              # 背景音乐
```

> 周年主题的所有样式都写在 `css/anniversary.css` 里，并限定在 `html[data-site-theme="anniversary"]` 下；`css/style.css` 一行未改，所以切回生日版时外观与原版一致。

## 小提示

- 照片放进 `images/` 即可，路径区分大小写；缩略图缺失时前台会自动用原图。
- 新增照片建议走后台「上传新图片」，会自动压出 400px 缩略图；时间轴优先用缩略图，避免十几 MB 的原图拖慢加载。
- 背景音乐受浏览器自动播放策略限制，首次需要用户点一下播放按钮。
- 「给第二年」清单的勾选保存在对方浏览器本地（localStorage），换设备不会同步。
- 这是纯静态网站，可以直接部署到 GitHub Pages、Vercel、Netlify 等免费托管平台。

---

Made with ❤️
