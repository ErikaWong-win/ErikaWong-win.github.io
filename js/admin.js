/* 配置后台前端逻辑：加载 js/config.js 的内容，编辑后保存回去 */
"use strict";

const state = { THEMES: {}, CONFIG: {} };
let dirty = false;
let currentSection = "basics";
let imagesCache = null; // GET /api/images 的缓存

/* ---------------- 工具函数 ---------------- */

function esc(s) {
    return String(s == null ? "" : s)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function toast(msg, isError) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.className = "toast show" + (isError ? " error" : "");
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => { el.className = "toast"; }, 2600);
}

function markDirty() {
    dirty = true;
}

// 事件处理器注册表：配合 content 上的事件委托使用
let handlers = {};
let handlerSeq = 0;
function reg(fn) {
    const id = "h" + (++handlerSeq);
    handlers[id] = fn;
    return id;
}

const contentEl = document.getElementById("content");
contentEl.addEventListener("input", (e) => {
    const fn = handlers[e.target.dataset && e.target.dataset.h];
    if (fn) { fn(e.target.value, e.target); markDirty(); }
});
contentEl.addEventListener("change", (e) => {
    // select / color / date 等控件在部分浏览器只触发 change
    if (e.target.dataset && e.target.dataset.h && e.target.tagName === "SELECT") {
        const fn = handlers[e.target.dataset.h];
        if (fn) { fn(e.target.value, e.target); markDirty(); }
    }
});
contentEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-hc]");
    if (btn && handlers[btn.dataset.hc]) handlers[btn.dataset.hc](btn, e);
});

/* ---------------- 表单小组件（返回 HTML 字符串） ---------------- */

function fieldText(label, value, onInput, opts) {
    opts = opts || {};
    return '<label class="field"><span>' + esc(label) + '</span>' +
        '<input type="' + (opts.type || "text") + '" value="' + esc(value) + '"' +
        (opts.step ? ' step="' + opts.step + '"' : "") +
        ' data-h="' + reg(onInput) + '"></label>';
}

function fieldArea(label, value, onInput, rows) {
    return '<label class="field"><span>' + esc(label) + '</span>' +
        '<textarea rows="' + (rows || 3) + '" data-h="' + reg(onInput) + '">' + esc(value) + '</textarea></label>';
}

function fieldColor(label, value, onInput) {
    const hid = reg(onInput);
    return '<div class="field"><span>' + esc(label) + '</span>' +
        '<div class="color-row">' +
        '<input type="color" value="' + esc(value || "#000000") + '" data-h="' + hid + '">' +
        '<input type="text" value="' + esc(value) + '" data-h="' + hid + '">' +
        '</div></div>';
}

function fieldSelect(label, value, options, onInput) {
    const opts = options.map((o) =>
        '<option value="' + esc(o.value) + '"' + (o.value === value ? " selected" : "") + '>' + esc(o.label) + '</option>'
    ).join("");
    return '<label class="field"><span>' + esc(label) + '</span>' +
        '<select data-h="' + reg(onInput) + '">' + opts + '</select></label>';
}

// 复选框：用于「草稿」这类开关，回调收到 (checked, element)
function fieldCheck(label, checked, onChange, hint) {
    const hid = reg((value, el) => {
        onChange(!!(el && el.checked));
        if (hint) markDirty();
    });
    return '<label class="field field-check"><span>' + esc(label) + '</span>' +
        '<span class="check-row"><input type="checkbox"' + (checked ? " checked" : "") +
        ' data-h="' + hid + '"><i>' + esc(hint || "") + '</i></span></label>';
}

// 单个图片字段：路径输入框 + 选择按钮 + 预览
function fieldImage(label, value, onChange) {
    const inputHid = reg((v) => onChange(v));
    const pickHid = reg(() => {
        openImagePicker((picked) => {
            onChange(picked.src);
            renderSection(currentSection);
        });
    });
    return '<div class="field img-field"><span>' + esc(label) + '</span>' +
        '<div class="img-row">' +
        '<input type="text" value="' + esc(value) + '" data-h="' + inputHid + '">' +
        '<button type="button" class="btn small" data-hc="' + pickHid + '">选择图片</button>' +
        '</div>' +
        (value ? '<img class="img-preview" src="' + esc(value) + '">' : "") +
        '</div>';
}

// 多张图片字段（story.img 最多 max 张；footprints.photos 不限；支持左右排序）
function fieldImageList(label, arr, max, onChange) {
    const items = arr.map((src, i) => {
        const leftHid = reg(() => {
            if (i === 0) return;
            arr.splice(i - 1, 0, arr.splice(i, 1)[0]);
            onChange(arr);
            markDirty();
            renderSection(currentSection);
        });
        const rightHid = reg(() => {
            if (i === arr.length - 1) return;
            arr.splice(i + 1, 0, arr.splice(i, 1)[0]);
            onChange(arr);
            markDirty();
            renderSection(currentSection);
        });
        const delHid = reg(() => {
            arr.splice(i, 1);
            onChange(arr);
            markDirty();
            renderSection(currentSection);
        });
        return '<div class="img-item">' +
            '<div class="img-thumb-wrap">' +
            '<span class="img-badge">#' + String(i + 1).padStart(2, "0") + '</span>' +
            '<img loading="lazy" decoding="async" src="' + esc(src) + '">' +
            '</div>' +
            '<div class="img-path" title="' + esc(src) + '">' + esc(src) + '</div>' +
            '<div class="img-ops">' +
            '<button type="button" class="btn small icon-btn" title="前移" data-hc="' + leftHid + '"' + (i === 0 ? " disabled" : "") + '>←</button>' +
            '<button type="button" class="btn small icon-btn" title="后移" data-hc="' + rightHid + '"' + (i === arr.length - 1 ? " disabled" : "") + '>→</button>' +
            '<button type="button" class="btn small danger" data-hc="' + delHid + '">删除</button>' +
            '</div>' +
            '</div>';
    }).join("");
    const canAdd = !max || arr.length < max;
    const addHid = reg(() => {
        openImagePicker((picked) => {
            arr.push(picked.src);
            onChange(arr);
            markDirty();
            renderSection(currentSection);
        });
    });
    return '<div class="field"><span>' + esc(label) + (max ? '（最多 ' + max + ' 张）' : "") + '</span>' +
        '<div class="img-list">' + items +
        '<button type="button" class="img-add" data-hc="' + addHid + '"' + (canAdd ? "" : " disabled") + '>+ 添加图片</button>' +
        '</div></div>';
}

/* ---------------- 列表编辑器骨架 ---------------- */

