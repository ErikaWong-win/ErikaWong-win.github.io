/* 致蕊蕊 · 2026 手绘本 */
(function () {
    "use strict";

    const CFG = (typeof CONFIG !== "undefined" && CONFIG) ? CONFIG : {};
    const PHOTO_META = (typeof ALBUM_PHOTOS !== "undefined" && ALBUM_PHOTOS) ? ALBUM_PHOTOS : {};
    const YB = CFG.yearbook || {};
    const PARAMS = new URLSearchParams(location.search);
    const REDUCED = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    // ==================== 自适应性能档位 ====================
    const CONN = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const IS_SLOW_NET = !!(CONN && (CONN.saveData || /(^|-)(slow-2g|2g|3g)$/i.test(String(CONN.effectiveType || ""))));
    const PERF_OVERRIDE = PARAMS.get("perf");
    const perfTier = (PERF_OVERRIDE === "high" || PERF_OVERRIDE === "balanced" || PERF_OVERRIDE === "lite")
        ? PERF_OVERRIDE
        : (REDUCED || IS_SLOW_NET ? "lite" : (window.innerWidth <= 900 || (navigator.hardwareConcurrency || 4) <= 4 ? "balanced" : "high"));
    document.documentElement.dataset.perf = perfTier;

    function getDpr() {
        const raw = window.devicePixelRatio || 1;
        if (perfTier === "lite") return Math.min(raw, 1.0);
        if (perfTier === "balanced") return Math.min(raw, 1.25);
        return Math.min(raw, 1.5);
    }

    // ==================== 通用工具 ====================
    const DAY_MS = 86400000;
    // 只去掉手账中装饰性的表情符号，共用的相册配置保持原样。
    function inkText(value) {
        return String(value ?? "").replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f]/gu, "");
    }
    function esc(v) {
        return inkText(v)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function cleanText(v) {
        return inkText(v)
            .replace(/<\/?br\s*\/?>/gi, "\n")
            .replace(/<\/(p|div)>/gi, "\n")
            .replace(/<[^>]+>/g, "")
            .replace(/&nbsp;/g, " ")
            .trim();
    }

    function parseDate(v) {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v || "").trim());
        return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(NaN);
    }

    function parseDateTime(v) {
        const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(String(v || "").trim());
        return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4] || 0), Number(m[5] || 0), Number(m[6] || 0)) : null;
    }

    function dayDiff(a, b) {
        return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / DAY_MS);
    }

    const DEBUG_NOW = parseDateTime(PARAMS.get("now"));
    const NOW_OFFSET = DEBUG_NOW ? DEBUG_NOW.getTime() - Date.now() : 0;
    function getNow() { return new Date(Date.now() + NOW_OFFSET); }
    function pad(n) { return String(Math.max(0, Math.floor(n))).padStart(2, "0"); }

    function originalPath(src) {
        return String(src || "").trim().replace(/^images\/thumbs\//, "images/");
    }

    function thumbPath(src) {
        const orig = originalPath(src);
        if (!orig || orig.indexOf("images/") !== 0) return orig;
        if (orig.indexOf("images/journal/thumbs/") === 0) return orig;
        if (orig.indexOf("images/journal/") === 0) return "images/journal/thumbs/" + orig.slice("images/journal/".length);
        return "images/thumbs/" + orig.slice("images/".length).split("/").pop();
    }

    function hdPath(src) {
        const orig = originalPath(src);
        const info = PHOTO_META[orig];
        return (info && info[2]) ? info[2] : (orig || String(src || ""));
    }

    function smartImg(img, src, opts = {}) {
        if (!img || !src) return;
        const orig = originalPath(src);
        const hd = hdPath(src);
        const th = thumbPath(src);
        const useThumb = !!(opts.thumb || (opts.small && (perfTier === "lite" || IS_SLOW_NET)));
        const chain = (useThumb ? [th, hd, orig, src] : [hd, orig, th, src]).filter((x, i, a) => x && a.indexOf(x) === i);
        let idx = 0;
        img.decoding = "async";
        if (opts.lazy) img.loading = "lazy";
        img.onerror = () => { idx++; if (idx < chain.length) img.src = chain[idx]; };
        img.src = chain[0];
    }

    function imagesOf(item) {
        if (!item) return [];
        if (Array.isArray(item.imgs) && item.imgs.length) return item.imgs.filter(Boolean);
        if (Array.isArray(item.photos) && item.photos.length) return item.photos.filter(Boolean);
        if (Array.isArray(item.img)) return item.img.filter(Boolean);
        if (item.img) return [item.img];
        return [];
    }

    function drawRoundRect(ctx, x, y, w, h, r) {
        const rr = Math.min(r, w * 0.5, h * 0.5);
        ctx.beginPath();
        ctx.moveTo(x + rr, y);
        ctx.arcTo(x + w, y, x + w, y + h, rr);
        ctx.arcTo(x + w, y + h, x, y + h, rr);
        ctx.arcTo(x, y + h, x, y, rr);
        ctx.arcTo(x, y, x + w, y, rr);
        ctx.closePath();
    }

    // 印象派油画基础笔触绘制函数（零 shadowBlur）
    function paintDab(ctx, x, y, rx, ry, rot, col, al) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = al; ctx.fillStyle = col;
        ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    function paintPetal(ctx, x, y, sz, rot, col, al) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = al; ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(0, -sz);
        ctx.bezierCurveTo(sz * 0.85, -sz * 0.4, sz * 0.72, sz * 0.6, 0, sz);
        ctx.bezierCurveTo(-sz * 0.72, sz * 0.6, -sz * 0.85, -sz * 0.4, 0, -sz);
        ctx.fill();
        ctx.restore();
    }

    // ==================== 数据汇总 ====================
    const YEAR = Number(YB.year) || 2026;
    const START_DATE = parseDate(CFG.startDate || "2026-03-13");
    const FIRST_MEET = parseDate("2026-02-28");
    const COUNTDOWN_TARGET = parseDateTime(YB.countdown && YB.countdown.target) || new Date(YEAR + 1, 0, 1, 0, 0, 0);

    const YEAR_STORIES = (Array.isArray(CFG.story) ? CFG.story : [])
        .filter((s) => s && !isNaN(parseDate(s.date).getTime()))
        .sort((a, b) => parseDate(a.date) - parseDate(b.date));

    const FOOTPRINTS_FIRST = (Array.isArray(CFG.footprints) ? CFG.footprints : [])
        .filter((f) => f && Number.isFinite(Number(f.lat)) && Number.isFinite(Number(f.lng)))
        .map((f, i) => ({
            id: "fp-" + i, half: "first", date: f.date || "",
            city: f.name || f.city || "上海",
            shortName: (f.shortName || f.name || f.city || "上海").replace(/^上海\s*[·・]\s*/, ""),
            lat: Number(f.lat), lng: Number(f.lng),
            tagline: f.tagline || f.sub || "2026 上半场足迹",
            note: cleanText(f.desc || f.note || ""),
            photos: imagesOf(f), featureKey: ""
        }));

    const FOOTPRINTS_SECOND = (Array.isArray(YB.secondHalfAtlas) ? YB.secondHalfAtlas : [])
        .map((f, i) => ({
            id: f.id || ("sh-" + i), half: "second", date: f.date || "",
            city: f.city || "", shortName: f.shortName || f.city || "",
            lat: Number(f.lat) || 31.23, lng: Number(f.lng) || 121.47,
            tagline: f.tagline || "", note: cleanText(f.note || ""),
            photos: imagesOf(f), featureKey: f.featureKey || ""
        }));

    const ALL_STOPS = [...FOOTPRINTS_FIRST, ...FOOTPRINTS_SECOND];

    const STATS = (() => {
        const now = getNow();
        const days = Math.max(0, dayDiff(isNaN(START_DATE.getTime()) ? new Date(YEAR, 2, 13) : START_DATE, now));
        const meetDays = Math.max(days, dayDiff(FIRST_MEET, now));
        const imgSet = new Set();
        const add = (p) => { if (typeof p === "string" && p.trim()) imgSet.add(originalPath(p)); };
        YEAR_STORIES.forEach((s) => imagesOf(s).forEach(add));
        ALL_STOPS.forEach((s) => (s.photos || []).forEach(add));
        (CFG.photos || []).forEach((p) => add(p && (p.src || p)));
        if (YB.herYear && Array.isArray(YB.herYear.stars)) YB.herYear.stars.forEach((s) => add(s && s.img));
        const textPool = [
            ...YEAR_STORIES.map((s) => (s.title || "") + (s.desc || "")),
            ...(CFG.loveLetters || []).map((l) => l && l.content || ""),
            ...(CFG.meaningToMe || []).map((m) => m && m.content || ""),
            ...(CFG.milestones || []).map((m) => (m && m.quote || "") + (m && m.desc || "")),
            (YB.finale && YB.finale.letter) || ""
        ].join("").replace(/<[^>]+>/g, "").replace(/[\s\u3000]/g, "");
        return { days, meetDays, places: ALL_STOPS.length, photos: imgSet.size, words: textPool.length };
    })();

    const TRIUMPH_STAGES = [
        {
            id: "storm", tag: "Ⅰ · 暗潮与迷雾",
            heading: "动荡来得猝不及防，好在我们并肩淋雨",
            paragraphs: [
                "今年下半年，我们都撞上了公司部门变动带来的动荡与迷茫。那些原本以为安稳的节奏突然被打乱，未来一度像起了一层厚厚的雾。",
                "焦虑过、犹豫过，但回头看最庆幸的是——风浪来的时候，我们没有各自慌张，而是牵紧手决定：既然旧的航道变了，那就一起去更好的地方。"
            ]
        },
        {
            id: "grind", tag: "Ⅱ · 暗夜改简历",
            heading: "空余时间一字一句打磨简历，趁领导不在偷偷去面试",
            paragraphs: [
                "从年初因为「一份简历」相遇，到下半年并肩坐在屏幕前一点一点地更新简历。每一个下班后的夜晚、每一个难得的周末午后，我们互相帮对方改措辞、抠细节、模拟问答。",
                "还记得那些趁领导不在偷偷溜出去面试的日子吗？心跳得飞快，像两个秘密执行任务的战友——有点紧张，但一想到你在等我的好消息，浑身就都是底气。"
            ]
        },
        {
            id: "temple", tag: "Ⅲ · 龙华寺焚香",
            heading: "龙华寺的一缕檀香，托起我们最真诚的祈愿",
            paragraphs: [
                "我们一起去了龙华寺。在千年古塔下点起三柱清香，青烟袅袅升向天空的那一刻，心里忽然变得很静、很稳。",
                "我们在佛前认真祈求：愿所有的努力不被辜负，愿每一场面试都能有个好结果，愿我们都能去往更配得上自己的远方。"
            ]
        },
        {
            id: "dawn", tag: "Ⅳ · 破晓摘星",
            heading: "十一月二日的早晨",
            paragraphs: [
                "11 月 1 日晚上，我还在一本正经地给你讲新手保护期。正想着怎么让你安心，忽然收到了你的消息。",
                "「宝宝宝宝你也不要太担心～」",
                "第二天早上，我们在地铁站挥挥手，去各自的新起点。八点三十三分，你又发来一句「哈哈哈哈哈宝宝也一定可以！」",
                "我总想着，要做那个保护你的人。回头看才发现，那段我也没什么把握的路，你一直牵着我的手。",
                "五月，你毕业时，我说「循此苦旅，以达天际」。再翻到你画的那座金山，我又想起三月的那句话。循此苦旅，终抵群星。蕊蕊，我们到了。"
            ]
        }
    ];

    // ==================== 15 跨页元数据（00 闭合封面 + 01~14 翻开画卷） ====================
    const SPREADS = [
        { id: "cover", title: "封面 · 致蕊蕊", theme: "pastel" },
        { id: "preface", title: "扉页 · 春晨初见", theme: "pastel" },
        { id: "her", title: "一 · 你走过的这一年", theme: "pastel" },
        { id: "him", title: "二 · 我所经历的这一年", theme: "pastel" },
        { id: "merge", title: "三 · 宝宝花园", theme: "pastel", gatefold: true },
        { id: "seasons", title: "四季 · 印象派油画相册", theme: "pastel" },
        { id: "triumph", title: "循此苦旅，终抵群星", theme: "pastel" },
        { id: "map", title: "我们的足迹", theme: "pastel" },
        { id: "nepal", title: "09.01 · 你的尼泊尔手账", theme: "pastel" },
        { id: "sync", title: "共脑 · 低山臭水遇知音", theme: "pastel" },
        { id: "envelope", title: "这一年，留下的爱与承诺", theme: "pastel" },
        { id: "finale", title: "终章 · 2027 跨年明信片", theme: "pastel" },
        { id: "coach", title: "圣诞夜惊喜 I · 鎏金冬日橱窗", theme: "christmas-emerald", gatefold: true },
        { id: "clover", title: "圣诞夜惊喜 II · 幸运珠宝匣", theme: "christmas-rose", gatefold: true },
        { id: "back", title: "封底 · 回家的路上", theme: "pastel" }
    ];

    // ==================== DOM 引用与核心状态 ====================
    const bodyEl = document.body;
    const closedRig = document.getElementById("imClosedRig");
    const openBook = document.getElementById("imOpenBook");
    let spreadBody = document.getElementById("imSpreadBody");
    const pageTurner = document.getElementById("imPageTurner");
    const tocBackdrop = document.getElementById("imTocBackdrop");
    const tocListEl = document.getElementById("imTocList");
    const tocBtn = document.getElementById("imTocBtn");
    const prevBtn = document.getElementById("imPrevBtn");
    const nextBtn = document.getElementById("imNextBtn");
    const bottomTitleEl = document.getElementById("imBottomTitle");
    const bottomNumEl = document.getElementById("imBottomNum");
    const toastEl = document.getElementById("imToast");

    const state = {
        index: 0,
        opening: false,
        autoOn: false,
        autoTimer: null,
        herIdx: 0,
        herTourTimer: null,
        himIdx: 0,
        seasonFilter: "all",
        storyIdx: 0,
        storyPhotoIdx: 0,
        triumphIdx: 0,
        incenseSigned: false,
        mapFilter: "all",
        mapStopIdx: 0,
        mapTimer: null,
        seasonNote: 0,
        syncIdx: 0,
        springReply: false,
        seenPrelude: false,
        envOpen: false,
        envCardIdx: 0,
        promiseStamped: false,
        coach: { clues: new Set(), opened: false },
        clover: { clues: new Set(), opened: false },
        blessingVowed: false,
        qixiLanterns: 0
    };

    let toastTimer = null;
    function showToast(msg, ms = 2600) {
        if (!toastEl) return;
        toastEl.textContent = msg;
        toastEl.classList.add("is-show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove("is-show"), ms);
    }

    // ==================== 双轨音频引擎 ====================
    const audioMain = document.getElementById("imAudio");
    const audioXmas = document.getElementById("imXmasAudio");
    const musicBtn = document.getElementById("imMusicBtn");
    let musicMuted = false;
    let audioMode = "main";

    function resolveMainMusic() { return String(YB.music || (CFG.music && CFG.music.main) || "audio/xinniankuaile.mp3").trim(); }
    function resolveXmasMusic() { return String((YB.christmas && YB.christmas.music) || "audio/jingle-bells.mp3").trim(); }
    function syncMusicUI(on) {
        if (musicBtn) musicBtn.setAttribute("aria-pressed", String(on));
    }
    function startAudio(mode = "main") {
        audioMode = mode;
        const target = mode === "christmas" ? audioXmas : audioMain;
        const other = mode === "christmas" ? audioMain : audioXmas;
        const src = mode === "christmas" ? resolveXmasMusic() : resolveMainMusic();
        if (!target || !src) return;
        if (other && !other.paused) other.pause();
        if (!target.getAttribute("src")) target.setAttribute("src", src);
        target.volume = 0.56;
        target.play().then(() => syncMusicUI(true)).catch(() => syncMusicUI(false));
    }
    function toggleAudio() {
        const cur = audioMode === "christmas" ? audioXmas : audioMain;
        if (cur && !cur.paused) { musicMuted = true; cur.pause(); syncMusicUI(false); } else { musicMuted = false; startAudio(audioMode); }
    }
    musicBtn?.addEventListener("click", toggleAudio);

    // ==================== 高清灯箱 ====================
    const lbEl = document.getElementById("imLightbox");
    const lbImg = document.getElementById("imLbImg");
    const lbCap = document.getElementById("imLbCap");
    let lbList = [], lbIdx = 0;

    function renderLb() {
        const it = lbList[lbIdx];
        if (!it || !lbImg) return;
        lbImg.classList.toggle("stamp-detail", !!it.position);
        lbImg.style.backgroundPosition = it.position || "";
        lbImg.alt = inkText(it.title || "回忆照片");
        smartImg(lbImg, it.src);
        if (lbCap) lbCap.textContent = [it.date, inkText(it.title)].filter(Boolean).join(" · ") + (lbList.length > 1 ? ` (${lbIdx + 1}/${lbList.length})` : "");
    }
    let beforePhoto, beforePavilion;
    function openLightbox(list, start = 0) {
        lbList = (list || []).filter((x) => x && x.src);
        if (!lbList.length || !lbEl) return;
        lbIdx = Math.max(0, Math.min(lbList.length - 1, start));
        renderLb();
        beforePhoto = document.activeElement;
        lbEl.classList.add("is-open");
        lbEl.setAttribute("aria-hidden", "false");
        document.getElementById("imLbClose").focus({preventScroll:true});
    }
    function closeLightbox() { beforePhoto?.focus({preventScroll:true}); lbEl?.classList.remove("is-open"); lbEl?.setAttribute("aria-hidden", "true"); }
    document.getElementById("imLbClose")?.addEventListener("click", closeLightbox);
    document.getElementById("imLbPrev")?.addEventListener("click", () => { if (lbList.length > 1) { lbIdx = (lbIdx - 1 + lbList.length) % lbList.length; renderLb(); } });
    document.getElementById("imLbNext")?.addEventListener("click", () => { if (lbList.length > 1) { lbIdx = (lbIdx + 1) % lbList.length; renderLb(); } });
    lbEl?.addEventListener("click", (e) => { if (e.target === lbEl) closeLightbox(); });

    // ==================== 桌面印象派花瓣飘浮 & 开书花瓣绽放 Canvas ====================
    const ambCanvas = document.getElementById("imAmbientCanvas");
    const ambCtx = ambCanvas ? ambCanvas.getContext("2d") : null;
    const ambState = { w: 1, h: 1, motes: [], burst: [], flight: null };

    // A blue butterfly lifts off as the cover passes the centre of the book.
    function flyButterfly(ctx, dt) {
        const flight = ambState.flight;
        if (!flight) return;
        flight.t += dt;
        const t = Math.min(flight.t / 2.85, 1);
        const x = flight.x - ambState.w * (.3 * t + .067 * Math.sin(9 * t));
        const y = flight.y + ambState.h * (.25 * Math.sin(4.6 * t) - .18 * t + .03 * Math.sin(20 * t));
        const flap = .14 + .86 * Math.abs(Math.sin(t * 30));
        const scale = Math.min(1,ambState.w / 690) * (.9 + .7 * Math.sin(t * Math.PI));
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(-.45 - Math.cos(t * 6.1));
        ctx.scale(scale,scale);
        ctx.globalAlpha = Math.min(1,t * 10,(1 - t) * 6);
        const blue = ctx.createLinearGradient(0,0,25,-9);
        blue.addColorStop(0,"#313665");
        blue.addColorStop(.42,"#6dabe3");
        blue.addColorStop(.82,"#9fbfed");
        blue.addColorStop(1,"#283155");
        ctx.strokeStyle = "#393253";
        for (const side of [-1,1]) {
            ctx.save();
            ctx.scale(side * flap,1);
            ctx.fillStyle = blue;
            ctx.beginPath();
            ctx.moveTo(0,0);
            ctx.bezierCurveTo(6,-16,33,-26,23,-6);
            ctx.quadraticCurveTo(21,0,14,2);
            ctx.bezierCurveTo(23,8,10,22,2,11);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.lineWidth = .42;
            for (const [a,b] of [[23,-16],[24,-9],[19,-3],[14,2],[14,11],[6,14]]) {
                ctx.beginPath();
                ctx.moveTo(0,2);
                ctx.quadraticCurveTo(9,b*.4,a,b);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(a*.92,b*.93,1,0,Math.PI*2);
                ctx.fillStyle = "#f8f1d7";
                ctx.fill();
            }
            ctx.restore();
            ctx.beginPath();
            ctx.moveTo(0,1);
            ctx.quadraticCurveTo(0,-7,6*side,-11);
            ctx.stroke();
        }
        ctx.fillStyle = "#332745";
        ctx.beginPath();
        ctx.ellipse(0,3,1.4,8,0,0,2*Math.PI);
        ctx.fill();
        ctx.restore();
        if (t === 1) ambState.flight = null;
    }

    // Setting either bitmap dimension, even to its current value, clears the canvas.
    function sizeCanvas(ctx, w, h) {
        const dpr = getDpr(), canvas = ctx.canvas;
        const width = Math.floor(w * dpr), height = Math.floor(h * dpr);
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function initAmbient() {
        if (!ambCanvas || !ambCtx) return;
        ambState.w = window.innerWidth;
        ambState.h = window.innerHeight;
        sizeCanvas(ambCtx, ambState.w, ambState.h);
        if (!ambState.motes.length) {
            const cnt = perfTier === "lite" ? 4 : 12;
            const cols = ["#fffced", "#ffefae"];
            for (let i = 0; i < cnt; i++) {
                ambState.motes.push({
                    x: Math.random(), y: Math.random(),
                    sz: 1 + Math.random() * 1.7,
                    vx: 0.004 + Math.random() * 0.008,
                    vy: 0.005 + Math.random() * 0.01,
                    rot: Math.random() * 6.28, vrot: (Math.random() - 0.5) * 1.4,
                    ph: Math.random() * 6.28, col: cols[i % cols.length]
                });
            }
        }
    }

    function spawnPetalBurst(count = 36, palette = null) {
        if (REDUCED) return;
        const cols = palette || ["#e89996", "#ffd99c", "#fff9dd", "#ffc5c5", "#ffedb5"];
        const n = perfTier === "lite" ? Math.round(count * 0.5) : count;
        const cx = ambState.w * 0.5, cy = ambState.h * 0.5;
        for (let i = 0; i < n; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = Math.min(750,ambState.w * .45) * (.45 + Math.random() * 1.3);
            ambState.burst.push({
                x: cx + (Math.random() - 0.5) * 80,
                y: cy + (Math.random() - 0.5) * 80,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 45,
                sz: 4 + Math.random() * 5.5,
                rot: Math.random() * 6.28,
                vrot: (Math.random() - 0.5) * 4.5,
                life: 1,
                decay: 0.42 + Math.random() * 0.34,
                col: cols[i % cols.length]
            });
        }
        if (ambState.burst.length > 100) ambState.burst.splice(0, ambState.burst.length - 100);
    }

    function renderAmbient(dt, sec) {
        if (!ambCtx || REDUCED) return;
        const { w, h, motes, burst } = ambState;
        ambCtx.clearRect(0, 0, w, h);
        if (fx.garden?.hold || (state.index === 6 && state.triumphIdx === 0)) return;
        flyButterfly(ambCtx,dt);
        const theme = bodyEl.dataset.theme;
        for (const m of motes) {
            m.x += (m.vx + Math.sin(sec * 0.7 + m.ph) * 0.004) * dt;
            m.y += m.vy * dt;
            m.rot += m.vrot * dt;
            if (m.y > 1.04) { m.y = -0.04; m.x = Math.random(); }
            if (m.x > 1.04) m.x = -0.04;
            const col = theme === "christmas-emerald" ? "#f4dc9e" : (theme === "christmas-rose" ? "#f6bed4" : m.col);
            paintPetal(ambCtx, m.x * w, m.y * h, m.sz, m.rot, col, theme === "pastel" ? 0.42 : 0.34);
        }
        for (let i = burst.length - 1; i >= 0; i--) {
            const b = burst[i];
            b.x += b.vx * dt; b.y += b.vy * dt;
            const drag = Math.exp(-1.3 * dt);
            b.vx *= drag; b.vy = b.vy * drag + 165 * dt;
            b.rot += b.vrot * dt;
            b.life -= b.decay * dt * .7;
            if (b.life <= 0) { burst.splice(i, 1); continue; }
            paintPetal(ambCtx, b.x, b.y, b.sz * (1 + .34 * Math.sin(6*b.life)), b.rot, b.col, Math.min(.94, 1.5*b.life));
            if (b.sz > 7) {
                const r = Math.abs(Math.sin(7*b.life)) * 6;
                ambCtx.fillStyle = "#fffbcd";
                ambCtx.beginPath();
                for (let j = 0; j < 8; j++) {
                    const len = j%2 ? r*.24 : r;
                    ambCtx.lineTo(b.x + 14 + len*Math.cos(j*Math.PI/4), b.y + len*Math.sin(j*Math.PI/4));
                }
                ambCtx.fill();
            }
        }
    }

    // ==================== 当前活跃跨页实时印象派油画画布池（单画布低功耗） ====================
    const fx = { spread: null, garden: null, fw: null, lokta: null, qixi: null };

    function clearSpreadFx() {
        clearTimeout(lotTimer);
        fx.garden?.destroy();
        fx.garden = null;
        fx.spread = null;
        clearTimeout(state.mapTimer); state.mapTimer = null;
        fx.fw = null;
        clearInterval(state.herTourTimer); state.herTourTimer = null;
    }

    // 1. 通用清新印象派背景画布（按页签切换不同莫奈/雷诺阿动态油画场景）
    function mountSpreadPaint(canvas, mode) {
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const sp = { canvas, ctx, mode, w: 1, h: 1, t: 0, pts: [] };
        const dens = perfTier === "lite" ? 0.5 : (perfTier === "balanced" ? 0.75 : 1.0);
        const cnt = (n) => Math.max(8, Math.round(n * dens));

        if (mode === "sakuraButterfly") {
            const cols = ["#f7b8ce", "#fce29a", "#b8dff4", "#fff5de"];
            for (let i = 0; i < cnt(28); i++) sp.pts.push({ x: Math.random(), y: Math.random(), vx: 0.012 + Math.random() * 0.018, vy: 0.012 + Math.random() * 0.018, sz: 3.5 + Math.random() * 4, rot: Math.random() * 6.28, vrot: (Math.random() - 0.5) * 2.2, ph: Math.random() * 6.28, col: cols[i % cols.length] });
        } else if (mode === "meadow" || mode === "apricot" || mode === "pastelWave") {
            const cols = mode === "meadow" ? ["#f6bfd2", "#f9de8e", "#cde4be", "#fff4d8"]
                : (mode === "apricot" ? ["#f7d694", "#f5c2cf", "#fbe9bf", "#e8d2f0"] : ["#f5bfd2", "#b8dcf2", "#f8dc94", "#d9c8ec"]);
            for (let i = 0; i < cnt(32); i++) sp.pts.push({ x: Math.random(), y: Math.random(), rx: 7 + Math.random() * 11, ry: 3 + Math.random() * 4.5, rot: (Math.random() - 0.5) * 1.4, ph: Math.random() * 6.28, col: cols[i % cols.length] });
        } else if (mode === "rain") {
            for (let i = 0; i < cnt(290); i++) {
                const depth = Math.random() ** 2;
                sp.pts.push({x:Math.random(), y:Math.random(), depth,
                    speed:.34 + depth*.8 + Math.random()*.17, length:.009 + depth*.034});
            }
        } else if (mode === "goldenPeak") {
            const cols = ["#f9c6b4", "#fce08c", "#f4a488", "#b4d2ec"];
            for (let i = 0; i < cnt(34); i++) sp.pts.push({ kind: i < 5 ? "bird" : "dab", x: Math.random(), y: i < 5 ? (0.1 + Math.random() * 0.25) : Math.random(), vx: (i % 2 === 0 ? 1 : -1) * (0.014 + Math.random() * 0.012), rx: 8 + Math.random() * 10, ry: 3 + Math.random() * 4, ph: Math.random() * 6.28, col: cols[i % cols.length] });
        } else if (mode === "xmasSnow" || mode === "xmasRose") {
            const cols = mode === "xmasSnow" ? ["#fffaf0", "#f4d692", "#e4f2eb"] : ["#ffd6e7", "#f6d496", "#fff4f8"];
            for (let i = 0; i < cnt(54); i++) sp.pts.push({ x: Math.random(), y: Math.random(), r: 1.5 + Math.random() * 2.8, vy: mode === "xmasSnow" ? (0.024 + Math.random() * 0.04) : -(0.014 + Math.random() * 0.025), rot: Math.random() * 6.28, ph: Math.random() * 6.28, col: cols[i % cols.length] });
        }

        function resize() {
            const p = canvas.parentElement;
            const cw = Math.max(260, Math.floor((p && p.clientWidth) || 640));
            const ch = Math.max(240, Math.floor((p && p.clientHeight) || 440));
            sp.w = cw; sp.h = ch;
            sizeCanvas(ctx, cw, ch);
        }
        sp.resize = resize;
        resize();
        fx.spread = sp;
    }

    function renderSpreadPaint(dt) {
        const sp = fx.spread;
        if (!sp || REDUCED) return;
        const { ctx, w, h, mode, pts } = sp;
        if (mode === "rain" && state.triumphIdx !== 0) return;
        sp.t += dt;
        const t = sp.t;
        ctx.clearRect(0, 0, w, h);

        if (mode === "sakuraButterfly") {
            for (const p of pts) {
                p.x += (p.vx + Math.sin(t * 1.6 + p.ph) * 0.008) * dt;
                p.y += p.vy * dt; p.rot += p.vrot * dt;
                if (p.x > 1.04 || p.y > 1.04) { p.x = Math.random() * 0.5; p.y = -0.04; }
                paintPetal(ctx, p.x * w, p.y * h, p.sz, p.rot, p.col, 0.45);
            }
            // 致敬 1.jpg 的浅蓝油画蝴蝶轻飞
            const bx = (0.44 + Math.sin(t * 0.55) * 0.08) * w, by = (0.16 + Math.sin(t * 1.1) * 0.06) * h;
            const flap = 0.25 + 0.75 * Math.abs(Math.cos(t * 7.2));
            ctx.save(); ctx.translate(bx, by);
            [-1, 1].forEach((sd) => {
                ctx.save(); ctx.scale(sd * flap, 1);
                ctx.fillStyle = "rgba(124, 182, 224, 0.74)";
                ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(14, -14, 22, -4, 12, 3); ctx.closePath(); ctx.fill();
                ctx.fillStyle = "rgba(176, 218, 246, 0.68)";
                ctx.beginPath(); ctx.moveTo(0, 2); ctx.bezierCurveTo(13, 3, 12, 14, 2, 11); ctx.closePath(); ctx.fill();
                ctx.restore();
            });
            ctx.restore();
        } else if (mode === "meadow" || mode === "apricot" || mode === "pastelWave") {
            for (const p of pts) {
                const sx = Math.sin(t * 1.1 + p.ph) * 8;
                const al = 0.14 + 0.12 * (0.5 + 0.5 * Math.sin(t * 1.6 + p.ph));
                paintDab(ctx, p.x * w + sx, p.y * h, p.rx, p.ry, p.rot, p.col, al);
            }
        } else if (mode === "rain") {
            // 远处雨丝密而缓，前景受阵风影响更大。落点在画纸外循环。
            const wind = .28 + .07*Math.sin(t*1.3) + .035*Math.sin(t*3.2);
            ctx.save();
            ctx.lineCap = "round";
            ctx.strokeStyle = "#e3f4ff";
            for (const p of pts) {
                const slant = wind + p.depth*.07;
                p.y += dt*p.speed;
                p.x -= dt*p.speed*slant*h/w;
                if (p.y > 1.06) { p.y -= 1.12; p.x = Math.random(); }
                if (p.x < -.04) p.x += 1.08;
                ctx.globalAlpha = .18 + p.depth*.41;
                ctx.lineWidth = Math.max(.65,w/640*(.54+p.depth*.83));
                ctx.beginPath();
                ctx.moveTo(p.x*w, p.y*h);
                ctx.lineTo(p.x*w + p.length*h*slant, (p.y-p.length)*h);
                ctx.stroke();
            }
            ctx.restore();
        } else if (mode === "goldenPeak") {
            for (const p of pts) {
                if (p.kind === "dab") {
                    const al = 0.12 + 0.12 * (0.5 + 0.5 * Math.sin(t * 1.8 + p.ph));
                    paintDab(ctx, p.x * w + Math.sin(t + p.ph) * 6, p.y * h, p.rx, p.ry, -0.1, p.col, al);
                } else {
                    p.x += p.vx * dt; if (p.x > 1.04) p.x = -0.04; if (p.x < -0.04) p.x = 1.04;
                    const bx = p.x * w, by = (p.y + Math.sin(t * 1.8 + p.ph) * 0.015) * h, wy = Math.sin(t * 6 + p.ph) * 3.5;
                    ctx.strokeStyle = "rgba(92, 66, 48, 0.45)"; ctx.lineWidth = 1.4;
                    ctx.beginPath(); ctx.moveTo(bx - 8, by - wy); ctx.quadraticCurveTo(bx - 3, by - 3, bx, by); ctx.quadraticCurveTo(bx + 3, by - 3, bx + 8, by - wy); ctx.stroke();
                }
            }
        } else if (mode === "xmasSnow") {
            for (const p of pts) {
                p.y += p.vy * dt;
                if (p.y > 1.03) { p.y = -0.03; p.x = Math.random(); }
                const px = (p.x + Math.sin(t * 0.85 + p.ph) * 0.016) * w;
                const al = 0.3 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2 + p.ph));
                ctx.fillStyle = p.col; ctx.globalAlpha = al;
                ctx.beginPath(); ctx.arc(px, p.y * h, p.r, 0, Math.PI * 2); ctx.fill();
            }
            ctx.globalAlpha = 1;
        } else if (mode === "xmasRose") {
            for (const p of pts) {
                p.y += p.vy * dt; p.rot += 0.9 * dt;
                if (p.y < -0.03) { p.y = 1.03; p.x = Math.random(); }
                const px = (p.x + Math.sin(t * 0.9 + p.ph) * 0.016) * w;
                paintPetal(ctx, px, p.y * h, p.r * 1.5, p.rot, p.col, 0.32 + 0.3 * (0.5 + 0.5 * Math.sin(t * 2 + p.ph)));
            }
        }
    }

    // 3. Spread 07 水彩手绘流动海浪地图（呼应 4.jpg 花鸟岛海浪）
    function getFilteredStops() {
        if (state.mapFilter === "second") return ALL_STOPS.filter((s) => s.half === "second");
        if (state.mapFilter === "first") return ALL_STOPS.filter((s) => s.half === "first");
        return ALL_STOPS;
    }

    // 山路上的四处停笔。便签可展读完整日记。
    const RIDGE_NOTES = [
        ["迷雾", "好在，我们并肩淋雨", "那阵子，我们的工作都起了变化。<br>谁也说不准，下一步会去哪儿。", "现在回头看，我最庆幸的是，<br>那时候，我们还牵着彼此的手。", "三月的田子坊，我们写下了这八个字。"],
        ["灯下", "又是一份简历", "年初，因为一份简历认识你。<br>到了年末，还是简历，", "只是这一次，灯亮到好晚，<br>我一偏头，就能看见你。", "还记得偷偷溜出去面试的日子吗？"],
        ["祈愿", "龙华寺的那缕香", "我们站在古塔下，点了三炷香。<br>看着烟慢慢升起来，", "我在心里偷偷念了两遍。<br>一遍许给你，一遍许给我。", "愿每一场面试，都等来好消息。"],
        ["破晓", "蕊蕊，我们做到了", "十一月，带着新工作的忐忑，<br>我们在地铁站挥手道别。", "八点三十，我说「加油宝宝！」<br>一分钟后，你也说「加油宝宝！」", "翻开那天清晨的日记。"]
    ];

    function paintRidge() {
        const star = '<svg viewBox="0 0 40 44" aria-hidden="true"><path d="M20 2 Q21 19 37 22 Q22 24 19 42 Q18 25 3 22 Q18 20 20 2Z"/></svg>';
        spreadBody.innerHTML = `
            <section class="im-page im-page-l ridge-art">
                <div class="ridge-sky" aria-hidden="true"></div>
                <div class="fog-frame" aria-hidden="true">
                    <div class="ridge-fog"></div><canvas class="ridge-rain"></canvas>
                </div>
                <div class="ridge-night" aria-hidden="true"></div>
                <div class="ridge-temple" aria-hidden="true"></div>
                <div class="wish-dust" aria-hidden="true">${Array.from({length:26}, (_,i)=>`<i style="left:${(17*i)%95+3}%;top:${30+(i*13)%52}%;animation-delay:-${i*.57}s"></i>`).join("")}</div>
                <h2>循此苦旅，<span>终抵群星</span></h2>
                <div class="ridge-stars" aria-hidden="true">${star}${star}${star}${star}</div>
                <span class="folio">11</span>
            </section>
            <section class="im-page im-page-r ridge-diary">
                <nav class="constellation" aria-label="山路上的四段回忆">
                    ${RIDGE_NOTES.map(([label], i) => `<button type="button" data-ti="${i}" aria-controls="ridgeEntry">${star}<span>${label}</span></button>`).join("")}
                </nav>
                <div class="ridge-entry" id="ridgeEntry" aria-live="polite"></div>
                <span class="folio">12</span>
            </section>`;
        const entry = spreadBody.querySelector(".ridge-entry");
        mountSpreadPaint(spreadBody.querySelector(".ridge-rain"), "rain");
        const buttons = spreadBody.querySelectorAll("[data-ti]");
        function select(i) {
            const st = TRIUMPH_STAGES[i];
            state.triumphIdx = i;
            spreadBody.querySelectorAll(".im-page").forEach(page => page.dataset.scene = st.id);
            buttons.forEach((b,j) => b.setAttribute("aria-pressed", i === j));
            const [,heading, first, second, line] = RIDGE_NOTES[i];
            const wish = st.id === "temple";
            entry.innerHTML = `
                <h3>${heading}<svg viewBox="0 0 300 14" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M3 11 Q61 0 106 3 L92 9 Q159 -4 296 9 Q188 3 139 6 L83 12 L96 6 Q46 7 3 11Z"/></svg></h3>
                <p>${first}</p><p>${second}</p>
                <button class="ridge-slip" title="展开这篇日记" aria-label="展开日记，${st.tag}">
                    ${st.id==="dawn"?`<i class="train-picture" aria-hidden="true"></i>`:""}<span>${wish && state.incenseSigned ? "上上签　拨云见日，皆得所愿。" : line}</span>
                    <svg aria-hidden="true" viewBox="0 0 67 104"><use href="#pressed-flower"/></svg>
                </button>
                ${wish ? `<button class="incense" id="imIncBtn" ${state.incenseSigned ? "disabled" : ""}>${state.incenseSigned ? "心愿已许" : "点香祈愿"}</button>` : ""}`;
            entry.querySelector(".ridge-slip").onclick = () => openPavilion("diary");
            const incense = entry.querySelector(".incense");
            if (incense) incense.onclick = () => {
                state.incenseSigned = true;
                select(i);
                showToast("所求皆如愿，所行化坦途。");
            };
        }
        buttons.forEach((b,i) => b.onclick = () => {
            select(i);
            entry.scrollTop = 0;
            // 场景与日记同时切换。小屏读到页尾时把山景带回视野。
            if (singlePage.matches && spreadBody.scrollTop > 0) {
                spreadBody.scrollTo({top:0,behavior:REDUCED ? "instant" : "smooth"});
            }
        });
        select(state.triumphIdx);
    }

    // 地标用插画中的百分比定位；明信片与筛选均按地点名称关联，不依赖数组下标。
    const LANDMARKS = {
        "顾村公园": [23, 24], "上海理工": [76, 26], "辰山植物园": [19, 83],
        "上海动物园": [14, 52], "水族馆": [87, 37], "田子坊": [39, 63],
        "迪士尼": [71, 74], "临港七夕": [74, 90], "东方明珠生日": [68, 52, "东方明珠"],
        "两家人的祝福": [36, 37, "两家人"]
    };
    const STAMPS = {
        "无锡": ["无锡", "left top"], "苏州平江路": ["苏州", "right top"],
        "莫干山露营": ["莫干山", "left bottom"], "花鸟岛": ["花鸟岛", "right bottom"]
    };
    const POSTMARKS = {
        "顾村公园": ["02.28", "那天本来是去赏花的。\n可后来每次想起那个下午，\n我总会想起我们躺在野餐垫上，\n有一搭没一搭说话的样子。"],
        "上海理工": ["03.07", "第一次走进上理，记住了两件事。\n一件是初春阳光下的红砖楼，\n一件是你讲关公为什么脸红。\n「他急眼了！」"],
        "辰山植物园": ["03.14", "晚饭后，刚走出松江大学城的饭馆，\n你就先牵住了我的手。\n那一刻，我好像又回到了学生时代，\n只盼着回去的路再长一点。"],
        "上海动物园": ["03.21", "谁会在逛动物园的时候，\n认真讨论鸭子的一百种做法呀？\n我们俩。"],
        "水族馆": ["03.28", "隔着一整面蓝色的玻璃，\n我们说起了长生不老的水母。\n真想和你慢悠悠地游上好多年。"],
        "田子坊": ["03.28", "那晚在田子坊，我们写下了\n「循此苦旅，终抵群星」。\n三月的我们，还不知道后来的故事。"],
        "无锡": ["04.01", "风一吹，樱花就落了下来。\n那天拍到了好多喜欢的照片。\n最喜欢的几张，你都在。"],
        "迪士尼": ["05.05", "周蕊蕊陛下，欢迎回到你的城堡。\n烟花升起来的时候，\n我也看见了你眼睛里的光。"],
        "花鸟岛": ["05.29", "你站在海边，风吹着你的草帽。\n那一刻我想，\n画面停在这里就好了。"],
        "苏州平江路": ["07.19", "陪你过生日的那个盛夏，\n我们沿着平江路慢慢地走。\n评弹声落在水面上，灯笼的影子也是。"],
        "临港七夕": ["08.19", "第一个七夕，风里有海的味道。\n那晚在临港，\n一抬头是星空，一偏头就是你。"],
        "东方明珠生日": ["09.01", "那年生日，你把我们的故事画成了书。\n直到今天，我还常常翻开它。\n往后，我们一起把它翻旧吧。"],
        "莫干山露营": ["10.07 — 08", "在竹海里支起帐篷，\n白天一起看云翻过山头。\n到了夜里，篝火慢慢暗了，星星亮了。"],
        "两家人的祝福": ["10.24", "妈妈还在研究宣威火腿怎么做，\n你也悄悄给她挑好了生日礼物。\n还有你爸爸说的那句话，我一直记得。"]
    };
    const PAVILION_LINKS = {qixi:"再看那晚的星空", birthday:"翻开你送我的手账", blessing:"读两家人的祝福"};

    function paintAtlas() {
        const stops = getFilteredStops();
        if (!stops.length) return;
        if (state.mapStopIdx >= stops.length) state.mapStopIdx = 0;
        const tabs = [["all","全年"],["first","上半年"],["second","下半年"]];
        const pencilLoop = `<svg class="pencil-loop" viewBox="0 0 120 45" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M87 6C27 -1 -4 15 5 28S83 46 110 30S89 -1 51 5C31 7 14 10 8 18"/></svg>`;
        const stampKeys = Object.keys(STAMPS).filter(k => stops.some(s=>s.shortName===k));
        const extras = stops.filter(s => !STAMPS[s.shortName] && !LANDMARKS[s.shortName]);
        spreadBody.innerHTML = `
            <section class="im-page im-page-l atlas">
                <header><h2>我们的足迹</h2><nav aria-label="切换月份">${tabs.map(([key,label])=>`<button data-mf="${key}" aria-pressed="${state.mapFilter===key}">${label}</button>`).join("")}</nav>
                    <button class="map-replay" id="imMapRep">重走一遍</button>
                </header>
                <div class="atlas-paper" role="group" aria-label="上海手绘地图，选择地标查看明信片">
                    <div class="atlas-wash"></div>
                    <div class="river-ink" aria-hidden="true">黄 浦 江</div>
                    ${stops.map((s,i) => {
                        if (!LANDMARKS[s.shortName]) return "";
                        const [x,y,label] = LANDMARKS[s.shortName];
                        return `<button class="map-stop" data-ms="${i}" style="left:${x}%;top:${y}%" aria-label="${esc(s.shortName)}">
                            ${s.featureKey === "blessing" ? '<svg class="map-home" aria-hidden="true" viewBox="0 0 48 42"><use href="#map-home"/></svg>' : ""}
                            ${s.shortName === "水族馆" ? '<svg class="map-fish" aria-hidden="true" viewBox="0 0 54 30"><use href="#map-fish"/></svg>' : ""}
                            <span>${esc(label || s.shortName)}${pencilLoop}</span>
                        </button>`;
                    }).join("")}
                </div>
                <nav class="atlas-stamps" aria-label="远行邮票">${[...stampKeys,...extras.map(s=>s.shortName)].map(name=>{
                    const [label,position] = STAMPS[name] || [name,"left top"];
                    return `<button data-ms="${stops.findIndex(s=>s.shortName===name)}" aria-label="${esc(name)}">
                        <span style="background-position:${position}"></span>${esc(label)}</button>`;
                }).join("")}</nav>
                <span class="folio">13</span>
            </section>
            <section class="im-page im-page-r atlas-leaf">
                <article class="postcard" aria-live="polite"></article>
                <nav class="card-paging" aria-label="浏览明信片">
                    <button class="return-map">回到地图</button>
                    <button class="previous" aria-label="上一站"><svg><use href="#arrow"/></svg></button>
                    <span></span>
                    <button class="following" aria-label="下一站"><svg><use href="#arrow"/></svg></button>
                </nav>
                <span class="folio">14</span>
            </section>`;
        const card = spreadBody.querySelector(".postcard");
        const replay = document.getElementById("imMapRep");
        const picks = spreadBody.querySelectorAll("[data-ms]");
        function pause() {
            clearTimeout(state.mapTimer);
            state.mapTimer = null;
            replay.textContent = "重走一遍";
        }
        function show(i) {
            state.mapStopIdx = (i + stops.length) % stops.length;
            const cur = stops[state.mapStopIdx];
            const key = cur.shortName;
            const [day,message] = POSTMARKS[key] || [null, cur.note || cur.tagline];
            const date = day ? YEAR + "." + day : cur.date.replaceAll("-", ".");
            const feature = YB.specialFeatures?.[cur.featureKey];
            let photos = cur.photos.length ? cur.photos : imagesOf(feature);
            if (!photos.length && feature?.coverPhoto) photos = [feature.coverPhoto];
            if (!photos.length && cur.featureKey === "qixi") photos = imagesOf(YEAR_STORIES.find(item=>item.date===cur.date));
            const position = STAMPS[key]?.[1];
            const picture = photos.length ? `<img id="imMapImg" alt="${esc(cur.city)}">` :
                `<span class="painted-card" style="${position ? 'background-position:'+position : 'background-image:url(images/journal/garden.webp); background-position:left bottom'}"></span>`;
            picks.forEach(b=>b.setAttribute("aria-pressed", Number(b.dataset.ms) === state.mapStopIdx));
            spreadBody.querySelector(".card-paging span").textContent = pad(state.mapStopIdx + 1) + " / " + pad(stops.length);
            card.innerHTML = `
                <header><time>${esc(date)}</time><h3>${esc(key)}</h3></header>
                <button class="atlas-photo" id="imMapPol" aria-label="查看${esc(key)}${photos.length ? '照片' : '插画'}">
                    ${picture}
                    <svg class="postmark" viewBox="0 0 166 105" aria-hidden="true">
                        <circle cx="106" cy="51" r="47"/><circle cx="106" cy="51" r="42"/>
                        <path d="M62 40h87m-87 23h87M86 31l12-12 7 6 9-8 12 13m-35 40q15 8 31 0m-26 6q10 6 20 0"/>
                        <path d="M2 56q12-7 29 0t30 0m-59 7q12-7 29 0t30 0m-59 7q12-7 29 0t30 0"/>
                        <text x="106" y="58" text-anchor="middle">${esc(date.slice(0,10))}</text>
                    </svg>
                </button>
                <p>${esc(message)}</p>
                ${cur.featureKey ? `<button id="imMapPav" data-pav="${esc(cur.featureKey)}">${PAVILION_LINKS[cur.featureKey] || "展开夹页"}</button>` : ""}
                <div class="pressed-sprig" aria-hidden="true" style="--sprig:${state.mapStopIdx%3}"></div>`;
            if (photos.length) smartImg(card.querySelector("img"),photos[0]);
            card.querySelector(".atlas-photo").onclick = () => {
                pause();
                if (photos.length) openLightbox(photos.map(src=>({src, date, title:cur.city})));
                else if (cur.featureKey) openPavilion(cur.featureKey);
                else openLightbox([{src:"images/journal/voyages.webp",date, title:cur.city, position}]);
            };
            const link = card.querySelector("[data-pav]");
            if (link) link.onclick = () => { pause(); openPavilion(cur.featureKey); };
        }
        function advance() {
            if (state.mapStopIdx === stops.length - 1) { pause(); return; }
            state.mapTimer = setTimeout(() => { show(state.mapStopIdx+1); advance(); }, 3200);
        }
        replay.onclick = () => {
            if (state.mapTimer) { pause(); return; }
            stopAutoFlip();
            replay.textContent = "停一停";
            show(0);
            advance();
        };
        spreadBody.querySelectorAll("[data-mf]").forEach(b=>b.onclick = () => {
            pause();
            state.mapFilter = b.dataset.mf;
            state.mapStopIdx = 0;
            paintAtlas();
            spreadBody.querySelector('[aria-pressed="true"][data-mf]')?.focus({preventScroll:true});
        });
        picks.forEach(b => b.onclick = () => { pause(); show(Number(b.dataset.ms)); });
        spreadBody.querySelector(".previous").onclick = () => { pause(); show(state.mapStopIdx - 1); };
        spreadBody.querySelector(".following").onclick = () => { pause(); show(state.mapStopIdx + 1); };
        spreadBody.querySelector(".return-map").onclick = () => spreadBody.scrollTo({top:0,behavior:REDUCED ? "instant" : "smooth"});
        show(state.mapStopIdx);
    }

    // 4. Spread 11 印象派油画柔夜烟花 Canvas
    function mountFireworks(canvas) {
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const fw = { canvas, ctx, w: 1, h: 1, sparks: [], lanterns: [], cd: 0.55 };
        const pals = [["#fce49e", "#f6b882", "#fff6de"], ["#f7b2cc", "#ffdce8", "#f6d892"], ["#a8daf4", "#daf0fc", "#fff4d6"]];
        function resize() {
            const cw = Math.max(240, Math.floor(canvas.clientWidth || 440));
            const ch = Math.max(240, Math.floor(canvas.clientHeight || 300));
            fw.w = cw; fw.h = ch;
            sizeCanvas(ctx, cw, ch);
        }
        function burst(x, y, big = false) {
            const pal = pals[Math.floor(Math.random() * pals.length)];
            const n = perfTier === "lite" ? (big ? 24 : 16) : (big ? 48 : 30);
            for (let i = 0; i < n; i++) {
                const ang = (i / n) * 6.28 + (Math.random() - 0.5) * 0.25, spd = (big ? 68 : 44) + Math.random() * (big ? 86 : 58);
                fw.sparks.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 1, decay: 0.62 + Math.random() * 0.4, r: 2 + Math.random() * 2.2, col: pal[i % pal.length] });
            }
            if (fw.sparks.length > 220) fw.sparks.splice(0, fw.sparks.length - 220);
        }
        function launchLantern() { fw.lanterns.push({ x: fw.w * (0.2 + Math.random() * 0.6), y: fw.h + 16, vy: -(22 + Math.random() * 16), ph: Math.random() * 6.28 }); if (fw.lanterns.length > 8) fw.lanterns.shift(); }
        canvas.addEventListener("click", (e) => { const r = canvas.getBoundingClientRect(); burst(e.clientX - r.left, e.clientY - r.top, true); });
        fw.resize = resize; fw.burst = burst; fw.launchLantern = launchLantern;
        fw.grandFinale = () => { burst(fw.w * 0.28, fw.h * 0.34, true); setTimeout(() => { if (fx.fw === fw) burst(fw.w * 0.72, fw.h * 0.28, true); }, 220); setTimeout(() => { if (fx.fw === fw) burst(fw.w * 0.5, fw.h * 0.42, true); }, 440); };
        resize(); burst(fw.w * 0.5, fw.h * 0.36, true);
        fx.fw = fw;
    }

    function renderFireworksFx(dt, sec) {
        const fw = fx.fw;
        if (!fw) return;
        const { ctx, w, h, sparks, lanterns } = fw;
        ctx.save();
        ctx.globalCompositeOperation = "destination-out";
        ctx.fillStyle = "rgba(0,0,0,.25)";
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
        if (!REDUCED) {
            fw.cd -= dt;
            if (fw.cd <= 0) { fw.cd = 2.0 + Math.random() * 1.4; fw.burst(w * (0.2 + Math.random() * 0.6), h * (0.18 + Math.random() * 0.38), false); }
        }
        for (let i = lanterns.length - 1; i >= 0; i--) {
            const l = lanterns[i]; l.y += l.vy * dt;
            const lx = l.x + Math.sin(sec * 1.3 + l.ph) * 12;
            if (l.y < -28) { lanterns.splice(i, 1); continue; }
            const g = ctx.createRadialGradient(lx, l.y, 2, lx, l.y, 18);
            g.addColorStop(0, "rgba(255, 226, 152, 0.92)"); g.addColorStop(1, "rgba(244, 152, 92, 0)");
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, l.y, 18, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#ffe8a6"; drawRoundRect(ctx, lx - 6, l.y - 8, 12, 15, 4); ctx.fill();
        }
        ctx.save(); ctx.globalCompositeOperation = "lighter";
        for (let i = sparks.length - 1; i >= 0; i--) {
            const s = sparks[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.985; s.vy = s.vy * 0.985 + 34 * dt; s.life -= s.decay * dt;
            if (s.life <= 0) { sparks.splice(i, 1); continue; }
            paintDab(ctx, s.x, s.y, s.r * 1.35, s.r * 0.85, Math.atan2(s.vy, s.vx), s.col, Math.max(0, s.life));
        }
        ctx.restore();
    }

    // 5. 书中书 · 09.01 尼泊尔手账 9 页完整印象派动态引擎
    function mountLoktaArt(canvas, scene) {
        if (!canvas) { fx.lokta = null; return; }
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const lk = { canvas, ctx, scene: scene || "butterfly", w: 1, h: 1, t: 0, pts: [], roseOpen: false, roseProg: 0, candleGust: 0, candleBoost: 0 };
        const dens = perfTier === "lite" ? 0.5 : (perfTier === "balanced" ? 0.76 : 1.0);
        const cnt = (n) => Math.max(6, Math.round(n * dens));
        if (lk.scene === "butterfly") {
            const cols = ["#fff5cc", "#ffd2e2", "#b8e2ff", "#e6ccff"];
            for (let i = 0; i < cnt(22); i++) lk.pts.push({ x: 0.42 + Math.random() * 0.38, y: 0.22 + Math.random() * 0.6, rx: 2.6 + Math.random() * 3, ry: 1.4 + Math.random() * 1.6, vy: -(0.014 + Math.random() * 0.02), ph: Math.random() * 6.28, col: cols[i % cols.length] });
        } else if (lk.scene === "sunset") {
            const cols = ["#ff4e3b", "#ff7e3a", "#ffa844", "#ff687c", "#ffe286"];
            for (let i = 0; i < cnt(48); i++) lk.pts.push({ x: 0.5 + Math.random() * 0.28, y: 0.06 + Math.random() * 0.68, rx: 5 + Math.random() * 6, ry: 2 + Math.random() * 2.5, rot: -0.5 + Math.random(), ph: Math.random() * 6.28, col: cols[i % cols.length] });
        } else if (lk.scene === "goldenPeak") {
            const cols = ["#ffe876", "#ffbe52", "#ffb9b4", "#fff5bc"];
            for (let i = 0; i < cnt(36); i++) lk.pts.push({ kind: i < 6 ? "bird" : "peak", x: 0.5 + Math.random() * 0.28, y: i < 6 ? (0.26 + Math.random() * 0.2) : (0.5 + Math.random() * 0.24), vx: (i % 2 === 0 ? 1 : -1) * (0.016 + Math.random() * 0.015), rx: 4.5 + Math.random() * 5, ry: 2 + Math.random() * 2, ph: Math.random() * 6.28, col: cols[i % cols.length] });
        } else if (lk.scene === "huaniaoWaves") {
            const cols = ["#1c5eb0", "#2f8be0", "#64cbf4", "#f5fcff"];
            for (let i = 0; i < cnt(54); i++) lk.pts.push({ band: i % 3, u: Math.random(), off: (Math.random() - 0.5) * 0.06, rx: 6 + Math.random() * 7, ry: 2 + Math.random() * 2.2, ph: Math.random() * 6.28, col: cols[i % cols.length] });
        } else if (lk.scene === "sakura") {
            const cols = ["#ffb4d0", "#ffd9e9", "#ff8cb8", "#fff5f9"];
            for (let i = 0; i < cnt(46); i++) lk.pts.push({ x: 0.18 + Math.random() * 0.7, y: 0.16 + Math.random() * 0.7, vx: 0.026 + Math.random() * 0.032, vy: 0.024 + Math.random() * 0.03, sz: 3.4 + Math.random() * 4, rot: Math.random() * 6.28, vrot: (Math.random() - 0.5) * 2.6, ph: Math.random() * 6.28, col: cols[i % cols.length] });
        } else if (lk.scene === "littlePrince") {
            const cols = ["#3888f0", "#68d8ef", "#8cc4ff", "#ffe98c"];
            for (let i = 0; i < cnt(52); i++) lk.pts.push({ r: 0.03 + (i % 4) * 0.03 + Math.random() * 0.018, ang: Math.random() * 6.28, spd: 0.34 + Math.random() * 0.36, rx: 4.2 + Math.random() * 4.5, ry: 1.5 + Math.random() * 1.6, ph: Math.random() * 6.28, col: cols[i % cols.length] });
        } else if (lk.scene === "roseWindow") {
            const cols = ["#e4364a", "#ff687c", "#b81d34", "#ffd2d8"];
            for (let i = 0; i < cnt(32); i++) lk.pts.push({ x: 0.48 + Math.random() * 0.4, y: 0.08 + Math.random() * 0.78, vx: -(0.01 + Math.random() * 0.018), vy: 0.018 + Math.random() * 0.024, sz: 3.6 + Math.random() * 4, rot: Math.random() * 6.28, vrot: (Math.random() - 0.5) * 2.4, ph: Math.random() * 6.28, col: cols[i % cols.length] });
        } else if (lk.scene === "autumnLeaves") {
            const cols = ["#f4b634", "#ffd654", "#de7f22", "#c8591c", "#ffea8c"];
            for (let i = 0; i < cnt(52); i++) lk.pts.push({ x: 0.24 + Math.random() * 0.56, y: 0.14 + Math.random() * 0.72, vx: (Math.random() - 0.46) * 0.022, vy: 0.028 + Math.random() * 0.034, sz: 4 + Math.random() * 4.4, rot: Math.random() * 6.28, vrot: (Math.random() - 0.5) * 3.0, ph: Math.random() * 6.28, col: cols[i % cols.length] });
        } else if (lk.scene === "eternalCandle") {
            const cols = ["#ff7eb6", "#ffe45e", "#6ec8ff", "#ff9668", "#fff3be"];
            for (let i = 0; i < cnt(32); i++) lk.pts.push({ x: 0.53 + Math.random() * 0.29, y: 0.4 + Math.random() * 0.36, vy: -(0.016 + Math.random() * 0.025), sz: 3 + Math.random() * 3.4, rot: Math.random() * 6.28, vrot: (Math.random() - 0.5) * 2.2, ph: Math.random() * 6.28, col: cols[i % cols.length] });
        }
        function resize() {
            const cw = Math.max(240, Math.floor(canvas.clientWidth || 640)), ch = Math.max(180, Math.floor(canvas.clientHeight || 480));
            lk.w = cw; lk.h = ch;
            sizeCanvas(ctx, cw, ch);
        }
        lk.resize = resize; resize(); fx.lokta = lk;
    }

    function renderLoktaFx(dt) {
        const lk = fx.lokta;
        if (!lk) return;
        const { ctx, w, h, scene, pts } = lk, step = REDUCED ? dt * 0.15 : dt;
        lk.t += step; const t = lk.t, s = Math.max(0.6, Math.min(1.35, Math.min(w, h) / 480));
        ctx.clearRect(0, 0, w, h);
        if (scene === "butterfly") {
            ctx.save(); ctx.globalCompositeOperation = "lighter";
            for (const p of pts) { p.y += p.vy * step; if (p.y < 0.2) { p.y = 0.84; p.x = 0.44 + Math.random() * 0.34; } paintDab(ctx, (p.x + Math.sin(t * 1.1 + p.ph) * 0.014) * w, p.y * h, p.rx * s, p.ry * s, t * 0.4 + p.ph, p.col, 0.25 + 0.32 * (0.5 + 0.5 * Math.sin(t * 2.3 + p.ph))); }
            ctx.restore();
            const bx = (0.58 + Math.sin(t * 0.62) * 0.11) * w, by = (0.55 + Math.sin(t * 1.24) * 0.14) * h, flap = 0.26 + 0.74 * Math.abs(Math.cos(t * 7.6)), bs = 17 * s;
            ctx.save(); ctx.translate(bx, by);
            [-1, 1].forEach((sd) => { ctx.save(); ctx.scale(sd * flap, 1); ctx.fillStyle = "rgba(136,196,236,0.84)"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(bs, -bs, bs * 1.4, -bs * 0.2, bs * 0.8, bs * 0.2); ctx.closePath(); ctx.fill(); ctx.fillStyle = "rgba(186,228,252,0.78)"; ctx.beginPath(); ctx.moveTo(0, bs * 0.1); ctx.bezierCurveTo(bs * 0.9, bs * 0.2, bs * 0.8, bs, bs * 0.15, bs * 0.75); ctx.closePath(); ctx.fill(); ctx.restore(); });
            ctx.restore();
        } else if (scene === "sunset") {
            ctx.save(); ctx.globalCompositeOperation = "lighter";
            const g = ctx.createRadialGradient(w * 0.64, h * 0.26, 6, w * 0.64, h * 0.34, w * 0.24);
            g.addColorStop(0, `rgba(255,198,108,${0.22 + 0.08 * Math.sin(t * 1.2)})`); g.addColorStop(1, "rgba(255,70,50,0)");
            ctx.fillStyle = g; ctx.fillRect(w * 0.45, 0, w * 0.4, h * 0.82);
            for (const p of pts) paintDab(ctx, p.x * w + Math.sin(t * 1.8 + p.ph + p.y * 5) * 6 * s, p.y * h, p.rx * s, p.ry * s, p.rot, p.col, 0.2 + 0.22 * (0.5 + 0.5 * Math.sin(t * 2 + p.ph)));
            ctx.restore();
        } else if (scene === "goldenPeak") {
            ctx.save(); ctx.globalCompositeOperation = "lighter";
            const g = ctx.createRadialGradient(w * 0.625, h * 0.6, 4, w * 0.625, h * 0.6, w * 0.18);
            g.addColorStop(0, `rgba(255,232,128,${0.28 + 0.14 * Math.sin(t * 1.5)})`); g.addColorStop(1, "rgba(255,118,92,0)");
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(w * 0.625, h * 0.6, w * 0.18, 0, Math.PI * 2); ctx.fill();
            for (const p of pts) if (p.kind === "peak") paintDab(ctx, p.x * w, p.y * h, p.rx * s, p.ry * s, 0, p.col, 0.2 + 0.24 * (0.5 + 0.5 * Math.sin(t * 2.4 + p.ph)));
            ctx.restore();
            ctx.strokeStyle = "rgba(38,22,26,0.72)"; ctx.lineWidth = 1.6 * s;
            for (const b of pts) { if (b.kind !== "bird") continue; b.x += b.vx * step; if (b.x > 0.78) b.x = 0.5; if (b.x < 0.49) b.x = 0.77; const bx = b.x * w, by = (b.y + Math.sin(t * 1.8 + b.ph) * 0.012) * h, sp = 8 * s, wy = Math.sin(t * 6.2 + b.ph) * 4 * s; ctx.beginPath(); ctx.moveTo(bx - sp, by - wy); ctx.quadraticCurveTo(bx - sp * 0.4, by - sp * 0.4, bx, by); ctx.quadraticCurveTo(bx + sp * 0.4, by - sp * 0.4, bx + sp, by - wy); ctx.stroke(); }
        } else if (scene === "huaniaoWaves") {
            ctx.save(); ctx.globalCompositeOperation = "screen";
            const bands = [{ x0: 0.51, y0: 0.38, x1: 0.66, y1: 0.23 }, { x0: 0.5, y0: 0.58, x1: 0.76, y1: 0.26 }, { x0: 0.51, y0: 0.78, x1: 0.8, y1: 0.46 }];
            for (const p of pts) { const bc = bands[p.band], surge = Math.sin(t * 1.45 - p.band * 1.1 + p.u * 2.2) * 0.025; paintDab(ctx, (bc.x0 + (bc.x1 - bc.x0) * p.u + p.off + surge * 0.85) * w, (bc.y0 + (bc.y1 - bc.y0) * p.u + p.off + surge * 1.05) * h, p.rx * s, p.ry * s, -0.66, p.col, 0.24 + 0.24 * (0.5 + 0.5 * Math.sin(t * 2.4 + p.ph))); }
            ctx.restore();
        } else if (scene === "sakura") {
            for (const p of pts) { p.x += (p.vx + Math.sin(t * 1.9 + p.ph) * 0.012) * step; p.y += (p.vy + Math.cos(t * 1.6 + p.ph) * 0.008) * step; p.rot += p.vrot * step; if (p.x > 0.9 || p.y > 0.9) { p.x = 0.2 + Math.random() * 0.28; p.y = 0.2 + Math.random() * 0.25; } paintPetal(ctx, p.x * w, p.y * h, p.sz * s, p.rot, p.col, 0.82); }
        } else if (scene === "littlePrince") {
            ctx.save(); ctx.beginPath(); ctx.rect(w * 0.58, h * 0.3, w * 0.25, h * 0.55); ctx.clip(); ctx.globalCompositeOperation = "lighter";
            const cx = w * 0.7, cy = h * 0.5;
            for (const p of pts) { const ang = p.ang + t * p.spd; paintDab(ctx, cx + Math.cos(ang) * p.r * w, cy + Math.sin(ang) * p.r * h * 1.15, p.rx * s, p.ry * s, ang + 1.57, p.col, 0.24 + 0.24 * (0.5 + 0.5 * Math.sin(t * 2 + p.ph))); }
            ctx.restore();
        } else if (scene === "roseWindow") {
            lk.roseProg += ((lk.roseOpen ? 1 : 0) - lk.roseProg) * Math.min(1, dt * 2.8);
            const wx = w * 0.7, wy = h * 0.51;
            if (lk.roseProg > 0.01) { ctx.save(); ctx.globalCompositeOperation = "lighter"; const g = ctx.createRadialGradient(wx, wy, 4, wx, wy, w * (0.18 + lk.roseProg * 0.24)); g.addColorStop(0, `rgba(255,240,168,${0.56 * lk.roseProg})`); g.addColorStop(0.4, `rgba(255,152,82,${0.32 * lk.roseProg})`); g.addColorStop(1, "rgba(255,80,70,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(wx, wy, w * (0.18 + lk.roseProg * 0.24), 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
            for (const p of pts) { p.x += (p.vx * (1 + lk.roseProg * 0.8) + Math.sin(t * 1.6 + p.ph) * 0.012) * step; p.y += p.vy * (1 + lk.roseProg * 0.8) * step; p.rot += p.vrot * step; if (p.y > 0.92 || p.x < 0.36) { p.x = 0.52 + Math.random() * 0.34; p.y = 0.08 + Math.random() * 0.25; } paintPetal(ctx, p.x * w, p.y * h, p.sz * s, p.rot, p.col, 0.74 + lk.roseProg * 0.16); }
        } else if (scene === "autumnLeaves") {
            for (const p of pts) { p.x += (p.vx + Math.sin(t * 2 + p.ph) * 0.02) * step; p.y += p.vy * step; p.rot += p.vrot * step; if (p.y > 0.9 || p.x < 0.2 || p.x > 0.84) { p.x = 0.26 + Math.random() * 0.5; p.y = 0.15 + Math.random() * 0.25; } paintPetal(ctx, p.x * w, p.y * h, p.sz * s, p.rot, p.col, 0.86); }
        } else if (scene === "eternalCandle") {
            if (lk.candleGust > 0) lk.candleGust = Math.max(0, lk.candleGust - dt * 1.15);
            if (lk.candleBoost > 0) lk.candleBoost = Math.max(0, lk.candleBoost - dt * 0.6);
            for (const p of pts) { p.y += p.vy * step; p.rot += p.vrot * step; if (p.y < 0.38) { p.y = 0.77; p.x = 0.53 + Math.random() * 0.28; } paintPetal(ctx, (p.x + Math.sin(t * 1.8 + p.ph) * 0.012) * w, p.y * h, p.sz * s, p.rot, p.col, 0.72); }
            const fx0 = w * 0.66, fy0 = h * 0.495, gust = lk.candleGust, fScale = gust > 0.6 ? 0.35 : (gust > 0 ? 1.38 : 1 + 0.08 * Math.sin(t * 7.5)), boost = 1 + lk.candleBoost * 0.42;
            ctx.save(); ctx.globalCompositeOperation = "lighter";
            const aura = ctx.createRadialGradient(fx0, fy0, 2, fx0, fy0, w * 0.13 * fScale * boost);
            aura.addColorStop(0, `rgba(255,244,178,${Math.min(0.88, 0.58 * boost)})`); aura.addColorStop(0.45, `rgba(255,166,92,${Math.min(0.54, 0.32 * boost)})`); aura.addColorStop(1, "rgba(255,100,140,0)");
            ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(fx0, fy0, w * 0.13 * fScale * boost, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#fff9da"; ctx.beginPath(); ctx.ellipse(fx0 + (gust > 0.6 ? 8 * s : 0), fy0 - 6 * s, 5.5 * s * fScale, 12 * s * fScale, gust > 0.6 ? 0.65 : Math.sin(t * 5) * 0.08, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }
    }

    // ==================== 书中书 & 三大藏珍弹层 ====================
    const pavModal = document.getElementById("imPavilionModal");
    const pavBadge = document.getElementById("imPavilionBadge");
    const pavTitle = document.getElementById("imPavilionTitle");
    const pavBody = document.getElementById("imPavilionBody");

    function closePavilion() {
        beforePavilion?.focus({preventScroll:true});
        pavModal?.classList.remove("is-open");
        pavModal?.setAttribute("aria-hidden", "true");
        fx.lokta = fx.qixi = null;
    }
    document.getElementById("imPavilionClose")?.addEventListener("click", closePavilion);
    pavModal?.addEventListener("click", (e) => { if (e.target === pavModal) closePavilion(); });

    function openPavilion(key, detail = 0) {
        if (!pavModal || !pavBody) return;
        fx.lokta = fx.qixi = null;
        stopAutoFlip();
        const sf = YB.specialFeatures || {};
        const isLetter = key === "diary" || key === "letter";
        pavModal.dataset.folio = key;
        pavModal.classList.toggle("reading-diary", isLetter);
        document.getElementById("imPavilionClose").textContent = isLetter ? "收好" : "合上这一页";
        pavBody.scrollTop = 0;
        if (key === "letter") {
            pavBadge.textContent = detail.kicker;
            pavTitle.textContent = detail.heading;
            pavBody.innerHTML = detail.text.split(/\n+/).map(p=>`<p>${esc(p)}</p>`).join("");
            if (detail.after) pavBody.innerHTML += `<h4>${esc(detail.after.title)}</h4><p>${esc(cleanText(detail.after.text || detail.after.desc))}</p>`;
        } else if (key === "diary") {
            const st = TRIUMPH_STAGES[state.triumphIdx];
            const src = YB.triumphPhotos?.[st.id];
            pavBadge.textContent = "循此苦旅，终抵群星";
            pavTitle.textContent = st.tag.slice(st.tag.indexOf("·") + 1);
            pavBody.innerHTML = st.paragraphs.map(p => `<p>${esc(p)}</p>`).join("");
            if (st.id === "dawn") pavBody.insertAdjacentHTML("afterbegin",`<div class="station-art" role="img" aria-label="十一月的清晨，站台上挥手道别的我们"></div>`);
            if (src) {
                const photo = new Image();
                photo.alt = st.heading;
                pavBody.appendChild(photo);
                smartImg(photo, src);
            }
        } else if (key === "birthday") {
            const b = sf.birthday || {}, pages = Array.isArray(b.journalPages) ? b.journalPages : [];
            let pIdx = Math.max(0, Math.min(Math.max(0, pages.length - 1), detail));
            if (pavBadge) pavBadge.textContent = "2026.09.01　·　你亲手做的生日礼物";
            if (pavTitle) pavTitle.textContent = b.journalTitle || "尼泊尔押花手工手账本";
            const renderP = () => {
                const pg = pages[pIdx] || { title: "尼泊尔手工手账", photo: "images/journal/1.webp", scene: "butterfly" };
                const isRose = pg.interactive === "roseWindow", isCandle = pg.interactive === "eternalCandle";
                const focused = pavBody.contains(document.activeElement) ? document.activeElement : null;
                pavBody.innerHTML = `
                    <div class="lokta-entry">
                        <button type="button" class="im-lokta-stage" id="imLkZoom" aria-label="放大原图">
                            <img id="imLoktaImg" alt="${esc(pg.title)}">
                            <canvas class="im-lokta-canvas" id="imLoktaCanvas" aria-hidden="true"></canvas>
                        </button>
                        <section class="lokta-note" aria-live="polite">
                            <small>${esc(inkText(pg.badge || ""))}</small>
                            <h4>${esc(pg.title)}</h4>
                            ${pg.quote && pg.quote !== pg.title ? `<blockquote>「${esc(pg.quote)}」</blockquote>` : ""}
                            <p>${esc(pg.caption || "")}</p>
                            ${isRose ? `<button type="button" class="im-btn" id="imLkRose">推开玫瑰窗看日出</button>` : ""}
                            ${isCandle ? `<button type="button" class="im-btn" id="imLkCandle">吹一口气许愿</button>` : ""}
                            <div class="im-lokta-bar">
                                <button type="button" id="imLkPrev">上一页</button>
                                <span>${String(pIdx+1).padStart(2,"0")} / ${String(pages.length).padStart(2,"0")}</span>
                                <button type="button" id="imLkNext">下一页</button>
                            </div>
                            <button type="button" class="lokta-enlarge">放大原图</button>
                        </section>
                    </div>
                    <div class="im-lokta-thumbs">${pages.map((it, i) => `<button type="button" class="im-lokta-thumb" aria-pressed="${i === pIdx}" data-np="${i}"><img data-npsrc="${esc(it.thumb || it.photo)}" alt="${esc(it.title)}"></button>`).join("")}</div>
                `;
                if (focused) {
                    const target = focused.id ? document.getElementById(focused.id) : pavBody.querySelector('[aria-pressed="true"]');
                    target?.focus({preventScroll:true});
                }
                pavBody.querySelector(".lokta-enlarge").onclick = () => document.getElementById("imLkZoom").click();
                const pagePhoto = document.getElementById("imLoktaImg");
                pagePhoto.onload = () => {
                    if (pagePhoto.isConnected) fx.lokta?.resize();
                };
                smartImg(pagePhoto, pg.photo);
                pavBody.scrollTop = 0;
                pavBody.querySelectorAll("img[data-npsrc]").forEach((el) => smartImg(el, el.dataset.npsrc, { thumb: true, lazy: true }));
                mountLoktaArt(document.getElementById("imLoktaCanvas"), pg.scene || "butterfly");
                document.getElementById("imLkPrev")?.addEventListener("click", () => { pIdx = (pIdx - 1 + pages.length) % pages.length; renderP(); });
                document.getElementById("imLkNext")?.addEventListener("click", () => { pIdx = (pIdx + 1) % pages.length; renderP(); });
                document.getElementById("imLkZoom")?.addEventListener("click", () => openLightbox(pages.map((x) => ({ src: x.photo, date: x.date, title: x.title })), pIdx));
                document.getElementById("imLkRose")?.addEventListener("click", (e) => { if (!fx.lokta) return; fx.lokta.roseOpen = !fx.lokta.roseOpen; e.currentTarget.textContent = fx.lokta.roseOpen ? "晨光已倾泻而出（点此合窗）" : "推开玫瑰窗看日出"; showToast(fx.lokta.roseOpen ? "玫瑰双扉已推开，晨光洒满这一页" : "轻掩玫瑰木窗"); });
                document.getElementById("imLkCandle")?.addEventListener("click", () => { if (!fx.lokta) return; fx.lokta.candleGust = 1; fx.lokta.candleBoost = 1; showToast("吹不灭的生日蜡烛重燃得更亮了！"); });
                pavBody.querySelectorAll("[data-np]").forEach((b) => b.addEventListener("click", () => { pIdx = Number(b.dataset.np); renderP(); }));
            };
            renderP();
        } else if (key === "qixi") {
            mountQixi(sf.qixi, FOOTPRINTS_SECOND.find(s => s.featureKey === "qixi"));
        } else if (key === "blessing") {
            const stop = FOOTPRINTS_SECOND.find(s => s.featureKey === "blessing");
            mountFamily(sf.blessing, stop?.photos || []);
        }
        beforePavilion = document.activeElement;
        pavModal.classList.add("is-open");
        pavModal.setAttribute("aria-hidden", "false");
        document.getElementById("imPavilionClose").focus({preventScroll:true});
    }

    function mountQixi(q = {}, stop) {
        const photos = q.photos?.length ? q.photos : stop?.photos || [];
        const prints = photos.map((src, i) => ({
            src, date: "2026.08.19", title: q.captions?.[i] || `临港七夕 · ${i + 1}`
        }));
        const cards = q.cards || [{ tag: "08.19 · 临港", title: "人生第一个七夕", text: stop?.note }];
        pavBadge.textContent = "2026.08.19　·　临港东海";
        pavTitle.textContent = q.title || "临港 · 我们的第一个七夕";
        pavBody.innerHTML = `
            <p class="pav-lead">${esc(q.subtitle || "")}</p>
            <div class="im-pav-grid">${cards.map(c => `
                <div class="im-pav-card">
                    <small>${esc(c.tag || "QIXI")}</small>
                    <h4>${esc(c.title || "")}</h4><p>${esc(c.text || "")}</p>
                </div>`).join("")}
            </div>
            <div class="qixi-stage">
                <div class="qixi-prints">${prints.map((p, i) => `
                    <button type="button" class="im-scrap-tile" data-qp="${i}">
                        <img alt="${esc(p.title)}"><span aria-hidden="true">${esc(p.title)}</span>
                    </button>`).join("")}</div>
                <button type="button" class="qixi-lake" aria-label="收起河灯，回到照片" disabled>
                    <canvas aria-hidden="true"></canvas><span>回到照片</span>
                </button>
            </div>
            <div class="qixi-actions">
                <button type="button" class="im-btn" id="imQixiBtn">
                    <svg viewBox="0 0 36 30" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round">
                        <path fill="#f5c880" d="M18 2Q11 12 18 13Q25 12 18 2Z"/>
                        <path fill="#f4b098" d="M18 24Q6 24 2 13Q15 13 18 24Q21 13 34 13Q30 24 18 24Z"/>
                        <path d="M10 14L8 8Q15 11 18 19Q21 11 28 8L26 14M4 26Q17 28 32 26"/>
                    </svg>
                    放飞临港七夕河灯
                </button>
                <output aria-live="polite">已放飞 ${state.qixiLanterns} 盏</output>
            </div>`;
        pavBody.querySelectorAll("[data-qp]").forEach((tile, i) => {
            smartImg(tile.querySelector("img"), prints[i].src, { small: true });
            tile.addEventListener("click", () => openLightbox(prints, i));
        });
        const stage = pavBody.querySelector(".qixi-stage");
        const launch = pavBody.querySelector("#imQixiBtn");
        const count = pavBody.querySelector("output");
        const lake = stage.querySelector(".qixi-lake");
        const gallery = stage.querySelector(".qixi-prints");
        function showPhotos() {
            if (document.activeElement === lake) launch.focus({ preventScroll: true });
            stage.classList.remove("is-lit");
            gallery.inert = false;
            lake.disabled = true;
            fx.qixi = null;
        }
        lake.addEventListener("click", showPhotos);
        launch.addEventListener("click", () => {
            if (!fx.qixi) {
                fx.qixi = window.createQixiLake(lake.querySelector("canvas"), sizeCanvas, REDUCED, showPhotos);
                stage.classList.add("is-lit");
                gallery.inert = true;
                lake.disabled = false;
                stage.scrollIntoView({ block: "nearest" });
            }
            fx.qixi.release();
            count.textContent = `已放飞 ${++state.qixiLanterns} 盏`;
        });
    }

    function mountFamily(bl = {}, stopPhotos) {
        const photos = bl.photos?.length ? bl.photos : stopPhotos;
        const cards = bl.homeCards || [];
        const tea = cards.find(card => card.scene === "tea") || {};
        const scenes = cards.filter(card => card !== tea);
        pavBadge.textContent = "上海　·　两家人的祝福";
        pavTitle.textContent = bl.title || "两家人的祝福";
        function familyPrint(card) {
            const picture = `<span class="family-print ${esc(card.scene)}" role="img" aria-label="${esc(card.tag)}"></span>`;
            if (!card.message) return picture;
            return `<button type="button" class="family-turn" aria-expanded="false">
                ${picture}
                <span class="family-reply" aria-hidden="true">${esc(card.message)}</span>
                <span class="family-action">${card.scene==="gift"?"拆开礼物":"翻看她的回复"}</span>
            </button>`;
        }
        pavBody.innerHTML = `
            <p class="pav-lead">${esc(bl.subtitle)}</p>
            <div class="family-scenes">
                ${scenes.map((c,i)=>`<section>
                    ${familyPrint(c)}
                    <h4><i>${pad(i+1)}</i>${esc(c.title)}</h4>
                    <p>${esc(c.text)}</p>
                </section>`).join("")}
            </div>
            <section class="tea-letter">
                <div class="keepsake tea" aria-hidden="true"></div>
                <small>${esc(tea.tag)}</small>
                <h4>${esc(tea.title)}</h4>
                <blockquote>${esc(bl.fatherQuote).replace("，但是","，<br>但是")}</blockquote>
                <p>${esc(tea.text)}</p>
            </section>
            ${photos.length?`<div class="family-photos">${photos.map((photo,i)=>`
                <button type="button" data-bp="${i}" aria-label="放大照片 ${i+1}"><img alt="两家人的祝福"></button>`).join("")}
            </div>`:""}
            <div class="vow-line">
                <button id="imBlessBtn" type="button" aria-pressed="${state.blessingVowed}">
                    <span class="wax-seal" aria-hidden="true">诺</span>
                    <span class="vow-word">${state.blessingVowed?"我答应您，往后好好照顾她。":"亲手写下「我答应您」"}</span>
                </button>
                <p class="family-ending" aria-live="polite" ${state.blessingVowed?"":"hidden"}>${esc(bl.afterSeal)}</p>
            </div>`;
        pavBody.querySelectorAll(".family-turn").forEach(btn => {
            const caption = btn.querySelector(".family-action");
            const original = caption.textContent;
            btn.onclick = () => {
                const reading = btn.getAttribute("aria-expanded")==="false";
                btn.setAttribute("aria-expanded",reading);
                btn.querySelector(".family-reply").setAttribute("aria-hidden",!reading);
                caption.textContent = reading ? "收好纸条" : original;
            };
        });
        pavBody.querySelectorAll("[data-bp]").forEach((btn,i) => {
            smartImg(btn.querySelector("img"), photos[i], {small:true});
            btn.onclick = () => openLightbox(photos.map(src => ({src,title:"两家人的祝福"})),i);
        });
        const seal = pavBody.querySelector("#imBlessBtn");
        seal.onclick = () => {
            if (state.blessingVowed) return;
            state.blessingVowed = true;
            seal.setAttribute("aria-pressed","true");
            seal.querySelector(".vow-word").textContent = "我答应您，往后好好照顾她。";
            const ending = pavBody.querySelector(".family-ending");
            ending.hidden = false;
            ending.scrollIntoView({block:"nearest",behavior:REDUCED?"instant":"smooth"});
        };
    }

    // ==================== 渲染 14 重翻开跨页内容（01 ~ 14） ====================
    // 三页小画用同一条路，便签保留当天的称呼和标点。
    const homeNotes = [
        ["春", "03.24", "老板路上注意安全！", "到家啦！"],
        ["夏", "08.13", "宝宝路上注意安全～", "我到家啦宝宝！"],
        ["冬", "12.11", "源源路上注意安全！", "蕊蕊我到家啦！"]
    ];

    function dedication() {
        const photo = CFG.album?.coverPhoto || imagesOf(YEAR_STORIES[0])[0];
        spreadBody.innerHTML = `
            <canvas class="im-spread-paint-canvas" id="imSpreadPaint" aria-hidden="true"></canvas>
            <button type="button" class="first-photo" id="imPrefPol" aria-label="看我们的合照">
                <span><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#heart"/></svg> 我们的合照</span>
            </button>
            <section class="dedication">
                <h2>亲爱的蕊蕊，</h2>
                <p>初春去顾村，你还叫我老板。<br>后来叫我宝宝，到了冬天，叫我源源。</p>
                <p>有句话，你从春天一直说到了冬天。</p>
                <div class="road-tabs" role="group" aria-label="翻看三个季节的便签">
                    ${homeNotes.map(([season,date],i)=>`<button type="button" data-season="${i}" aria-controls="roadNote">${season} <i>${date}</i></button>`).join("")}
                </div>
                <button class="road-note" type="button" id="roadNote" aria-live="polite"></button>
                <p class="home-thought">被你惦记着回家的感觉，真好。<br>你把我们画成了书。换我画给你看。</p>
                <div class="signed">${esc(CFG.album?.signature || "周蕊蕊头号粉丝")} <svg aria-hidden="true"><use href="#heart"/></svg></div>
            </section>`;
        const photoBtn = spreadBody.querySelector("#imPrefPol");
        if (photo) photoBtn.onclick = () => openLightbox([{src:photo,date:YEAR,title:CFG.album?.photoCaption || "我们的合照"}]);
        else photoBtn.disabled = true;
        const note=spreadBody.querySelector("#roadNote");
        const tabs=[...spreadBody.querySelectorAll("[data-season]")];
        function flip(i) {
            const [season,,her,him] = homeNotes[i];
            state.seasonNote=i;
            tabs.forEach((b,k)=>b.setAttribute("aria-pressed", i===k));
            note.setAttribute("aria-label",`${season}天。她说，${her} 你说，${him} 翻看下一张`);
            note.innerHTML=`<span class="road-leaf">
                <span class="road-art tile-${i}"></span>
                <span class="road-words"><span>${her}</span><span>${him}</span></span>
                </span>`;
        }
        tabs.forEach((b,i)=>b.onclick=()=>flip(i));
        note.onclick=()=>flip((state.seasonNote+1)%homeNotes.length);
        flip(state.seasonNote);
        mountSpreadPaint(spreadBody.querySelector("canvas"),"sakuraButterfly");
    }

    // 同一分钟的短消息合在一起，保留两个人说话的顺序。
    const conversations = [
        { name:"知音", title:"三月的暗号", date:"03.05　·　03.14",
          lines:[["她","梗就是要对能理解的人说"],["我","太对了！"],["她","我们真是低山臭水遇知音了"]],
          note:"表白第二天，你又说了一遍。<br>「就是这么低山臭水遇知音」" },
        { name:"香蕉", title:"一万八千年前", date:"03.25　18:47",
          lines:[["她","那说明一万八千年前我们真的一起摘香蕉！"],["我","哈哈我真的喜欢这句话"],["我","跨越了那么久的时间长河"],["我","与你相逢"]],
          hint:"轻碰树上的香蕉", surprise:"原来一万八千年前，<br>我们就已经认识了。" },
        { name:"长椅", title:"原来你也走不动了", date:"04.06　·　重游上海理工大学",
          lines:[["我","今天当你提出找个地方坐的时候我也是狂喜<br>因为我真走不动了哈哈哈哈","21:33"],
                 ["她","我们已经共脑了<br>我也是累的不行","21:34"],
                 ["她","难怪我们在一起呢<br>干什么都是一起嘿嘿"]],
          hint:"点点长椅，一起坐会儿", note:"那天我们连走不动的时间，都刚刚好。" },
        { name:"同频", title:"连抖音都知道我们在一起", date:"06.21　23:10",
          lines:[["我","我看抖音都要刷到一模一样的东西了"],["我","然后b站也会刷到一摸一样的"],["她","我们合体！"]],
          hint:"轻点手机，一起往上刷", note:"明明是两部手机，怎么养出了同一个算法。" }
    ];

    // 一次翻阅共用一叠签。换页时取消倒数，保留题目和剩余签数。
    const prompts = [...new Set((YB.mindSync?.livePrompts || [])
        .map(q => inkText(q).replace(/^3-2-1\s*同时说出[：:]/,"").trim()).filter(Boolean))];
    const lots = [];
    let currentLot = "", lotTimer;
    function mountLots(draw) {
        if (!prompts.length) { draw.hidden = true; return; }
        const number = draw.querySelector("small"), prompt = draw.querySelector("strong");
        const counter = draw.querySelector("i"), label = draw.querySelector(".lot-action");
        function display() {
            number.textContent = currentLot ? `共脑签　${pad(prompts.length - lots.length)} / ${prompts.length}` : "共脑签";
            prompt.textContent = currentLot || "准备好了吗？倒数三秒，一起说出答案。";
            label.textContent = currentLot ? "再抽一张" : "抽一张";
        }
        display();
        draw.onclick = () => {
            if (!lots.length) {
                lots.push(...prompts);
                for (let i=lots.length-1;i>0;i--) {
                    const j = Math.floor(Math.random()*(i+1));
                    [lots[i],lots[j]] = [lots[j],lots[i]];
                }
                if (lots.length>1 && lots[lots.length-1]===currentLot) {
                    lots.unshift(lots.pop());
                }
            }
            currentLot = lots.pop();
            display();
            draw.scrollIntoView({block:"nearest",behavior:REDUCED?"instant":"smooth"});
            clearTimeout(lotTimer);
            if (!REDUCED) prompt.animate([{transform:"translateY(6px)",opacity:.1},{transform:"none",opacity:1}],{duration:360});
            let n = 3;
            const tick = () => {
                counter.textContent = n ? String(n) : "说！";
                if (n-- > 0) lotTimer = setTimeout(tick,1000);
            };
            tick();
        };
    }

    function paintConversations() {
        spreadBody.innerHTML=`
            <section class="kindred-art">
                <h2>低山臭水遇知音</h2>
                <nav aria-label="共脑瞬间">${conversations.map((c,i)=>`<button data-memory="${i}" aria-controls="ourLines">${c.name}</button>`).join("")}</nav>
                <button type="button" class="memory-paint"></button>
                <span class="memory-hint" aria-live="polite"></span>
            </section>
            <section class="kindred-lines">
                <article id="ourLines" aria-live="polite"></article>
                <button class="draw-question" id="imDrawBtn" type="button">
                    <small></small><span class="lot-action"></span>
                    <strong aria-live="polite"></strong><i aria-live="polite">签</i>
                </button>
            </section>`;
        const art=spreadBody.querySelector(".memory-paint");
        const lines=spreadBody.querySelector("#ourLines");
        const hint=spreadBody.querySelector(".memory-hint");
        const tabs=[...spreadBody.querySelectorAll("[data-memory]")];
        mountLots(spreadBody.querySelector("#imDrawBtn"));
        function select(i) {
            const c=conversations[i];
            state.syncIdx=i;
            tabs.forEach((b,k)=>b.setAttribute("aria-pressed",i===k));
            const speech = c.lines.map(([who,words,clock],n)=>`
                <p class="spoken ${who==="她"?"hers":"his"}" style="--wait:${n*.65}s">
                    <small>${who}${clock?"　"+clock:""}</small><span>${words}</span></p>`).join("");
            lines.innerHTML=`<time>${c.date}</time><h3>${c.title}</h3>
                <div class="conversation">${speech}</div>
                <p class="memory-after" style="--wait:${c.lines.length*.65}s">${i>=2?"":c.note||""}</p>`;
            const bench = '<span class="bench-pair"></span><span class="bench-shade"></span>' +
                Array.from({length:7},(_,n)=>`<i class="april-petal" style="--n:${n}"></i>`).join("");
            const phones = `<span class="phone left"><i></i><b></b></span><span class="phone right"><i></i><b></b></span>
                <svg class="same-heart" viewBox="0 0 24 24"><use href="#heart"/></svg>`;
            art.innerHTML=`<span class="memory-tile tile-${i}" aria-hidden="true">${i===2?bench:i===3?phones:""}</span>`;
            const tile = art.firstElementChild;
            let step=0;
            function revealNote() {
                const note = lines.querySelector(".memory-after");
                note.innerHTML = `<span>${c.note}</span>`;
                note.style.animation = "none";
            }
            const say=message=>{hint.textContent=message;art.setAttribute("aria-label",message);};
            say(c.hint||"轻触小画，翻到下一篇");
            art.onclick=()=>{
                if(i===0) { select(1); return; }
                if(i===1) {
                    if(step) { select(i); return; }
                    art.insertAdjacentHTML("beforeend",`<span class="falling-note">${c.surprise}</span>`);
                    say("再碰一下，收好纸条");
                } else if(i===2) {
                    if(step) { select(i); return; }
                    tile.classList.add("seated");
                    say("再坐一会儿吧");
                    revealNote();
                } else if(step===0) {
                    tile.classList.add("in-sync");
                    revealNote();
                    say("又是同一条！再点一下，揭晓暗号");
                } else if(step===1) {
                    art.insertAdjacentHTML("beforeend",'<span class="falling-note">周蕊铠甲！<br>合体！</span>');
                    say("轻点画面，再刷一次");
                } else { select(i); return; }
                step++;
            };
        }
        tabs.forEach((b,k)=>b.onclick=()=>select(k));
        select(state.syncIdx);
    }
    // 折纸花。用转轴到指尖的夹角更新扇叶，松开时按末速度减速。
    function foldFlower(button) {
        const rotor=button.querySelector(".pin-rotor");
        let angle=0, spin=null, drag=null, moved=false;
        function hold() {
            if(!spin) return;
            const m=new DOMMatrix(getComputedStyle(rotor).transform);
            angle=Math.atan2(m.b,m.a)*180/Math.PI;
            spin.cancel();
            spin=null;
            rotor.style.transform=`rotate(${angle}deg)`;
        }
        function turn(distance,ms,delay=0) {
            hold();
            if(REDUCED) {
                angle+=36;
                rotor.style.transform=`rotate(${angle}deg)`;
                return;
            }
            spin=rotor.animate([{transform:`rotate(${angle}deg)`},{transform:`rotate(${angle+distance}deg)`}],
                {duration:ms,delay,easing:"cubic-bezier(.16,.65,.25,1)",fill:"forwards"});
        }
        button.onpointerdown=e=>{
            if(!e.isPrimary || e.button!==0) return;
            hold();
            const r=button.getBoundingClientRect();
            const bearing=p=>Math.atan2(p.clientY-r.top-r.height/2,p.clientX-r.left-r.width/2);
            drag={id:e.pointerId,bearing,last:bearing(e),at:e.timeStamp,velocity:0,total:0};
            moved=false;
            button.setPointerCapture(e.pointerId);
        };
        button.onpointermove=e=>{
            if(e.pointerId!==drag?.id) return;
            const a=drag.bearing(e);
            const delta=((a-drag.last)*180/Math.PI+540)%360-180;
            drag.velocity=drag.velocity*.36+.64*delta/Math.max(e.timeStamp-drag.at,8);
            drag.total+=Math.abs(delta);
            if(drag.total>5) moved=true;
            drag.at=e.timeStamp;
            drag.last=a;
            angle+=delta;
            rotor.style.transform=`rotate(${angle}deg)`;
        };
        button.onpointerup=e=>{
            if(e.pointerId!==drag?.id) return;
            if(moved && !REDUCED && e.timeStamp-drag.at<110) {
                const v=Math.min(3,Math.max(-3,drag.velocity));
                turn(v*350,900+Math.abs(v)*520);
            }
            drag=null;
        };
        button.onlostpointercapture=()=>{drag=null;};
        button.onclick=e=>{
            if(!moved || !e.detail) turn(620,2600);
            moved=false;
        };
        turn(440,2800,800);
    }

    function paperFlower() {
        return `<div class="wind-letter">
            <button type="button" class="pinwheel" aria-label="轻拨纸花，让它旋转">
                <span class="pin-rotor">${Array.from({length:8},(_,i)=>`<i style="--a:${45*i}deg"></i>`).join("")}</span>
                <span class="brass-pin"></span>
            </button>
            <div class="wind-copy"><small>05.17　·　轻拨花瓣</small>
                <p>那晚你说，打开时，中间本来可以像风车一样转的。</p>
                <p>你说胶水挤多了。我却一直在想，要是能让你也看见它转起来，该多好。</p>
                <strong>蕊蕊，你看，它转起来了。</strong>
            </div>
        </div>`;
    }

    // 八月的惊喜，十二月的回信。只在本次阅读第一次翻到礼物时播放。
    function giftPrelude(panel) {
        const content=panel.querySelector(".christmas-window");
        panel.insertAdjacentHTML("beforeend",`<button class="gift-prelude" type="button">
            <span class="prelude-letter">
                <small>08.18　·　22:37</small>
                <span>八月，你一边偷偷给我准备礼物，<br>一边又忍不住对我说</span>
                <strong>「好想给你看好想给你看」</strong>
                <span>那时我还笑你藏不住秘密。<br>直到今天，才知道你当时的心情。</span>
                <strong>蕊蕊，我也好想给你看。</strong>
            </span>
            <span class="turn-ribbon">轻触，翻开圣诞夜</span>
        </button>`);
        const intro=panel.querySelector(".gift-prelude");
        content.inert=true;
        panel.classList.add("remembering");
        function reveal() {
            if(!intro.isConnected) return;
            state.seenPrelude=true;
            panel.classList.remove("remembering");
            content.inert=false;
            const focused=document.activeElement===intro;
            intro.remove();
            if(focused) content.querySelector(".parcel-button").focus({preventScroll:true});
        }
        intro.onclick=reveal;
        intro.onanimationend=e=>{if(e.target===intro) reveal();};
    }

    function homecoming() {
        const [,,her,him]=homeNotes.at(-1);
        spreadBody.innerHTML=`
            <section class="snow-road">
                <div class="winter-scene"><canvas class="im-spread-paint-canvas" id="imSpreadPaint" aria-hidden="true"></canvas></div>
                <div class="home-letter">
                    <small>十二月　·　回家的路上</small>
                    <p>我们看过樱花，看过大海，<br>看过城堡上空盛大的烟花。</p>
                    <p>可要说哪一刻，<br>是我想往后每天都拥有的……</p>
                    <p class="last-words">${her}</p>
                    <p class="last-words">${him}</p>
                    <h2>2027 年，也请继续<br>惦记我回家吧。</h2>
                </div>
                <nav class="back-links">
                    <button type="button" id="imBackCloseBtn">合上手账</button>
                    <button type="button" id="imBackNepBtn">再翻你的手账</button>
                    <button type="button" id="imBackYearBtn">年度之最</button>
                    <a href="yearbook.html">星空放映厅</a>
                </nav>
            </section>`;
        mountSpreadPaint(spreadBody.querySelector("canvas"),"xmasSnow");
        spreadBody.querySelector("#imBackCloseBtn").onclick=closeToCover;
        spreadBody.querySelector("#imBackNepBtn").onclick=()=>openPavilion("birthday",0);
        spreadBody.querySelector("#imBackYearBtn").onclick=()=>openPavilion("letter",{
            kicker:"二〇二六年　·　年度之最", heading:"两本手账，同一段余生",
            text:[...(YB.highlights||[]).map(it=>[it.award||it.label,it.value||it.title,it.note].filter(Boolean).join("　")),
                "2027 的空白页，我们一起继续画。"].join("\n")
        });
    }

    function renderSpread(idx) {
        clearSpreadFx();
        const meta = SPREADS[idx];
        spreadBody.classList.toggle("is-gatefold", !!meta.gatefold);

        if (idx === 1) return dedication();

        // ---- 02 · 第一章：你走过的这一年 ----
        if (idx === 2) {
            const hy = YB.herYear || {}, stars = Array.isArray(hy.stars) ? hy.stars : [];
            if (state.herIdx >= stars.length) state.herIdx = 0;
            // 时间页签只换右页，左页共用的信和画布始终保留。
            spreadBody.innerHTML = `
                <canvas class="im-spread-paint-canvas" id="imSpreadPaint" aria-hidden="true"></canvas>
                <section class="im-page im-page-l">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                        <h2 class="im-h2">${esc(hy.title || "你走过的这一年")}</h2>
                        <button type="button" class="im-btn" id="imHerTour">慢慢看</button>
                    </div>
                    <p class="im-text">${esc(hy.subtitle || "")}</p>
                    <div class="im-grid-2">
                        ${stars.map((s, i) => `<button type="button" class="im-node-btn" data-hi="${i}">
                            <span style="min-width:0"><small>${esc(s.month || "")}</small><strong>${esc(s.tag || "")}</strong></span>
                        </button>`).join("")}
                    </div>
                    <button class="spring-letter" type="button" aria-pressed="${state.springReply}">
                        <span class="spring-side" aria-hidden="${state.springReply}">
                            <small>三月二十四日　·　你眼中的世界</small>
                            <span>${esc(hy.crownQuote)}</span>
                            <em>翻到背面，读我的回信</em>
                        </span>
                        <span class="spring-side" aria-hidden="${!state.springReply}">
                            <small>03.24　09:04　·　我的回复</small>
                            <span>${esc(hy.springReply)}</span>
                            <span class="spring-now">岁末　${esc(hy.springNote)}</span>
                            <em>翻回三月的早晨</em>
                        </span>
                        <svg aria-hidden="true" viewBox="0 0 67 104"><use href="#pressed-flower"/></svg>
                    </button>
                    <div class="im-page-folio">03</div>
                </section>
                <section class="im-page im-page-r"></section>
            `;
            mountSpreadPaint(spreadBody.querySelector("#imSpreadPaint"), "meadow");
            const letter = spreadBody.querySelector(".spring-letter");
            letter.onclick = () => {
                state.springReply = !state.springReply;
                letter.setAttribute("aria-pressed",state.springReply);
                letter.querySelectorAll(".spring-side").forEach((side,i) =>
                    side.setAttribute("aria-hidden", Boolean(i)!==state.springReply));
            };

            const tabs = spreadBody.querySelectorAll("[data-hi]");
            const tour = spreadBody.querySelector("#imHerTour");
            const detail = spreadBody.querySelector(".im-page-r");
            const paintHer = () => {
                const cur = stars[state.herIdx] || {};
                tabs.forEach((tab, i) => {
                    tab.classList.toggle("is-active", i === state.herIdx);
                    tab.setAttribute("aria-pressed", i === state.herIdx);
                });
                detail.innerHTML = `
                    <div class="im-polaroid" id="imHerPol" style="transform:rotate(0.7deg)">
                        <span class="im-tape" style="background:rgba(235,168,190,0.58)" aria-hidden="true"></span>
                        ${cur.img
                            ? `<div class="im-polaroid-img"><img id="imHerImg" alt="${esc(cur.tag)}"></div>`
                            : `<div style="aspect-ratio:16/10;background:linear-gradient(135deg,#fceef3,#faf2e1);border-radius:3px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:12px;text-align:center"><svg class="fleuret" viewBox="0 0 67 104"><use href="#pressed-flower"/></svg><strong style="font-family:var(--pen)">${esc(cur.tag || "")}</strong><small style="color:var(--ink-dim)">这一刻我亲眼看见了你的发光</small></div>`}
                        <div class="im-polaroid-cap"><span>${esc(cur.tag || "")}</span><span>${esc(cur.month || "")}</span></div>
                    </div>
                    <h3 class="im-h3">${esc(cur.title || "")}</h3>
                    <p class="im-text">${esc(cur.story || "")}</p>
                    <div class="im-sticky"><strong>我站在一旁看见的你</strong>${esc((cur.myEye || "").replace(/^我站在一旁看见的你[：:]\s*/, ""))}</div>
                    <div class="im-page-folio">04</div>
                `;
                detail.scrollTop = 0;
                if (cur.img) {
                    smartImg(detail.querySelector("#imHerImg"), cur.img, { small: true });
                    detail.querySelector("#imHerPol")?.addEventListener("click", () => {
                        const list = stars.filter((x) => x.img).map((x) => ({ src: x.img, date: x.month, title: x.tag + " · " + x.title }));
                        openLightbox(list, Math.max(0, list.findIndex((x) => x.src === cur.img)));
                    });
                }
            };
            const stopTour = () => {
                clearInterval(state.herTourTimer);
                state.herTourTimer = null;
                tour.textContent = "慢慢看";
            };
            tabs.forEach((tab, i) => tab.addEventListener("click", () => {
                stopTour();
                if (state.herIdx === i) return;
                state.herIdx = i;
                paintHer();
            }));
            tour.addEventListener("click", () => {
                if (state.herTourTimer) return stopTour();
                if (!stars.length) return;
                tour.textContent = "暂停";
                state.herTourTimer = setInterval(() => {
                    if (state.index !== 2) return stopTour();
                    state.herIdx = (state.herIdx + 1) % stars.length;
                    paintHer();
                }, 4200);
            });
            paintHer();
            return;
        }

        // ---- 03 · 第二章：我所经历的这一年（横线信笺 + 粉色丝带蝴蝶结） ----
        if (idx === 3) {
            const my = YB.myYear || {}, pillars = Array.isArray(my.pillars) ? my.pillars : [];
            const meanings = Array.isArray(CFG.meaningToMe) ? CFG.meaningToMe : [], futures = Array.isArray(YB.meaningFutures) ? YB.meaningFutures : [];
            if (state.himIdx >= pillars.length) state.himIdx = 0;
            const paintHim = () => {
                const p = pillars[state.himIdx] || {};
                let txt = esc(p.text || "");
                if (p.highlight) { const h = esc(p.highlight); txt = txt.replace(h, `<mark>${h}</mark>`); }
                spreadBody.innerHTML = `
                    <canvas class="im-spread-paint-canvas" id="imSpreadPaint" aria-hidden="true"></canvas>
                    <section class="im-page im-page-l">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                            <h2 class="im-h2">${esc(my.title || "我所经历的这一年")}</h2>
                            <span class="im-satin-bow">陪伴者手记</span>
                        </div>
                        <div class="im-sticky" style="background:rgba(255,250,236,0.92)">「${esc(my.anchorPromise || "世界可以千变万化，但我永远站在你回头就能看见的地方。")}」</div>
                        <div class="im-grid-2">
                            ${pillars.map((it, i) => `<button type="button" class="im-node-btn${i === state.himIdx ? " is-active" : ""}" data-mi="${i}">
                                <span style="min-width:0"><small>${esc(it.whisper || ("篇章 0" + (i + 1)))}</small><strong>${esc(it.title || "")}</strong></span>
                            </button>`).join("")}
                        </div>
                        ${meanings.length ? `
                            <div>
                                <div style="font-size:11px;color:var(--ink-dim);margin-bottom:5px">点开压花，看看我写给未来的话。</div>
                                <div class="im-grid-2">
                                    ${meanings.slice(0, 4).map((m, i) => {
                                        return `<button type="button" class="im-flip-specimen" data-mf="${i}">
                                            <svg aria-hidden="true" viewBox="0 0 67 104"><use href="#pressed-flower"/></svg>
                                            <strong>${esc(m.title || "")}</strong>
                                        </button>`;
                                    }).join("")}
                                </div>
                            </div>
                        ` : ""}
                        <div class="im-page-folio">05</div>
                    </section>
                    <section class="im-page im-page-r">
                        <div class="im-diary-box${p.afterword ? " has-afterword" : ""}">
                            <span style="display:inline-block;align-self:flex-start;padding:2px 10px;border-radius:999px;background:rgba(232,190,86,0.24);font-family:var(--pen);font-size:11.5px;color:#7e541b">${esc(p.whisper || "灯下独白")}</span>
                            ${p.writtenAt ? `<time datetime="${esc(p.writtenAt)}">${esc(p.writtenAt.slice(5).replace("-", ".").replace("T", "　"))}</time>` : ""}
                            <h3 class="im-h2" style="font-size:1.26rem">${esc(p.title || "")}</h3>
                            <p class="im-text" style="font-size:0.93rem;line-height:2.02">${txt}</p>
                            ${p.afterword?`<figure class="after-work">
                                <div data-note-art="${esc(p.afterwordArt)}" role="img" aria-label="${esc(p.afterwordAlt)}"></div>
                                <figcaption><small>岁末补记</small>${esc(p.afterword)}</figcaption>
                            </figure>`:""}
                            <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:8px">
                                <button type="button" class="im-btn" id="imHimPrev">← 上一段</button>
                                <span class="im-hand">记于 2026 岁末</span>
                                <button type="button" class="im-btn" id="imHimNext">下一段 →</button>
                            </div>
                        </div>
                        <div class="im-page-folio">06</div>
                    </section>
                `;
                mountSpreadPaint(document.getElementById("imSpreadPaint"), "apricot");
                spreadBody.querySelectorAll("[data-mi]").forEach((b) => b.addEventListener("click", () => { state.himIdx = Number(b.dataset.mi); paintHim(); }));
                spreadBody.querySelectorAll("[data-mf]").forEach(b => b.onclick = () => {
                    const i = Number(b.dataset.mf);
                    openPavilion("letter", { kicker:"记于 2026 岁末", heading:meanings[i].title,
                        text:cleanText(meanings[i].content), after:futures[i] });
                });
                document.getElementById("imHimPrev")?.addEventListener("click", () => { state.himIdx = (state.himIdx - 1 + pillars.length) % pillars.length; paintHim(); });
                document.getElementById("imHimNext")?.addEventListener("click", () => { state.himIdx = (state.himIdx + 1) % pillars.length; paintHim(); });
            };
            paintHim();
            return;
        }

        // ---- 04 · 花园跨页，画笔等翻页完成后才落下 ----
        if (idx === 4) {
            const title = "蕊蕊，你的花园长好了";
            const subtitle = "八月，你的小情书在这里发了芽。\n到了冬天，开成了满园的花。";
            spreadBody.innerHTML = `
                <section class="im-merge-gatefold" id="imMergeFold" data-scene="paper">
                    <div class="garden-light" aria-hidden="true"></div>
                    <canvas class="garden-paper" id="imMergeCanvas" aria-hidden="true"></canvas>
                    <canvas class="garden-ink" aria-hidden="true"></canvas>
                    <canvas class="garden-wet" aria-hidden="true"></canvas>
                    <div class="garden-copy">
                        <p>八月二十九日，我说要把小情书放在一起，变成宝宝花园。</p>
                        <h2>${esc(title)}</h2>
                        <p>${esc(subtitle)}</p>
                    </div>
                    <small class="garden-date">08.29　22:24　·　花园的第一颗种子</small>
                    <button type="button" class="garden-skip" aria-label="跳过绘画和题字"><span>轻点跳过</span></button>
                    <button type="button" class="im-merge-replay" id="imMergeReplay" hidden>再看一遍</button>
                </section>
            `;
            const fold = document.getElementById("imMergeFold");
            if (!window.JournalGarden) {
                fold.classList.add("garden-fallback");
                fold.querySelector(".garden-skip").hidden = true;
                return;
            }
            fx.garden = window.JournalGarden(fold, {
                title, subtitle, reduced:REDUCED,
                audible:() => !musicMuted && !audioMain.paused
            });
            return;
        }


        // ---- 05 · 四季印象派油画相册 ----
        if (idx === 5) {
            const filters = [
                { k: "all", l: "全年" },
                { k: "spring", l: "相遇·春", m: [1, 5] },
                { k: "summer", l: "盛夏", m: [6, 8] },
                { k: "autumn", l: "金秋", m: [9, 10] },
                { k: "winter", l: "初冬", m: [11, 12] }
            ];
            const paintSeasons = () => {
                const f = filters.find((x) => x.k === state.seasonFilter);
                const list = (f && f.m) ? YEAR_STORIES.filter((s) => { const mo = parseDate(s.date).getMonth() + 1; return mo >= f.m[0] && mo <= f.m[1]; }) : YEAR_STORIES;
                const items = list.length ? list : YEAR_STORIES;
                if (state.storyIdx >= items.length) state.storyIdx = 0;
                const cur = items[state.storyIdx] || {}, imgs = imagesOf(cur);
                const sheetSize = 9;
                const sheet = Math.floor(state.storyIdx / sheetSize);
                const sheets = Math.ceil(items.length / sheetSize);
                const desc = cleanText(cur.desc || "");
                const excerpt = desc.length > 86
                    ? desc.match(/^.{1,46}[。！？]/u)?.[0] || desc.slice(0, 46).replace(/，[^，]*$/, "") + "…"
                    : desc;
                const note = cleanText(cur.callbackNote);
                if (state.storyPhotoIdx >= imgs.length) state.storyPhotoIdx = 0;

                spreadBody.innerHTML = `
                    <canvas class="im-spread-paint-canvas" id="imSpreadPaint" aria-hidden="true"></canvas>
                    <section class="im-page im-page-l">
                        <h2 class="im-h2">把春夏秋冬贴进手账</h2>
                        <div class="im-strip">${filters.map((x) => `<button type="button" class="im-chip-pill${state.seasonFilter === x.k ? " is-active" : ""}" data-sf="${x.k}">${x.l}</button>`).join("")}</div>
                        <div class="im-grid-3">
                            ${items.slice(sheet * sheetSize, (sheet + 1) * sheetSize).map((s, slot) => {
                                const i = sheet * sheetSize + slot;
                                const th = imagesOf(s)[0] || "";
                                return `<button type="button" class="im-scrap-tile${i === state.storyIdx ? " is-active" : ""}" data-si="${i}" title="${esc(cleanText(s.title))}">${th ? `<img data-ssrc="${esc(th)}" alt="${esc(cleanText(s.title))}">` : "" }<span>${esc((s.date || "").slice(5).replace("-", " . "))}</span></button>`;
                            }).join("")}
                        </div>
                        ${sheets>1 ? `<div class="album-paging">
                            <button data-sheet="-1" ${sheet===0 ? "disabled" : ""}>上一组</button>
                            <span>${sheet+1} / ${sheets}</span>
                            <button data-sheet="1" ${sheet===sheets-1 ? "disabled" : ""}>下一组</button>
                        </div>` : ""}
                        <div class="im-page-folio">09</div>
                    </section>
                    <section class="im-page im-page-r">
                        <time class="album-date">${esc(cur.date || "")}</time>
                        <div class="im-polaroid" id="imStPol">
                            <span class="im-tape" aria-hidden="true"></span>
                            <div class="im-polaroid-img"><img id="imStImg" alt="${esc(cleanText(cur.title))}"></div>
                            <div class="im-polaroid-cap"><span>${esc(cleanText(cur.title))}</span><span>${imgs.length > 1 ? `图 ${state.storyPhotoIdx + 1}/${imgs.length} · 放大` : "点击放大"}</span></div>
                        </div>
                        ${imgs.length > 1 ? `<div style="display:flex;justify-content:space-between;align-items:center"><button type="button" class="im-btn" id="imStPPrev">← 上一张</button><span style="font-size:11.5px;color:var(--ink-dim)">共 ${imgs.length} 张</span><button type="button" class="im-btn" id="imStPNext">下一张 →</button></div>` : ""}
                        <p class="im-text">${esc(excerpt)}${excerpt !== desc ? ` <button class="more-ink">读全文</button>` : ""}</p>
                        ${note ? `<div class="im-sticky"><strong>岁末回看批注</strong>${esc(note)}</div>` : ""}
                        <div class="im-page-folio">10</div>
                    </section>
                `;
                spreadBody.querySelectorAll("[data-sheet]").forEach(el => el.onclick = () => {
                    state.storyIdx = (sheet + Number(el.dataset.sheet)) * sheetSize;
                    state.storyPhotoIdx = 0;
                    paintSeasons();
                });
                spreadBody.querySelector(".more-ink")?.addEventListener("click", () => openPavilion("letter", {
                    kicker:cur.date, heading:cleanText(cur.title), text:desc
                }));
                spreadBody.querySelectorAll("img[data-ssrc]").forEach((el) => smartImg(el, el.dataset.ssrc, { thumb: true, lazy: true }));
                if (imgs[state.storyPhotoIdx]) smartImg(document.getElementById("imStImg"), imgs[state.storyPhotoIdx]);
                else document.getElementById("imStPol").hidden = true;
                mountSpreadPaint(document.getElementById("imSpreadPaint"), "meadow");
                document.getElementById("imStPol")?.addEventListener("click", () => { if (imgs.length) openLightbox(imgs.map((src) => ({ src, date: cur.date, title: cleanText(cur.title) })), state.storyPhotoIdx); });
                document.getElementById("imStPPrev")?.addEventListener("click", () => { state.storyPhotoIdx = (state.storyPhotoIdx - 1 + imgs.length) % imgs.length; paintSeasons(); });
                document.getElementById("imStPNext")?.addEventListener("click", () => { state.storyPhotoIdx = (state.storyPhotoIdx + 1) % imgs.length; paintSeasons(); });
                spreadBody.querySelectorAll("[data-sf]").forEach((b) => b.addEventListener("click", () => { state.seasonFilter = b.dataset.sf; state.storyIdx = 0; state.storyPhotoIdx = 0; paintSeasons(); }));
                spreadBody.querySelectorAll("[data-si]").forEach((b) => b.addEventListener("click", () => { state.storyIdx = Number(b.dataset.si); state.storyPhotoIdx = 0; paintSeasons(); }));
            };
            paintSeasons();
            return;
        }

        if (idx === 6) return paintRidge();
        if (idx === 7) return paintAtlas();

        // ---- 08 · 09.01 你的尼泊尔手账（书中书） ----
        if (idx === 8) {
            const b = (YB.specialFeatures && YB.specialFeatures.birthday) || {}, pages = Array.isArray(b.journalPages) ? b.journalPages : [];
            const cover = b.coverPhoto || "images/journal/0.webp";
            spreadBody.innerHTML = `
                <canvas class="im-spread-paint-canvas" id="imSpreadPaint" aria-hidden="true"></canvas>
                <section class="im-page im-page-l">
                    <h2 class="im-h2">09.01 · 你的尼泊尔手账</h2>
                    <div class="im-polaroid" id="imNepCov" style="max-width:320px;margin:0 auto;transform:rotate(-1deg)">
                        <span class="im-tape" style="background:rgba(235,168,190,0.58)" aria-hidden="true"></span>
                        <div class="im-polaroid-img"><img id="imNepImg" alt="尼泊尔押花手工手账本"></div>
                        <div class="im-polaroid-cap"><span>那年生日的礼物</span><span>九月一日 </span></div>
                    </div>
                    <p class="im-text">那年生日，你亲手把日落金山、花鸟岛海浪、樱花、小王子星空、玫瑰窗日出与永不熄灭的蜡烛画进了这本手账——我也把它小心翼翼地收进了我们的 2026 里。</p>
                    <button type="button" class="im-btn im-btn-rose" id="imOpenNep">翻开这九页 </button>
                    <div class="im-page-folio">15</div>
                </section>
                <section class="im-page im-page-r">
                    <p class="im-text" style="font-size:0.83rem">点一张小画，翻到你亲手画的那一页。</p>
                    <div class="im-grid-3">
                        ${pages.map((p, i) => `<button type="button" class="im-scrap-tile" data-np="${i}"><img data-nsrc="${esc(p.thumb || p.photo)}" alt="${esc(p.title)}"><strong>${esc(p.title)}</strong></button>`).join("")}
                    </div>
                    <div class="im-page-folio">16</div>
                </section>
            `;
            smartImg(document.getElementById("imNepImg"), cover, { small: true });
            spreadBody.querySelectorAll("img[data-nsrc]").forEach((el) => smartImg(el, el.dataset.nsrc, { thumb: true, lazy: true }));
            mountSpreadPaint(document.getElementById("imSpreadPaint"), "apricot");
            document.getElementById("imNepCov")?.addEventListener("click", () => openPavilion("birthday", 0));
            document.getElementById("imOpenNep")?.addEventListener("click", () => openPavilion("birthday", 0));
            spreadBody.querySelectorAll("[data-np]").forEach((btn) => btn.addEventListener("click", () => openPavilion("birthday", Number(btn.dataset.np))));
            return;
        }

        if (idx === 9) return paintConversations();

        // ---- 10 · 爱与承诺，四封时光信笺 ----
        if (idx === 10) {
            const ms = Array.isArray(CFG.milestones) ? CFG.milestones.slice(0, 3) : [], fut = YB.futurePromiseCard || {};
            const deck = [
                ...ms.map((m, i) => ({ badge: `MEMORY · 0${i + 1}`, short: i === 0 ? "毕业论文致谢" : (i === 1 ? "永不凋零的花" : "最初的情书"), title: m.title || "", desc: m.desc || "", quote: m.quote || "", img: m.img || "", isFuture: false })),
                { badge: fut.badge || "PROMISE · FUTURE", short: fut.shortTitle || "写给未来的承诺", title: fut.title || "致未来 · 我给你的郑重承诺", desc: fut.desc || "", quote: fut.quote || "", clauses: Array.isArray(fut.clauses) ? fut.clauses : [], stampLabel: fut.stampLabel || "以爱落款 · 永久生效", img: fut.photo || "", isFuture: true }
            ];
            if (state.envCardIdx >= deck.length) state.envCardIdx = 0;
            const flower = '<svg aria-hidden="true" viewBox="0 0 67 104"><use href="#pressed-flower"/></svg>';
            spreadBody.innerHTML = `
                <canvas class="im-spread-paint-canvas" id="imSpreadPaint" aria-hidden="true"></canvas>
                <section class="im-page im-page-l mail">
                    <h2 class="im-h2">这一年，我们留下的爱与承诺</h2>
                    <button type="button" class="im-floral-env" id="imEnvBox" aria-controls="mailIndex mailLetter">
                        <span class="im-floral-flap"></span>
                        <span class="mail-insert" aria-hidden="true">致　蕊蕊</span>
                        <span class="mail-face"></span>${flower}
                        <span class="im-env-wax" aria-hidden="true">R</span>
                        <span class="mail-label"></span>
                    </button>
                    <div class="mail-index" id="mailIndex">
                        ${deck.map((d,i)=>`<button type="button" style="--i:${i}" data-ei="${i}" aria-controls="mailLetter">
                            <i>0${i+1}</i>${esc(d.short)}
                        </button>`).join("")}
                    </div>
                    <span class="folio">19</span>
                </section>
                <section class="im-page im-page-r mail-reader">
                    <div class="mail-dedication">
                        ${flower}
                        <h3>写给蕊蕊</h3>
                        <p>前三封，藏着你的温柔。<br>第四封，写给我们的余生。</p>
                        <span>二〇二六年 · 冬</span>
                    </div>
                    <article class="mail-letter" id="mailLetter" aria-live="polite"></article>
                    <span class="folio">20</span>
                </section>`;
            const envelope = spreadBody.querySelector("#imEnvBox");
            const index = spreadBody.querySelector("#mailIndex");
            const reader = spreadBody.querySelector(".mail-reader");
            const letter = spreadBody.querySelector("#mailLetter");
            const buttons = [...index.querySelectorAll("button")];
            function readLetter(i) {
                const cur = deck[i];
                state.envCardIdx = i;
                buttons.forEach((button,j) => button.setAttribute("aria-pressed", i === j));
                reader.scrollTop = 0;
                letter.innerHTML = `
                    <div class="mail-page">
                        <h3>${esc(cur.title)}</h3>
                        ${i===1 ? paperFlower() : ""}
                        ${cur.img ? `<button type="button" class="im-polaroid" id="imEnvPol" aria-label="放大照片"><span class="im-polaroid-img"><img id="imEnvImg" alt="${esc(cur.title)}"></span></button>` : ""}
                        ${cur.desc ? `<p>${esc(cur.desc)}</p>` : ""}
                        ${cur.quote ? `<blockquote class="letter-extract">${esc(cur.quote.length>96 ? cur.quote.slice(0,72) : cur.quote)}${cur.quote.length>96 ? `… <button class="more-ink">展开信笺</button>` : ""}</blockquote>` : ""}
                        ${cur.clauses?.length ? `<ol>${cur.clauses.map(c=>`<li>${esc(c)}</li>`).join("")}</ol>` : ""}
                        ${cur.isFuture ? `<button type="button" class="more-ink mail-stamp" id="imStampBtn" ${state.promiseStamped ? "disabled" : ""}>${state.promiseStamped ? "已以爱落款 · 余生生效" : esc(cur.stampLabel)}</button>` : ""}
                        <button class="back-to-mail" type="button">回到信封</button>
                    </div>`;
                if(i===1) foldFlower(letter.querySelector(".pinwheel"));
                letter.querySelector(".letter-extract .more-ink")?.addEventListener("click", () => openPavilion("letter", {
                    kicker:cur.short, heading:cur.title, text:cur.quote
                }));
                if (cur.img) {
                    smartImg(letter.querySelector("#imEnvImg"),cur.img,{small:true});
                    letter.querySelector("#imEnvPol").onclick = () => openLightbox([{src:cur.img,date:cur.badge,title:cur.title}],0);
                }
                letter.querySelector("#imStampBtn")?.addEventListener("click", e => {
                    state.promiseStamped = true;
                    e.currentTarget.disabled = true;
                    e.currentTarget.textContent = "已以爱落款 · 余生生效";
                    spawnPetalBurst(42);
                    showToast("承诺已以爱落款——2026 是起点，余生一起兑现。",3400);
                });
                letter.querySelector(".back-to-mail").onclick = () => {
                    buttons[i].focus({preventScroll:true});
                    spreadBody.scrollTo({top:0,behavior:REDUCED ? "instant" : "smooth"});
                };
            }
            // 两页同时开合，保留信封节点、上次读到的那封信以及落款。
            function setEnvelope(open) {
                state.envOpen = open;
                envelope.setAttribute("aria-expanded",open);
                envelope.querySelector(".mail-label").textContent = open ? "轻触收好信笺" : "轻触火漆，拆开四封信";
                envelope.closest(".mail").classList.toggle("is-open",open);
                reader.classList.toggle("is-open",open);
                index.inert = letter.inert = !open;
                reader.querySelector(".mail-dedication").inert = open;
                if (open) readLetter(state.envCardIdx);
                if (!open) reader.scrollTop = 0;
            }
            envelope.onclick = () => setEnvelope(!state.envOpen);
            buttons.forEach((button,i) => button.onclick = () => readLetter(i));
            setEnvelope(state.envOpen);
            mountSpreadPaint(spreadBody.querySelector("#imSpreadPaint"),"meadow");
            return;
        }

        // ---- 11 · 终章：手绘红心倒计时日历（呼应 9.jpg） + 印象派柔夜烟花 ----
        if (idx === 11) {
            const fin = YB.finale || {}, wishes = Array.isArray(YB.wishes) && YB.wishes.length ? YB.wishes : ["一起看海", "平安顺遂", "职场发光", "拍更多合照", "一直在一起"];
            const letter = cleanText(fin.letter || (CFG.album && CFG.album.letter) || "")
                .replace("9 月 1 日东方明珠下，你送我","那年生日，你送我");
            spreadBody.innerHTML = `
                <section class="im-page im-page-l">
                    <h2 class="im-h2">${esc(fin.title || "新年快乐 · 2027 也请多指教")}</h2>
                    <div class="im-heart-cal">
                        <div><strong id="imCdD">00</strong><span>天</span></div>
                        <div><strong id="imCdH">00</strong><span>时</span></div>
                        <div><strong id="imCdM">00</strong><span>分</span></div>
                        <div><strong id="imCdS">00</strong><span>秒</span></div>
                    </div>
                    <div class="new-year-letter"><p>${esc(letter.split("\n")[0])}</p>
                        <p>${esc(letter.split(/\n+/)[1]?.split("；")[0] || "")}……</p>
                        <button class="more-ink">展开这封跨年信</button>
                    </div>
                    <div>
                        <div style="font-size:11.5px;color:var(--sakura-deep);margin-bottom:5px">选一个新年心愿，放飞一盏灯。</div>
                        <div style="display:flex;flex-wrap:wrap;gap:6px">${wishes.map((w) => `<button type="button" class="im-btn" style="padding:4px 10px;font-size:11.5px" data-wish="${esc(w)}">${esc(w)}</button>`).join("")}</div>
                    </div>
                    <div class="im-page-folio">21</div>
                </section>
                <section class="im-page im-page-r">
                    <div class="im-fw-frame"><canvas class="im-fw-canvas" id="imFwCanvas"></canvas><span class="im-fw-hint">轻点油画夜空，为你绽放柔彩烟花</span></div>
                    <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
                        <button type="button" class="im-btn im-btn-rose" id="imFwGrand">绽放跨年盛典烟花</button>
                        <button type="button" class="im-btn" id="imFwLantern">放飞星愿孔明灯</button>
                    </div>
                    <div class="im-page-folio">22</div>
                </section>
            `;
            spreadBody.querySelector(".more-ink").onclick = () => openPavilion("letter", {
                kicker:"2026.12.31", heading:fin.title || "写给蕊蕊的跨年信", text:letter
            });
            mountFireworks(document.getElementById("imFwCanvas"));
            updateCountdown();
            document.getElementById("imFwGrand")?.addEventListener("click", () => { if (fx.fw) fx.fw.grandFinale(); });
            document.getElementById("imFwLantern")?.addEventListener("click", () => { if (fx.fw) fx.fw.launchLantern(); showToast("一盏 2027 星愿灯已缓缓升空"); });
            spreadBody.querySelectorAll("[data-wish]").forEach((b) => b.addEventListener("click", () => { const w = b.dataset.wish; if (fx.fw) { fx.fw.launchLantern(); fx.fw.burst(fx.fw.w * (0.25 + Math.random() * 0.5), fx.fw.h * 0.34, false); } showToast(`已放飞 2027 星愿：「${w}」`); }));
            return;
        }

        // 圣诞夜的两份礼物共用拆封动画、手写信纸与线索交互，分别保留阅读进度。
        if (idx === 12 || idx === 13) {
            const milan = idx === 13;
            const giftState = milan ? state.clover : state.coach;
            const xmas = (milan ? YB.cloverGift : YB.christmas) || {};
            const giftDate = String(xmas.dateLabel || "").match(/\d{4}\.\d{2}\.\d{2}/)?.[0] || "2026.12.24";
            const labels = {milan:"从米兰飞来的信", clover:"藏在贝壳里的光", collarbone:"离心跳最近的地方", blessing:"给明年的一个愿望"};
            const clues = milan ? (xmas.clues || []).map(c => [labels[c.id] || c.tagTitle, c.text]) : [
                ["从纽约来的马车", "1941 年，故事从纽约开始。那辆小马车，这次把礼物送到了上海。"],
                ["皮牌上的字母", "名字只有五个字母。开头的 C，和你在丝带下看到的那枚一模一样。"],
                ["想陪你出门", "枫树棕配你的藏青色大衣。往肩上一搭，口红、钥匙和工牌都有了家。"]
            ];
            spreadBody.innerHTML = `
                <section class="im-xmas-gatefold ${milan ? "im-xmas-rose" : "im-xmas-emerald"}">
                    <canvas class="im-spread-paint-canvas" id="imSpreadPaint" aria-hidden="true"></canvas>
                    <div class="christmas-window">
                        <div class="parcel-side">
                            <small>${giftDate}　·　${milan ? "第二" : "第一"}份礼物</small>
                            <h2>${esc(xmas.title || (milan ? "米兰星夜的幸运珠宝匣" : "圣诞夜的鎏金橱窗"))}</h2>
                            <button type="button" id="${milan ? "imOpenClover" : "imOpenCoach"}" class="parcel-button" aria-controls="giftNote">
                                <span class="parcel-art" aria-hidden="true">
                                    <span class="keepsake parcel"></span>
                                    <span class="keepsake unwrapped"></span>
                                </span>
                                <span class="parcel-action"></span>
                            </button>
                            <button type="button" id="imPlayXmas" class="play-carol">听一首 Jingle Bells</button>
                        </div>
                        <section class="gift-note" id="giftNote" aria-live="polite">
                            <div class="gift-riddle">
                                <h3>${milan ? "蕊蕊，再猜一次？" : "蕊蕊，猜猜是什么？"}</h3>
                                <p>${milan ? "四张小纸条，藏着今晚的谜底。" : "拆开礼物前，先翻翻这三张小纸条。"}</p>
                                ${clues.map(([label,text],i)=>`
                                    <button type="button" class="gift-clue" ${milan ? "data-lc" : "data-cc"}="${i}" aria-controls="hint-${i}">
                                        <i>0${i+1}</i><span>${label}</span>
                                        <span id="hint-${i}" class="hint-ink">${text}</span>
                                    </button>`).join("")}
                                <button class="open-ribbon" type="button">${milan ? "打开珠宝匣" : "解开丝带"}</button>
                            </div>
                            <div class="gift-answer">
                                ${milan ? `
                                <small>Milano　·　1975</small>
                                <h3>给蕊蕊的四叶草项链</h3>
                                <p>手袋陪你去远方，这条项链想贴近你的心跳。</p>
                                <p>四片白贝母，三片许你平安、顺遂、幸运。第四片，藏着我对你的偏爱。</p>
                                <strong>${esc(xmas.revealCue || "现在，把头发轻轻撩开，让我亲手为你戴上").replace("，让我","，<br>让我")}</strong>
                                <p>圣诞快乐，蕊蕊。</p>
                                ` : `
                                <small>Coach　·　New York</small>
                                <h3>给蕊蕊的枫树棕手袋</h3>
                                <p>挑它的时候，我就想到了你穿那件藏青色大衣的样子。</p>
                                <p>以后出门，它替你装钥匙和口红。至于你的手，还是留给我来牵吧。</p>
                                <strong>现在，抬头看看我。</strong>
                                <p>圣诞快乐，蕊蕊。</p>
                                `}
                            </div>
                        </section>
                    </div>
                </section>`;
            const panel = spreadBody.querySelector(".im-xmas-gatefold");
            const gift = panel.querySelector(".parcel-button");
            const clueButtons = panel.querySelectorAll(".gift-clue");
            function showClue(button, show) {
                button.setAttribute("aria-expanded",show);
                button.querySelector(".hint-ink").hidden = !show;
            }
            function showGift(open) {
                giftState.opened = open;
                panel.classList.toggle("is-open",open);
                gift.setAttribute("aria-expanded",open);
                gift.querySelector(".parcel-action").textContent = milan
                    ? (open ? "合上珠宝匣" : "轻触丝带，打开珠宝匣")
                    : (open ? "重新系上丝带" : "轻触礼盒，解开丝带");
                panel.querySelector(".gift-riddle").hidden = open;
                panel.querySelector(".gift-answer").hidden = !open;
                clueButtons.forEach((b,i)=>showClue(b,giftState.clues.has(i)));
            }
            clueButtons.forEach((button,i) => button.onclick = () => {
                if (giftState.clues.has(i)) giftState.clues.delete(i);
                else giftState.clues.add(i);
                showClue(button, giftState.clues.has(i));
                const overflow = button.getBoundingClientRect().bottom - panel.getBoundingClientRect().bottom;
                if (overflow > 0) panel.scrollBy({top:overflow+16, behavior:REDUCED ? "instant" : "smooth"});
            });
            gift.onclick = () => {
                const opening = !giftState.opened;
                if (opening) {
                    if (!musicMuted) startAudio("christmas");
                    spawnPetalBurst(36,milan ? ["#ffd6e8","#ffe8bc","#fff6fa"] : ["#ffe6a6","#fff8e8","#f6b8cc"]);
                } else giftState.clues.clear();
                showGift(opening);
                gift.focus({preventScroll:true});
                panel.scrollTo({top:0,behavior:REDUCED ? "instant" : "smooth"});
            };
            panel.querySelector(".open-ribbon").onclick = () => gift.click();
            panel.querySelector("#imPlayXmas").onclick = () => {
                musicMuted = false; startAudio("christmas"); showToast("已切换圣诞颂歌《Jingle Bells》");
            };
            showGift(giftState.opened);
            if(!milan && !state.seenPrelude && !giftState.opened) giftPrelude(panel);
            mountSpreadPaint(panel.querySelector("#imSpreadPaint"),milan ? "xmasRose" : "xmasSnow");
            return;
        }

        if (idx === 14) homecoming();
    }

    // ==================== 实时时钟 & 倒计时 ====================
    function updateCountdown() {
        const diff = Math.max(0, COUNTDOWN_TARGET.getTime() - getNow().getTime());
        const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = pad(v); };
        set("imCdD", Math.floor(diff / DAY_MS));
        set("imCdH", Math.floor((diff % DAY_MS) / 3600000));
        set("imCdM", Math.floor((diff % 3600000) / 60000));
        set("imCdS", Math.floor((diff % 60000) / 1000));
    }
    setInterval(() => { if (state.index === 11) updateCountdown(); }, 1000);

    // All full spreads use the same width as the two paper blocks. In portrait
    // the right block is the reading surface and the text can scroll vertically.
    const volume = document.getElementById("volume");
    const sceneEl = document.getElementById("imBookScene");
    const lining = volume.querySelector(".cover-lining");
    const firstBack = volume.querySelector(".leaf-back.first");
    const lastBack = volume.querySelector(".leaf-back.last");
    const closeBtn = document.getElementById("imCloseBookBtn");
    const promptBtn = document.getElementById("openHint");
    const singlePage = matchMedia("(max-width:599px), (max-aspect-ratio: 9/10), (max-width:850px) and (max-height:530px)");
    const total = SPREADS.length - 1;
    const frontLeaf = volume.querySelector(".flyleaf.first");
    const lastLeaf = volume.querySelector(".flyleaf.last");
    const activeMotions = new Set();
    let outgoingPage = null;

    function sizeBook() {
        const width = Math.min(innerWidth * (singlePage.matches ? .75 : .73),
            innerHeight * (matchMedia("(max-height:530px) and (orientation:landscape)").matches ? .46 : singlePage.matches ? .48 : .5), 580);
        volume.style.setProperty("--zoom", (width / closedRig.offsetWidth) + "," + (width * 4 / 3 / closedRig.offsetHeight));
        volume.style.setProperty("--aspect",closedRig.offsetHeight * .75 / closedRig.offsetWidth);
    }

    function syncChrome() {
        const idx = state.index, meta = SPREADS[idx];
        bodyEl.dataset.spread = idx;
        bodyEl.dataset.theme = meta.theme;
        if (idx || !state.opening) spreadBody.dataset.art = idx;
        openBook.setAttribute("aria-hidden", String(!idx));
        openBook.inert = !idx || state.opening;
        closedRig.inert = !!idx || state.opening;
        bottomTitleEl.textContent = meta.title;
        bottomNumEl.textContent = pad(idx) + " / " + pad(total);
        prevBtn.disabled = !idx;
        nextBtn.disabled = idx === total;
        document.getElementById("imDogearNext").disabled = nextBtn.disabled;
        tocListEl.querySelectorAll(".im-toc-item").forEach((el, i) => {
            el.classList.toggle("is-active", i === idx);
            if (i === idx) el.setAttribute("aria-current", "page");
            else el.removeAttribute("aria-current");
        });
    }

    // Clone only during a turn. Keep canvas pixels, selected photos and scroll
    // positions, but no live controls, IDs, listeners or timers on the copies.
    function copyPaper(host, right = false) {
        const copy = spreadBody.cloneNode(true);
        copy.removeAttribute("id");
        copy.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));
        const canvases = spreadBody.querySelectorAll("canvas");
        copy.querySelectorAll("canvas").forEach((el, i) => {
            if (canvases[i].width && canvases[i].height) el.getContext("2d").drawImage(canvases[i], 0, 0);
        });
        host.classList.toggle("show-right", right);
        host.replaceChildren(copy);
        copy.scrollTop = spreadBody.scrollTop;
        const pages = spreadBody.querySelectorAll(".im-page, .im-xmas-gatefold");
        copy.querySelectorAll(".im-page, .im-xmas-gatefold").forEach((p,i) => p.scrollTop = pages[i].scrollTop);
    }

    // Only disposable copies are cropped at the spine. The live spread keeps
    // its full width throughout, including when Safari reuses its paint layers.
    function prepareCoverPages() {
        const right = document.createElement("div");
        right.className = "still right-half";
        pageTurner.replaceChildren(right);
        copyPaper(right, true);
        copyPaper(lastBack);
    }

    function motion(el, frames, duration, delay = 0, easing = "cubic-bezier(.37,.04,.2,1)") {
        const anim = el.animate(frames, {duration, delay, easing, fill:"both"});
        activeMotions.add(anim);
        return anim;
    }

    function resetMotion() {
        // Establish the resting pose before releasing the last animation frame.
        bodyEl.dataset.state = state.index ? "open" : "closed";
        if (outgoingPage) {
            outgoingPage.remove();
            outgoingPage = null;
            openBook.querySelector(".crease")?.remove();
        }
        pageTurner.replaceChildren();
        lastBack.replaceChildren();
        if (!state.index) spreadBody.replaceChildren();
        activeMotions.forEach(anim => anim.cancel());
        activeMotions.clear();
        state.opening = false;
        syncChrome();
    }

    function settleWhenDone(animation, callback) {
        animation.finished.then(() => requestAnimationFrame(() => {
            if (!activeMotions.has(animation)) return;
            resetMotion();
            callback?.();
        }), () => {}); // A layout switch or hash navigation can finish the turn early.
    }

    function resizeEffects() {
        [fx.spread, fx.garden, fx.fw, fx.lokta, fx.qixi].forEach(effect => effect?.resize?.());
    }

    function setPage(dest, keepHash = false) {
        state.index = dest;
        syncChrome();
        if (dest) {
            renderSpread(dest);
            spreadBody.scrollTop = 0;
        } else {
            clearSpreadFx();
            if (!state.opening) spreadBody.replaceChildren();
        }
        if (!keepHash) {
            try { history.replaceState(null, "", dest ? "#p=" + dest : location.pathname + location.search); } catch (_) {}
        }
    }

    // WebKit can show the mirrored front of a two-sided 3D layer when it
    // settles. Each face stays on its own side of the spine, within 90°.
    function turnPair(front, back, forward, duration, delay = 0, bend = 0) {
        const sign = forward ? -1 : 1;
        const lift = duration * .44;
        const pose = (side, angle) => ({
            transform: "perspective(1550px) rotateY(" + side * angle + "deg) skewY(" + side * bend * angle / 90 + "deg)",
            opacity: angle === 90 ? 0 : 1
        });
        motion(front, [
            pose(sign, 0), { ...pose(sign, 89), offset: .989 }, pose(sign, 90)
        ], lift, delay, "cubic-bezier(.4,0,.72,.5)");
        return motion(back, [
            pose(-sign, 90), { ...pose(-sign, 89), offset: .011 }, pose(-sign, 0)
        ], duration - lift, delay + lift, "cubic-bezier(.23,.52,.46,1)");
    }

    // Only the front faces are visible in the single-page layout. Fold them
    // to an edge without rotating through the paper or swapping back faces.
    function foldCover(opening) {
        const poses = [
            {transform:"perspective(1400px) rotateY(0deg) scaleX(1)", opacity:1},
            {transform:"perspective(1400px) rotateY(-57deg) scaleX(.95)", opacity:1},
            {transform:"perspective(1400px) rotateY(-82deg) scaleX(.01)", opacity:0}
        ];
        if (!opening) poses.reverse();
        motion(closedRig, poses, opening ? 960 : 850, opening ? 555 : 230);
        motion(frontLeaf, poses, opening ? 920 : 800, opening ? 880 : 110);
        motion(lastLeaf, poses, opening ? 990 : 760, opening ? 1100 : 0);
    }

    function openFromCover(dest = 1) {
        if (state.opening || state.index) return;
        if (!musicMuted) startAudio("main");
        state.opening = !REDUCED;
        bodyEl.dataset.state = REDUCED ? "open" : "moving";
        setPage(dest);
        if (REDUCED) return;
        const mobile = singlePage.matches;
        if (!mobile) prepareCoverPages();

        motion(volume.querySelector(".wood"), [
            {transform:"rotate(-12deg)"}, {transform:"translateY(-8%) rotate(50deg)", offset:.34},
            {transform:"rotate(-24deg)"}, {transform:"rotate(-12deg)"}
        ], 560);
        motion(volume.querySelector(".string"), [
            {transform:"translateY(0) rotate(0)",opacity:1},
            {transform:"translateY(-12%) rotate(16deg) scaleX(1.08)",offset:.36,opacity:1},
            {transform:"rotate(-28deg) scaleX(.74)",offset:.67,opacity:1},
            {transform:"rotate(-76deg) scaleX(.16)",opacity:0}
        ], 640);
        motion(volume.querySelector(".flap"), [
            {transform:"perspective(500px) rotateY(0deg)",opacity:1},
            {transform:"perspective(500px) rotateY(104deg)",opacity:1,offset:.68},
            {transform:"perspective(500px) rotateY(160deg)",opacity:0}
        ], 520, 365);

        const landing = motion(volume, [
            {transform:"var(--closed)"},
            {transform:"translate3d(-25%,-2%,58px) rotateZ(-2deg) rotateX(10deg) rotateY(4deg) scale(var(--zoom))",offset:.27},
            {transform:mobile ? "translate3d(-25%,0,-100px) rotateX(12deg)" : "translate3d(-7%,0,-130px) rotateX(16deg)",offset:.57},
            {transform:"var(--opened)"}
        ], 2440, 0, "cubic-bezier(.42,0,.33,1)");

        if (mobile) foldCover(true);
        else {
            turnPair(closedRig, lining, true, 1470, 555);
            turnPair(frontLeaf, firstBack, true, 1270, 880, 5);
            turnPair(lastLeaf, lastBack, true, 1270, 1100, 5);
        }
        motion(volume.querySelector(".sunlight"), [
            {backgroundPosition:"100% 50%", opacity:0}, {opacity:1,offset:.45},
            {backgroundPosition:"0 50%", opacity:0}
        ], 1320, 1040);
        motion(volume.querySelector(".ribbon"), [{transform:"translateZ(-12px) rotate(6deg)"}, {transform:"translateZ(-12px) rotate(-17deg)"}, {transform:"translateZ(-10px) rotate(6deg)"}], 1120, 1260);
        const release = motion(ambCanvas, [{opacity:1},{opacity:1}], 1080);
        release.onfinish = () => {
            if (!activeMotions.has(release)) return;
            spawnPetalBurst(62);
            ambState.flight = {x:ambState.w * .54, y:ambState.h * .23, t:0};
        };
        settleWhenDone(landing, resizeEffects);
    }

    function closeToCover() {
        if (state.opening || !state.index) return;
        ambState.flight = null;
        stopAutoFlip();
        if (REDUCED) {
            setPage(0);
            resetMotion();
            return;
        }
        state.opening = true;
        bodyEl.dataset.state = "moving";
        if (singlePage.matches) foldCover(false);
        else {
            prepareCoverPages();
            turnPair(lastBack, lastLeaf, false, 820, 0, 5);
            turnPair(firstBack, frontLeaf, false, 820, 100, 5);
            turnPair(lining, closedRig, false, 990, 90);
        }
        motion(volume.querySelector(".string"),[{transform:"rotate(-50deg) scaleX(.2)",opacity:0},{transform:"none",opacity:1}], 400, 1040);
        motion(volume.querySelector(".flap"),[{transform:"rotateY(112deg)"},{transform:"rotateY(0deg)"}], 460, 875);
        const landing = motion(volume,[{transform:"var(--opened)"},{transform:"var(--closed)"}],1450);
        setPage(0);
        // The right page stays visible under the cover until the board lands.
        settleWhenDone(landing, () => closedRig.focus({preventScroll:true}));
    }

    function turnSinglePage(dest, forward) {
        // Keep the scrolled page and its decoded images and canvas pixels in place.
        // The old page lifts when advancing; the new page lands on it when returning.
        outgoingPage = spreadBody;
        spreadBody = outgoingPage.cloneNode(false);
        outgoingPage.removeAttribute("id");
        outgoingPage.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));
        outgoingPage.inert = true;
        if (forward) outgoingPage.before(spreadBody);
        else outgoingPage.after(spreadBody);
        setPage(dest);

        const paper = forward ? outgoingPage : spreadBody;
        const shade = document.createElement("div");
        shade.className = "crease";
        openBook.append(shade);
        const poses = [
            "perspective(1200px) rotateY(0deg) skewY(0deg) scaleX(1)",
            "perspective(1200px) rotateY(-47deg) skewY(-3deg) scaleX(.94)",
            "perspective(1200px) rotateY(-82deg) skewY(0deg) scaleX(.01)"
        ];
        if (!forward) poses.reverse();
        const duration = 550;
        const flip = motion(paper, poses.map(transform => ({transform})), duration);
        motion(shade, poses.map((transform,i) => ({transform, opacity:i === 1 ? .86 : 0})), duration);
        settleWhenDone(flip, resizeEffects);
    }

    function goToSpread(targetIdx, opts = {}) {
        if (opts.instant && state.opening) resetMotion();
        if (state.opening) return;
        const dest = Math.max(0,Math.min(total,targetIdx));
        if (dest === state.index && !opts.force) return;
        if (!dest) { closeToCover(); return; }
        if (opts.instant || REDUCED) {
            bodyEl.dataset.state = "open";
            setPage(dest, opts.keepHash);
            return;
        }
        if (!state.index) { openFromCover(dest); return; }

        state.opening = true;
        const forward = dest > state.index;
        if (singlePage.matches) return turnSinglePage(dest, forward);
        const side = forward ? "right-half" : "left-half";
        const stationary = forward ? "left-half" : "right-half";
        pageTurner.innerHTML = '<div class="still ' + stationary + '"></div><div class="sheet ' + side + '"></div><div class="sheet ' + stationary + '"></div>';
        const [still,front,back] = pageTurner.children;
        copyPaper(still, !forward);
        copyPaper(front, forward);
        setPage(dest);
        copyPaper(back, !forward);

        const duration = 880;
        const flip = turnPair(front, back, forward, duration, 0, 4);
        for (const face of [front,back]) {
            motion(face, [
                {boxShadow:"0 0 0 #40200a00"},{boxShadow:"2px 18px 46px #40200a59"},{boxShadow:"0 0 0 #40200a00"}
            ], duration, 0, "ease-in-out");
            const shade = document.createElement("div");
            shade.className = "crease";
            face.append(shade);
            motion(shade,[{opacity:0},{opacity:.86},{opacity:0}],duration,0,"ease-in-out");
        }
        settleWhenDone(flip, resizeEffects);
    }

    document.addEventListener("pointermove", e => {
        if (bodyEl.dataset.state !== "closed" || REDUCED || e.pointerType !== "mouse") return;
        volume.style.setProperty("--pitch", (innerHeight/2 - e.clientY) * 6 / innerHeight + "deg");
        volume.style.setProperty("--yaw", (e.clientX - innerWidth/2) * 7 / innerWidth + "deg");
    }, {passive:true});
    const fullScreen = document.getElementById("fullScreen");
    fullScreen.hidden = !document.fullscreenEnabled;
    fullScreen.addEventListener("click", async () => {
        try {
            if (document.fullscreenElement) await document.exitFullscreen();
            else await document.documentElement.requestFullscreen();
        } catch (_) { showToast("当前浏览器暂时无法全屏"); }
    });
    document.addEventListener("fullscreenchange", () => {
        fullScreen.setAttribute("aria-pressed", String(!!document.fullscreenElement));
        fullScreen.title = document.fullscreenElement ? "退出全屏" : "全屏阅读";
    });
    promptBtn.addEventListener("click", () => openFromCover());
    sizeBook();

    function buildNavUI() {
        if (tocListEl) {
            tocListEl.innerHTML = SPREADS.map((s, i) => `<button type="button" class="im-toc-item${i === 0 ? " is-active" : ""}" data-toc="${i}"><span class="im-toc-num">${pad(i)}</span><span>${esc(s.title)}</span></button>`).join("");
            tocListEl.querySelectorAll("[data-toc]").forEach((b) => b.addEventListener("click", () => { stopAutoFlip(); closeToc(); goToSpread(Number(b.dataset.toc)); }));
        }
    }

    function openToc() {
        if (state.opening) return;
        stopAutoFlip();
        document.getElementById("journalStats").textContent =
            `相识 ${STATS.meetDays} 天，相爱 ${STATS.days} 天 · 走过 ${STATS.places} 处\n珍藏 ${STATS.photos} 张相片，写下 ${STATS.words} 余字`;
        tocBackdrop.classList.add("is-open");
        tocBackdrop.setAttribute("aria-hidden","false");
        tocBtn.setAttribute("aria-expanded","true");
        tocListEl.querySelector("[aria-current]")?.focus();
    }
    function closeToc() {
        tocBtn.focus({preventScroll:true});
        tocBackdrop.classList.remove("is-open");
        tocBackdrop.setAttribute("aria-hidden","true");
        tocBtn.setAttribute("aria-expanded","false");
    }
    tocBtn?.addEventListener("click", () => tocBackdrop?.classList.contains("is-open") ? closeToc() : openToc());
    document.getElementById("imProgressBtn")?.addEventListener("click", openToc);
    document.getElementById("imTocClose")?.addEventListener("click", closeToc);
    tocBackdrop?.addEventListener("click", (e) => { if (e.target === tocBackdrop) closeToc(); });

    const autoBtn = document.getElementById("imAutoBtn");
    function stopAutoFlip() {
        state.autoOn = false; clearInterval(state.autoTimer); state.autoTimer = null;
        autoBtn.setAttribute("aria-pressed", "false");
    }
    function startAutoFlip() {
        if (state.opening) return;
        if (state.index === total) goToSpread(1);
        if (!musicMuted && audioMain && audioMain.paused && (!audioXmas || audioXmas.paused)) startAudio("main");
        state.autoOn = true;
        autoBtn.setAttribute("aria-pressed", "true");

        showToast("自动翻阅已开启，画完花园再翻页");
        clearInterval(state.autoTimer);
        state.autoTimer = setInterval(() => {
            if (!state.autoOn || state.opening || fx.garden?.hold || tocBackdrop.classList.contains("is-open")) return;
            if (pavModal?.classList.contains("is-open") || lbEl?.classList.contains("is-open")) return;
            const intro=spreadBody.querySelector(".gift-prelude");
            if (intro) { intro.click(); return; }
            if (state.index === 1 && state.seasonNote < homeNotes.length-1) {
                spreadBody.querySelector("#roadNote").click();
                return;
            }
            if (state.index === 6 && state.triumphIdx < RIDGE_NOTES.length - 1) {
                spreadBody.querySelectorAll("[data-ti]")[state.triumphIdx + 1].click();
                return;
            }
            if (state.index >= SPREADS.length - 1) { stopAutoFlip(); showToast("整本 2026 印象手账已翻阅完毕"); return; }
            goToSpread(state.index + 1);
        }, 9000);
    }
    autoBtn?.addEventListener("click", () => state.autoOn ? stopAutoFlip() : startAutoFlip());

    // 绑定开书、合书、翻页与触屏滑动
    closedRig?.addEventListener("click", () => openFromCover(1));
    closedRig?.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openFromCover(1); } });
    closeBtn.addEventListener("click", closeToCover);
    document.getElementById("imDogearPrev").addEventListener("click", () => prevBtn.click());
    document.getElementById("imDogearNext").addEventListener("click", () => nextBtn.click());
    // A detail selected on the first page sits below the fold on a phone.
    openBook.addEventListener("click", e => {
        if (!singlePage.matches || !e.target.closest("[data-hi],[data-mi],#imHimPrev,#imHimNext,[data-si],[data-ms],[data-ei]")) return;
        const page = spreadBody;
        requestAnimationFrame(() => {
            if (page !== spreadBody) return;
            const second = page.querySelector(".im-page-r");
            if (second) page.scrollTo({top:second.offsetTop,behavior:REDUCED ? "instant" : "smooth"});
        });
    }, true);
    prevBtn.addEventListener("click", () => { stopAutoFlip(); goToSpread(state.index - 1); });
    nextBtn.addEventListener("click", () => { stopAutoFlip(); goToSpread(state.index + 1); });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Tab") {
            const dialog = [lbEl,pavModal,tocBackdrop].find(el => el.classList.contains("is-open"));
            if (!dialog) return;
            const controls = dialog.querySelectorAll("button:not(:disabled), a[href]");
            const first = controls[0], last = controls[controls.length - 1];
            if (!dialog.contains(document.activeElement) || document.activeElement === (e.shiftKey ? first : last)) {
                e.preventDefault();
                (e.shiftKey ? last : first).focus();
            }
            return;
        }
        if (e.key === "Escape") {
            if (lbEl?.classList.contains("is-open")) closeLightbox();
            else if (pavModal?.classList.contains("is-open")) closePavilion();
            else if (tocBackdrop?.classList.contains("is-open")) closeToc();
            else if (!document.fullscreenElement) closeToCover();
            return;
        }
        if (lbEl?.classList.contains("is-open")) {
            if (e.key === "ArrowLeft") document.getElementById("imLbPrev")?.click();
            else if (e.key === "ArrowRight") document.getElementById("imLbNext")?.click();
            return;
        }
        if (pavModal?.classList.contains("is-open")) {
            if (pavModal.dataset.folio === "birthday") {
                if (e.key === "ArrowLeft") document.getElementById("imLkPrev")?.click();
                if (e.key === "ArrowRight") document.getElementById("imLkNext")?.click();
            }
            return;
        }
        if (tocBackdrop?.classList.contains("is-open")) return;
        if (e.key === "ArrowRight" || e.key === "PageDown") { stopAutoFlip(); goToSpread(state.index + 1); }
        else if (e.key === "ArrowLeft" || e.key === "PageUp") { stopAutoFlip(); goToSpread(state.index - 1); }
    });

    // 移动端左右滑动翻页
    let tx0 = 0, ty0 = 0, tOn = false;
    sceneEl?.addEventListener("touchstart", (e) => {
        tOn = e.touches.length === 1 && !e.target.closest(".pinwheel");
        if (tOn) { tx0=e.touches[0].clientX; ty0=e.touches[0].clientY; }
    }, { passive:true });
    sceneEl?.addEventListener("touchend", (e) => {
        if (!tOn || !e.changedTouches.length) return;
        tOn = false;
        const dx = e.changedTouches[0].clientX - tx0, dy = e.changedTouches[0].clientY - ty0;
        if (Math.abs(dx) > 58 && Math.abs(dx) > Math.abs(dy) * 1.45) {
            stopAutoFlip();
            if (dx < 0) goToSpread(state.index + 1); else goToSpread(state.index - 1);
        }
    }, { passive: true });

    let resT = null, viewportW = innerWidth, viewportH = innerHeight;
    let wasSingle = singlePage.matches;
    window.addEventListener("resize", () => {
        const layoutChanged = wasSingle !== singlePage.matches;
        if (!layoutChanged && viewportW === innerWidth && viewportH === innerHeight) return;
        // Safari can resize as its bars move. Only a change in the number of
        // visible pages invalidates the current turn and its paper geometry.
        wasSingle = singlePage.matches;
        viewportW = innerWidth;
        viewportH = innerHeight;
        if (layoutChanged && state.opening) resetMotion();
        sizeBook();
        clearTimeout(resT);
        resT = setTimeout(() => {
            initAmbient();
            resizeEffects();
        }, 90);
    });

    // ==================== 唯一主渲染循环 ====================
    let lastTs = performance.now(), hidden = false;
    document.addEventListener("visibilitychange", () => { hidden = document.hidden; if (hidden) fx.garden?.frame(0,true); lastTs = performance.now(); });

    function frame(now) {
        requestAnimationFrame(frame);
        if (hidden) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
        lastTs = now;
        const sec = now * 0.001;

        renderAmbient(dt, sec);
        if (fx.qixi) {
            fx.qixi.frame(sec);
        } else if (fx.lokta && pavModal?.classList.contains("is-open")) {
            renderLoktaFx(dt);
        } else {
            fx.garden?.frame(dt, state.opening || tocBackdrop.classList.contains("is-open"));
            if (fx.spread) renderSpreadPaint(dt);
            if (fx.fw) renderFireworksFx(dt, sec);
        }
    }

    // ==================== 启动初始化 ====================
    initAmbient();
    buildNavUI();

    function syncFromHash() {
        const hash = String(location.hash || "");
        const pm = /^#p=(\d+)$/.exec(hash);
        if (pm) {
            const idx = Math.max(0, Math.min(SPREADS.length - 1, Number(pm[1])));
            if (idx > 0) goToSpread(idx, { instant: true, force: true, keepHash: true }); else closeToCover();
        } else if (hash === "#nepal") {
            goToSpread(8, { instant: true, force: true, keepHash: true });
            setTimeout(() => openPavilion("birthday", 0), 220);
        } else {
            if (state.index) closeToCover();
            syncChrome();
        }
    }

    window.addEventListener("hashchange", syncFromHash);
    syncFromHash();

    requestAnimationFrame(frame);
})();
