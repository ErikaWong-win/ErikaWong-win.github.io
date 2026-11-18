/**
 * 年度放映 · yearbook.js
 * 独立于主站：只读全局配置，不依赖 script.js。
 * 流程：配置 → 章节派生 → 生成页面 → 翻页/自动播放 → 倒计时/烟花/音乐
 */
(function () {
    "use strict";

    // ==================== 参数与配置 ====================
    const PARAMS = new URLSearchParams(location.search);

    // 注意：config.js 里的 CONFIG 是顶层 const，不会挂到 window 上，
    // 这里用 typeof 读取同一个全局词法绑定；缺失时退回空对象。
    const CFG = (typeof CONFIG !== "undefined" && CONFIG) ? CONFIG : {};

    const DEFAULTS = {
        year: new Date().getFullYear(),
        title: "我们的年度报告",
        subtitle: "",
        openButton: "点一下，开始放映",
        intro: [],
        chapters: [
            { title: "相遇", note: "", months: [1, 3] },
            { title: "春天", note: "", months: [4, 5] },
            { title: "夏天", note: "", months: [6, 8] },
            { title: "秋天", note: "", months: [9, 11] },
            { title: "冬天", note: "", months: [12, 12] }
        ],
        photoStrip: [],
        quotes: [],
        highlights: [],
        keywords: [],
        wishes: [],
        finale: { title: "新年快乐", subtitle: "", letter: "", signature: "" },
        countdown: { target: "", unlockAt: "" },
        music: "",
        autoSeconds: 9
    };

    const yb = CFG.yearbook || {};
    const SETTINGS = Object.assign({}, DEFAULTS, yb);
    SETTINGS.finale = Object.assign({}, DEFAULTS.finale, yb.finale || {});
    SETTINGS.countdown = Object.assign({}, DEFAULTS.countdown, yb.countdown || {});
    SETTINGS.chapters = Array.isArray(yb.chapters) && yb.chapters.length
        ? yb.chapters
        : DEFAULTS.chapters;

    const YEAR = Number(SETTINGS.year) || new Date().getFullYear();
    const PREVIEW = PARAMS.get("preview") === "1";
    const REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // ==================== 日期工具（与主站同口径） ====================
    const DAY_MS = 24 * 60 * 60 * 1000;

    function parseDate(value) {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || "").trim());
        if (!m) return new Date(NaN);
        return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    }

    // 支持 2026-12-31 / 2026-12-31T23:59:50 / 2026-12-31 23:59:50
    function parseDateTime(value) {
        const raw = String(value || "").trim();
        if (!raw) return null;
        const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(raw);
        if (!m) return null;
        return new Date(
            Number(m[1]), Number(m[2]) - 1, Number(m[3]),
            Number(m[4] || 0), Number(m[5] || 0), Number(m[6] || 0)
        );
    }

    function dayDiff(from, to) {
        const a = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
        const b = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
        return Math.round((b - a) / DAY_MS);
    }

    // ?now= 用“时间偏移”实现：时间照常流动，方便在 23:59:50 验证跨零点
    const DEBUG_NOW = parseDateTime(PARAMS.get("now"));
    const NOW_OFFSET = DEBUG_NOW ? DEBUG_NOW.getTime() - Date.now() : 0;

    function getNow() {
        return new Date(Date.now() + NOW_OFFSET);
    }

    function pad(n) {
        return String(Math.max(0, Math.floor(n))).padStart(2, "0");
    }

    // ==================== 转义 ====================
    function esc(value) {
        return String(value == null ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function plainText(value) {
        return String(value == null ? "" : value)
            .replace(/<br\s*\/?>/gi, " ")
            .replace(/<\/(p|div)>/gi, " ")
            .replace(/<[^>]+>/g, "")
            .replace(/&nbsp;/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    function clip(value, max) {
        const text = plainText(value);
        return text.length > max ? text.slice(0, max) + "…" : text;
    }

    function formatMonthDay(date) {
        return `${pad(date.getMonth() + 1)}.${pad(date.getDate())}`;
    }

    // 图片：优先用 images/thumbs/ 缩略图，加载失败再回退原图
    function thumbFor(src) {
        const value = String(src || "");
        if (!value || value.indexOf("images/") !== 0) return value;
        if (value.indexOf("images/thumbs/") === 0) return value;
        return "images/thumbs/" + value.slice("images/".length).split("/").pop();
    }

    function imgTag(src, eager) {
        if (!src) return "";
        const full = esc(src);
        return `<img src="${esc(thumbFor(src))}" alt=""${eager ? "" : ' loading="lazy"'} decoding="async" onerror="this.onerror=null;this.src='${full}'">`;
    }

    // ==================== 数据派生 ====================
    const START = parseDate(CFG.startDate);
    const ALL_STORIES = Array.isArray(CFG.story) ? CFG.story : [];

    function storyDate(item) {
        return parseDate(item && item.date);
    }

    // 只取本年度、非草稿
    const yearStories = ALL_STORIES
        .filter((item) => {
            if (!item || item.draft) return false;
            const d = storyDate(item);
            return !isNaN(d.getTime()) && d.getFullYear() === YEAR;
        })
        .sort((a, b) => storyDate(a) - storyDate(b));

    function storiesInChapter(chapter) {
        const months = Array.isArray(chapter.months) && chapter.months.length === 2
            ? chapter.months
            : [1, 12];
        return yearStories.filter((item) => {
            const m = storyDate(item).getMonth() + 1;
            return m >= months[0] && m <= months[1];
        });
    }

    function pickStories(items, count) {
        if (items.length <= count) return items.slice();
        const picked = [];
        const featured = items.filter((item) => item.featured);
        featured.slice(0, count).forEach((item) => picked.push(item));
        const rest = items.filter((item) => picked.indexOf(item) === -1);
        const need = count - picked.length;
        if (need > 0) {
            if (rest.length <= need) {
                rest.forEach((item) => picked.push(item));
            } else if (need === 1) {
                picked.push(rest[rest.length - 1]);
            } else {
                const step = (rest.length - 1) / (need - 1);
                for (let i = 0; i < need; i++) {
                    picked.push(rest[Math.round(i * step)]);
                }
            }
        }
        return picked
            .filter((item, index) => picked.indexOf(item) === index)
            .sort((a, b) => storyDate(a) - storyDate(b));
    }

    function imagesOf(item) {
        if (!item || !item.img) return [];
        return (Array.isArray(item.img) ? item.img : [item.img])
            .filter((src) => typeof src === "string" && src.trim());
    }

    function chapterPhotos(items, limit) {
        const seen = [];
        items.forEach((item) => {
            imagesOf(item).forEach((src) => {
                if (seen.indexOf(src) === -1) seen.push(src);
            });
        });
        return seen.slice(0, limit || 12);
    }

    function collectYearStats() {
        const now = getNow();
        const yearStart = new Date(YEAR, 0, 1);
        const yearEnd = new Date(YEAR, 11, 31);
        const start = isNaN(START.getTime()) ? yearStart : START;
        const end = now < yearEnd ? now : yearEnd;
        const days = Math.max(0, dayDiff(start, end));

        const images = [];
        const addImage = (src) => {
            if (typeof src === "string" && src.trim() && images.indexOf(src.trim()) === -1) {
                images.push(src.trim());
            }
        };
        yearStories.forEach((item) => imagesOf(item).forEach(addImage));
        (Array.isArray(CFG.heartbeatMoments) ? CFG.heartbeatMoments : []).forEach((m) => addImage(m && m.img));
        (Array.isArray(CFG.footprints) ? CFG.footprints : []).forEach((f) => {
            if (f && String(f.date || "").indexOf(String(YEAR)) === 0) {
                (Array.isArray(f.photos) ? f.photos : []).forEach(addImage);
            }
        });
        (Array.isArray(CFG.photos) ? CFG.photos : []).forEach((p) => addImage(p && (p.src || p)));

        const places = (Array.isArray(CFG.footprints) ? CFG.footprints : [])
            .filter((f) => f && String(f.date || "").indexOf(String(YEAR)) === 0).length;

        const texts = [];
        const pushText = (value) => {
            if (typeof value === "string" && value.trim()) texts.push(value);
        };
        yearStories.forEach((item) => pushText(item.desc));
        (Array.isArray(CFG.loveLetters) ? CFG.loveLetters : []).forEach((l) => pushText(l && l.content));
        (Array.isArray(CFG.meaningToMe) ? CFG.meaningToMe : []).forEach((m) => pushText(m && m.content));
        (Array.isArray(CFG.milestones) ? CFG.milestones : []).forEach((m) => {
            pushText(m && m.quote);
            pushText(m && m.desc);
        });
        const words = texts.join("")
            .replace(/<[^>]+>/g, "")
            .replace(/[\s\u3000]/g, "")
            .length;

        return {
            days: days,
            places: places,
            photos: images.length,
            words: words
        };
    }

    // 年度照片：优先手动配置，否则按时间均匀抽 9 张
    function buildPhotoStrip() {
        const manual = (Array.isArray(SETTINGS.photoStrip) ? SETTINGS.photoStrip : [])
            .map((item) => (typeof item === "string" ? item : item && (item.src || item.thumb)))
            .filter(Boolean);
        if (manual.length) return manual.slice(0, 9);

        const pool = [];
        yearStories.forEach((item) => imagesOf(item).forEach((src) => {
            if (pool.indexOf(src) === -1) pool.push(src);
        }));
        (Array.isArray(CFG.photos) ? CFG.photos : []).forEach((p) => {
            const src = p && (p.thumb || p.src || p);
            if (typeof src === "string" && src && pool.indexOf(src) === -1) pool.push(src);
        });

        if (pool.length <= 9) return pool;
        const picked = [];
        const step = (pool.length - 1) / 8;
        for (let i = 0; i < 9; i++) picked.push(pool[Math.round(i * step)]);
        return picked.filter((src, index) => picked.indexOf(src) === index);
    }

    // ==================== 页面数据 ====================
    const STATS = collectYearStats();
    const CHAPTERS = [];
    SETTINGS.chapters.forEach((chapter) => {
        const items = storiesInChapter(chapter);
        if (!items.length) return; // 空章节自动隐藏
        CHAPTERS.push({
            config: chapter,
            items: items,
            shown: pickStories(items, 3),
            photos: chapterPhotos(items, 12),
            first: storyDate(items[0]),
            last: storyDate(items[items.length - 1])
        });
    });

    const PHOTO_STRIP = buildPhotoStrip();
    const QUOTES = (Array.isArray(SETTINGS.quotes) ? SETTINGS.quotes : [])
        .filter((q) => q && String(q.text || "").trim());
    const HIGHLIGHTS = (Array.isArray(SETTINGS.highlights) ? SETTINGS.highlights : [])
        .filter((h) => h && (h.title || h.text));
    const KEYWORDS = (Array.isArray(SETTINGS.keywords) ? SETTINGS.keywords : [])
        .filter((k) => k && String(k.word || k.text || "").trim());
    const WISHES = (Array.isArray(SETTINGS.wishes) ? SETTINGS.wishes : [])
        .map((w) => (typeof w === "string" ? w : w && w.text))
        .filter(Boolean);

    const COUNTDOWN_TARGET = parseDateTime(SETTINGS.countdown.target)
        || new Date(YEAR + 1, 0, 1, 0, 0, 0);
    const UNLOCK_AT = parseDateTime(SETTINGS.countdown.unlockAt);

    function isLocked() {
        if (!UNLOCK_AT || PREVIEW) return false;
        return getNow() < UNLOCK_AT;
    }

    // ==================== 页面 ====================
    const slides = [];

    function pushSlide(type, data) {
        slides.push(Object.assign({ type: type, index: slides.length }, data || {}));
    }

    pushSlide("cover", {
        days: STATS.days,
        locked: isLocked(),
        past: getNow() >= COUNTDOWN_TARGET
    });

    pushSlide("stats", { stats: STATS });

    CHAPTERS.forEach((chapter, i) => {
        pushSlide("chapter", { no: pad(i + 1), chapter: chapter });
    });

    if (PHOTO_STRIP.length) pushSlide("photos", { photos: PHOTO_STRIP });
    if (QUOTES.length) pushSlide("quotes", { quotes: QUOTES });
    if (HIGHLIGHTS.length) pushSlide("highlights", { highlights: HIGHLIGHTS });
    if (KEYWORDS.length) pushSlide("keywords", { keywords: KEYWORDS });
    if (WISHES.length) pushSlide("wishes", { wishes: WISHES });

    pushSlide("countdown", {
        target: COUNTDOWN_TARGET,
        past: getNow() >= COUNTDOWN_TARGET
    });

    pushSlide("finale", { finale: SETTINGS.finale, past: getNow() >= COUNTDOWN_TARGET });

    // ==================== 渲染 ====================
    function renderCover(slide) {
        const locked = slide.locked;
        return `
        <section class="yb-slide yb-slide-cover${locked ? " is-locked" : ""}" data-index="${slide.index}" data-type="cover">
            <div class="yb-cover-glow" aria-hidden="true"></div>
            <div class="yb-cover-inner">
                <p class="yb-kicker">ANNUAL REPORT · ${YEAR}</p>
                <h1 class="yb-cover-year" aria-hidden="true">${YEAR}</h1>
                <h2 class="yb-cover-title">${esc(SETTINGS.title)}</h2>
                <p class="yb-cover-sub">${esc(SETTINGS.subtitle)}</p>
                <p class="yb-cover-days"><b data-count="${slide.days}">0</b><span>天，我们在一起</span></p>
                ${locked
                    ? `<p class="yb-locked-note">封存中 · 距离首映还有 <b id="ybLockLeft">--</b></p>`
                    : `<button type="button" class="yb-start" id="ybStart">${esc(SETTINGS.openButton)}</button>`}
                <p class="yb-cover-meta">${YEAR}.02.28 — ${YEAR}.12.31${slide.past || locked ? "" : " · 跨年夜放映"}</p>
                ${PREVIEW ? '<p class="yb-preview-note">预览模式</p>' : ""}
            </div>
        </section>`;
    }

    function renderStats(slide) {
        const s = slide.stats;
        const intro = Array.isArray(SETTINGS.intro) ? SETTINGS.intro : [];
        return `
        <section class="yb-slide yb-slide-stats" data-index="${slide.index}" data-type="stats">
            <span class="yb-ghost-year" aria-hidden="true">${YEAR}</span>
            <p class="yb-kicker">THE NUMBERS</p>
            <h2 class="yb-h2">这一年，数字记得</h2>
            <ul class="yb-stat-grid">
                <li><b data-count="${s.days}">0</b><span>在一起（天）</span></li>
                <li><b data-count="${s.places}">0</b><span>去过的地方</span></li>
                <li><b data-count="${s.photos}">0</b><span>拍下的照片</span></li>
                <li><b data-count="${s.words}">0</b><span>写下的字</span></li>
            </ul>
            <p class="yb-note">${esc(intro[0] || "")}</p>
            ${intro[1] ? `<p class="yb-note yb-note-faint">${esc(intro[1])}</p>` : ""}
        </section>`;
    }

    function renderChapter(slide) {
        const chapter = slide.chapter;
        const range = `${chapter.first.getFullYear()}.${formatMonthDay(chapter.first)} — ${formatMonthDay(chapter.last)}`;
        const more = chapter.items.length - chapter.shown.length;
        const strip = chapter.photos.map((src) => `
            <button type="button" class="yb-strip-item" data-full="${esc(src)}">
                ${imgTag(src, true)}
            </button>`).join("");
        const stories = chapter.shown.map((item) => {
            const d = storyDate(item);
            return `
            <article class="yb-story">
                <time>${formatMonthDay(d)}</time>
                <h3>${esc(plainText(item.title))}</h3>
                <p>${esc(clip(item.desc, 96))}</p>
            </article>`;
        }).join("");

        return `
        <section class="yb-slide yb-slide-chapter" data-index="${slide.index}" data-type="chapter">
            <header class="yb-chapter-head">
                <span class="yb-chapter-no" aria-hidden="true">${slide.no}</span>
                <div class="yb-chapter-title">
                    <h2 class="yb-h2">${esc(chapter.config.title || "")}</h2>
                    <p class="yb-chapter-note">${esc(chapter.config.note || "")}</p>
                    <p class="yb-chapter-range">${range} · ${chapter.items.length} 件小事</p>
                </div>
            </header>
            ${strip ? `<div class="yb-strip">${strip}</div>` : ""}
            <div class="yb-chapter-stories">${stories}</div>
            ${more > 0 ? `<p class="yb-more">还有 ${more} 件小事，在这个网站里慢慢看。</p>` : ""}
        </section>`;
    }

    function renderPhotos(slide) {
        const cells = slide.photos.map((src) => `
            <button type="button" class="yb-photo" data-full="${esc(src)}">
                ${imgTag(src, true)}
            </button>`).join("");
        return `
        <section class="yb-slide yb-slide-photos" data-index="${slide.index}" data-type="photos">
            <div class="yb-photos-inner">
                <p class="yb-kicker">THE PHOTOS</p>
                <h2 class="yb-h2">这一年，我们拍下的</h2>
                <div class="yb-photo-grid">${cells}</div>
                <p class="yb-note">点开任意一张，可以放大看。</p>
            </div>
        </section>`;
    }

    function renderQuotes(slide) {
        const list = slide.quotes.map((q) => `
            <li>
                <p class="yb-quote-text">「${esc(q.text)}」</p>
                ${q.from ? `<cite>${esc(q.from)}</cite>` : ""}
            </li>`).join("");
        return `
        <section class="yb-slide yb-slide-quotes" data-index="${slide.index}" data-type="quotes">
            <p class="yb-kicker">WHAT WE SAID</p>
            <h2 class="yb-h2">我们说过的话</h2>
            <ul class="yb-quote-list">${list}</ul>
        </section>`;
    }

    function renderHighlights(slide) {
        const list = slide.highlights.map((h) => `
            <article class="yb-highlight">
                ${h.img ? `<div class="yb-highlight-img">${imgTag(h.img)}</div>` : ""}
                <span class="yb-highlight-label">${esc(h.label || "")}</span>
                <h3>${esc(h.title || "")}</h3>
                <p>${esc(h.text || "")}</p>
            </article>`).join("");
        return `
        <section class="yb-slide yb-slide-highlights" data-index="${slide.index}" data-type="highlights">
            <p class="yb-kicker">THE MOMENTS</p>
            <h2 class="yb-h2">年度之最</h2>
            <div class="yb-highlight-list">${list}</div>
        </section>`;
    }

    function renderKeywords(slide) {
        const list = slide.keywords.map((k, i) => `
            <li>
                <span class="yb-keyword-no" aria-hidden="true">0${i + 1}</span>
                <span class="yb-keyword-word">${esc(k.word || k.text || "")}</span>
                <p>${esc(k.note || "")}</p>
            </li>`).join("");
        return `
        <section class="yb-slide yb-slide-keywords" data-index="${slide.index}" data-type="keywords">
            <p class="yb-kicker">THREE WORDS</p>
            <h2 class="yb-h2">如果要用三个词形容 ${YEAR}</h2>
            <ul class="yb-keyword-list">${list}</ul>
        </section>`;
    }

    function renderWishes(slide) {
        const list = slide.wishes.map((w) => `<li>${esc(w)}</li>`).join("");
        return `
        <section class="yb-slide yb-slide-wishes" data-index="${slide.index}" data-type="wishes">
            <p class="yb-kicker">YEAR TWO</p>
            <h2 class="yb-h2">${YEAR + 1}，想和你一起</h2>
            <ol class="yb-wish-list">${list}</ol>
        </section>`;
    }

    function renderCountdown(slide) {
        const past = slide.past;
        return `
        <section class="yb-slide yb-slide-countdown" data-index="${slide.index}" data-type="countdown">
            <p class="yb-kicker">${past ? (YEAR + 1) + " IS HERE" : YEAR + " IS ENDING"}</p>
            <h2 class="yb-h2" id="ybCdTitle">${past ? `${YEAR + 1} 已经到了` : `距离 ${YEAR + 1} 还有`}</h2>
            <div class="yb-clock" id="ybClock"${past ? " hidden" : ""}>
                <span><b id="ybCdD">00</b><i>天</i></span>
                <span><b id="ybCdH">00</b><i>时</i></span>
                <span><b id="ybCdM">00</b><i>分</i></span>
                <span><b id="ybCdS">00</b><i>秒</i></span>
            </div>
            <p class="yb-countdown-note" id="ybCdNote">${past
                ? "新的一年已经开始了。"
                : "等零点一到，我们一起看烟花。"}</p>
            ${past ? '<button type="button" class="yb-ghost-btn" id="ybCdGo">看看新年</button>' : ""}
        </section>`;
    }

    function renderFinale(slide) {
        const f = slide.finale || {};
        const paragraphs = String(f.letter || "")
            .split(/\n+/)
            .filter((line) => line.trim())
            .map((line) => `<p>${esc(line)}</p>`)
            .join("");
        return `
        <section class="yb-slide yb-slide-finale" data-index="${slide.index}" data-type="finale">
            <div class="yb-finale-inner">
                <p class="yb-kicker">${YEAR + 1}</p>
                <h2 class="yb-finale-title">${esc(f.title || "新年快乐")}</h2>
                <p class="yb-finale-sub">${esc(f.subtitle || "")}</p>
                <div class="yb-letter">${paragraphs}</div>
                <p class="yb-sign">${esc(f.signature || "")}</p>
                <button type="button" class="yb-ghost-btn" id="ybReplay">再看一遍</button>
            </div>
        </section>`;
    }

    const RENDERERS = {
        cover: renderCover,
        stats: renderStats,
        chapter: renderChapter,
        photos: renderPhotos,
        quotes: renderQuotes,
        highlights: renderHighlights,
        keywords: renderKeywords,
        wishes: renderWishes,
        countdown: renderCountdown,
        finale: renderFinale
    };

    // ==================== DOM ====================
    const deck = document.getElementById("ybDeck");
    const progressEl = document.getElementById("ybProgress");
    const counterEl = document.getElementById("ybCounter");
    const autoBtn = document.getElementById("ybAuto");
    const musicBtn = document.getElementById("ybMusic");
    const hintEl = document.getElementById("ybHint");
    const lightbox = document.getElementById("ybLightbox");
    const lightboxImg = document.getElementById("ybLightboxImg");
    const lightboxClose = document.getElementById("ybLightboxClose");
    const audio = document.getElementById("ybAudio");
    const fireworksCanvas = document.getElementById("ybFireworks");

    let slideEls = [];
    let current = 0;
    let autoOn = PARAMS.get("auto") !== "0";
    let autoTimer = null;
    let enteredAt = Date.now();
    let pauseUntil = 0;
    let countdownTimer = null;
    // 如果打开时已经过了零点，就停在“已经到了”的倒计时页，不自动跳走
    let midnightFired = getNow() >= COUNTDOWN_TARGET;
    let firedFinale = false;
    let statsPlayed = {};

    // ==================== 构建 ====================
    function mount() {
        if (!deck) return;
        deck.innerHTML = slides
            .map((slide) => (RENDERERS[slide.type] || (() => ""))(slide))
            .join("");
        slideEls = Array.prototype.slice.call(deck.querySelectorAll(".yb-slide"));

        progressEl.innerHTML = slides.map(() => "<i></i>").join("");

        document.title = `${YEAR} · ${String(SETTINGS.title).replace(/^[0-9]{4}\s*[·.]?\s*/, "")}`;

        bindGlobalEvents();
        bindSlideEvents();

        const jump = Number(PARAMS.get("slide"));
        if (!isLocked() && jump > 0 && jump < slides.length) {
            goTo(jump, { silent: true });
        } else {
            goTo(0, { silent: true });
        }

        document.documentElement.classList.add("yb-ready");
        syncAutoUI();
        startTicker();
        updateLockText();
    }

    // ==================== 翻页 ====================
    function goTo(index, options) {
        options = options || {};
        if (isLocked() && index > 0) return;
        const target = Math.max(0, Math.min(slides.length - 1, index));
        const changed = target !== current;
        current = target;
        enteredAt = Date.now();

        slideEls.forEach((el, i) => {
            const active = i === current;
            el.classList.toggle("is-active", active);
            el.classList.toggle("is-past", i < current);
            el.setAttribute("aria-hidden", active ? "false" : "true");
        });

        Array.prototype.forEach.call(progressEl.children, (seg, i) => {
            seg.className = i < current ? "is-done" : (i === current ? "is-active" : "");
        });

        counterEl.textContent = `${pad(current + 1)} / ${pad(slides.length)}`;

        onSlideEnter(slides[current]);

        if (autoOn) armAuto();
        if (!changed) return;
    }

    function onSlideEnter(slide) {
        if (!slide) return;

        if ((slide.type === "stats" || slide.type === "cover") && !statsPlayed[slide.type]) {
            statsPlayed[slide.type] = true;
            animateCounts(slideEls[current]);
        }
        if (slide.type === "chapter") {
            animateIn(slideEls[current]);
        }
        if (slide.type === "finale") {
            stopAuto();
            firedFinale = true;
            // 等文字先落定，再放烟花，避免一进来就被粒子糊住
            const index = current;
            setTimeout(() => {
                if (slides[current] && slides[current].type === "finale" && index === current) {
                    startFireworks(REDUCED ? 1 : 3);
                }
            }, REDUCED ? 0 : 900);
        }
        if (slide.type === "countdown") {
            stopAuto();
            updateCountdown();
        }

        hintEl.classList.toggle("is-hidden", current > 0);
    }

    function next() {
        if (isLocked()) return;
        if (current >= slides.length - 1) {
            stopAuto();
            return;
        }
        goTo(current + 1);
    }

    function prev() {
        if (isLocked() || current <= 0) return;
        goTo(current - 1);
    }

    function animateCounts(root) {
        if (!root) return;
        root.querySelectorAll("[data-count]").forEach((el) => {
            const target = Number(el.dataset.count) || 0;
            if (REDUCED) {
                el.textContent = target.toLocaleString();
                return;
            }
            animateNumber(el, target, 1100);
        });
    }

    function animateNumber(el, target, duration) {
        const start = performance.now();
        function step(now) {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 4);
            el.textContent = Math.floor(target * eased).toLocaleString();
            if (progress < 1) requestAnimationFrame(step);
            else el.textContent = target.toLocaleString();
        }
        requestAnimationFrame(step);
    }

    function animateIn(root) {
        if (!root || REDUCED) return;
        root.querySelectorAll(".yb-story, .yb-strip-item, .yb-quote-list li, .yb-highlight, .yb-keyword-list li, .yb-wish-list li")
            .forEach((el, i) => {
                el.style.animationDelay = `${Math.min(i * 70, 420)}ms`;
                el.classList.add("yb-in");
            });
    }

    // ==================== 自动播放 ====================
    function slideDuration(index) {
        const slide = slides[index];
        if (!slide) return 0;
        if (slide.type === "countdown" || slide.type === "finale") return 0;
        if (index === 0) return 0; // 封面等用户点“开始”
        const base = Math.max(3, Number(SETTINGS.autoSeconds) || 9);
        if (slide.type === "chapter") return Math.max(14, base) * 1000;
        return base * 1000;
    }

    function armAuto(delay) {
        clearTimeout(autoTimer);
        if (!autoOn) return;
        if (delay === undefined) {
            const duration = slideDuration(current);
            if (!duration) return;
            const remaining = Math.max(1200, duration - (Date.now() - enteredAt));
            delay = Math.max(remaining, pauseUntil - Date.now());
        }
        autoTimer = setTimeout(() => {
            if (!autoOn) return;
            next();
        }, Math.max(0, delay));
    }

    function syncAutoUI() {
        autoBtn.classList.toggle("is-on", autoOn);
        autoBtn.querySelector(".yb-auto-text").textContent = autoOn ? "暂停" : "自动播放";
        autoBtn.querySelector(".yb-auto-icon").textContent = autoOn ? "❚❚" : "▶";
    }

    function startAuto() {
        autoOn = true;
        syncAutoUI();
        armAuto();
    }

    function stopAuto() {
        autoOn = false;
        clearTimeout(autoTimer);
        syncAutoUI();
    }

    function toggleAuto() {
        if (autoOn) stopAuto();
        else startAuto();
    }

    // ==================== 倒计时 ====================
    function startTicker() {
        if (countdownTimer) clearInterval(countdownTimer);
        countdownTimer = setInterval(() => {
            updateCountdown();
            updateLockText();
            checkMidnight();
        }, 250);
        updateCountdown();
    }

    function updateCountdown() {
        const slide = slides[current];
        if (!slide || slide.type !== "countdown") return;

        const diff = COUNTDOWN_TARGET - getNow();
        const title = document.getElementById("ybCdTitle");
        const clock = document.getElementById("ybClock");
        const note = document.getElementById("ybCdNote");

        if (diff <= 0) {
            if (title) title.textContent = `${YEAR + 1} 已经到了`;
            if (clock) clock.hidden = true;
            if (note) note.textContent = "新的一年已经开始了。";
            return;
        }

        const totalSec = Math.floor(diff / 1000);
        const days = Math.floor(totalSec / 86400);
        const hours = Math.floor((totalSec % 86400) / 3600);
        const minutes = Math.floor((totalSec % 3600) / 60);
        const seconds = totalSec % 60;
        setText("ybCdD", pad(days));
        setText("ybCdH", pad(hours));
        setText("ybCdM", pad(minutes));
        setText("ybCdS", pad(seconds));
        if (note) {
            note.textContent = totalSec < 60
                ? "马上就是新的一年了。"
                : "等零点一到，我们一起看烟花。";
        }
    }

    function checkMidnight() {
        if (midnightFired) return;
        if (getNow() < COUNTDOWN_TARGET) return;
        midnightFired = true;

        const slide = slides[current];
        if (slide && slide.type === "countdown") {
            const finaleIndex = slides.findIndex((s) => s.type === "finale");
            if (finaleIndex !== -1) goTo(finaleIndex, { silent: true });
        }
    }

    function updateLockText() {
        if (!isLocked()) return;
        const left = document.getElementById("ybLockLeft");
        if (!left) return;
        const diff = Math.max(0, UNLOCK_AT - getNow());
        const totalSec = Math.floor(diff / 1000);
        const days = Math.floor(totalSec / 86400);
        const hours = Math.floor((totalSec % 86400) / 3600);
        const minutes = Math.floor((totalSec % 3600) / 60);
        const seconds = totalSec % 60;
        left.textContent = days > 0
            ? `${days} 天 ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
            : `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
    }

    function setText(id, value) {
        const el = document.getElementById(id);
        if (el) el.textContent = value;
    }

    // ==================== 烟花 ====================
    let fireworksRaf = null;
    let fireworksCtx = null;
    let particles = [];
    let fireworksEndsAt = 0;

    function resizeFireworks() {
        if (!fireworksCanvas) return;
        fireworksCanvas.width = window.innerWidth;
        fireworksCanvas.height = window.innerHeight;
    }

    function burst(x, y) {
        const palette = ["#F5EFE3", "#C8A45C", "#E8C97E", "#B4462F", "#9FB3C8"];
        const count = REDUCED ? 18 : 46;
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
            const speed = Math.random() * 4 + 1.6;
            particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 1,
                decay: Math.random() * 0.012 + 0.008,
                size: Math.random() * 2 + 1,
                color: palette[Math.floor(Math.random() * palette.length)]
            });
        }
    }

    function drawFireworks() {
        if (!fireworksCtx) return;
        const w = fireworksCanvas.width;
        const h = fireworksCanvas.height;
        fireworksCtx.clearRect(0, 0, w, h);

        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.035;
            p.vx *= 0.995;
            p.life -= p.decay;

            if (p.life <= 0) {
                particles.splice(i, 1);
                continue;
            }
            fireworksCtx.globalAlpha = Math.max(0, p.life);
            fireworksCtx.fillStyle = p.color;
            fireworksCtx.beginPath();
            fireworksCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            fireworksCtx.fill();
        }
        fireworksCtx.globalAlpha = 1;

        if (Date.now() < fireworksEndsAt) {
            if (Math.random() > 0.86) {
                burst(w * (0.2 + Math.random() * 0.6), h * (0.15 + Math.random() * 0.4));
            }
            fireworksRaf = requestAnimationFrame(drawFireworks);
        } else if (particles.length) {
            fireworksRaf = requestAnimationFrame(drawFireworks);
        } else {
            fireworksRaf = null;
        }
    }

    function startFireworks(rounds) {
        if (!fireworksCanvas) return;
        if (!fireworksCtx) fireworksCtx = fireworksCanvas.getContext("2d");
        resizeFireworks();
        particles = [];
        const w = fireworksCanvas.width;
        const h = fireworksCanvas.height;
        burst(w / 2, h * 0.32);

        let fired = 0;
        const maxRounds = rounds === 1 ? 1 : 3;
        const timer = setInterval(() => {
            fired++;
            burst(w * (0.25 + Math.random() * 0.5), h * (0.16 + Math.random() * 0.36));
            if (fired >= maxRounds) clearInterval(timer);
        }, REDUCED ? 900 : 700);

        fireworksEndsAt = Date.now() + (REDUCED ? 1500 : 2400 + maxRounds * 700);
        if (!fireworksRaf) fireworksRaf = requestAnimationFrame(drawFireworks);
    }

    // ==================== 音乐 ====================
    let musicStarted = false;

    function musicSource() {
        const raw = String(SETTINGS.music || "").trim();
        if (raw) return raw;
        if (CFG.music && typeof CFG.music === "object") return CFG.music.main || "";
        if (typeof CFG.music === "string") return CFG.music;
        return "";
    }

    function startMusic() {
        if (!audio) return;
        const src = musicSource();
        if (!src) return;
        if (!audio.src) audio.src = src;
        if (!musicStarted) {
            audio.volume = 0.6;
            musicStarted = true;
        }
        audio.play().then(() => {
            musicBtn.classList.add("is-on");
        }).catch(() => {
            musicBtn.classList.remove("is-on");
        });
    }

    function toggleMusic() {
        if (!audio) return;
        if (audio.paused) startMusic();
        else {
            audio.pause();
            musicBtn.classList.remove("is-on");
        }
    }

    // ==================== 事件 ====================
    function onStart() {
        startMusic();
        goTo(1);
    }

    function bindSlideEvents() {
        deck.addEventListener("click", (event) => {
            const start = event.target.closest("#ybStart");
            if (start) {
                onStart();
                return;
            }
            const replay = event.target.closest("#ybReplay");
            if (replay) {
                goTo(0);
                return;
            }
            const goNewYear = event.target.closest("#ybCdGo");
            if (goNewYear) {
                const finaleIndex = slides.findIndex((s) => s.type === "finale");
                if (finaleIndex !== -1) goTo(finaleIndex);
                return;
            }
            const photo = event.target.closest("[data-full]");
            if (photo) {
                openLightbox(photo.dataset.full);
                return;
            }
            if (event.target.closest("button, a, input, textarea, .yb-strip")) return;
            if (isLocked()) return;

            const rect = deck.getBoundingClientRect();
            const ratio = (event.clientX - rect.left) / rect.width;
            if (ratio > 0.55) {
                if (autoOn) pauseUntil = Date.now() + 8000;
                next();
            } else if (ratio < 0.22) {
                prev();
            }
        });

        let touchStart = null;
        deck.addEventListener("touchstart", (event) => {
            const touch = event.changedTouches[0];
            touchStart = { x: touch.clientX, y: touch.clientY, target: event.target };
        }, { passive: true });

        deck.addEventListener("touchend", (event) => {
            if (!touchStart || isLocked()) return;
            if (touchStart.target.closest(".yb-strip, button, a, input")) return;
            const touch = event.changedTouches[0];
            const dx = touch.clientX - touchStart.x;
            const dy = touch.clientY - touchStart.y;
            touchStart = null;
            if (Math.abs(dy) > 42 && Math.abs(dy) > Math.abs(dx)) {
                if (dy < 0) next();
                else prev();
            }
        }, { passive: true });

        let wheelLock = 0;
        window.addEventListener("wheel", (event) => {
            if (isLocked()) return;
            if (Date.now() < wheelLock) return;
            if (Math.abs(event.deltaY) < 18) return;
            wheelLock = Date.now() + 700;
            if (event.deltaY > 0) next();
            else prev();
        }, { passive: true });
    }

    function bindGlobalEvents() {
        autoBtn.addEventListener("click", toggleAuto);
        musicBtn.addEventListener("click", toggleMusic);

        document.addEventListener("keydown", (event) => {
            if (event.key === "ArrowRight" || event.key === "ArrowDown" || event.key === "PageDown" || event.key === " ") {
                event.preventDefault();
                next();
            } else if (event.key === "ArrowLeft" || event.key === "ArrowUp" || event.key === "PageUp") {
                event.preventDefault();
                prev();
            } else if (event.key === "Home") {
                goTo(0);
            } else if (event.key === "End") {
                goTo(slides.length - 1);
            }
        });

        document.addEventListener("visibilitychange", () => {
            if (document.hidden) {
                clearTimeout(autoTimer);
                if (audio && !audio.paused) audio.pause();
            } else if (autoOn) {
                armAuto();
            }
        });

        window.addEventListener("resize", resizeFireworks);

        lightboxClose.addEventListener("click", closeLightbox);
        lightbox.addEventListener("click", (event) => {
            if (event.target === lightbox) closeLightbox();
        });
        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape") closeLightbox();
        });
    }

    // ==================== 灯箱 ====================
    function openLightbox(src) {
        if (!src) return;
        lightboxImg.src = src;
        lightbox.classList.add("is-open");
        lightbox.setAttribute("aria-hidden", "false");
    }

    function closeLightbox() {
        lightbox.classList.remove("is-open");
        lightbox.setAttribute("aria-hidden", "true");
    }

    // ==================== 启动 ====================
    mount();
})();