// listCard(items, i, item) 返回每张卡片内部 HTML；makeNew() 返回新条目
function renderList(container, items, itemCard, makeNew, addLabel) {
    const cards = items.map((item, i) => {
        const upHid = reg(() => {
            if (i === 0) return;
            items.splice(i - 1, 0, items.splice(i, 1)[0]);
            markDirty();
            renderSection(currentSection);
        });
        const downHid = reg(() => {
            if (i === items.length - 1) return;
            items.splice(i + 1, 0, items.splice(i, 1)[0]);
            markDirty();
            renderSection(currentSection);
        });
        const delHid = reg(() => {
            if (!confirm("确定删除这一条吗？")) return;
            items.splice(i, 1);
            markDirty();
            renderSection(currentSection);
        });
        return '<div class="card"><div class="card-head">' +
            '<span class="card-title">第 ' + (i + 1) + ' 条</span>' +
            '<span class="card-ops">' +
            '<button type="button" class="btn small" data-hc="' + upHid + '">上移</button>' +
            '<button type="button" class="btn small" data-hc="' + downHid + '">下移</button>' +
            '<button type="button" class="btn small danger" data-hc="' + delHid + '">删除</button>' +
            '</span></div>' +
            itemCard(item, i) +
            '</div>';
    }).join("");
    const addHid = reg(() => {
        items.push(makeNew());
        markDirty();
        renderSection(currentSection);
    });
    return cards + '<button type="button" class="add-item" data-hc="' + addHid + '">+ ' + esc(addLabel || "新增一条") + '</button>';
}

/* ---------------- 10 个区块 ---------------- */

const SECTIONS = [
    { id: "basics", title: "基础信息", render: renderBasics },
    { id: "album", title: "私人手作相册", render: renderAlbum },
    { id: "themes", title: "主题 THEMES", render: renderThemes },
    { id: "photos", title: "照片墙 photos", render: renderPhotos },
    { id: "story", title: "恋爱故事 story", render: renderStory },
    { id: "footprints", title: "足迹地图 footprints", render: renderFootprints },
    { id: "loveLetters", title: "情书 loveLetters", render: renderLoveLetters },
    { id: "heartbeatMoments", title: "心动瞬间", render: renderHeartbeat },
    { id: "meaningToMe", title: "她对我的意义", render: renderMeaning },
    { id: "milestones", title: "里程碑 milestones", render: renderMilestones },
    { id: "anniversary", title: "周年页 anniversary", render: renderAnniversary },
    { id: "yearbook", title: "年度总结 yearbook", render: renderYearbook },
    { id: "trilogy", title: "三篇章 · 你/我/我们", render: renderTrilogy },
    { id: "secondHalf", title: "下半场星图与配图", render: renderSecondHalf },
    { id: "birthday", title: "生日页 birthday", render: renderBirthday }
];

function renderBasics() {
    const c = state.CONFIG;
    c.music = c.music && typeof c.music === "object" ? c.music : { main: "", birthday: "", celebration: "" };
    c.github = c.github || {};
    return '<h2>基础信息</h2>' +
        '<div class="desc">站点主题、在一起的开始日期、背景音乐路径和 GitHub 仓库信息。</div>' +
        '<div class="card">' +
        fieldSelect("站点主题（siteTheme）", c.siteTheme || "journal", [
            { value: "journal", label: "2026 印象手账本（3D 拟物翻页 · 主入口）" },
            { value: "yearbook", label: "2026 年度放映「星尘与四季」" },
            { value: "album", label: "私人手作相册" },
            { value: "anniversary", label: "周年纪念版「第一年」" },
            { value: "birthday", label: "生日版（原版视觉与文案）" }
        ], (v) => { c.siteTheme = v; }) +
        '<div class="desc">保存后刷新前台生效。也可以直接用 index.html?theme=anniversary 或 ?theme=birthday 预览，不影响线上配置。</div>' +
        '</div>' +
        '<div class="card">' +
        fieldText("在一起的开始日期（startDate，格式 YYYY-MM-DD）", c.startDate, (v) => { c.startDate = v; }, { type: "date" }) +
        '<div class="field-row">' +
        fieldText("主背景音乐路径（music.main）", c.music.main, (v) => { c.music.main = v; }) +
        fieldText("生日页音乐路径（music.birthday）", c.music.birthday, (v) => { c.music.birthday = v; }) +
        '</div>' +
        fieldText("周年页音乐路径（music.celebration，留空则用生日页音乐）", c.music.celebration, (v) => { c.music.celebration = v; }) +
        '</div>' +
        '<div class="card">' +
        fieldText("GitHub 仓库地址（repoUrl，留空则不显示按钮）", c.github.repoUrl, (v) => { c.github.repoUrl = v; }) +
        '<div class="field-row">' +
        fieldText("commit 署名 · 你（authorName）", c.github.authorName, (v) => { c.github.authorName = v; }) +
        fieldText("commit 署名 · 她（coAuthorName）", c.github.coAuthorName, (v) => { c.github.coAuthorName = v; }) +
        '</div>' +
        fieldText("commit 主题（commitMessage）", c.github.commitMessage, (v) => { c.github.commitMessage = v; }) +
        '</div>';
}

function renderAlbum() {
    const a = state.CONFIG.album ||= {
        year: state.CONFIG.yearbook?.year || new Date().getFullYear(),
        title: "和你一起的", dedication: "", signature: "", coverPhoto: "images/together.jpg",
        photoCaption: "", letterTo: "亲启", letter: ""
    };
    return '<h2>私人手作相册</h2><div class="desc">回忆取自当年已发布的「恋爱故事」，珍藏小物取自「里程碑」。</div>' +
        '<div class="card"><h3>相册封面</h3>' +
        fieldText("年份", a.year, (v) => { a.year = Number(v); }, { type: "number" }) +
        fieldText("封面标题（年份自动排在下一行）", a.title, (v) => { a.title = v; }) +
        fieldText("题签", a.dedication, (v) => { a.dedication = v; }) +
        fieldText("落款", a.signature, (v) => { a.signature = v; }) +
        fieldImage("封面照片", a.coverPhoto, (v) => { a.coverPhoto = v; markDirty(); }) +
        fieldText("照片注记", a.photoCaption, (v) => { a.photoCaption = v; }) + '</div>' +
        '<div class="card"><h3>年末来信</h3>' +
        fieldText("信封题字", a.letterTo, (v) => { a.letterTo = v; }) +
        fieldArea("信件全文", a.letter, (v) => { a.letter = v; }, 12) + '</div>';
}

function renderThemes() {
    const keys = Object.keys(state.THEMES);
    const cards = keys.map((key, i) => {
        const t = state.THEMES[key];
        const keyHid = reg((v) => {
            // key 改名：重建对象保持顺序；失焦/渲染时才真正生效
            const newKey = v.trim();
            if (!newKey || newKey === key) return;
            if (state.THEMES[newKey]) {
                toast("主题 key「" + newKey + "」已存在", true);
                renderSection("themes");
                return;
            }
            const rebuilt = {};
            for (const k of Object.keys(state.THEMES)) {
                rebuilt[k === key ? newKey : k] = k === key ? Object.assign({}, t, { key: newKey }) : state.THEMES[k];
            }
            state.THEMES = rebuilt;
            renderSection("themes");
        });
        const delHid = reg(() => {
            const used = state.CONFIG.story && state.CONFIG.story.some((s) => s && s.theme === key);
            if (used && !confirm("有恋爱故事正在使用主题「" + key + "」，删除后保存会校验失败。仍要删除吗？")) return;
            delete state.THEMES[key];
            markDirty();
            renderSection("themes");
        });
        return '<div class="card"><div class="card-head">' +
            '<span class="card-title">' + esc(t.emoji || "") + ' ' + esc(key) + '</span>' +
            '<span class="card-ops"><button type="button" class="btn small danger" data-hc="' + delHid + '">删除</button></span></div>' +
            '<div class="field-row">' +
            fieldText("key（英文标识）", key, keyHid) +
            fieldText("名称（label）", t.label, (v) => { t.label = v; }) +
            fieldText("emoji", t.emoji, (v) => { t.emoji = v; }) +
            '</div>' +
            '<div class="field-row">' +
            fieldColor("主题色（color）", t.color, (v) => { t.color = v; }) +
            fieldText("光晕色（glow，可选）", t.glow, (v) => { t.glow = v; }) +
            '</div>' +
            fieldText("描述（desc）", t.desc, (v) => { t.desc = v; }) +
            '</div>';
    }).join("");
    const addHid = reg(() => {
        let n = 1;
        while (state.THEMES["theme" + n]) n++;
        const key = "theme" + n;
        state.THEMES[key] = { key: key, label: "新主题", emoji: "💗", color: "#4a6cf7", glow: "rgba(74, 108, 247, 0.28)", desc: "" };
        markDirty();
        renderSection("themes");
    });
    return '<h2>主题 THEMES</h2>' +
        '<div class="desc">恋爱故事时间轴使用的主题色。key 是英文标识，story 里通过 key 引用主题。</div>' +
        cards + '<button type="button" class="add-item" data-hc="' + addHid + '">+ 新增主题</button>';
}

function thumbOf(src) {
    const name = String(src || "").split("/").pop();
    return name ? "images/thumbs/" + name : "";
}

function renderPhotos() {
    const items = state.CONFIG.photos;
    return '<h2>照片墙 photos</h2>' +
        '<div class="desc">首屏照片墙。从图库选择或上传时会自动补上 images/thumbs/ 同名缩略图路径。</div>' +
        renderList(null, items, (p) => {
            return fieldImage("原图路径（src）", p.src, (v) => {
                p.src = v;
                if (v.indexOf("images/") === 0 && v.indexOf("images/thumbs/") !== 0) p.thumb = thumbOf(v);
            }) +
            fieldText("缩略图路径（thumb）", p.thumb, (v) => { p.thumb = v; });
        }, () => ({ src: "", thumb: "" }), "新增照片");
}

function storyImgArray(item) {
    if (Array.isArray(item.img)) return item.img;
    return item.img ? [item.img] : [];
}

function renderStory() {
    const items = state.CONFIG.story;
    const themeOptions = Object.keys(state.THEMES).map((k) => ({
        value: k,
        label: (state.THEMES[k].emoji || "") + " " + (state.THEMES[k].label || k) + "（" + k + "）"
    }));
    return '<h2>恋爱故事 story</h2>' +
        '<div class="desc">时间轴正序叙事。图片 1 张时存为字符串，多张存为数组（最多 4 张）。</div>' +
        renderList(null, items, (item) => {
            const imgs = storyImgArray(item);
            const commitImg = (arr) => {
                item.img = arr.length === 0 ? "" : (arr.length === 1 ? arr[0] : arr.slice());
            };
            return '<div class="field-row">' +
                fieldText("日期", item.date, (v) => { item.date = v; }, { type: "date" }) +
                fieldSelect("主题", item.theme || "", [{ value: "", label: "（未选择）" }].concat(themeOptions), (v) => { item.theme = v; }) +
                '</div>' +
                fieldText("标题", item.title, (v) => { item.title = v; }) +
                fieldArea("描述（支持 &lt;/br&gt; 换行）", item.desc, (v) => { item.desc = v; }, 4) +
                fieldImageList("图片", imgs, 4, commitImg) +
                fieldCheck("草稿（前台不展示）", !!item.draft, (v) => { item.draft = v; }, "内容还没写好时先勾上，填完再取消") +
                fieldCheck("精选（优先进入年度报告）", !!item.featured, (v) => { item.featured = v; }, "年度总结每个章节最多展示 3 条，精选优先");
        }, () => ({ date: "", title: "", desc: "", img: "", theme: themeOptions.length ? themeOptions[0].value : "", draft: false, featured: false }), "新增故事");
}

function renderFootprints() {
    const items = state.CONFIG.footprints;
    return '<h2>足迹地图 footprints（上半场 · 02–05 月）</h2>' +
        '<div class="desc">地图上的上半场回忆地标，按时间顺序排列。经纬度可在地图网站上右键复制。<br>👉 <b>2026 下半场时空星图（苏州平江路、临港七夕、东方明珠生日、莫干山露营、两家人的祝福）</b>请在左侧菜单 <b>「下半场星图与配图」</b> 里配置照片和文案。</div>' +
        renderList(null, items, (item) => {
            if (!Array.isArray(item.photos)) item.photos = item.photos ? [item.photos] : [];
            return fieldText("城市 · 地点（city）", item.city, (v) => { item.city = v; }) +
                '<div class="field-row">' +
                fieldText("简称（shortName）", item.shortName, (v) => { item.shortName = v; }) +
                fieldText("日期（date，如 2026-03）", item.date, (v) => { item.date = v; }) +
                fieldText("图标 emoji（icon）", item.icon, (v) => { item.icon = v; }) +
                '</div>' +
                '<div class="field-row">' +
                fieldText("纬度（lat）", item.lat, (v) => { item.lat = parseFloat(v) || 0; }, { type: "number", step: "0.01" }) +
                fieldText("经度（lng）", item.lng, (v) => { item.lng = parseFloat(v) || 0; }, { type: "number", step: "0.01" }) +
                '</div>' +
                fieldImageList("照片", item.photos, 0, (arr) => { item.photos = arr; });
        }, () => ({ city: "", shortName: "", date: "", lat: 0, lng: 0, icon: "📍", photos: [] }), "新增足迹");
}

function renderLoveLetters() {
    const items = state.CONFIG.loveLetters;
    return '<h2>情书 loveLetters</h2>' +
        '<div class="desc">双面情书卡片，可写多封，按顺序展示。</div>' +
        renderList(null, items, (item) => {
            return fieldText("标题", item.title, (v) => { item.title = v; }) +
                '<div class="field-row">' +
                fieldText("日期", item.date, (v) => { item.date = v; }, { type: "date" }) +
                fieldText("写信人（from）", item.from, (v) => { item.from = v; }) +
                fieldText("收信人（to）", item.to, (v) => { item.to = v; }) +
                fieldText("火漆 emoji（seal）", item.seal, (v) => { item.seal = v; }) +
                '</div>' +
                fieldArea("正文（换行直接回车即可）", item.content, (v) => { item.content = v; }, 5) +
                fieldText("署名（signature）", item.signature, (v) => { item.signature = v; });
        }, () => ({ title: "", date: "", from: "", to: "", content: "", signature: "", seal: "💌" }), "新增情书");
}

function renderHeartbeat() {
    const items = state.CONFIG.heartbeatMoments;
    return '<h2>心动瞬间 heartbeatMoments</h2>' +
        '<div class="desc">照片 + 文字卡片。</div>' +
        renderList(null, items, (item) => {
            return fieldImage("图片", item.img, (v) => { item.img = v; }) +
                fieldArea("文字", item.text, (v) => { item.text = v; }, 3);
        }, () => ({ img: "", text: "" }), "新增心动瞬间");
}

function renderMeaning() {
    const items = state.CONFIG.meaningToMe;
    return '<h2>她对我的意义 meaningToMe</h2>' +
        '<div class="desc">标题 + 一段内容。</div>' +
        renderList(null, items, (item) => {
            return fieldText("标题", item.title, (v) => { item.title = v; }) +
                fieldArea("内容", item.content, (v) => { item.content = v; }, 5);
        }, () => ({ title: "", content: "" }), "新增一条");
}

function renderMilestones() {
    const items = state.CONFIG.milestones;
    return '<h2>里程碑 milestones</h2>' +
        '<div class="desc">她已经为我做过的、让我感动的事。</div>' +
        renderList(null, items, (item) => {
            return '<div class="field-row">' +
                fieldText("图标 emoji", item.icon, (v) => { item.icon = v; }) +
                fieldText("标题", item.title, (v) => { item.title = v; }) +
                '</div>' +
                fieldArea("描述（desc）", item.desc, (v) => { item.desc = v; }, 2) +
                fieldArea("引言（quote）", item.quote, (v) => { item.quote = v; }, 5) +
                fieldImage("图片", item.img, (v) => { item.img = v; });
        }, () => ({ icon: "⭐", title: "", desc: "", quote: "", img: "" }), "新增里程碑");
}

/* ---------------- 文案包共用的字段 ---------------- */

function ensurePack(name) {
    const c = state.CONFIG;
    const pack = c[name] = c[name] || {};
    pack.hero = pack.hero || {};
    pack.sections = pack.sections || {};
    pack.transition = pack.transition || {};
    pack.celebration = pack.celebration || {};
    return pack;
}

function heroFields(pack) {
    return fieldText("页面标题（浏览器标签，title）", pack.title, (v) => { pack.title = v; }) +
        fieldText("首屏大标题（hero.h1）", pack.hero.h1, (v) => { pack.hero.h1 = v; }) +
        fieldText("首屏副标题（hero.subtitle）", pack.hero.subtitle, (v) => { pack.hero.subtitle = v; }) +
        fieldArea("首屏小字（hero.note，可换行）", pack.hero.note, (v) => { pack.hero.note = v; }, 3);
}

function sectionTitleFields(pack) {
    return '<div class="field-row">' +
        fieldText("故事时间轴（sections.story）", pack.sections.story, (v) => { pack.sections.story = v; }) +
        fieldText("足迹地图（sections.footprints）", pack.sections.footprints, (v) => { pack.sections.footprints = v; }) +
        '</div>' +
        '<div class="field-row">' +
        fieldText("心动瞬间（sections.heartbeat）", pack.sections.heartbeat, (v) => { pack.sections.heartbeat = v; }) +
        fieldText("情书（sections.letters）", pack.sections.letters, (v) => { pack.sections.letters = v; }) +
        '</div>' +
        '<div class="field-row">' +
        fieldText("你对我的意义（sections.meaning）", pack.sections.meaning, (v) => { pack.sections.meaning = v; }) +
        fieldText("里程碑（sections.milestones）", pack.sections.milestones, (v) => { pack.sections.milestones = v; }) +
        '</div>' +
        '<div class="field-row">' +
        fieldText("过渡页小字（transition.pretitle）", pack.transition.pretitle, (v) => { pack.transition.pretitle = v; }) +
        fieldText("过渡页标题（transition.headline）", pack.transition.headline, (v) => { pack.transition.headline = v; }) +
        '</div>' +
        fieldText("页脚文案（footer）", pack.footer, (v) => { pack.footer = v; });
}

function celebrationFields(pack, isAnniv) {
    const cel = pack.celebration;
    return '<div class="field-row">' +
        fieldText("背景巨型数字（bigNumber）", pack.bigNumber, (v) => { pack.bigNumber = v; }) +
        fieldText("蛋糕上的数字牌（cakeNumber）", pack.cakeNumber, (v) => { pack.cakeNumber = v; }) +
        '</div>' +
        fieldText("庆祝页顶部小字（celebration.pretitle）", cel.pretitle, (v) => { cel.pretitle = v; }) +
        fieldText(isAnniv ? "大标题（celebration.title，必须 4 个字）" : "大标题（celebration.title）", cel.title, (v) => { cel.title = v; }) +
        fieldText("标题下小字（celebration.subtitle）", cel.subtitle, (v) => { cel.subtitle = v; }) +
        fieldArea("证书开头的寄语（celebration.message）", cel.message, (v) => { cel.message = v; }, 3) +
        fieldArea("手写信正文（celebration.letter）", cel.letter, (v) => { cel.letter = v; }, 14) +
        fieldText("信件署名（celebration.letterSignature）", cel.letterSignature, (v) => { cel.letterSignature = v; }) +
        '<div class="field-row">' +
        fieldText("吹灭蜡烛后文案（celebration.afterBlowHint）", cel.afterBlowHint, (v) => { cel.afterBlowHint = v; }) +
        fieldText("收藏提示文案（celebration.wishText）", cel.wishText, (v) => { cel.wishText = v; }) +
        '</div>';
}

function renderAnniversary() {
    const a = ensurePack("anniversary");
    const cel = a.celebration;
    cel.certificate = cel.certificate || {};

    const labels = cel.candleLabels = Array.isArray(cel.candleLabels) ? cel.candleLabels : [];
    for (let i = 0; i < 3; i++) {
        if (typeof labels[i] !== "string") labels[i] = "";
    }
    if (!Array.isArray(a.secondYear)) a.secondYear = [];

    return '<h2>周年页 anniversary</h2>' +
        '<div class="desc">一周年纪念版（默认主题）的全部文案。改动后保存，前台刷新即可看到。</div>' +
        '<div class="card">' +
        '<div class="field-row">' +
        fieldText("一周年日期（date，YYYY-MM-DD）", a.date, (v) => { a.date = v; }) +
        fieldText("页面标题（title）", a.title, (v) => { a.title = v; }) +
        '</div>' +
        '</div>' +
        '<div class="card"><h3 class="card-title">首屏</h3>' + heroFields(a) + '</div>' +
        '<div class="card"><h3 class="card-title">板块标题</h3>' + sectionTitleFields(a) + '</div>' +
        '<div class="card"><h3 class="card-title">周年夜（星空页）</h3>' + celebrationFields(a, true) +
        '<div class="field-row">' +
        fieldText("蜡烛约定 01", labels[0], (v) => { labels[0] = v; }) +
        fieldText("蜡烛约定 02", labels[1], (v) => { labels[1] = v; }) +
        fieldText("蜡烛约定 03", labels[2], (v) => { labels[2] = v; }) +
        '</div>' +
        '<div class="field-row">' +
        fieldText("证书标题（certificate.title）", cel.certificate.title, (v) => { cel.certificate.title = v; }) +
        fieldText("证书说明（certificate.note）", cel.certificate.note, (v) => { cel.certificate.note = v; }) +
        '</div>' +
        fieldText("证书落款（certificate.signature）", cel.certificate.signature, (v) => { cel.certificate.signature = v; }) +
        '</div>' +
        '<div class="card"><h3 class="card-title">给第二年（可勾选清单）</h3>' +
        '<div class="desc">勾选状态保存在对方浏览器本地，不需要服务器。</div>' +
        renderList(null, a.secondYear, (item) => {
            return fieldText("计划内容", item.text, (v) => { item.text = v; });
        }, () => ({ text: "" }), "新增一条计划") +
        '</div>';
}

/* ---------------- 年度总结 ---------------- */

function collectDefaultOrbitPhotos(limit) {
    const c = state.CONFIG || {};
    const year = String((c.yearbook && c.yearbook.year) || 2026);
    const pool = [];
    const seen = new Set();
    const orig = (p) => String(p || "").replace(/^images\/thumbs\//, "images/");
    const push = (src) => {
        const s = orig(src);
        if (!s || seen.has(s) || pool.length >= limit) return;
        seen.add(s);
        pool.push(s);
    };
    (c.heartbeatMoments || []).forEach((m) => { if (m && m.img) push(m.img); });
    if (c.album && c.album.coverPhoto) push(c.album.coverPhoto);
    (c.story || [])
        .filter((s) => s && !s.draft && String(s.date || "").startsWith(year))
        .slice()
        .sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")))
        .forEach((s) => {
            const imgs = storyImgArray(s);
            if (imgs.length) push(imgs[0]);
        });
    (c.photos || []).forEach((p) => { if (p) push(typeof p === "string" ? p : p.src); });
    return pool;
}

function renderYearbook() {
    const y = state.CONFIG.yearbook = state.CONFIG.yearbook || {};
    y.finale = y.finale || {};
    y.countdown = y.countdown || {};
    if (!Array.isArray(y.intro)) y.intro = [];
    if (!Array.isArray(y.chapters)) y.chapters = [];
    if (!Array.isArray(y.photoStrip)) y.photoStrip = [];
    if (!Array.isArray(y.quotes)) y.quotes = [];
    if (!Array.isArray(y.highlights)) y.highlights = [];
    if (!Array.isArray(y.keywords)) y.keywords = [];
    if (!Array.isArray(y.wishes)) y.wishes = [];

    const seedOrbitHid = reg(() => {
        if (y.photoStrip.length && !confirm("将用当前自动聚合的 12 张照片覆盖这里的列表，确定继续吗？")) return;
        y.photoStrip = collectDefaultOrbitPhotos(12);
        markDirty();
        renderSection(currentSection);
        toast("已载入当前默认的 " + y.photoStrip.length + " 张星环照片，可自由增删和调序");
    });
    const clearOrbitHid = reg(() => {
        if (!y.photoStrip.length) return;
        if (!confirm("清空后将恢复为自动聚合模式，确定清空吗？")) return;
        y.photoStrip = [];
        markDirty();
        renderSection(currentSection);
        toast("已清空，记忆星环将恢复自动聚合");
    });

    const chapterCards = y.chapters.map((chapter, i) => {
        const months = Array.isArray(chapter.months) ? chapter.months.join("–") : "";
        return '<div class="card"><div class="card-head">' +
            '<span class="card-title">章节 0' + (i + 1) + ' · ' + esc(chapter.title || "") + '</span>' +
            '<span class="card-ops"><i>' + esc(months) + ' 月</i></span></div>' +
            fieldText("章节标题", chapter.title, (v) => { chapter.title = v; }) +
            fieldArea("章节说明（note）", chapter.note, (v) => { chapter.note = v; }, 2) +
            '</div>';
    }).join("");

    return '<h2>年度总结 yearbook</h2>' +
        '<div class="desc">独立页面 yearbook.html（跨年夜放映）。故事内容自动从「恋爱故事」按月份归章，空章节会自动隐藏。</div>' +
        '<div class="card">' +
        '<div class="field-row">' +
        fieldText("年份（year）", y.year, (v) => { y.year = parseInt(v, 10) || 2026; }, { type: "number" }) +
        fieldText("每页自动播放秒数（autoSeconds）", y.autoSeconds, (v) => { y.autoSeconds = parseInt(v, 10) || 9; }, { type: "number" }) +
        '</div>' +
        fieldText("封面标题（title）", y.title, (v) => { y.title = v; }) +
        fieldText("封面副标题（subtitle）", y.subtitle, (v) => { y.subtitle = v; }) +
        fieldText("开始按钮文字（openButton）", y.openButton, (v) => { y.openButton = v; }) +
        fieldArea("引言（intro，一行一段）", y.intro.join("\n"), (v) => {
            y.intro = v.split("\n").map((line) => line.trim()).filter(Boolean);
        }, 3) +
        '</div>' +
        '<div class="card"><h3 class="card-title">章节标题（月份区间固定）</h3>' + chapterCards + '</div>' +
        '<div class="card">' +
        '<div class="card-head">' +
        '<span class="card-title">第一幕 · 记忆星环照片（photoStrip）</span>' +
        '<span class="card-ops">' +
        '<button type="button" class="btn small" data-hc="' + seedOrbitHid + '">载入当前默认 12 张</button>' +
        (y.photoStrip.length ? '<button type="button" class="btn small danger" data-hc="' + clearOrbitHid + '">清空恢复自动</button>' : '') +
        '</span></div>' +
        '<div class="desc">留空时自动从「心动瞬间 → 封面照片 → 恋爱故事 → 照片墙」聚合 12 张；手动添加后，第一幕 3D 记忆星环将严格按这里的图片与顺序展示（建议 6–12 张，点 ← / → 可调序，日期与文案会自动关联原故事/心动瞬间）。</div>' +
        fieldImageList("手动指定星环照片", y.photoStrip, 12, (arr) => { y.photoStrip = arr; }) +
        '</div>' +
        '<div class="card"><h3 class="card-title">我们说过的话</h3>' +
        renderList(null, y.quotes, (item) => {
            return fieldArea("语录", item.text, (v) => { item.text = v; }, 2) +
                fieldText("出处", item.from, (v) => { item.from = v; });
        }, () => ({ text: "", from: "" }), "新增一条语录") +
        '</div>' +
        '<div class="card"><h3 class="card-title">年度之最</h3>' +
        renderList(null, y.highlights, (item) => {
            return '<div class="field-row">' +
                fieldText("标签（label）", item.label, (v) => { item.label = v; }) +
                fieldText("标题", item.title, (v) => { item.title = v; }) +
                '</div>' +
                fieldArea("说明", item.text, (v) => { item.text = v; }, 3) +
                fieldImage("配图", item.img, (v) => { item.img = v; });
        }, () => ({ label: "", title: "", text: "", img: "" }), "新增一条") +
        '</div>' +
        '<div class="card"><h3 class="card-title">年度关键词</h3>' +
        renderList(null, y.keywords, (item) => {
            return fieldText("关键词", item.word, (v) => { item.word = v; }) +
                fieldArea("解释", item.note, (v) => { item.note = v; }, 2);
        }, () => ({ word: "", note: "" }), "新增关键词") +
        '</div>' +
        '<div class="card"><h3 class="card-title">2027 想一起做</h3>' +
        renderList(null, y.wishes, (item, i) => {
            return fieldText("计划", item, (v) => { y.wishes[i] = v; });
        }, () => "", "新增一条计划") +
        '</div>' +
        '<div class="card"><h3 class="card-title">终章</h3>' +
        '<div class="field-row">' +
        fieldText("大标题（finale.title）", y.finale.title, (v) => { y.finale.title = v; }) +
        fieldText("副标题（finale.subtitle）", y.finale.subtitle, (v) => { y.finale.subtitle = v; }) +
        '</div>' +
        fieldArea("信（finale.letter，一行一段）", y.finale.letter, (v) => { y.finale.letter = v; }, 10) +
        fieldText("署名（finale.signature）", y.finale.signature, (v) => { y.finale.signature = v; }) +
        '</div>' +
        '<div class="card"><h3 class="card-title">倒计时</h3>' +
        '<div class="desc">按本机时间。unlockAt 留空表示随时可看；填了则在此之前封面显示“封存中”。</div>' +
        '<div class="field-row">' +
        fieldText("零点时刻（countdown.target）", y.countdown.target, (v) => { y.countdown.target = v; }) +
        fieldText("封存结束（countdown.unlockAt，可留空）", y.countdown.unlockAt, (v) => { y.countdown.unlockAt = v; }) +
        '</div>' +
        fieldText("背景音乐路径（music，留空用主站音乐）", y.music, (v) => { y.music = v; }) +
        '</div>';
}

function renderTrilogy() {
    const y = state.CONFIG.yearbook = state.CONFIG.yearbook || {};
    const her = y.herYear = (y.herYear && typeof y.herYear === "object") ? y.herYear : { stars: [] };
    if (!Array.isArray(her.stars)) her.stars = [];
    const my = y.myYear = (y.myYear && typeof y.myYear === "object") ? y.myYear : { pillars: [] };
    if (!Array.isArray(my.pillars)) my.pillars = [];
    const merge = y.mergeBridge = (y.mergeBridge && typeof y.mergeBridge === "object") ? y.mergeBridge : {};

    return '<h2>三篇章叙事 · 你走过的这一年 / 我所经历的这一年 / 于是，成了我们的这一年</h2>' +
        '<div class="desc">管理三篇章主线文案与配图。第一篇章的 8 颗成长星辰留空图片时会自动显示专属微光插画；点「选择图片 → 上传新图片」可随时替换成实拍照片。</div>' +
        '<div class="card"><h3 class="card-title">第一篇章 · 《你走过的这一年》基础文案</h3>' +
        '<div class="field-row">' +
        fieldText("章节标题", her.title, (v) => { her.title = v; }) +
        fieldText("英文副标（kicker）", her.kicker, (v) => { her.kicker = v; }) +
        '</div>' +
        fieldArea("导语（subtitle）", her.subtitle, (v) => { her.subtitle = v; }, 2) +
        fieldArea("本篇结尾加冕寄语（crownQuote）", her.crownQuote, (v) => { her.crownQuote = v; }, 2) +
        fieldText("结尾落款（crownSign）", her.crownSign, (v) => { her.crownSign = v; }) +
        '</div>' +
        '<div class="card"><h3 class="card-title">第一篇章 · 她的 8 颗成长星辰（支持增删与调序）</h3>' +
        renderList(null, her.stars, (st) => {
            return '<div class="field-row">' +
                fieldText("月份（如 06 月）", st.month, (v) => { st.month = v; }) +
                fieldText("星辰标签（如 搬进自己的小窝）", st.tag, (v) => { st.tag = v; }) +
                fieldText("图标 emoji", st.icon, (v) => { st.icon = v; }) +
                '</div>' +
                fieldText("主标题（title）", st.title, (v) => { st.title = v; }) +
                fieldArea("她的这一步（story）", st.story, (v) => { st.story = v; }, 3) +
                fieldArea("我站在一旁看见的你（myEye）", st.myEye, (v) => { st.myEye = v; }, 2) +
                fieldImage("配图（留空则显示专属微光艺术插画）", st.img || "", (v) => { st.img = v; });
        }, () => ({ id: "star_" + Date.now(), month: "", tag: "", icon: "✨", art: "shine", title: "", story: "", myEye: "", img: "" }), "新增一颗成长星辰") +
        '</div>' +
        '<div class="card"><h3 class="card-title">第二篇章 · 《我所经历的这一年》（陪伴者视角）</h3>' +
        '<div class="field-row">' +
        fieldText("章节标题", my.title, (v) => { my.title = v; }) +
        fieldText("英文副标（kicker）", my.kicker, (v) => { my.kicker = v; }) +
        '</div>' +
        fieldArea("导语（subtitle）", my.subtitle, (v) => { my.subtitle = v; }, 2) +
        fieldText("锚点誓言（anchorPromise）", my.anchorPromise, (v) => { my.anchorPromise = v; }) +
        renderList(null, my.pillars, (p) => {
            return '<div class="field-row">' +
                fieldText("眉批微字（whisper，如 初春 · 关于偏爱）", p.whisper || p.tag || "", (v) => { p.whisper = v; }) +
                fieldText("散文小标题（title）", p.title, (v) => { p.title = v; }) +
                '</div>' +
                fieldArea("独白正文（text）", p.text, (v) => { p.text = v; }, 3) +
                fieldText("暖金微光点亮句（highlight，从正文中摘半句，选填）", p.highlight || "", (v) => { p.highlight = v; });
        }, () => ({ whisper: "", title: "", text: "", highlight: "" }), "新增一段独白") +
        '</div>' +
        '<div class="card"><h3 class="card-title">第三篇章 · 《以上种种，汇聚成了我们这一年》时空汇聚转场</h3>' +
        '<div class="field-row">' +
        fieldText("左侧光轨标签（你）", merge.leftTag, (v) => { merge.leftTag = v; }) +
        fieldText("右侧光轨标签（我）", merge.rightTag, (v) => { merge.rightTag = v; }) +
        '</div>' +
        fieldText("合流大标题（title）", merge.title, (v) => { merge.title = v; }) +
        fieldArea("合流导语（subtitle）", merge.subtitle, (v) => { merge.subtitle = v; }, 2) +
        '</div>';
}

function renderSecondHalf() {
    const y = state.CONFIG.yearbook = state.CONFIG.yearbook || {};
    if (!Array.isArray(y.secondHalfAtlas)) y.secondHalfAtlas = [];
    y.specialFeatures = (y.specialFeatures && typeof y.specialFeatures === "object") ? y.specialFeatures : {};
    y.specialFeatures.qixi = y.specialFeatures.qixi || {};
    if (!Array.isArray(y.specialFeatures.qixi.photos)) y.specialFeatures.qixi.photos = [];
    y.specialFeatures.blessing = y.specialFeatures.blessing || {};
    if (!Array.isArray(y.specialFeatures.blessing.photos)) y.specialFeatures.blessing.photos = [];
    y.triumphPhotos = (y.triumphPhotos && typeof y.triumphPhotos === "object") ? y.triumphPhotos : { storm: "", grind: "", temple: "", dawn: "" };

    const featureBadges = {
        qixi: "★ 关联独立专题 I · 临港七夕",
        birthday: "★ 关联独立专题 II · 尼泊尔手账本",
        blessing: "★ 关联独立专题 III · 两家人的祝福"
    };

    const atlasCards = y.secondHalfAtlas.map((stop, idx) => {
        if (!Array.isArray(stop.photos)) stop.photos = stop.photos ? [stop.photos] : [];
        const badge = stop.featureKey && featureBadges[stop.featureKey] ? ('<i>' + esc(featureBadges[stop.featureKey]) + '</i>') : ('<i>第 ' + (idx + 1) + ' 站</i>');
        return '<div class="card">' +
            '<div class="card-head">' +
            '<span class="card-title">' + esc((stop.icon || "✦") + " " + (stop.shortDate || "") + " · " + (stop.city || stop.shortName || ("第 " + (idx + 1) + " 站"))) + '</span>' +
            '<span class="card-ops">' + badge + '</span>' +
            '</div>' +
            fieldImageList("实拍照片（第 1 张为地图右侧封面大图；传多张后点击大图可在灯箱全部滑看）", stop.photos, 0, (arr) => { stop.photos = arr; }) +
            '<div class="field-row">' +
            fieldText("日期（date）", stop.date, (v) => { stop.date = v; }) +
            fieldText("地点标题（city）", stop.city, (v) => { stop.city = v; }) +
            '</div>' +
            fieldText("副标题（tagline）", stop.tagline, (v) => { stop.tagline = v; }) +
            fieldArea("故事简介（note）", stop.note, (v) => { stop.note = v; }, 3) +
            '</div>';
    }).join("");

    const triumphStages = [
        { key: "storm", label: "第 1 幕 · 动荡时刻（storm）" },
        { key: "grind", label: "第 2 幕 · 深夜并肩（grind）" },
        { key: "temple", label: "第 3 幕 · 龙华寺祈愿（temple）" },
        { key: "dawn", label: "第 4 幕 · 新舞台启程（dawn）" }
    ];
    const triumphFields = triumphStages.map((s) =>
        fieldImage(s.label, y.triumphPhotos[s.key] || "", (v) => { y.triumphPhotos[s.key] = v; })
    ).join("");

    return '<h2>下半场星图与配图（2026 下半场首映）</h2>' +
        '<div class="desc">配置 <b>第三幕 · 下半场时空星图（07–10 月 5 站）</b> 的实拍写真、专题馆照片与逆袭篇章配图。点击「+ 添加图片 → 上传新图片」可直接从电脑上传照片；填好后点右上角 <b>保存</b>，前台就会自动替换原先的预留插画位。</div>' +
        (atlasCards || '<div class="card"><div class="desc">当前配置里没有 secondHalfAtlas 站点数据。</div></div>') +
        '<div class="card"><h3 class="card-title">独立专题馆额外配图（选填）</h3>' +
        '<div class="desc">如果这里留空，专题馆 I（临港七夕）和专题馆 III（两家人的祝福）会自动复用上面对应星图站点里的照片；如果你想在专题页里放更多不同的照片，可以在下面单独配置。</div>' +
        fieldImageList("专题馆 I · 临港第一个七夕画廊（qixi.photos）", y.specialFeatures.qixi.photos, 0, (arr) => { y.specialFeatures.qixi.photos = arr; }) +
        fieldImageList("专题馆 III · 两家人的祝福画廊（blessing.photos）", y.specialFeatures.blessing.photos, 0, (arr) => { y.specialFeatures.blessing.photos = arr; }) +
        '</div>' +
        '<div class="card"><h3 class="card-title">第二幕下半场 · 职场并肩逆袭四幕配图（选填）</h3>' +
        '<div class="desc">留空时显示内置艺术画面，填入照片后自动替换为实拍图。</div>' +
        triumphFields +
        '</div>';
}

function renderBirthday() {
    const b = ensurePack("birthday");
    return '<h2>生日页 birthday</h2>' +
        '<div class="desc">原版生日主题的全部文案。把「基础信息 → 站点主题」切到生日版时使用这些内容。</div>' +
        '<div class="card">' + heroFields(b) + '</div>' +
        '<div class="card"><h3 class="card-title">板块标题</h3>' + sectionTitleFields(b) + '</div>' +
        '<div class="card"><h3 class="card-title">生日夜（星空页）</h3>' + celebrationFields(b, false) + '</div>';
}

/* ---------------- 渲染框架 ---------------- */

function renderSection(id) {
    currentSection = id;
    const sec = SECTIONS.find((s) => s.id === id);
    handlers = {}; // 重渲染时清掉旧处理器，防止泄漏
    contentEl.innerHTML = '<div class="section active" id="section-' + id + '">' + sec.render() + '</div>';
    document.querySelectorAll(".sidebar .nav-item").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.section === id);
    });
}

function renderSidebar() {
    const sidebar = document.getElementById("sidebar");
    sidebar.innerHTML = SECTIONS.map((s) =>
        '<button type="button" class="nav-item" data-section="' + s.id + '">' + esc(s.title) + '</button>'
    ).join("");
    sidebar.addEventListener("click", (e) => {
        const btn = e.target.closest(".nav-item");
        if (btn) renderSection(btn.dataset.section);
    });
}

/* ---------------- 图片选择器 ---------------- */

const pickerMask = document.getElementById("pickerMask");
const pickerGrid = document.getElementById("pickerGrid");
const uploadInput = document.getElementById("uploadInput");
let pickerCallback = null;

async function openImagePicker(cb) {
    pickerCallback = cb;
    pickerMask.classList.add("show");
    pickerGrid.innerHTML = '<div class="picker-empty">加载中…</div>';
    try {
        if (!imagesCache) {
            const res = await fetch("/api/images");
            imagesCache = await res.json();
        }
        renderPickerGrid();
    } catch (err) {
        pickerGrid.innerHTML = '<div class="picker-empty">图片列表加载失败：' + esc(err.message) + '</div>';
    }
}

function renderPickerGrid() {
    if (!imagesCache || !imagesCache.length) {
        pickerGrid.innerHTML = '<div class="picker-empty">images/ 目录还没有图片，点击右上角"上传新图片"。</div>';
        return;
    }
    // 网格统一用 400px 缩略图，避免一次加载上百张原图造成卡顿；缩略图缺失时回退原图
    pickerGrid.innerHTML = imagesCache.map((item) => {
        const original = "images/" + encodeURIComponent(item.name);
        const src = item.thumb ? "images/thumbs/" + encodeURIComponent(item.thumb) : original;
        const fallback = item.thumb ? ' onerror="this.onerror=null;this.src=\'' + original + '\'"' : "";
        return '<div class="picker-item" data-name="' + esc(item.name) + '">' +
            '<img loading="lazy" decoding="async" src="' + src + '"' + fallback + '>' +
            '<div class="picker-name">' + esc(item.name) + '</div>' +
            '</div>';
    }).join("");
}

pickerGrid.addEventListener("click", (e) => {
    const item = e.target.closest(".picker-item");
    if (!item || !pickerCallback) return;
    const src = "images/" + item.dataset.name;
    const cb = pickerCallback;
    closePicker();
    cb({ src: src, thumb: thumbOf(src) });
});

function closePicker() {
    pickerMask.classList.remove("show");
    pickerCallback = null;
}

document.getElementById("pickerCloseBtn").addEventListener("click", closePicker);
pickerMask.addEventListener("click", (e) => { if (e.target === pickerMask) closePicker(); });

document.getElementById("pickerUploadBtn").addEventListener("click", () => uploadInput.click());

// 用 Canvas 生成最长边 400px 的 JPEG 缩略图
function makeThumbDataUrl(file) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            const max = 400;
            const scale = Math.min(1, max / Math.max(img.width, img.height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
            URL.revokeObjectURL(url);
            resolve(canvas.toDataURL("image/jpeg", 0.85));
        };
        img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("图片读取失败")); };
        img.src = url;
    });
}

function readAsDataUrl(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("文件读取失败"));
        reader.readAsDataURL(file);
    });
}

uploadInput.addEventListener("change", async () => {
    const file = uploadInput.files[0];
    uploadInput.value = "";
    if (!file || !pickerCallback) return;
    try {
        toast("正在上传…");
        const [original, thumb] = await Promise.all([readAsDataUrl(file), makeThumbDataUrl(file)]);
        const res = await fetch("/api/upload", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ filename: file.name, original: original, thumb: thumb })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || ("HTTP " + res.status));
        imagesCache = null; // 让下次打开选择器时刷新列表
        const cb = pickerCallback;
        closePicker();
        cb({ src: data.src, thumb: data.thumb });
        toast("上传成功");
    } catch (err) {
        toast("上传失败：" + err.message, true);
    }
});

/* ---------------- 加载与保存 ---------------- */

async function loadConfig() {
    try {
        const res = await fetch("/api/config");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || ("HTTP " + res.status));
        state.THEMES = data.THEMES || {};
        state.CONFIG = data.CONFIG || {};
        dirty = false;
        // 支持 ?section=anniversary 直接打开某个区块
        const wanted = new URLSearchParams(location.search).get("section");
        const target = wanted && SECTIONS.some((s) => s.id === wanted) ? wanted : "basics";
        renderSection(target);
    } catch (err) {
        contentEl.innerHTML = '<div class="loading">配置加载失败：' + esc(err.message) +
            '<br><br>请确认是通过 <b>npm start</b> 启动后访问 http://127.0.0.1:3000/admin.html</div>';
    }
}

async function saveConfig() {
    const btn = document.getElementById("saveBtn");
    btn.disabled = true;
    try {
        const res = await fetch("/api/config", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ THEMES: state.THEMES, CONFIG: state.CONFIG })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || ("HTTP " + res.status));
        dirty = false;
        toast("已写入 js/config.js（旧版本已备份为 config.js.bak）");
    } catch (err) {
        toast("保存失败：" + err.message, true);
    } finally {
        btn.disabled = false;
    }
}

document.getElementById("saveBtn").addEventListener("click", saveConfig);

// 预览：不写入配置，直接带主题参数打开前台
const previewAnnivBtn = document.getElementById("previewAnnivBtn");
const previewBirthdayBtn = document.getElementById("previewBirthdayBtn");
const previewYearbookBtn = document.getElementById("previewYearbookBtn");
if (previewAnnivBtn) {
    previewAnnivBtn.addEventListener("click", () => window.open("index.html?theme=anniversary", "_blank"));
}
if (previewBirthdayBtn) {
    previewBirthdayBtn.addEventListener("click", () => window.open("index.html?theme=birthday", "_blank"));
}
if (previewYearbookBtn) {
    previewYearbookBtn.addEventListener("click", () => window.open("yearbook.html?preview=1", "_blank"));
}

window.addEventListener("beforeunload", (e) => {
    if (dirty) {
        e.preventDefault();
        e.returnValue = "有未保存的修改，确定离开吗？";
    }
});

renderSidebar();
loadConfig();
