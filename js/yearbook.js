/**
 * 2026 年度放映 · 六幕沉浸式交互编排 (yearbook.js)
 * ----------------------------------------------------------------------
 * 读取 CONFIG / THEMES / ALBUM_PHOTOS，驱动：
 *   - 实时光影情绪切换（WebGL 星云 + 四季粒子 + 水母焦散）
 *   - 序幕超空间穿越 + Web Audio 音频频谱联动 + 实时相爱时钟
 *   - 第一幕 3D 弧形悬浮记忆星环画廊
 *   - 第二幕 四季完整长卷 + 多图物理惯性拍立得叠卡 + 下半年自动扩展位
 *   - 第三幕 星空航线足迹地图 + 航线流星重演
 *   - 第四幕 年度之最 + 全息证据馆 + 秘密暗号彩蛋（轮椅 / 论文致谢 / 小朋友）
 *   - 终幕   3D 火漆情书拆封 + 2027 放飞孔明灯 + 交互式物理烟花盛典
 */
(function () {
    "use strict";

    const PARAMS = new URLSearchParams(location.search);
    const CFG = (typeof CONFIG !== "undefined" && CONFIG) ? CONFIG : {};
    const THEME_MAP = (typeof THEMES !== "undefined" && THEMES) ? THEMES : {};
    const PHOTO_META = (typeof ALBUM_PHOTOS !== "undefined" && ALBUM_PHOTOS) ? ALBUM_PHOTOS : {};
    const U = window.YearbookUniverse || {};
    const REDUCED = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    const DEFAULTS = {
        year: 2026,
        title: "2026 · 我们的年度报告",
        subtitle: "从顾村公园的第一张照片，到跨年夜的最后一句晚安",
        openButton: "戴上耳机 · 开启我们的 2026",
        intro: [
            "2026 年，我们把别人的好几年，过成了自己的一个四季。",
            "以下是我们这一年的全部珍藏，请查收。"
        ],
        chapters: [
            { title: "相遇", note: "所有伟大的故事，都有一个看似寻常的开头。", months: [1, 3] },
            { title: "春天", note: "樱花落了你满身，我牵到了你的手。", months: [4, 5] },
            { title: "夏天", note: "留给盛夏的萤火与晚风。", months: [6, 8] },
            { title: "秋天", note: "留给秋日的落叶与远行。", months: [9, 11] },
            { title: "冬天", note: "留给初雪，以及我们的第一个跨年。", months: [12, 12] }
        ],
        photoStrip: [],
        quotes: [],
        highlights: [],
        keywords: [],
        wishes: [],
        finale: { title: "新年快乐", subtitle: "2027，也请多指教", letter: "", signature: "爱你的我" },
        countdown: { target: "2027-01-01T00:00:00", unlockAt: "" },
        music: ""
    };

    const yb = CFG.yearbook || {};
    const SETTINGS = Object.assign({}, DEFAULTS, yb);
    SETTINGS.finale = Object.assign({}, DEFAULTS.finale, yb.finale || {});
    SETTINGS.countdown = Object.assign({}, DEFAULTS.countdown, yb.countdown || {});
    SETTINGS.chapters = Array.isArray(yb.chapters) && yb.chapters.length ? yb.chapters : DEFAULTS.chapters;

    const YEAR = Number(SETTINGS.year) || 2026;
    const PREVIEW = PARAMS.get("preview") === "1";
    const DAY_MS = 86400000;

    // ==================== 日期 & 文本工具 ====================
    function parseDate(value) {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || "").trim());
        if (!m) return new Date(NaN);
        return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    }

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

    const DEBUG_NOW = parseDateTime(PARAMS.get("now"));
    const NOW_OFFSET = DEBUG_NOW ? DEBUG_NOW.getTime() - Date.now() : 0;
    function getNow() { return new Date(Date.now() + NOW_OFFSET); }
    function pad(n) { return String(Math.max(0, Math.floor(n))).padStart(2, "0"); }

    function esc(v) {
        return String(v == null ? "" : v)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function cleanText(v) {
        return String(v == null ? "" : v)
            .replace(/<\/?br\s*\/?>/gi, "\n")
            .replace(/<\/(p|div)>/gi, "\n")
            .replace(/<[^>]+>/g, "")
            .replace(/&nbsp;/g, " ")
            .trim();
    }

    function paragraphsHtml(v) {
        return cleanText(v)
            .split(/\n+/)
            .map((line) => line.trim())
            .filter(Boolean)
            .map((line) => `<p>${esc(line)}</p>`)
            .join("");
    }

    // ==================== 自适应性能档位（车机 / 手机 / 弱网 / 桌面端全兼容） ====================
    const PERF_OVERRIDE = PARAMS.get("perf");
    const CONN = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const IS_SLOW_NET = !!(CONN && (CONN.saveData || /(^|-)(slow-2g|2g|3g)$/i.test(String(CONN.effectiveType || ""))));
    let perfTier = (PERF_OVERRIDE === "high" || PERF_OVERRIDE === "balanced" || PERF_OVERRIDE === "lite")
        ? PERF_OVERRIDE
        : (U.INITIAL_QUALITY || (REDUCED ? "lite" : "high"));
    document.documentElement.dataset.perf = perfTier;

    function getCanvasDpr() {
        const raw = window.devicePixelRatio || 1;
        if (perfTier === "lite") return Math.min(raw, 1.0);
        if (perfTier === "balanced") return Math.min(raw, 1.25);
        return Math.min(raw, 1.5);
    }

    // ==================== 智能高清 WebP + 弱网缩略图解析与平滑渐显 ====================
    function originalPath(src) {
        return String(src || "").trim().replace(/^images\/thumbs\//, "images/");
    }

    function thumbPath(src) {
        const orig = originalPath(src);
        if (!orig || orig.indexOf("images/") !== 0) return orig;
        if (orig.indexOf("images/journal/") === 0 && orig.indexOf("images/journal/thumbs/") !== 0) {
            return "images/journal/thumbs/" + orig.slice("images/journal/".length);
        }
        const name = orig.slice("images/".length).split("/").pop();
        return "images/thumbs/" + name;
    }

    function hdPath(src) {
        const orig = originalPath(src);
        const info = PHOTO_META[orig];
        if (info && info[2]) return info[2];
        return orig || String(src || "");
    }

    function applySmartImage(img, src, opts = {}) {
        const orig = originalPath(src);
        const hd = hdPath(src);
        const th = thumbPath(src);
        // 车机弱网或 lite 档位下的小卡片优先秒开缩略图，点进灯箱大图仍加载 1600px 高清 WebP
        const useThumb = !!(opts.preferThumb || (opts.smallCard && (perfTier === "lite" || IS_SLOW_NET)));
        const chain = useThumb
            ? [th, hd, orig, src]
            : [hd, orig, th, src];
        const unique = chain.filter((item, idx) => item && chain.indexOf(item) === idx);
        const info = PHOTO_META[orig];
        if (info && info[0] && info[1] && !opts.noSize) {
            img.width = info[0];
            img.height = info[1];
        }
        img.decoding = "async";
        if (opts.lazy) img.loading = "lazy";
        img.classList.add("yb-img-fade");
        img.classList.remove("is-loaded");
        const markLoaded = () => img.classList.add("is-loaded");
        img.onload = markLoaded;
        let i = 0;
        img.onerror = function () {
            i++;
            if (i < unique.length) img.src = unique[i];
            else {
                img.onerror = null;
                markLoaded();
            }
        };
        img.src = unique[0] || "";
        if (img.complete && img.naturalWidth > 0) markLoaded();
    }

    function imagesOf(item) {
        if (!item || !item.img) return [];
        return (Array.isArray(item.img) ? item.img : [item.img])
            .filter((s) => typeof s === "string" && s.trim());
    }

    // ==================== 故事主题 → 氛围映射 ====================
    const THEME_TO_MOOD = {
        sakura:       { mood: "sakura",     label: "初春樱雪 · 浪漫落英" },
        campus:       { mood: "sakura",     label: "上理红砖 · 初春微风" },
        confession:   { mood: "confession", label: "3.13 告白日 · 心动频率" },
        zoo:          { mood: "amber",      label: "动物园 · 快乐日常" },
        aquarium:     { mood: "aquarium",   label: "深海梦境 · 长生不老的水母" },
        tianzifang:   { mood: "amber",      label: "田子坊 · 循此苦旅终抵群星" },
        farmstay:     { mood: "amber",      label: "春日午后 · 烟火人间" },
        talkshow:     { mood: "amber",      label: "南京路 · 放声大笑的夜晚" },
        disney:       { mood: "disney",     label: "童话城堡 · 公主殿下" },
        disneyGarden: { mood: "disney",     label: "迪士尼花园 · 朝向盛开" },
        fireworks:    { mood: "disney",     label: "城堡烟花 · 眼瞳里的光亮" },
        island:       { mood: "island",     label: "山海之间 · 花鸟岛海风" },
        spring:       { mood: "sakura",     label: "春天 · 万物复苏" },
        summer:       { mood: "summer",     label: "盛夏 · 流萤与晚风" },
        autumn:       { mood: "autumn",     label: "金秋 · 落叶与远行" },
        winter:       { mood: "winter",     label: "初冬 · 初雪与跨年" },
        firstYear:    { mood: "finale",     label: "第一年 · 永久珍藏" }
    };

    function moodForTheme(themeKey) {
        return THEME_TO_MOOD[themeKey] || { mood: "cosmos", label: "2026 · 星河放映" };
    }

    // ==================== 数据派生 ====================
    const START_DATE = parseDate(CFG.startDate);
    const ALL_STORIES = Array.isArray(CFG.story) ? CFG.story : [];
    const YEAR_STORIES = ALL_STORIES
        .filter((item) => {
            if (!item || item.draft) return false;
            const d = parseDate(item.date);
            return !isNaN(d.getTime()) && d.getFullYear() === YEAR;
        })
        .sort((a, b) => parseDate(a.date) - parseDate(b.date));

    const FOOTPRINTS = (Array.isArray(CFG.footprints) ? CFG.footprints : [])
        .filter((f) => f && Number.isFinite(Number(f.lat)) && Number.isFinite(Number(f.lng)));

    const COUNTDOWN_TARGET = parseDateTime(SETTINGS.countdown.target) || new Date(YEAR + 1, 0, 1, 0, 0, 0);
    const UNLOCK_AT = parseDateTime(SETTINGS.countdown.unlockAt);
    function isLocked() { return !!(UNLOCK_AT && !PREVIEW && getNow() < UNLOCK_AT); }

    function collectStats() {
        const now = getNow();
        const start = isNaN(START_DATE.getTime()) ? new Date(YEAR, 0, 1) : START_DATE;
        const days = Math.max(0, dayDiff(start, now));

        const imgs = new Set();
        const addImg = (s) => { if (typeof s === "string" && s.trim()) imgs.add(originalPath(s)); };
        YEAR_STORIES.forEach((s) => imagesOf(s).forEach(addImg));
        (CFG.heartbeatMoments || []).forEach((m) => addImg(m && m.img));
        FOOTPRINTS.forEach((f) => (f.photos || []).forEach(addImg));
        (SETTINGS.secondHalfAtlas || []).forEach((f) => (f && f.photos || []).forEach(addImg));
        if (SETTINGS.specialFeatures) {
            (SETTINGS.specialFeatures.qixi && SETTINGS.specialFeatures.qixi.photos || []).forEach(addImg);
            (SETTINGS.specialFeatures.blessing && SETTINGS.specialFeatures.blessing.photos || []).forEach(addImg);
        }
        if (SETTINGS.triumphPhotos && typeof SETTINGS.triumphPhotos === "object") {
            Object.values(SETTINGS.triumphPhotos).forEach(addImg);
        }
        if (SETTINGS.herYear && Array.isArray(SETTINGS.herYear.stars)) {
            SETTINGS.herYear.stars.forEach((st) => addImg(st && st.img));
        }
        (CFG.photos || []).forEach((p) => addImg(p && (p.src || p)));

        const texts = [];
        YEAR_STORIES.forEach((s) => texts.push(s.desc || "", s.title || ""));
        (CFG.loveLetters || []).forEach((l) => texts.push(l && l.content || ""));
        (CFG.meaningToMe || []).forEach((m) => texts.push(m && m.content || ""));
        (CFG.milestones || []).forEach((m) => texts.push(m && m.quote || "", m && m.desc || ""));
        if (SETTINGS.finale && SETTINGS.finale.letter) texts.push(SETTINGS.finale.letter);
        const words = texts.join("").replace(/<[^>]+>/g, "").replace(/[\s\u3000]/g, "").length;

        return { days, places: FOOTPRINTS.length, photos: imgs.size, words };
    }

    const STATS = collectStats();

    // ==================== Toast 轻提示 ====================
    const toastEl = document.getElementById("ybToast");
    let toastTimer = null;
    function showToast(msg, duration = 2600) {
        if (!toastEl) return;
        toastEl.textContent = msg;
        toastEl.classList.add("is-show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove("is-show"), duration);
    }

    // ==================== 初始化三大视觉特效引擎 ====================
    const cosmosEngine = U.CosmosShaderEngine ? new U.CosmosShaderEngine(document.getElementById("ybCosmos")) : null;
    const atmoEngine = U.MoodAtmosphereEngine ? new U.MoodAtmosphereEngine(document.getElementById("ybAtmosphere")) : null;
    const fwEngine = U.FireworksLanternEngine ? new U.FireworksLanternEngine(document.getElementById("ybFireworksCanvas")) : null;

    let currentMood = "cosmos";
    const moodLabelEl = document.getElementById("ybMoodLabel");

    function applyMood(mood, label) {
        if (mood && mood !== currentMood) {
            currentMood = mood;
            document.body.dataset.mood = mood;
            if (cosmosEngine) cosmosEngine.setMood(mood);
            if (atmoEngine) atmoEngine.setMood(mood);
        }
        if (label && moodLabelEl && moodLabelEl.textContent !== label) {
            moodLabelEl.textContent = label;
        }
    }

    // ==================== 双轨音频引擎（《新年快乐》↔《Jingle Bells》）+ Web Audio 频谱联动 ====================
    const audioEl = document.getElementById("ybAudio");
    const xmasAudioEl = document.getElementById("ybXmasAudio");
    const musicBtn = document.getElementById("ybMusicBtn");
    const musicText = document.getElementById("ybMusicText");
    const eqBars = document.querySelectorAll("#ybEq i");
    let audioCtx = null;
    let analyser = null;
    let freqData = null;
    let xmasSourceLinked = false;
    let activeAudioMode = "main"; // "main" | "christmas"
    const audioFadeRafs = { main: null, christmas: null };

    function resolveMusicSrc() {
        const custom = String(SETTINGS.music || "").trim();
        if (custom) return custom;
        if (CFG.music && typeof CFG.music === "object") return CFG.music.main || "";
        return typeof CFG.music === "string" ? CFG.music : "";
    }

    function resolveXmasMusicSrc() {
        const xCfg = SETTINGS.christmas && typeof SETTINGS.christmas === "object" ? SETTINGS.christmas : {};
        return String(xCfg.music || "audio/jingle-bells.mp3").trim();
    }

    function getActiveAudio() {
        return activeAudioMode === "christmas" && xmasAudioEl ? xmasAudioEl : audioEl;
    }

    function initAudioAnalyser() {
        // file:// 下 MediaElementSource 可能会静默跨域音频，因此仅在 http/https 下挂载 Analyser
        if (location.protocol === "file:") return;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!audioCtx && audioEl) {
            try {
                audioCtx = new AC();
                const source = audioCtx.createMediaElementSource(audioEl);
                analyser = audioCtx.createAnalyser();
                analyser.fftSize = 64;
                analyser.smoothingTimeConstant = 0.82;
                source.connect(analyser);
                analyser.connect(audioCtx.destination);
                freqData = new Uint8Array(analyser.frequencyBinCount);
            } catch (_) {
                analyser = null;
            }
        }
        if (audioCtx && analyser && xmasAudioEl && !xmasSourceLinked) {
            try {
                const xSource = audioCtx.createMediaElementSource(xmasAudioEl);
                xSource.connect(analyser);
                xmasSourceLinked = true;
            } catch (_) {
                xmasSourceLinked = true;
            }
        }
    }

    function fadeElementVolume(el, key, target, ms = 1200, onDone) {
        if (!el) return;
        cancelAnimationFrame(audioFadeRafs[key]);
        const startVol = Number.isFinite(el.volume) ? el.volume : 0;
        const startTime = performance.now();
        function step(now) {
            const t = Math.min(1, (now - startTime) / ms);
            el.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * t));
            if (t < 1) {
                audioFadeRafs[key] = requestAnimationFrame(step);
            } else if (typeof onDone === "function") {
                onDone();
            }
        }
        audioFadeRafs[key] = requestAnimationFrame(step);
    }

    function fadeVolume(target, ms = 1400) {
        fadeElementVolume(audioEl, "main", target, ms);
    }

    function syncMusicUI(playing) {
        if (musicBtn) {
            musicBtn.setAttribute("aria-pressed", String(playing));
            musicBtn.setAttribute("aria-label", playing ? "暂停背景音乐" : "播放背景音乐");
            if (activeAudioMode === "christmas") {
                musicBtn.title = playing ? "正在播放：圣诞彩蛋 · Jingle Bells" : "播放圣诞配乐：Jingle Bells";
            } else {
                musicBtn.title = playing ? "正在播放：小虎队 & 忧欢派对 - 新年快乐" : "播放背景音乐：新年快乐";
            }
        }
        if (musicText) {
            musicText.textContent = playing
                ? (activeAudioMode === "christmas" ? "圣诞曲" : "播放中")
                : "配乐";
        }
        const xmasToggleBtn = document.getElementById("ybXmasMusicToggleBtn");
        if (xmasToggleBtn) {
            xmasToggleBtn.textContent = activeAudioMode === "christmas"
                ? "♪ 切回《新年快乐》"
                : "🔔 切换圣诞曲《Jingle Bells》";
        }
    }

    let musicNotified = false;

    function startMusic() {
        const src = resolveMusicSrc();
        if (!audioEl || !src) return;
        activeAudioMode = "main";
        if (xmasAudioEl && !xmasAudioEl.paused) {
            fadeElementVolume(xmasAudioEl, "christmas", 0, 520, () => xmasAudioEl.pause());
        }
        if (!audioEl.getAttribute("src")) {
            audioEl.setAttribute("src", src);
            audioEl.volume = 0.01;
        }
        initAudioAnalyser();
        if (audioCtx && audioCtx.state === "suspended") {
            audioCtx.resume().catch(() => {});
        }
        audioEl.play().then(() => {
            syncMusicUI(true);
            fadeElementVolume(audioEl, "main", 0.55, 1400);
            if (!musicNotified && src.indexOf("xinniankuaile") !== -1) {
                musicNotified = true;
                showToast("♪ 正在播放：小虎队 & 忧欢派对 · 《新年快乐》", 3200);
            }
        }).catch(() => {
            syncMusicUI(false);
        });
    }

    function switchToChristmasMusic(silentToast) {
        const src = resolveXmasMusicSrc();
        if (!xmasAudioEl || !src) return;
        activeAudioMode = "christmas";
        if (xmasAudioEl.getAttribute("src") !== src) {
            xmasAudioEl.setAttribute("src", src);
        }
        // 在用户点击手势内同步发起 play()，保证 iOS Safari / 微信移动端 100% 出声
        initAudioAnalyser();
        if (audioCtx && audioCtx.state === "suspended") {
            audioCtx.resume().catch(() => {});
        }
        if (audioEl && !audioEl.paused) {
            fadeElementVolume(audioEl, "main", 0, 620, () => audioEl.pause());
        }
        try { xmasAudioEl.currentTime = 0; } catch (_) {}
        xmasAudioEl.volume = 0.02;
        xmasAudioEl.play().then(() => {
            syncMusicUI(true);
            fadeElementVolume(xmasAudioEl, "christmas", 0.62, 950);
            if (!silentToast) {
                const title = (SETTINGS.christmas && SETTINGS.christmas.musicTitle) || "Jingle Bells";
                showToast(`🔔 圣诞彩蛋已开启 · 正在播放《${title}》`, 3600);
            }
        }).catch(() => {
            syncMusicUI(false);
        });
    }

    function toggleMusic() {
        const cur = getActiveAudio();
        if (!cur) return;
        if (cur.paused) {
            if (activeAudioMode === "christmas") {
                initAudioAnalyser();
                if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
                cur.play().then(() => {
                    syncMusicUI(true);
                    fadeElementVolume(cur, "christmas", 0.62, 800);
                }).catch(() => syncMusicUI(false));
            } else {
                startMusic();
            }
        } else {
            cur.pause();
            syncMusicUI(false);
        }
    }

    if (xmasAudioEl && resolveXmasMusicSrc()) {
        xmasAudioEl.setAttribute("src", resolveXmasMusicSrc());
    }

    if (musicBtn) {
        if (!resolveMusicSrc() && !resolveXmasMusicSrc()) musicBtn.hidden = true;
        else musicBtn.addEventListener("click", toggleMusic);
    }

    function sampleAudioPulse(time) {
        const cur = getActiveAudio();
        if (!cur || cur.paused) return 0;
        if (analyser && freqData) {
            analyser.getByteFrequencyData(freqData);
            let sum = 0;
            for (let i = 1; i <= 10; i++) sum += freqData[i];
            const energy = sum / (10 * 255);
            eqBars.forEach((bar, idx) => {
                const v = freqData[2 + idx * 3] / 255;
                bar.style.height = `${Math.round(3 + v * 11)}px`;
            });
            return energy;
        }
        // 拟真温柔韵律呼吸（file:// 兜底）
        return 0.25 + 0.2 * Math.sin(time * 2.1) + 0.1 * Math.sin(time * 4.3);
    }

    // ==================== 序幕渲染与实时相爱时钟 ====================
    function setupPrologue() {
        const cleanTitle = String(SETTINGS.title || "").replace(/^[0-9]{4}\s*[·.]?\s*/, "").replace(/我们的年度报告/, "从顾村公园开始的日子");
        document.title = `${YEAR} · ${cleanTitle || "从顾村公园开始的日子"}｜致蕊蕊`;
        const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

        setEl("ybBrandText", `${YEAR} · 致蕊蕊的放映厅`);
        setEl("ybKickerYear", String(YEAR));
        setEl("ybHeroYear", String(YEAR));
        setEl("ybEnterMeta", `${YEAR}.02.28 — 今夜${PREVIEW ? " · 预览模式" : " · 建议开启声音沉浸观看"}`);

        const enterWrap = document.getElementById("ybEnterWrap");
        const lockedBox = document.getElementById("ybLockedBox");
        const scrollCue = document.getElementById("ybScrollCue");

        function syncLock() {
            const locked = isLocked();
            if (enterWrap) enterWrap.hidden = locked;
            if (lockedBox) lockedBox.hidden = !locked;
            if (scrollCue) scrollCue.hidden = locked;
            document.body.style.overflow = locked ? "hidden" : "";
            if (locked && UNLOCK_AT) {
                const diff = Math.max(0, UNLOCK_AT - getNow());
                const sec = Math.floor(diff / 1000);
                const d = Math.floor(sec / 86400);
                const h = Math.floor((sec % 86400) / 3600);
                const m = Math.floor((sec % 3600) / 60);
                const s = sec % 60;
                setEl("ybLockLeft", d > 0 ? `${d} 天 ${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(h)}:${pad(m)}:${pad(s)}`);
            }
        }
        syncLock();

        // 实时相爱时钟（直接融进诗行主标题与下方轻盈星尘细字）
        function updateLoveClock() {
            const now = getNow();
            const start = isNaN(START_DATE.getTime()) ? new Date(YEAR, 2, 13) : START_DATE;
            const diffMs = Math.max(0, now.getTime() - start.getTime());
            const totalSec = Math.floor(diffMs / 1000);
            const daysStr = String(Math.floor(totalSec / 86400));
            setEl("ybLiveDays", daysStr);
            setEl("ybEnterDays", daysStr);
            setEl("ybLiveHours", pad(Math.floor((totalSec % 86400) / 3600)));
            setEl("ybLiveMins", pad(Math.floor((totalSec % 3600) / 60)));
            setEl("ybLiveSecs", pad(totalSec % 60));
            syncLock();
        }
        updateLoveClock();
        setInterval(updateLoveClock, 500);

        // 仪式开启按钮：音频唤醒 + 星河超空间穿越 + 平滑滑入第一幕
        const enterBtn = document.getElementById("ybEnterBtn");
        if (enterBtn) {
            enterBtn.addEventListener("click", (e) => {
                startMusic();
                if (cosmosEngine) cosmosEngine.triggerWarp(1.0);
                if (atmoEngine) {
                    const rect = enterBtn.getBoundingClientRect();
                    atmoEngine.burstAt(rect.left + rect.width / 2, rect.top + rect.height / 2, {
                        count: 54,
                        colors: ["#fff3d1", "#e6c682", "#f2a8bc", "#ffffff"]
                    });
                }
                setTimeout(() => {
                    const target = document.getElementById("act-her") || document.getElementById("act-gallery");
                    if (target) target.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" });
                }, REDUCED ? 0 : 480);
            });
        }
    }

    // ==================== 第一幕：统计数字 & 3D 记忆星环 ====================
    let orbitState = {
        items: [],
        cards: [],
        angle: 0,
        targetAngle: 0,
        velocity: 0,
        dragging: false,
        hovered: false,
        lastX: 0,
        dragDist: 0,
        activeIndex: 0
    };

    function inferDateFromSrc(src) {
        const m = String(src || "").match(/(?:^|[^0-9])(20[2-3]\d)(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?:[^0-9]|$)/);
        return m ? `${m[1]}.${m[2]}.${m[3]}` : "";
    }

    function resolvePhotoMeta(src) {
        const orig = originalPath(src);
        const hb = (CFG.heartbeatMoments || []).find((m) => m && m.img && originalPath(m.img) === orig);
        const story = YEAR_STORIES.find((s) => imagesOf(s).some((im) => originalPath(im) === orig)) ||
            (CFG.story || []).find((s) => s && !s.draft && imagesOf(s).some((im) => originalPath(im) === orig));
        if (hb) {
            return {
                date: story ? story.date.replace(/-/g, ".") : (inferDateFromSrc(orig) || String(YEAR)),
                title: hb.text || (story ? story.title : "")
            };
        }
        if (CFG.album && CFG.album.coverPhoto && originalPath(CFG.album.coverPhoto) === orig) {
            return {
                date: inferDateFromSrc(orig) || `${YEAR}.05.29`,
                title: CFG.album.photoCaption || "花鸟岛海边的我们"
            };
        }
        if (story) {
            return {
                date: story.date.replace(/-/g, "."),
                title: story.title || ""
            };
        }
        const ms = (CFG.milestones || []).find((m) => m && m.img && originalPath(m.img) === orig);
        if (ms) {
            return {
                date: inferDateFromSrc(orig) || String(YEAR),
                title: ms.title || ms.desc || ""
            };
        }
        return {
            date: inferDateFromSrc(orig) || String(YEAR),
            title: `${YEAR} 的温柔瞬间`
        };
    }

    function buildOrbitItems() {
        const pool = [];
        const seen = new Set();
        const push = (src, date, title) => {
            const orig = originalPath(src);
            if (!orig || seen.has(orig)) return;
            seen.add(orig);
            pool.push({ src: orig, date: date || String(YEAR), title: cleanText(title || "") });
        };

        // 若后台「年度总结 → 记忆星环照片（photoStrip）」手动指定了照片，严格按指定顺序展示（最多 12 张）
        const manualList = Array.isArray(SETTINGS.photoStrip) ? SETTINGS.photoStrip : [];
        manualList.forEach((entry) => {
            if (pool.length >= 12 || !entry) return;
            const rawSrc = typeof entry === "string" ? entry : (entry.src || entry.img || "");
            if (!rawSrc) return;
            const meta = resolvePhotoMeta(rawSrc);
            const customDate = typeof entry === "object" && entry.date ? entry.date : meta.date;
            const customTitle = typeof entry === "object" && entry.title ? entry.title : meta.title;
            push(rawSrc, customDate, customTitle);
        });
        if (pool.length > 0) return pool.slice(0, 12);

        // 留空时默认自动聚合：优先放入心动瞬间（有绝佳独白）
        (CFG.heartbeatMoments || []).forEach((m) => {
            if (!m || !m.img) return;
            const match = YEAR_STORIES.find((s) => imagesOf(s).some((im) => originalPath(im) === originalPath(m.img)));
            push(m.img, match ? match.date.replace(/-/g, ".") : (inferDateFromSrc(m.img) || `${YEAR}`), m.text);
        });
        // 补入封面合照 & 精选故事的代表帧
        if (CFG.album && CFG.album.coverPhoto) {
            push(CFG.album.coverPhoto, `${YEAR}.05.29`, CFG.album.photoCaption || "花鸟岛海边的我们");
        }
        YEAR_STORIES.forEach((s) => {
            const imgs = imagesOf(s);
            if (imgs.length) push(imgs[0], s.date.replace(/-/g, "."), s.title);
        });
        // 若还不足 12 张，从相册池均匀补足
        (CFG.photos || []).forEach((p) => {
            if (pool.length < 12 && p && (p.src || p)) {
                const rawSrc = p.src || p;
                push(rawSrc, inferDateFromSrc(rawSrc) || String(YEAR), `${YEAR} 的温柔瞬间`);
            }
        });
        return pool.slice(0, 12);
    }

    function setupAct1() {
        // Intro 文案
        const introEl = document.getElementById("ybIntroLines");
        if (introEl) {
            const lines = Array.isArray(SETTINGS.intro) ? SETTINGS.intro : [];
            introEl.innerHTML = lines.filter(Boolean).map((l) => `<p>${esc(l)}</p>`).join("");
        }

        // 数字滚屏递增动画
        const ribbon = document.getElementById("ybStatsRibbon");
        let statsAnimated = false;
        function animateStats() {
            if (statsAnimated || !ribbon) return;
            statsAnimated = true;
            ribbon.querySelectorAll("[data-count-key]").forEach((el) => {
                const target = Number(STATS[el.dataset.countKey]) || 0;
                if (REDUCED) { el.textContent = target.toLocaleString(); return; }
                const start = performance.now();
                const dur = 1400;
                function tick(now) {
                    const p = Math.min(1, (now - start) / dur);
                    const ease = 1 - Math.pow(1 - p, 4);
                    el.textContent = Math.floor(target * ease).toLocaleString();
                    if (p < 1) requestAnimationFrame(tick);
                    else el.textContent = target.toLocaleString();
                }
                requestAnimationFrame(tick);
            });
        }
        if (ribbon && "IntersectionObserver" in window) {
            const io = new IntersectionObserver((entries) => {
                if (entries[0].isIntersecting) { animateStats(); io.disconnect(); }
            }, { threshold: 0.25 });
            io.observe(ribbon);
        } else {
            animateStats();
        }

        // 构建 3D 记忆星环卡片
        const track = document.getElementById("ybOrbitTrack");
        const stage = document.getElementById("ybOrbitStage");
        if (!track || !stage) return;

        const items = buildOrbitItems();
        orbitState.items = items;
        track.innerHTML = "";

        items.forEach((item, idx) => {
            const card = document.createElement("figure");
            card.className = "yb-orbit-card";
            card.dataset.index = String(idx);
            card.dataset.cursor = "放大";

            const img = document.createElement("img");
            img.alt = item.title || "2026 回忆";
            // 3D 星环卡片仅 ~210px 宽，全部懒加载并优先轻量化缩略图，点开放大镜仍看 1600px 高清 WebP
            applySmartImage(img, item.src, { lazy: true, preferThumb: true, smallCard: true });

            const foot = document.createElement("figcaption");
            foot.className = "yb-orbit-card-date";
            foot.innerHTML = `<span>${esc(item.date)}</span><span>#${pad(idx + 1)}</span>`;

            card.append(img, foot);
            card.addEventListener("click", () => {
                if (orbitState.dragDist > 8) return;
                if (idx === orbitState.activeIndex) {
                    openLightbox(items.map((x) => ({ src: x.src, date: x.date, title: x.title })), idx);
                } else {
                    snapOrbitTo(idx);
                }
            });
            track.appendChild(card);
            orbitState.cards.push(card);
        });

        function snapOrbitTo(idx) {
            const n = orbitState.items.length;
            if (!n) return;
            const step = (Math.PI * 2) / n;
            const desired = -idx * step;
            // 找最短角距离
            let delta = desired - orbitState.targetAngle;
            while (delta > Math.PI) delta -= Math.PI * 2;
            while (delta < -Math.PI) delta += Math.PI * 2;
            orbitState.targetAngle += delta;
        }

        const prevBtn = document.getElementById("ybOrbitPrev");
        const nextBtn = document.getElementById("ybOrbitNext");
        if (prevBtn) prevBtn.addEventListener("click", () => snapOrbitTo((orbitState.activeIndex - 1 + items.length) % items.length));
        if (nextBtn) nextBtn.addEventListener("click", () => snapOrbitTo((orbitState.activeIndex + 1) % items.length));

        stage.addEventListener("mouseenter", () => { orbitState.hovered = true; });
        stage.addEventListener("mouseleave", () => { orbitState.hovered = false; });

        stage.addEventListener("pointerdown", (e) => {
            orbitState.dragging = true;
            orbitState.lastX = e.clientX;
            orbitState.dragDist = 0;
            orbitState.velocity = 0;
        });
        window.addEventListener("pointermove", (e) => {
            if (!orbitState.dragging) return;
            const dx = e.clientX - orbitState.lastX;
            orbitState.lastX = e.clientX;
            orbitState.dragDist += Math.abs(dx);
            const deltaAngle = dx * 0.0052;
            orbitState.targetAngle += deltaAngle;
            orbitState.velocity = deltaAngle;
        }, { passive: true });
        window.addEventListener("pointerup", () => {
            if (!orbitState.dragging) return;
            orbitState.dragging = false;
            orbitState.targetAngle += orbitState.velocity * 8;
        }, { passive: true });
    }

    function updateOrbitGallery(dt) {
        const n = orbitState.items.length;
        if (!n) return;
        if (!orbitState.dragging && !orbitState.hovered && !REDUCED) {
            orbitState.targetAngle -= dt * 0.13;
        }
        orbitState.angle += (orbitState.targetAngle - orbitState.angle) * Math.min(1, dt * 6.5);

        const isNarrow = window.innerWidth < 700;
        const radiusX = isNarrow ? Math.min(window.innerWidth * 0.62, 260) : Math.min(window.innerWidth * 0.42, 490);
        const radiusZ = isNarrow ? 220 : 340;
        const step = (Math.PI * 2) / n;

        let bestIdx = 0;
        let bestCos = -2;

        for (let i = 0; i < n; i++) {
            const theta = orbitState.angle + i * step;
            const sin = Math.sin(theta);
            const cos = Math.cos(theta); // 1 = 正前方中心，-1 = 背面
            if (cos > bestCos) { bestCos = cos; bestIdx = i; }

            const x = sin * radiusX;
            const z = (cos - 1) * radiusZ;
            const rotY = -sin * 34;
            const scale = 0.68 + 0.34 * ((cos + 1) * 0.5);
            const opacity = cos < -0.25 ? Math.max(0, (cos + 0.65) * 0.9) : (0.38 + 0.62 * ((cos + 1) * 0.5));
            const card = orbitState.cards[i];
            card.style.transform = `translate3d(${x.toFixed(1)}px, ${(Math.sin(theta * 2) * 8).toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${rotY.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
            card.style.opacity = opacity.toFixed(3);
            card.style.zIndex = String(Math.round((cos + 1) * 50));
            card.style.pointerEvents = cos > -0.15 ? "auto" : "none";
            card.classList.toggle("is-center", i === bestIdx);
        }

        if (bestIdx !== orbitState.activeIndex || !orbitState._captionInit) {
            orbitState.activeIndex = bestIdx;
            orbitState._captionInit = true;
            const cur = orbitState.items[bestIdx];
            const dateEl = document.getElementById("ybOrbitDate");
            const textEl = document.getElementById("ybOrbitText");
            if (dateEl) dateEl.textContent = cur.date;
            if (textEl) textEl.textContent = cur.title || "2026 的温柔记忆";
        }
    }

    // ==================== 2026 四季放映册（单模块娓娓道来全年经历，去首映化） ====================
    function getCallbackNote(item) {
        const customMap = (SETTINGS.callbackNotes && typeof SETTINGS.callbackNotes === "object") ? SETTINGS.callbackNotes : {};
        const key = `${item.date}|${cleanText(item.title)}`;
        if (customMap[key]) return customMap[key];
        if (customMap[item.date]) return customMap[item.date];

        const title = cleanText(item.title);
        const byKeyword = [
            ["老板", "当时以为只是一场普通的初春赏花，没人猜到那张野餐垫会变成我们一整年的片头。"],
            ["关公", "那天你指着枯黄草坪说夏天要再来——后来我们真的并肩走过了整个夏天。"],
            ["有一句话", `手心全是汗、说漏一半的那句话，到今天已经兑现了 ${STATS.days} 天，且仍在续费中。`],
            ["紧握你的手", "那晚在松江大学城，刚走出饭馆，你就先牵住了我的手。我好像又回到了学生时代，恨不得和你多绕几圈再回去。"],
            ["鸭子", "全网唯一在动物园认真探讨鸭子一百种做法的情侣，到年底依然是彼此最佳的干饭拍档。"],
            ["水母", "想当长生不老水母的愿望还没过期，深海蓝光里的那句约定，年底依然算数。"],
            ["苦旅", "初春在田子坊写下「循此苦旅，终抵群星」——年底回头看，我们真的做到了。"],
            ["樱花飞舞", "那半天翘班换来的漫天樱花雨，年底回头再翻，依然是 2026 含糖量最高的一帧。"],
            ["韭菜", "连割韭菜都能笑成表情包的默契，从那天起就注定了这一年怎么过都不会无聊。"],
            ["恍恍惚惚", "南京路的米线和脱口秀，是我们在上海无数个轻松夜晚的第一个样板。"],
            ["小帽子", "这顶麦秸小帽子的出场，悄悄预告了月底花鸟岛的海风名场面。"],
            ["公主", "周蕊蕊陛下巡视城堡这一章——往后每一天，你依然是这座小宇宙唯一的女主角。"],
            ["花的盛开", "向着光的方向盛开的那朵花，这一年里真的越长越明媚、越有底气了。"],
            ["烟花易逝", "那天你抱着拼图流着泪说「我就知道我没选错」——走到年底，我依然想让你一直这样笃定。"],
            ["山海之间", "花鸟岛的蓝天、灯塔和海风，把我们的初夏定格成了一首慢悠悠的诗。"],
            ["漫展", "一起逛漫展、仰头看大大机器人的午后——和你分享热爱的事，快乐总会翻倍。"],
            ["23 岁生日", "陪你在姑苏晚风里过完 23 岁生日，看你笑得比灯笼还亮，这就是夏天最甜的注脚。"],
            ["七夕", "在临港的海风与星空下度过我们的第一个七夕——镜头记录了笑脸，心里记住了温度。"],
            ["秋天", "无论去苏州还是玩剧本杀，只要你在身边，每个寻常周末都能变成好玩的冒险。"]
        ];
        const hit = byKeyword.find(([kw]) => title.includes(kw));
        if (hit) return hit[1];
        return `岁末再翻回 ${item.date.replace(/-/g, ".")} 这一帧，那些当时以为寻常的笑声，原来全都是 2026 最珍贵的收藏。`;
    }

    function setupAct2() {
        const projectorEl = document.getElementById("ybReelProjector");
        if (!projectorEl || !YEAR_STORIES.length) {
            if (projectorEl) projectorEl.hidden = true;
            return;
        }

        const seasonsWrap = document.getElementById("ybReelSeasons");
        const screenEl = document.getElementById("ybReelScreen");
        const imgEl = document.getElementById("ybReelImg");
        const shutterEl = document.getElementById("ybReelShutter");
        const stampEl = document.getElementById("ybReelStamp");
        const photoDotsEl = document.getElementById("ybReelPhotoDots");
        const badgesEl = document.getElementById("ybReelBadges");
        const epTitleEl = document.getElementById("ybReelEpTitle");
        const callbackEl = document.getElementById("ybReelCallback");
        const origBodyEl = document.getElementById("ybReelOrigBody");
        const counterEl = document.getElementById("ybReelCounter");
        const codeEl = document.getElementById("ybReelCode");
        const stripEl = document.getElementById("ybFilmstrip");
        const montageBtn = document.getElementById("ybMontageBtn");
        const montageText = document.getElementById("ybMontageText");
        const montageIcon = montageBtn ? montageBtn.querySelector(".yb-montage-icon") : null;

        const SEASON_DEFS = [
            { id: "all", label: "全年记忆", test: () => true },
            { id: "spring", label: "春 · 02–04月", test: (m) => m >= 1 && m <= 4 },
            { id: "summer", label: "夏 · 05–08月", test: (m) => m >= 5 && m <= 8 },
            { id: "autumn", label: "秋冬 · 09–12月", test: (m) => m >= 9 && m <= 12 }
        ];

        let activeSeason = "all";
        let activeList = YEAR_STORIES.slice();
        let reelIdx = 0;
        let subPhotoIdx = 0;
        let montageTimer = null;
        let montageOn = false;
        let stripCells = [];

        function triggerShutter() {
            if (!shutterEl || REDUCED) return;
            shutterEl.classList.remove("is-flashing");
            void shutterEl.offsetWidth;
            shutterEl.classList.add("is-flashing");
        }

        function showReelSubPhoto(item, idx) {
            const imgs = imagesOf(item);
            if (!imgs.length || !imgEl) return;
            subPhotoIdx = Math.max(0, Math.min(imgs.length - 1, idx));
            applySmartImage(imgEl, imgs[subPhotoIdx], { noSize: true, lazy: true });
            if (photoDotsEl) {
                Array.from(photoDotsEl.children).forEach((b, i) => b.classList.toggle("is-active", i === subPhotoIdx));
            }
        }

        function selectReelFrame(idx, opts = {}) {
            const total = activeList.length;
            if (!total) return;
            reelIdx = (idx + total) % total;
            const item = activeList[reelIdx];
            const imgs = imagesOf(item);
            const moodInfo = moodForTheme(item.theme);
            const themeObj = THEME_MAP[item.theme] || {};

            if (!opts.silent) triggerShutter();

            projectorEl.dataset.mood = moodInfo.mood;
            projectorEl.dataset.moodLabel = `四季放映册 · ${moodInfo.label}`;
            if (opts.syncMood !== false) {
                const rect = projectorEl.getBoundingClientRect();
                if (rect.top < window.innerHeight * 0.85 && rect.bottom > window.innerHeight * 0.15) {
                    applyMood(moodInfo.mood, `四季放映册 · ${moodInfo.label}`);
                }
            }

            if (counterEl) counterEl.textContent = `FRAME ${pad(reelIdx + 1)} / ${pad(total)}`;
            if (stampEl) stampEl.textContent = `${pad(reelIdx + 1)} · ${item.date.replace(/-/g, ".")}`;

            if (photoDotsEl) {
                photoDotsEl.innerHTML = "";
                if (imgs.length > 1) {
                    imgs.forEach((_, pi) => {
                        const b = document.createElement("button");
                        b.type = "button";
                        b.setAttribute("aria-label", `第 ${pi + 1} 张`);
                        b.addEventListener("click", (e) => {
                            e.stopPropagation();
                            showReelSubPhoto(item, pi);
                        });
                        photoDotsEl.appendChild(b);
                    });
                }
            }
            showReelSubPhoto(item, 0);

            const d = parseDate(item.date);
            const diff = isNaN(START_DATE.getTime()) ? null : dayDiff(START_DATE, d);
            const dayBadge = diff === null ? ""
                : diff === 0 ? "D+0 · 告白日"
                    : diff > 0 ? `D+${diff}`
                        : `相恋前 ${Math.abs(diff)} 天`;
            if (badgesEl) {
                badgesEl.innerHTML = `
                    <time class="yb-story-date">${esc(item.date.replace(/-/g, "."))}</time>
                    ${dayBadge ? `<span class="yb-story-day">${esc(dayBadge)}</span>` : ""}
                    ${themeObj.label ? `<span class="yb-story-theme">${esc(themeObj.emoji || "")} ${esc(themeObj.label)}</span>` : ""}
                `;
            }
            if (epTitleEl) epTitleEl.textContent = cleanText(item.title).replace(/\n+/g, " ");
            if (origBodyEl) origBodyEl.innerHTML = paragraphsHtml(item.desc);
            if (callbackEl) callbackEl.textContent = `「${getCallbackNote(item)}」`;

            stripCells.forEach((cell, i) => cell.classList.toggle("is-active", i === reelIdx));
            if (!opts.noScrollStrip && stripCells[reelIdx] && stripEl) {
                const cell = stripCells[reelIdx];
                const targetLeft = cell.offsetLeft - stripEl.clientWidth * 0.5 + cell.clientWidth * 0.5;
                stripEl.scrollTo({ left: Math.max(0, targetLeft), behavior: REDUCED ? "auto" : "smooth" });
            }
        }

        function rebuildFilmstrip() {
            stripCells = [];
            if (!stripEl) return;
            stripEl.innerHTML = "";
            activeList.forEach((item, i) => {
                const cell = document.createElement("button");
                cell.type = "button";
                cell.className = "yb-film-cell";
                cell.setAttribute("role", "option");
                cell.setAttribute("aria-label", `${item.date} ${cleanText(item.title)}`);
                const imgs = imagesOf(item);
                const thumb = document.createElement("img");
                thumb.alt = cleanText(item.title);
                if (imgs.length) applySmartImage(thumb, imgs[0], { preferThumb: true, lazy: true, noSize: true });
                const cap = document.createElement("span");
                cap.className = "yb-film-cell-cap";
                cap.innerHTML = `<span>${pad(i + 1)}</span><span>${esc(item.date.slice(5).replace("-", "."))}</span>`;
                cell.append(thumb, cap);
                cell.addEventListener("click", () => {
                    stopMontage();
                    selectReelFrame(i);
                });
                stripEl.appendChild(cell);
                stripCells.push(cell);
            });
        }

        function switchSeason(seasonId, silent) {
            stopMontage();
            activeSeason = seasonId;
            const def = SEASON_DEFS.find((s) => s.id === seasonId) || SEASON_DEFS[0];
            activeList = YEAR_STORIES.filter((s) => def.test(parseDate(s.date).getMonth() + 1));
            if (!activeList.length) activeList = YEAR_STORIES.slice();
            if (codeEl) codeEl.textContent = `REEL ${YEAR} · ${def.label}（${activeList.length} 帧）`;
            if (seasonsWrap) {
                Array.from(seasonsWrap.children).forEach((btn) => {
                    const act = btn.dataset.season === seasonId;
                    btn.classList.toggle("is-active", act);
                    btn.setAttribute("aria-selected", String(act));
                });
            }
            rebuildFilmstrip();
            selectReelFrame(0, { silent: !!silent, syncMood: !silent, noScrollStrip: true });
        }

        if (seasonsWrap) {
            seasonsWrap.innerHTML = "";
            SEASON_DEFS.forEach((def) => {
                const cnt = YEAR_STORIES.filter((s) => def.test(parseDate(s.date).getMonth() + 1)).length;
                if (!cnt) return;
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "yb-season-pill" + (def.id === "all" ? " is-active" : "");
                btn.dataset.season = def.id;
                btn.setAttribute("role", "tab");
                btn.setAttribute("aria-selected", String(def.id === "all"));
                btn.innerHTML = `<span>${esc(def.label)}</span><em>${cnt}</em>`;
                btn.addEventListener("click", () => switchSeason(def.id, false));
                seasonsWrap.appendChild(btn);
            });
        }

        if (screenEl) {
            screenEl.addEventListener("click", () => {
                const item = activeList[reelIdx];
                const imgs = imagesOf(item);
                if (!imgs.length) return;
                const payload = imgs.map((s) => ({
                    src: s,
                    date: item.date.replace(/-/g, "."),
                    title: cleanText(item.title)
                }));
                openLightbox(payload, subPhotoIdx);
            });
        }

        function stopMontage() {
            montageOn = false;
            clearInterval(montageTimer);
            montageTimer = null;
            if (montageBtn) montageBtn.setAttribute("aria-pressed", "false");
            if (montageIcon) montageIcon.textContent = "▶";
            if (montageText) montageText.textContent = "缓速重温 2026";
        }

        function startMontage() {
            if (montageOn) { stopMontage(); return; }
            montageOn = true;
            if (montageBtn) montageBtn.setAttribute("aria-pressed", "true");
            if (montageIcon) montageIcon.textContent = "❚❚";
            if (montageText) montageText.textContent = "暂停重温";
            if (reelIdx === activeList.length - 1) selectReelFrame(0);
            montageTimer = setInterval(() => {
                if (reelIdx >= activeList.length - 1) {
                    stopMontage();
                    showToast("✦ 这一年的四季记忆已重温完毕", 3200);
                    return;
                }
                selectReelFrame(reelIdx + 1);
            }, 3200);
        }

        if (montageBtn) montageBtn.addEventListener("click", startMontage);
        document.getElementById("ybReelPrev")?.addEventListener("click", () => { stopMontage(); selectReelFrame(reelIdx - 1); });
        document.getElementById("ybReelNext")?.addEventListener("click", () => { stopMontage(); selectReelFrame(reelIdx + 1); });

        switchSeason("all", true);
    }

    function createPolaroidDeck(srcs, dateStr, titleStr, galleryPayload) {
        const wrap = document.createElement("div");
        wrap.className = "yb-deck-wrap";

        const stack = document.createElement("div");
        stack.className = "yb-polaroid-stack";
        stack.dataset.cursor = "轻划翻看";

        let order = srcs.map((src, i) => ({ src, origIndex: i }));
        const cards = [];
        const rotations = [0, 3.4, -3.8, 2.4];

        order.forEach((entry, idx) => {
            const el = document.createElement("div");
            el.className = "yb-polaroid";
            const img = document.createElement("img");
            img.alt = `${titleStr} (${idx + 1})`;
            applySmartImage(img, entry.src, { lazy: true });
            const foot = document.createElement("div");
            foot.className = "yb-polaroid-foot";
            foot.innerHTML = `<span>${esc(dateStr)}</span><span>${idx + 1} / ${srcs.length}</span>`;
            el.append(img, foot);
            stack.appendChild(el);
            cards.push(el);
        });

        const controls = document.createElement("div");
        controls.className = "yb-deck-controls";
        const nextBtn = document.createElement("button");
        nextBtn.type = "button";
        nextBtn.className = "yb-deck-btn";
        nextBtn.textContent = "翻下一张 ↻";

        const dotsWrap = document.createElement("span");
        dotsWrap.className = "yb-deck-dots";
        const dotEls = srcs.map(() => {
            const dot = document.createElement("i");
            dotsWrap.appendChild(dot);
            return dot;
        });

        const zoomBtn = document.createElement("button");
        zoomBtn.type = "button";
        zoomBtn.className = "yb-deck-btn";
        zoomBtn.textContent = "放大原图 ⤢";

        controls.append(nextBtn, dotsWrap, zoomBtn);
        wrap.append(stack, controls);

        function layoutStack() {
            const topOrig = order[0].origIndex;
            dotEls.forEach((d, i) => d.classList.toggle("is-active", i === topOrig));

            order.forEach((entry, pos) => {
                const el = cards[entry.origIndex];
                const rot = rotations[pos % rotations.length];
                const tx = pos * 5;
                const ty = pos * 4;
                const sc = 1 - pos * 0.038;
                el.style.zIndex = String(order.length - pos);
                el.style.opacity = pos > 3 ? "0" : String(1 - pos * 0.14);
                el.style.transform = `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg) scale(${sc})`;
                el.style.pointerEvents = pos === 0 ? "auto" : "none";
            });
        }

        let flinging = false;
        function flingTop(dir = 1) {
            if (flinging || order.length < 2) return;
            flinging = true;
            const topEl = cards[order[0].origIndex];
            topEl.classList.add("is-flinging");
            topEl.style.transform = `translate3d(${dir * 260}px, -24px, 0) rotate(${dir * 18}deg) scale(0.92)`;
            topEl.style.opacity = "0";
            setTimeout(() => {
                topEl.classList.remove("is-flinging");
                order.push(order.shift());
                layoutStack();
                flinging = false;
            }, 340);
        }

        // 拖拽手势 + 点击翻页
        let dragStart = null;
        let dragDx = 0;

        stack.addEventListener("pointerdown", (e) => {
            if (flinging) return;
            const topEl = cards[order[0].origIndex];
            dragStart = { x: e.clientX, y: e.clientY, el: topEl };
            dragDx = 0;
            topEl.classList.add("is-dragging");
        });
        window.addEventListener("pointermove", (e) => {
            if (!dragStart) return;
            dragDx = e.clientX - dragStart.x;
            const dy = (e.clientY - dragStart.y) * 0.25;
            dragStart.el.style.transform = `translate3d(${dragDx}px, ${dy}px, 0) rotate(${dragDx * 0.05}deg)`;
        }, { passive: true });
        window.addEventListener("pointerup", () => {
            if (!dragStart) return;
            const el = dragStart.el;
            el.classList.remove("is-dragging");
            dragStart = null;
            if (Math.abs(dragDx) > 58) {
                flingTop(dragDx > 0 ? 1 : -1);
            } else if (Math.abs(dragDx) < 8) {
                flingTop(1);
            } else {
                layoutStack();
            }
        }, { passive: true });

        nextBtn.addEventListener("click", () => flingTop(1));
        zoomBtn.addEventListener("click", () => openLightbox(galleryPayload, order[0].origIndex));

        layoutStack();
        return wrap;
    }

    // ==================== 第三幕：2026 时空长三角漫游手绘星图（下半场首映 × 全年 14 站全景） ====================
    let mapState = {
        canvas: null,
        ctx: null,
        width: 1,
        height: 1,
        dpr: 1,
        mode: "second", // "second" (默认下半场 5 站) | "all" (全年 14 站) | "first" (上半场 9 站)
        stops: [],
        nodes: [],
        active: 0,
        hovered: -1,
        replaying: false,
        replayProgress: 1,
        time: 0,
        pops: [] // 点击或纸飞机经过时冒出的可爱小爱心/星尘/萤火
    };

    // 真实长三角地理方位对应的手绘地图规范锚点（西北无锡太湖/苏州平江路、西南湖州莫干山、中枢上海浦江东方明珠、东南临港滴水湖、东海花鸟岛）
    const KNOWN_MAP_SPOTS = [
        // 下半场 5 站全新坐标
        { match: "苏州",     u: 0.27, v: 0.31, kind: "suzhou",    badge: "#ffe8d6" },
        { match: "临港",     u: 0.72, v: 0.72, kind: "lingang",   badge: "#dce9ff" },
        { match: "东方明珠", u: 0.58, v: 0.44, kind: "pearl",     badge: "#ffe0ee" },
        { match: "莫干山",   u: 0.19, v: 0.74, kind: "moganshan", badge: "#dcf5e6" },
        { match: "嘱托",     u: 0.42, v: 0.50, kind: "blessing",  badge: "#ffeed6" },
        // 上半场 9 站经典档案坐标
        { match: "无锡",     u: 0.11, v: 0.25, kind: "wuxi",      badge: "#ffd7e6" },
        { match: "顾村",     u: 0.39, v: 0.22, kind: "gucun",     badge: "#ffe0ec" },
        { match: "上海理工", u: 0.55, v: 0.24, kind: "usst",      badge: "#ffe2d6" },
        { match: "动物园",   u: 0.34, v: 0.52, kind: "zoo",       badge: "#fff2c2" },
        { match: "辰山",     u: 0.30, v: 0.67, kind: "chenshan",  badge: "#ddf5d8" },
        { match: "水族馆",   u: 0.63, v: 0.36, kind: "aquarium",  badge: "#d6f3ff" },
        { match: "田子坊",   u: 0.48, v: 0.60, kind: "tianzifang",badge: "#ffe4cc" },
        { match: "迪士尼",   u: 0.66, v: 0.56, kind: "disney",    badge: "#f5dcff" },
        { match: "花鸟岛",   u: 0.88, v: 0.74, kind: "huaniao",   badge: "#d6f5f0" }
    ];

    // 尚未放实拍照片时的专属手绘艺术名片 SVG（在 config.js 填入 photos 后自动切换为高清实拍图）
    const MAP_ART_POSTERS = {
        suzhou: {
            glow: "rgba(246, 178, 122, 0.30)",
            cap: "GUSU PINGJIANG · 2026.07.19",
            svg: `<svg viewBox="0 0 160 110" fill="none" stroke="#ffe5b4" stroke-width="1.6" stroke-linecap="round">
                <circle cx="122" cy="26" r="13" fill="rgba(255,232,174,0.22)" stroke="none"/>
                <path d="M16 74 Q80 42 144 74" stroke-width="2.2"/>
                <path d="M40 74 Q80 54 120 74" opacity="0.6"/>
                <path d="M24 88 Q52 82 80 88 Q108 94 136 88" stroke="#9ad4f5" opacity="0.65"/>
                <circle cx="48" cy="48" r="6" fill="#ff7d5a" stroke="#ffe5b4"/>
                <path d="M48 36 L48 42 M48 54 L48 61"/>
                <circle cx="112" cy="48" r="5" fill="#ff7d5a" stroke="#ffe5b4"/>
                <path d="M112 38 L112 43 M112 53 L112 59"/>
            </svg>`
        },
        lingang: {
            glow: "rgba(116, 166, 255, 0.34)",
            cap: "FIRST QIXI · LINGANG · 2026.08.19",
            svg: `<svg viewBox="0 0 160 110" fill="none" stroke="#dbeaff" stroke-width="1.5" stroke-linecap="round">
                <path d="M20 70 Q80 14 140 70" stroke="#ffd88c" stroke-dasharray="3 5" stroke-width="2"/>
                <circle cx="38" cy="34" r="4.5" fill="#fff6d6" stroke="none"/>
                <circle cx="122" cy="34" r="4.5" fill="#ffb8d0" stroke="none"/>
                <path d="M16 82 Q48 77 80 82 Q112 87 144 82" stroke="#8ad4ff" opacity="0.72"/>
                <path d="M28 92 Q60 88 92 92 Q118 96 136 92" stroke="#ffd88c" opacity="0.45"/>
            </svg>`
        },
        pearl: {
            glow: "rgba(246, 148, 192, 0.32)",
            cap: "ORIENTAL PEARL × LOKTA JOURNAL · 09.01",
            svg: `<svg viewBox="0 0 160 110" fill="none" stroke="#ffe0ee" stroke-width="1.6" stroke-linecap="round">
                <path d="M80 14 L80 94 M62 94 L80 68 L98 94"/>
                <circle cx="80" cy="34" r="6.5" fill="rgba(255,156,198,0.45)"/>
                <circle cx="80" cy="64" r="10.5" fill="rgba(255,214,134,0.38)"/>
                <circle cx="80" cy="21" r="2.6" fill="#fff4cf" stroke="none"/>
                <path d="M18 94 L142 94" opacity="0.5"/>
                <rect x="108" y="64" width="24" height="28" rx="3" fill="rgba(232,194,142,0.22)" stroke="#f6cf84"/>
                <path d="M114 72 L126 72 M114 79 L124 79" stroke="#f6cf84" stroke-width="1.1"/>
            </svg>`
        },
        moganshan: {
            glow: "rgba(116, 206, 152, 0.30)",
            cap: "MOGANSHAN CAMPING · 2026.10.07–08",
            svg: `<svg viewBox="0 0 160 110" fill="none" stroke="#d9f7e4" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 88 L48 36 L78 72 L108 32 L148 88" opacity="0.58"/>
                <path d="M56 88 L80 54 L104 88 Z" fill="rgba(255,224,146,0.22)" stroke="#ffe29c" stroke-width="1.9"/>
                <path d="M80 54 L80 88 M72 88 L80 74 L88 88" stroke="#ffe29c"/>
                <circle cx="34" cy="26" r="2" fill="#fff6d6" stroke="none"/>
                <circle cx="128" cy="24" r="2.2" fill="#fff6d6" stroke="none"/>
                <circle cx="84" cy="24" r="1.6" fill="#fff6d6" stroke="none"/>
            </svg>`
        },
        blessing: {
            glow: "rgba(244, 192, 108, 0.34)",
            cap: "A FATHER'S BLESSING · 2026.10.24",
            svg: `<svg viewBox="0 0 160 110" fill="none" stroke="#ffe2a4" stroke-width="1.6" stroke-linecap="round">
                <path d="M34 16 L84 92 M56 16 L106 92" stroke="rgba(255,224,148,0.28)" stroke-width="12"/>
                <rect x="61" y="34" width="38" height="44" rx="5" fill="rgba(186,48,42,0.34)" stroke="#f6cf84" stroke-width="1.8"/>
                <path d="M72 48 L88 48 M72 56 L88 56 M72 64 L84 64" stroke="#fff3d2" stroke-width="1.4"/>
            </svg>`
        }
    };

    const FEATURE_CTA_LABELS = {
        qixi: "推开星门 · 重温临港七夕银河",
        birthday: "解开棉绳 · 翻开尼泊尔手工手账本",
        blessing: "轻启家书 · 重温两家人的温柔托举"
    };

    const VAULT_STORAGE_KEY = "yb_2026_visited_features";
    const visitedFeatures = new Set();
    try {
        const saved = JSON.parse(localStorage.getItem(VAULT_STORAGE_KEY) || "[]");
        if (Array.isArray(saved)) saved.forEach((k) => visitedFeatures.add(k));
    } catch (_) {}

    function syncMapVaultUI() {
        const progEl = document.getElementById("ybVaultProgress");
        const count = ["qixi", "birthday", "blessing"].filter((k) => visitedFeatures.has(k)).length;
        if (progEl) {
            progEl.innerHTML = count >= 3
                ? `✦ 地图藏珍 <b>3/3 · 已悉数重温</b>`
                : `✦ 地图藏珍 <b>${count}/3</b>`;
        }
        const curStop = mapState.stops[mapState.active];
        const curKey = (curStop && curStop.featureKey) || "";
        document.querySelectorAll(".yb-vault-chip[data-vault-key]").forEach((btn) => {
            const k = btn.dataset.vaultKey;
            btn.classList.toggle("is-visited", visitedFeatures.has(k));
            btn.classList.toggle("is-focused", curKey === k);
        });
    }

    function markFeatureVisited(key) {
        if (!key || !["qixi", "birthday", "blessing"].includes(key)) return;
        if (!visitedFeatures.has(key)) {
            visitedFeatures.add(key);
            try { localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(Array.from(visitedFeatures))); } catch (_) {}
        }
        syncMapVaultUI();
    }

    function getFirstHalfStops() {
        return FOOTPRINTS.map((f, idx) => ({
            ...f,
            half: "first",
            shortDate: String(f.date || "").replace(/^2026-/, "").replace(/-/g, ".") || `0${idx + 1}`,
            tagline: "",
            featureKey: ""
        }));
    }

    function getSecondHalfStops() {
        const list = Array.isArray(SETTINGS.secondHalfAtlas) ? SETTINGS.secondHalfAtlas : [];
        return list.map((f) => ({
            ...f,
            half: "second",
            photos: Array.isArray(f.photos) ? f.photos.filter(Boolean) : []
        }));
    }

    function matchMapSpot(f) {
        if (f && f.kind) {
            const byKind = KNOWN_MAP_SPOTS.find((s) => s.kind === f.kind);
            if (byKind) return byKind;
        }
        const text = `${f.shortName || ""} ${f.city || ""}`;
        return KNOWN_MAP_SPOTS.find((s) => text.includes(s.match)) || null;
    }

    function setupAct3Map() {
        const canvas = document.getElementById("ybMapCanvas");
        const wrap = document.getElementById("ybMapWrap");
        if (!canvas || !wrap) return;

        const firstStops = getFirstHalfStops();
        const secondStops = getSecondHalfStops();
        const allStops = [...firstStops, ...secondStops];
        if (!allStops.length) return;

        const setCount = (id, n) => { const el = document.getElementById(id); if (el) el.textContent = String(n); };
        setCount("ybMapCountSecond", secondStops.length);
        setCount("ybMapCountAll", allStops.length);
        setCount("ybMapCountFirst", firstStops.length);

        mapState.canvas = canvas;
        mapState.ctx = canvas.getContext("2d");
        mapState.mode = "all";

        const dotsWrap = document.getElementById("ybMapDots");
        const timelineEl = document.getElementById("ybAtlasTimeline");
        const inspectorEl = document.getElementById("ybMapInspector");
        const modeTabs = Array.from(document.querySelectorAll(".yb-atlas-tab"));
        const featureBtn = document.getElementById("ybInspectorFeatureBtn");
        const featureBtnText = document.getElementById("ybInspectorFeatureText");

        function getStopsForMode(mode) {
            if (mode === "second" && secondStops.length) return secondStops;
            if (mode === "first" && firstStops.length) return firstStops;
            return allStops;
        }

        function computeNodes() {
            const w = mapState.width;
            const h = mapState.height;
            const stops = mapState.stops;
            const compact = w < 460;
            const padX = compact ? 36 : 56;
            const padTop = compact ? 52 : 58;
            const padBot = compact ? 64 : 74;

            const nodes = stops.map((f) => {
                const known = matchMapSpot(f);
                if (known) {
                    return {
                        x: Math.max(padX, Math.min(w - padX, known.u * w)),
                        y: Math.max(padTop, Math.min(h - padBot, known.v * h)),
                        kind: known.kind,
                        badge: f.badge || known.badge,
                        data: f
                    };
                }
                const u = 0.48 + Math.max(-0.36, Math.min(0.38, (Number(f.lng) - 121.45) * 0.28));
                const v = 0.50 + Math.max(-0.30, Math.min(0.30, -(Number(f.lat) - 31.20) * 0.55));
                return {
                    x: Math.max(padX, Math.min(w - padX, u * w)),
                    y: Math.max(padTop, Math.min(h - padBot, v * h)),
                    kind: f.kind || "generic",
                    badge: f.badge || "#ffe8f0",
                    data: f
                };
            });

            // 碰撞防重叠（全年 14 站时自适应收紧最小间距，保持真实长三角相对方位）
            const dense = stops.length > 9;
            const minDist = compact ? (dense ? 42 : 50) : (dense ? 58 : 74);
            for (let iter = 0; iter < 22; iter++) {
                for (let i = 0; i < nodes.length; i++) {
                    for (let j = i + 1; j < nodes.length; j++) {
                        const dx = nodes[j].x - nodes[i].x;
                        const dy = nodes[j].y - nodes[i].y;
                        const d = Math.hypot(dx, dy) || 0.01;
                        if (d < minDist) {
                            const push = (minDist - d) * 0.26;
                            const ux = dx / d;
                            const uy = dy / d;
                            nodes[i].x -= ux * push;
                            nodes[i].y -= uy * push;
                            nodes[j].x += ux * push;
                            nodes[j].y += uy * push;
                        }
                    }
                    nodes[i].x = Math.max(padX, Math.min(w - padX, nodes[i].x));
                    nodes[i].y = Math.max(padTop, Math.min(h - padBot, nodes[i].y));
                }
            }
            mapState.nodes = nodes;
        }

        function resizeMap() {
            const cw = wrap.clientWidth;
            const ch = wrap.clientHeight;
            if (!cw || !ch) return;
            mapState.dpr = getCanvasDpr();
            mapState.width = cw;
            mapState.height = ch;
            canvas.width = Math.floor(cw * mapState.dpr);
            canvas.height = Math.floor(ch * mapState.dpr);
            mapState.ctx.setTransform(mapState.dpr, 0, 0, mapState.dpr, 0, 0);
            computeNodes();
        }

        function rebuildNavigationUI() {
            const stops = mapState.stops;
            if (dotsWrap) {
                dotsWrap.innerHTML = "";
                stops.forEach((f, idx) => {
                    const b = document.createElement("button");
                    b.type = "button";
                    b.setAttribute("aria-label", f.shortName || f.city);
                    b.addEventListener("click", () => selectStop(idx, true));
                    dotsWrap.appendChild(b);
                });
            }
            if (timelineEl) {
                timelineEl.innerHTML = "";
                stops.forEach((f, idx) => {
                    const btn = document.createElement("button");
                    btn.type = "button";
                    btn.className = "yb-tl-node" + (idx === mapState.active ? " is-active" : "");
                    btn.innerHTML = `
                        <span class="yb-tl-date">${esc(f.shortDate || f.date || "")}</span>
                        <span class="yb-tl-name">${esc(f.icon || "✦")} ${esc(f.shortName || f.city)}</span>
                        ${f.featureKey ? `<span class="yb-tl-pill">✦ 内含珍藏</span>` : ""}
                    `;
                    btn.addEventListener("click", () => {
                        mapState.replaying = false;
                        mapState.replayProgress = 1;
                        selectStop(idx, true);
                    });
                    timelineEl.appendChild(btn);
                });
            }
        }

        function noteForFootprint(f) {
            if (f.note) return f.note;
            const key = String(f.shortName || f.city || "");
            const matched = YEAR_STORIES.find((s) =>
                (s.title && s.title.includes(key.slice(0, 2))) ||
                imagesOf(s).some((im) => (f.photos || []).some((fp) => originalPath(fp) === originalPath(im)))
            );
            if (matched) return cleanText(matched.desc).slice(0, 88) + (cleanText(matched.desc).length > 88 ? "…" : "");
            return `${f.date}，我们把脚步和笑声留在了${f.city}。`;
        }

        function spawnMapPop(node) {
            if (!node) return;
            const isSecond = node.data && node.data.half === "second";
            const colors = isSecond ? ["#ffe39b", "#ff9ec2", "#8cd6ff"] : ["#ff98b9", "#ffe08c"];
            for (let i = 0; i < (isSecond ? 14 : 8); i++) {
                const ang = (Math.PI * 2 * i) / (isSecond ? 14 : 8) + Math.random() * 0.35;
                mapState.pops.push({
                    x: node.x,
                    y: node.y - 4,
                    vx: Math.cos(ang) * (24 + Math.random() * 34),
                    vy: Math.sin(ang) * (20 + Math.random() * 28) - 20,
                    life: 1,
                    heart: i % 2 === 0,
                    color: colors[i % colors.length]
                });
            }
        }

        function selectStop(idx, pop) {
            const stops = mapState.stops;
            if (!stops.length) return;
            mapState.active = (idx + stops.length) % stops.length;
            const f = stops[mapState.active];
            const img = document.getElementById("ybInspectorImg");
            const artEl = document.getElementById("ybInspectorArt");
            const photoBtn = document.getElementById("ybInspectorPhotoBtn");
            const hasPhoto = Array.isArray(f.photos) && f.photos.length > 0;

            if (hasPhoto) {
                if (img) {
                    img.hidden = false;
                    applySmartImage(img, f.photos[0], { noSize: true, lazy: true });
                }
                if (artEl) artEl.hidden = true;
                if (photoBtn) photoBtn.dataset.cursor = f.photos.length > 1 ? `共 ${f.photos.length} 张 · 放大` : "放大";
            } else {
                const poster = MAP_ART_POSTERS[f.kind] || MAP_ART_POSTERS.suzhou;
                if (img) img.hidden = true;
                if (artEl) {
                    artEl.hidden = false;
                    artEl.style.setProperty("--art-glow", poster.glow);
                    artEl.innerHTML = `
                        ${poster.svg}
                        <span class="yb-inspector-art-cap">${esc(poster.cap)}</span>
                        <span class="yb-inspector-art-tip">${f.featureKey ? "✦ 点击下方流金按钮 · 开启这一站的专属光影珍藏" : "这一站的温柔时光 · 已存入 2026 星图"}</span>
                    `;
                }
                if (photoBtn) photoBtn.dataset.cursor = f.featureKey ? "进入专题" : "查看";
            }

            const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
            set("ybInspectorIndex", hasPhoto && f.photos.length > 1
                ? `${pad(mapState.active + 1)} / ${pad(stops.length)} · ${f.photos.length} 张`
                : `${pad(mapState.active + 1)} / ${pad(stops.length)}`);
            set("ybInspectorDate", f.date || String(YEAR));
            set("ybInspectorCity", `${f.icon || "✦"} ${f.city || f.shortName}`);
            const tagEl = document.getElementById("ybInspectorTagline");
            if (tagEl) {
                tagEl.textContent = f.tagline || "";
                tagEl.hidden = !f.tagline;
            }
            set("ybInspectorNote", noteForFootprint(f));
            set("ybMapCoordReadout", `${Number(f.lat).toFixed(2)}°N · ${Number(f.lng).toFixed(2)}°E`);

            const phaseTag = document.getElementById("ybInspectorPhaseTag");
            if (phaseTag) {
                const isSpecial = !!f.featureKey;
                phaseTag.textContent = isSpecial
                    ? (visitedFeatures.has(f.featureKey) ? "✦ 藏珍 · 已重温" : "✦ 星图藏珍")
                    : "2026 足迹";
                phaseTag.classList.toggle("is-archive", !isSpecial);
            }

            if (inspectorEl) {
                inspectorEl.dataset.featureTone = f.featureKey || "";
            }

            if (featureBtn) {
                if (f.featureKey) {
                    featureBtn.hidden = false;
                    featureBtn.dataset.openKey = f.featureKey;
                    featureBtn.dataset.tone = f.featureKey;
                    if (featureBtnText) featureBtnText.textContent = FEATURE_CTA_LABELS[f.featureKey] || "推开星门 · 进入专属珍藏";
                } else {
                    featureBtn.hidden = true;
                    featureBtn.dataset.openKey = "";
                    featureBtn.dataset.tone = "";
                }
            }
            syncMapVaultUI();

            if (dotsWrap) {
                Array.from(dotsWrap.children).forEach((d, i) => d.classList.toggle("is-active", i === mapState.active));
            }
            if (timelineEl) {
                Array.from(timelineEl.children).forEach((tNode, i) => {
                    const act = i === mapState.active;
                    tNode.classList.toggle("is-active", act);
                    if (act && pop) {
                        tNode.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
                    }
                });
            }
            if (pop && mapState.nodes[mapState.active]) {
                spawnMapPop(mapState.nodes[mapState.active]);
            }
        }

        function switchMapMode(mode, silent) {
            mapState.mode = mode;
            mapState.stops = getStopsForMode(mode);
            mapState.active = 0;
            mapState.hovered = -1;
            mapState.replaying = false;
            mapState.replayProgress = 1;

            modeTabs.forEach((tab) => {
                const act = tab.dataset.mapMode === mode;
                tab.classList.toggle("is-active", act);
                tab.setAttribute("aria-selected", String(act));
            });

            computeNodes();
            rebuildNavigationUI();
            selectStop(0, !silent);
        }

        modeTabs.forEach((tab) => {
            tab.addEventListener("click", () => switchMapMode(tab.dataset.mapMode || "all", false));
        });

        // 右上角「地图藏珍 0/3」迷你星丸联动：未选中时飞到该坐标并亮起右侧流金按钮，已选中再点直接推门进入
        document.querySelectorAll(".yb-vault-chip[data-vault-key]").forEach((btn) => {
            btn.addEventListener("click", () => {
                const key = btn.dataset.vaultKey;
                if (!key) return;
                const cur = mapState.stops[mapState.active];
                if (cur && cur.featureKey === key && typeof openSpecialFeature === "function") {
                    openSpecialFeature(key);
                    return;
                }
                let targetIdx = mapState.stops.findIndex((s) => s.featureKey === key);
                if (targetIdx < 0) {
                    switchMapMode("all", true);
                    targetIdx = mapState.stops.findIndex((s) => s.featureKey === key);
                }
                if (targetIdx >= 0) {
                    mapState.replaying = false;
                    mapState.replayProgress = 1;
                    selectStop(targetIdx, true);
                    if (featureBtn) {
                        featureBtn.classList.remove("is-nudge");
                        void featureBtn.offsetWidth;
                        featureBtn.classList.add("is-nudge");
                    }
                }
            });
        });

        featureBtn?.addEventListener("click", () => {
            const key = featureBtn.dataset.openKey;
            if (key && typeof openSpecialFeature === "function") {
                openSpecialFeature(key);
            }
        });

        const photoBtn = document.getElementById("ybInspectorPhotoBtn");
        if (photoBtn) {
            photoBtn.addEventListener("click", () => {
                const cur = mapState.stops[mapState.active];
                if (!cur) return;
                if ((!cur.photos || !cur.photos.length) && cur.featureKey && typeof openSpecialFeature === "function") {
                    openSpecialFeature(cur.featureKey);
                    return;
                }
                const payload = [];
                let startIdx = 0;
                mapState.stops.forEach((f) => {
                    if (!f.photos || !f.photos.length) return;
                    if (f === cur) startIdx = payload.length;
                    f.photos.forEach((src, pi) => {
                        payload.push({
                            src,
                            date: f.date || String(YEAR),
                            title: f.photos.length > 1
                                ? `${f.city || f.shortName}（${pi + 1}/${f.photos.length}）`
                                : (f.city || f.shortName)
                        });
                    });
                });
                if (!payload.length) {
                    showToast("📷 在配置后台「下半场星图与配图」添加这一站的照片，点开即可高清浏览！");
                    return;
                }
                openLightbox(payload, startIdx);
            });
        }

        document.getElementById("ybMapPrev")?.addEventListener("click", () => selectStop(mapState.active - 1, true));
        document.getElementById("ybMapNext")?.addEventListener("click", () => selectStop(mapState.active + 1, true));

        function hitTest(clientX, clientY) {
            const rect = canvas.getBoundingClientRect();
            const x = clientX - rect.left;
            const y = clientY - rect.top;
            let hit = -1;
            let minD = 34;
            mapState.nodes.forEach((n, i) => {
                const d = Math.hypot(n.x - x, n.y - y);
                if (d < minD) { minD = d; hit = i; }
            });
            return hit;
        }

        canvas.addEventListener("mousemove", (e) => {
            mapState.hovered = hitTest(e.clientX, e.clientY);
            canvas.style.cursor = mapState.hovered >= 0 ? "pointer" : "default";
        });
        canvas.addEventListener("click", (e) => {
            const hit = hitTest(e.clientX, e.clientY);
            if (hit >= 0) {
                mapState.replaying = false;
                mapState.replayProgress = 1;
                selectStop(hit, true);
            }
        });

        const replayBtn = document.getElementById("ybReplayRoute");
        if (replayBtn) {
            replayBtn.addEventListener("click", () => {
                mapState.replaying = true;
                mapState.replayProgress = 0;
                selectStop(0, true);
                const label = mapState.mode === "second" ? "夏秋 5 处足迹" : `2026 共 ${mapState.stops.length} 处足迹`;
                showToast(`✈ 小纸飞机起飞！正在重演${label}…`);
            });
        }

        switchMapMode(mapState.mode, true);
        resizeMap();
        window.addEventListener("resize", resizeMap);
        if ("ResizeObserver" in window) {
            const ro = new ResizeObserver(() => resizeMap());
            ro.observe(wrap);
        }
        mapState.selectStop = selectStop;
    }

    // ---- 手绘风地图绘制工具 ----
    function drawRoundRectPath(ctx, x, y, w, h, r) {
        const rr = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + rr, y);
        ctx.arcTo(x + w, y, x + w, y + h, rr);
        ctx.arcTo(x + w, y + h, x, y + h, rr);
        ctx.arcTo(x, y + h, x, y, rr);
        ctx.arcTo(x, y, x + w, y, rr);
        ctx.closePath();
    }

    function drawMiniHeart(ctx, x, y, size, color) {
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, size * 0.35);
        ctx.bezierCurveTo(-size, -size * 0.3, -size * 0.5, -size, 0, -size * 0.35);
        ctx.bezierCurveTo(size * 0.5, -size, size, -size * 0.3, 0, size * 0.35);
        ctx.fill();
        ctx.restore();
    }

    function drawCuteTree(ctx, x, y, s, pink) {
        ctx.save();
        ctx.translate(x, y);
        ctx.strokeStyle = "rgba(130, 102, 82, 0.75)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, 2 * s);
        ctx.lineTo(0, 7 * s);
        ctx.stroke();

        ctx.fillStyle = pink ? "rgba(247, 178, 204, 0.65)" : "rgba(128, 178, 140, 0.55)";
        ctx.beginPath();
        ctx.arc(0, 0, 5.2 * s, 0, Math.PI * 2);
        ctx.arc(-4 * s, 2 * s, 3.6 * s, 0, Math.PI * 2);
        ctx.arc(4 * s, 2 * s, 3.6 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function drawCuteCloud(ctx, x, y, s) {
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = "rgba(255, 248, 236, 0.13)";
        ctx.strokeStyle = "rgba(255, 246, 228, 0.22)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(-8 * s, 2 * s, 6 * s, Math.PI * 0.5, Math.PI * 1.5);
        ctx.arc(-2 * s, -3 * s, 7.5 * s, Math.PI, Math.PI * 1.9);
        ctx.arc(7 * s, 0, 6.5 * s, Math.PI * 1.2, Math.PI * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    function drawCuteWave(ctx, x, y, len, alpha) {
        ctx.save();
        ctx.strokeStyle = `rgba(176, 226, 248, ${alpha})`;
        ctx.lineWidth = 1.3;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x - len * 0.5, y);
        ctx.quadraticCurveTo(x - len * 0.25, y - 3.5, x, y);
        ctx.quadraticCurveTo(x + len * 0.25, y + 3.5, x + len * 0.5, y);
        ctx.stroke();
        ctx.restore();
    }

    // 9 枚专属手绘小插画贴纸图标
    function drawStickerIcon(ctx, kind, t, emojiFallback) {
        const ink = "#4d3830";
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        if (kind === "gucun") {
            // 粉色五瓣樱花 + 迷你摩天轮光环
            ctx.strokeStyle = "rgba(218, 128, 158, 0.5)";
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
            ctx.stroke();
            for (let k = 0; k < 5; k++) {
                ctx.save();
                ctx.rotate((Math.PI * 2 * k) / 5 - Math.PI / 2);
                ctx.fillStyle = "#ff9fc0";
                ctx.strokeStyle = ink;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(0, -1);
                ctx.bezierCurveTo(-4.5, -5, -4, -10.5, 0, -9);
                ctx.bezierCurveTo(4, -10.5, 4.5, -5, 0, -1);
                ctx.fill();
                ctx.stroke();
                ctx.restore();
            }
            ctx.fillStyle = "#ffd966";
            ctx.beginPath();
            ctx.arc(0, 0, 2.3, 0, Math.PI * 2);
            ctx.fill();
        } else if (kind === "usst") {
            // 红砖尖顶小礼堂 + 小爱心
            ctx.fillStyle = "#d96b52";
            ctx.strokeStyle = ink;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.rect(-7.5, -1, 15, 9.5);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = "#8a463d";
            ctx.beginPath();
            ctx.moveTo(-9.5, -1);
            ctx.lineTo(0, -10);
            ctx.lineTo(9.5, -1);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // 拱形小窗
            ctx.fillStyle = "#fff5d6";
            ctx.beginPath();
            ctx.arc(0, 4.5, 2.6, Math.PI, 0);
            ctx.lineTo(2.6, 8.5);
            ctx.lineTo(-2.6, 8.5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        } else if (kind === "chenshan") {
            // 玻璃温室穹顶 + 两片可爱嫩叶
            ctx.fillStyle = "#bfe8dc";
            ctx.strokeStyle = ink;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(0, 4, 9, Math.PI, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // 嫩芽
            ctx.fillStyle = "#6bc26d";
            ctx.beginPath();
            ctx.ellipse(-3.8, -5.5, 4.2, 2.3, -0.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.ellipse(3.8, -5.5, 4.2, 2.3, 0.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, 3);
            ctx.lineTo(0, -4);
            ctx.stroke();
        } else if (kind === "zoo") {
            // 呆萌小黄鸭（呼应“鸭子的一百种做法”！）
            ctx.fillStyle = "#ffd84d";
            ctx.strokeStyle = ink;
            ctx.lineWidth = 1.2;
            // 身体
            ctx.beginPath();
            ctx.ellipse(-1, 3.5, 8.2, 5.2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            // 圆圆头
            ctx.beginPath();
            ctx.arc(3.5, -3.5, 5.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            // 橘色小扁嘴
            ctx.fillStyle = "#ff8533";
            ctx.beginPath();
            ctx.ellipse(9.2, -3, 2.8, 1.5, 0.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            // 黑豆眼 + 腮红
            ctx.fillStyle = ink;
            ctx.beginPath();
            ctx.arc(5, -4.5, 1.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#ff99a8";
            ctx.beginPath();
            ctx.arc(3.2, -2.2, 1.4, 0, Math.PI * 2);
            ctx.fill();
        } else if (kind === "aquarium") {
            // 发光粉蓝小水母（触须实时摇摆！）
            const sway = Math.sin(t * 3.5) * 1.8;
            ctx.strokeStyle = "#48b6e6";
            ctx.lineWidth = 1.3;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath();
                ctx.moveTo(k * 3.5, 1);
                ctx.quadraticCurveTo(k * 3.5 + sway, 5.5, k * 3.5 - sway * 0.7, 9.5);
                ctx.stroke();
            }
            ctx.fillStyle = "#76dcff";
            ctx.strokeStyle = ink;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(0, 0.5, 7.6, Math.PI, 0);
            ctx.quadraticCurveTo(3.5, 2.5, 0, 1.2);
            ctx.quadraticCurveTo(-3.5, 2.5, -7.6, 0.5);
            ctx.fill();
            ctx.stroke();
            // 可爱笑眼
            ctx.fillStyle = ink;
            ctx.beginPath();
            ctx.arc(-2.4, -2.2, 0.9, 0, Math.PI * 2);
            ctx.arc(2.4, -2.2, 0.9, 0, Math.PI * 2);
            ctx.fill();
        } else if (kind === "tianzifang") {
            // 暖橘手绘小灯笼
            ctx.strokeStyle = ink;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(0, -10);
            ctx.lineTo(0, -7);
            ctx.stroke();
            ctx.fillStyle = "#ff8247";
            ctx.beginPath();
            ctx.ellipse(0, -0.5, 7.5, 6.8, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.strokeStyle = "rgba(255, 232, 165, 0.85)";
            ctx.beginPath();
            ctx.ellipse(0, -0.5, 3.2, 6.4, 0, 0, Math.PI * 2);
            ctx.stroke();
            // 穗子
            ctx.strokeStyle = "#e6a83c";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(0, 6.5);
            ctx.lineTo(0, 10.5);
            ctx.stroke();
        } else if (kind === "wuxi") {
            // 太湖水波 + 粉色小拱桥 + 樱花
            ctx.strokeStyle = "#5ba4d9";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(-9, 6.5);
            ctx.quadraticCurveTo(-4, 4, 0, 6.5);
            ctx.quadraticCurveTo(4, 9, 9, 6.5);
            ctx.stroke();
            ctx.strokeStyle = "#c98562";
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(0, 6, 8, Math.PI * 1.15, Math.PI * 1.85);
            ctx.stroke();
            // 樱花苞
            ctx.fillStyle = "#ffa3c4";
            ctx.strokeStyle = ink;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(-4, -5.5, 3.2, 0, Math.PI * 2);
            ctx.arc(3.5, -6.5, 2.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        } else if (kind === "disney") {
            // 粉蓝童话城堡 + 顶部金星
            ctx.strokeStyle = ink;
            ctx.lineWidth = 1.15;
            ctx.fillStyle = "#f2b8e2";
            ctx.fillRect(-7.5, 0, 15, 8);
            ctx.strokeRect(-7.5, 0, 15, 8);
            // 中塔
            ctx.fillStyle = "#fce2f5";
            ctx.fillRect(-3, -5, 6, 13);
            ctx.strokeRect(-3, -5, 6, 13);
            // 三个蓝色尖顶
            ctx.fillStyle = "#79a8f2";
            [[-6, 0, -6, -6], [0, -5, 0, -11.5], [6, 0, 6, -6]].forEach(([bx, by, tx, ty]) => {
                ctx.beginPath();
                ctx.moveTo(bx - 3, by);
                ctx.lineTo(tx, ty);
                ctx.lineTo(bx + 3, by);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            });
            // 拱门
            ctx.fillStyle = "#7a5378";
            ctx.beginPath();
            ctx.arc(0, 8, 2.4, Math.PI, 0);
            ctx.fill();
        } else if (kind === "suzhou") {
            // 苏州平江路：江南粉墙黛瓦小拱桥 + 红灯笼
            ctx.strokeStyle = "#4fa4cf";
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(-9, 7);
            ctx.quadraticCurveTo(-4, 5, 0, 7);
            ctx.quadraticCurveTo(4, 9, 9, 7);
            ctx.stroke();
            ctx.strokeStyle = "#8a5a3c";
            ctx.lineWidth = 2.3;
            ctx.beginPath();
            ctx.arc(0, 6.5, 7.8, Math.PI * 1.12, Math.PI * 1.88);
            ctx.stroke();
            // 暖红小灯笼
            ctx.fillStyle = "#f25c4c";
            ctx.strokeStyle = ink;
            ctx.lineWidth = 1.05;
            ctx.beginPath();
            ctx.ellipse(0, -5.5, 4.4, 4, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.strokeStyle = "#e8a838";
            ctx.beginPath();
            ctx.moveTo(0, -1.5);
            ctx.lineTo(0, 1.5);
            ctx.stroke();
        } else if (kind === "lingang") {
            // 临港第一个七夕：发光星尘鹊桥 + 双星
            ctx.strokeStyle = "#5ba8e8";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(-9, 6);
            ctx.quadraticCurveTo(0, 3.5, 9, 6);
            ctx.stroke();
            ctx.strokeStyle = "#e89838";
            ctx.lineWidth = 1.8;
            ctx.setLineDash([2, 2.5]);
            ctx.beginPath();
            ctx.arc(0, 5, 8.5, Math.PI * 1.12, Math.PI * 1.88);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = "#ffcb47";
            ctx.beginPath();
            ctx.arc(-6, -4.5, 2.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#ff78a8";
            ctx.beginPath();
            ctx.arc(6, -4.5, 2.3, 0, Math.PI * 2);
            ctx.fill();
        } else if (kind === "pearl") {
            // 东方明珠下第一个生日：三颗粉金灯球塔身
            ctx.strokeStyle = ink;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(0, -11);
            ctx.lineTo(0, 9);
            ctx.moveTo(-5.5, 9);
            ctx.lineTo(0, 2);
            ctx.lineTo(5.5, 9);
            ctx.stroke();
            ctx.fillStyle = "#ff7ca8";
            ctx.beginPath();
            ctx.arc(0, -5, 2.7, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = "#ff9ec2";
            ctx.beginPath();
            ctx.arc(0, 2, 4.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = "#ffd866";
            ctx.beginPath();
            ctx.arc(0, -9.8, 1.6, 0, Math.PI * 2);
            ctx.fill();
        } else if (kind === "moganshan") {
            // 莫干山露营：青黛双峰 + 暖黄小帐篷
            ctx.fillStyle = "#4d9e72";
            ctx.strokeStyle = ink;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(-10, 7);
            ctx.lineTo(-4, -5);
            ctx.lineTo(2, 7);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = "#62b886";
            ctx.beginPath();
            ctx.moveTo(-2, 7);
            ctx.lineTo(4.5, -7);
            ctx.lineTo(10.5, 7);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // 暖光小帐篷
            ctx.fillStyle = "#ffe08c";
            ctx.beginPath();
            ctx.moveTo(-5, 8);
            ctx.lineTo(0, 0);
            ctx.lineTo(5, 8);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        } else if (kind === "blessing") {
            // 父亲的嘱托：朱红鎏金家书印章 + 暖心灯火
            ctx.fillStyle = "#c93b36";
            ctx.strokeStyle = ink;
            ctx.lineWidth = 1.15;
            drawRoundRectPath(ctx, -6.8, -6.8, 13.6, 13.6, 3);
            ctx.fill();
            ctx.stroke();
            ctx.strokeStyle = "#fff1cc";
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(-3.4, -2.5);
            ctx.lineTo(3.4, -2.5);
            ctx.moveTo(-3.4, 0.8);
            ctx.lineTo(3.4, 0.8);
            ctx.moveTo(-3.4, 4);
            ctx.lineTo(1.8, 4);
            ctx.stroke();
        } else if (kind === "huaniao") {
            // 红白条纹花鸟岛灯塔 + 暖金灯顶
            ctx.strokeStyle = ink;
            ctx.lineWidth = 1.2;
            ctx.fillStyle = "#fff9ee";
            ctx.beginPath();
            ctx.moveTo(-4.8, 8.5);
            ctx.lineTo(-3, -5);
            ctx.lineTo(3, -5);
            ctx.lineTo(4.8, 8.5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // 红色条纹
            ctx.fillStyle = "#e65c5c";
            ctx.fillRect(-3.6, -1.5, 7.2, 3.2);
            ctx.fillRect(-4.2, 4, 8.4, 2.8);
            // 灯室与尖顶
            ctx.fillStyle = "#ffe066";
            ctx.fillRect(-3, -8.5, 6, 3.5);
            ctx.strokeRect(-3, -8.5, 6, 3.5);
            ctx.fillStyle = "#e65c5c";
            ctx.beginPath();
            ctx.moveTo(-4, -8.5);
            ctx.lineTo(0, -12);
            ctx.lineTo(4, -8.5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        } else {
            ctx.font = "15px sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(emojiFallback || "♥", 0, 1);
        }
    }

    function drawPaperPlane(ctx, x, y, angle) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        // 暖光晕
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 18);
        g.addColorStop(0, "rgba(255, 240, 186, 0.72)");
        g.addColorStop(1, "rgba(255, 240, 186, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();

        // 手绘折纸小飞机
        ctx.fillStyle = "#fffaf0";
        ctx.strokeStyle = "#5c4338";
        ctx.lineWidth = 1.25;
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(-8, -6.5);
        ctx.lineTo(-4.5, 0);
        ctx.lineTo(-8, 6.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // 中折线
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(-4.5, 0);
        ctx.stroke();
        ctx.restore();
    }

    function renderConstellationMap(dt) {
        const ctx = mapState.ctx;
        if (!ctx || !mapState.nodes.length) return;
        const w = mapState.width;
        const h = mapState.height;
        const nodes = mapState.nodes;
        mapState.time += dt;
        const t = mapState.time;

        if (mapState.replaying) {
            mapState.replayProgress += dt * 0.13;
            const segIdx = Math.min(nodes.length - 1, Math.floor(mapState.replayProgress * nodes.length));
            if (segIdx !== mapState.active && mapState.selectStop) {
                mapState.selectStop(segIdx, true);
            }
            if (mapState.replayProgress >= 1) {
                mapState.replayProgress = 1;
                mapState.replaying = false;
            }
        }

        ctx.clearRect(0, 0, w, h);

        // ===== 1. 梦幻绘本暮色海面 =====
        const seaGrad = ctx.createLinearGradient(0, 0, w, h);
        seaGrad.addColorStop(0, "#15263d");
        seaGrad.addColorStop(0.55, "#112238");
        seaGrad.addColorStop(1, "#16304a");
        ctx.fillStyle = seaGrad;
        ctx.fillRect(0, 0, w, h);

        // 手绘柔和海波浪线
        const waveSpots = [
            [0.80, 0.28], [0.89, 0.36], [0.76, 0.44], [0.92, 0.54],
            [0.77, 0.84], [0.91, 0.88], [0.68, 0.88], [0.72, 0.17]
        ];
        waveSpots.forEach(([wu, wv], idx) => {
            const drift = Math.sin(t * 1.1 + idx * 1.3) * 5;
            drawCuteWave(ctx, wu * w + drift, wv * h, 26, 0.22);
        });

        // ===== 2. 苏南 & 上海手绘陆地轮廓（完整包覆浦东迪士尼与上理，平滑过渡长江口与东海） =====
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(-10, -10);
        ctx.lineTo(w * 0.56, -10);
        ctx.bezierCurveTo(w * 0.62, h * 0.14, w * 0.72, h * 0.26, w * 0.75, h * 0.42);
        ctx.bezierCurveTo(w * 0.79, h * 0.56, w * 0.78, h * 0.68, w * 0.71, h * 0.76);
        ctx.bezierCurveTo(w * 0.62, h * 0.84, w * 0.50, h * 0.84, w * 0.36, h * 0.85);
        ctx.bezierCurveTo(w * 0.22, h * 0.86, w * 0.12, h * 0.90, -10, h * 0.90);
        ctx.closePath();

        // 海岸外层柔蓝浪花晕
        ctx.strokeStyle = "rgba(128, 206, 232, 0.22)";
        ctx.lineWidth = 14;
        ctx.stroke();

        // 温暖手账纸陆地填色
        const landGrad = ctx.createRadialGradient(w * 0.38, h * 0.46, 20, w * 0.38, h * 0.46, Math.max(w, h) * 0.65);
        landGrad.addColorStop(0, "#313634");
        landGrad.addColorStop(0.55, "#282e31");
        landGrad.addColorStop(1, "#21272d");
        ctx.fillStyle = landGrad;
        ctx.fill();

        // 手绘奶油铅笔海岸线
        ctx.strokeStyle = "rgba(238, 222, 192, 0.44)";
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // ===== 3. 西北太湖（等比缩放圆润轮廓，永不拉伸变形） =====
        const unit = Math.min(w, h);
        const lakeX = w * 0.13;
        const lakeY = h * 0.37;
        const lakeR = unit * 0.115;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(lakeX - lakeR * 0.82, lakeY - lakeR * 0.35);
        ctx.bezierCurveTo(lakeX - lakeR * 0.45, lakeY - lakeR * 1.05, lakeX + lakeR * 0.85, lakeY - lakeR * 0.82, lakeX + lakeR * 0.92, lakeY + lakeR * 0.05);
        ctx.bezierCurveTo(lakeX + lakeR * 0.95, lakeY + lakeR * 0.88, lakeX + lakeR * 0.05, lakeY + lakeR * 1.15, lakeX - lakeR * 0.68, lakeY + lakeR * 0.72);
        ctx.bezierCurveTo(lakeX - lakeR * 1.05, lakeY + lakeR * 0.45, lakeX - lakeR * 1.05, lakeY - lakeR * 0.05, lakeX - lakeR * 0.82, lakeY - lakeR * 0.35);
        ctx.closePath();
        ctx.fillStyle = "rgba(56, 118, 166, 0.58)";
        ctx.fill();
        ctx.strokeStyle = "rgba(182, 228, 248, 0.46)";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        drawCuteWave(ctx, lakeX + Math.sin(t) * 2, lakeY + lakeR * 0.12, Math.min(20, lakeR * 0.45), 0.38);
        ctx.font = `${w < 460 ? 11 : 12}px "Ma Shan Zheng", "Noto Serif SC", serif`;
        ctx.fillStyle = "rgba(196, 232, 250, 0.70)";
        ctx.textAlign = "center";
        ctx.fillText("太湖", lakeX, lakeY + lakeR * 0.52);
        ctx.restore();

        // ===== 4. 黄浦江手绘水彩流带（优雅曲行于陆地内，自然分隔浦西与浦东并汇入长江口） =====
        ctx.save();
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(w * 0.35, h * 0.84);
        ctx.bezierCurveTo(w * 0.43, h * 0.74, w * 0.54, h * 0.67, w * 0.55, h * 0.53);
        ctx.bezierCurveTo(w * 0.56, h * 0.41, w * 0.59, h * 0.32, w * 0.59, h * 0.20);
        ctx.quadraticCurveTo(w * 0.59, h * 0.14, w * 0.59, h * 0.08);
        ctx.strokeStyle = "rgba(68, 146, 198, 0.52)";
        ctx.lineWidth = w < 460 ? 7 : 9;
        ctx.stroke();
        ctx.strokeStyle = "rgba(186, 234, 255, 0.38)";
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 8]);
        ctx.lineDashOffset = -t * 14;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = `${w < 460 ? 10.5 : 11.5}px "Ma Shan Zheng", "Noto Serif SC", serif`;
        ctx.fillStyle = "rgba(186, 232, 252, 0.65)";
        ctx.textAlign = "center";
        ctx.fillText("黄浦江", w * 0.53, h * 0.74);
        ctx.restore();

        // ===== 5. 下半场专属地理绘本风物（西南莫干山青翠群山与篝火、东南临港滴水湖星桥、东海花鸟岛灯塔） =====
        // 5A. 西南湖州 · 莫干山青黛手绘山峦 + 摇曳星火
        ctx.save();
        const mx0 = w * 0.17;
        const my0 = h * 0.77;
        ctx.fillStyle = "rgba(44, 88, 68, 0.44)";
        ctx.strokeStyle = "rgba(164, 224, 188, 0.34)";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(mx0 - 54, my0 + 18);
        ctx.quadraticCurveTo(mx0 - 24, my0 - 32, mx0 + 4, my0 + 18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "rgba(56, 108, 82, 0.48)";
        ctx.beginPath();
        ctx.moveTo(mx0 - 18, my0 + 18);
        ctx.quadraticCurveTo(mx0 + 16, my0 - 42, mx0 + 52, my0 + 18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.font = `${w < 460 ? 10 : 11.5}px "Ma Shan Zheng", "Noto Serif SC", serif`;
        ctx.fillStyle = "rgba(182, 232, 200, 0.62)";
        ctx.textAlign = "center";
        ctx.fillText("莫干山竹海", mx0, my0 + 30);
        ctx.restore();

        // 5B. 东南海滨 · 临港滴水湖微光圆环 + 迷你星河鹊桥弧光
        ctx.save();
        const lgx = w * 0.72;
        const lgy = h * 0.72;
        const lgPulse = 0.5 + 0.5 * Math.sin(t * 2.1);
        ctx.fillStyle = "rgba(74, 152, 212, 0.46)";
        ctx.strokeStyle = `rgba(186, 230, 255, ${0.42 + lgPulse * 0.25})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(lgx, lgy + 4, w < 460 ? 15 : 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // 星桥柔弧
        ctx.strokeStyle = `rgba(255, 220, 142, ${0.28 + lgPulse * 0.24})`;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.arc(lgx, lgy + 4, (w < 460 ? 22 : 28), Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // 5C. 东南东海上的可爱花鸟岛 + 旋转金色灯塔光束
        const hn = nodes.find((n) => n.kind === "huaniao");
        const ix = hn ? hn.x : w * 0.88;
        const iy = hn ? hn.y + 8 : h * 0.75;
        ctx.save();
        const ripple = 0.5 + 0.5 * Math.sin(t * 1.8);
        ctx.strokeStyle = `rgba(148, 224, 240, ${0.18 + ripple * 0.16})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(ix, iy + 6, 32 + ripple * 5, 19 + ripple * 3, -0.15, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "#3a5a4e";
        ctx.strokeStyle = "rgba(244, 228, 188, 0.65)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(ix, iy + 6, 24, 14, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.save();
        ctx.translate(ix, iy - 6);
        const beamAngle = Math.sin(t * 0.9) * 0.75 - Math.PI * 0.72;
        ctx.rotate(beamAngle);
        const beamGrad = ctx.createLinearGradient(0, 0, 72, 0);
        beamGrad.addColorStop(0, "rgba(255, 232, 152, 0.42)");
        beamGrad.addColorStop(1, "rgba(255, 232, 152, 0)");
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(72, -14);
        ctx.lineTo(72, 14);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        ctx.restore();

        // ===== 6. 可爱手绘风景点缀（小树、小帆船、小云朵、手写地名、指北针） =====
        drawCuteTree(ctx, w * 0.27, h * 0.22, 0.95, true);
        drawCuteTree(ctx, w * 0.31, h * 0.26, 0.8, true);
        drawCuteTree(ctx, w * 0.18, h * 0.56, 0.95, false);
        drawCuteTree(ctx, w * 0.30, h * 0.77, 0.85, false);
        drawCuteTree(ctx, w * 0.46, h * 0.36, 0.78, true);

        // 漂浮棉花糖小云朵
        drawCuteCloud(ctx, ((w * 0.74 + t * 5) % (w + 60)) - 30, h * 0.14, 1.0);
        drawCuteCloud(ctx, ((w * 0.24 + t * 3.5) % (w + 60)) - 30, h * 0.11, 0.8);

        // 东海迷你摇摆小帆船
        ctx.save();
        const bx = w * 0.84;
        const by = h * 0.46 + Math.sin(t * 2.2) * 2.5;
        ctx.translate(bx, by);
        ctx.rotate(Math.sin(t * 1.8) * 0.08);
        ctx.fillStyle = "#f4e6cc";
        ctx.beginPath();
        ctx.moveTo(0, -13);
        ctx.lineTo(9, -1);
        ctx.lineTo(0, -1);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#ff9bb5";
        ctx.beginPath();
        ctx.moveTo(0, -13);
        ctx.lineTo(-5, -10.5);
        ctx.lineTo(0, -8.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#c9835b";
        ctx.beginPath();
        ctx.moveTo(-9, 0);
        ctx.lineTo(10, 0);
        ctx.lineTo(7, 4.5);
        ctx.lineTo(-6, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // 手写海域与城市注释
        ctx.save();
        ctx.font = '13px "Ma Shan Zheng", "Noto Serif SC", serif';
        ctx.fillStyle = "rgba(182, 224, 246, 0.42)";
        ctx.textAlign = "center";
        ctx.fillText("东 海", w * 0.87, h * 0.33);
        ctx.fillText("长江口", w * 0.67, h * 0.15);
        ctx.font = '15px "Ma Shan Zheng", "Noto Serif SC", serif';
        ctx.fillStyle = "rgba(248, 236, 210, 0.24)";
        ctx.fillText("上 海", w * 0.42, h * 0.40);

        // 左上手绘标题印章（随视角实时切换）
        ctx.textAlign = "left";
        ctx.font = '15px "Ma Shan Zheng", "Noto Serif SC", serif';
        ctx.fillStyle = "rgba(255, 242, 214, 0.84)";
        const mapCaption = mapState.mode === "second"
            ? "✦ 2026 夏秋 · 07–10 月手绘星图"
            : mapState.mode === "all"
                ? `✦ 2026 全年 ${nodes.length} 站 · 长三角足迹手绘星图`
                : "✦ 2026 春夏 · 02–05 月手绘星图";
        ctx.fillText(mapCaption, 18, 30);

        // 右上可爱手绘指北针 + 小月亮
        const cx = w - 36;
        const cy = 36;
        ctx.strokeStyle = "rgba(245, 224, 178, 0.45)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, 16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#f5cf7c";
        ctx.beginPath();
        ctx.moveTo(cx, cy - 11);
        ctx.lineTo(cx + 3.5, cy);
        ctx.lineTo(cx, cy + 3);
        ctx.lineTo(cx - 3.5, cy);
        ctx.closePath();
        ctx.fill();
        ctx.font = '600 9px "Cormorant Garamond", serif';
        ctx.textAlign = "center";
        ctx.fillStyle = "#fff1cc";
        ctx.fillText("N", cx, cy - 18);

        // 手账内虚线画框
        ctx.strokeStyle = "rgba(246, 230, 198, 0.14)";
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 6]);
        drawRoundRectPath(ctx, 9, 9, w - 18, h - 18, 18);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // ===== 7. 手绘奶油虚线旅程路径 & 飞行小纸飞机 =====
        const totalSegs = nodes.length - 1;
        const activeFloat = mapState.replayProgress * totalSegs;
        let planePos = null;

        for (let i = 0; i < totalSegs; i++) {
            const a = nodes[i];
            const b = nodes[i + 1];
            const dist = Math.hypot(b.x - a.x, b.y - a.y);
            const curveSign = i % 2 === 0 ? -1 : 1;
            const mx = (a.x + b.x) * 0.5;
            const my = (a.y + b.y) * 0.5 + curveSign * Math.min(34, dist * 0.2);

            const segProg = Math.max(0, Math.min(1, activeFloat - i));
            if (segProg <= 0) continue;

            const isFocusedSeg = i === mapState.active || i + 1 === mapState.active;
            const isSecondSeg = (a.data && a.data.half === "second") || (b.data && b.data.half === "second");
            ctx.save();
            ctx.strokeStyle = isFocusedSeg
                ? "rgba(255, 224, 152, 0.92)"
                : isSecondSeg
                    ? "rgba(246, 206, 128, 0.62)"
                    : "rgba(182, 214, 242, 0.34)";
            ctx.lineWidth = isFocusedSeg ? 2.7 : (isSecondSeg ? 2.1 : 1.45);
            ctx.lineCap = "round";
            ctx.setLineDash(isSecondSeg ? [6, 6] : [4, 7]);
            ctx.lineDashOffset = -t * (isSecondSeg ? 18 : 11);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.quadraticCurveTo(mx, my, b.x, b.y);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();

            // 计算小纸飞机位置（重演时跟当前进度飞，平时沿全旅程温柔巡航）
            const cruisePos = (t * 0.16) % totalSegs;
            const targetSeg = mapState.replaying ? Math.min(totalSegs - 1, Math.floor(activeFloat)) : Math.floor(cruisePos);
            if (i === targetSeg) {
                const u = mapState.replaying
                    ? Math.max(0.01, Math.min(0.99, activeFloat - i))
                    : (cruisePos - i);
                const omu = 1 - u;
                const px = omu * omu * a.x + 2 * omu * u * mx + u * u * b.x;
                const py = omu * omu * a.y + 2 * omu * u * my + u * u * b.y;
                const dux = 2 * omu * (mx - a.x) + 2 * u * (b.x - mx);
                const duy = 2 * omu * (my - a.y) + 2 * u * (b.y - my);
                planePos = { x: px, y: py, angle: Math.atan2(duy, dux) };
            }
        }

        if (planePos) {
            drawPaperPlane(ctx, planePos.x, planePos.y, planePos.angle);
        }

        // ===== 8. 手绘贴纸地标与奶油标签（下半年流金首映 × 全年模式视觉分层） =====
        const compactMap = w < 460;
        const denseAll = nodes.length > 9;
        nodes.forEach((n, i) => {
            const isAct = i === mapState.active;
            const isHov = i === mapState.hovered;
            const isSecond = n.data && n.data.half === "second";
            const isSpecial = !!(n.data && n.data.featureKey);
            const bounce = isAct ? Math.sin(t * 4.2) * 3 : (isHov ? -3 : Math.sin(t * 1.8 + i) * 1.1);
            const px = n.x;
            const py = n.y + bounce;
            const baseR = compactMap ? (denseAll ? 12 : 14) : (denseAll ? 15 : 17.5);
            const r = isAct ? baseR + 3.5 : (isHov ? baseR + 2 : (isSecond ? baseR + 1 : baseR));

            ctx.save();
            if (denseAll && !isSecond && !isAct && !isHov) {
                ctx.globalAlpha = 0.72;
            }

            // 方案 A：三处藏珍站点绘制克制优雅的“一等亮星”双环微光（看过后收束为温润实心小金环）
            if (isSpecial) {
                const fKey = n.data.featureKey;
                const isVisited = visitedFeatures.has(fKey);
                const toneRgb = fKey === "qixi" ? "168, 214, 255" : fKey === "birthday" ? "248, 178, 206" : "248, 214, 138";
                if (!isVisited) {
                    // 慢速旋转极细虚线星环
                    ctx.save();
                    ctx.translate(px, py);
                    ctx.rotate(t * 0.42 + i);
                    ctx.strokeStyle = `rgba(${toneRgb}, ${isAct ? 0.85 : 0.56})`;
                    ctx.lineWidth = isAct ? 1.8 : 1.25;
                    ctx.setLineDash([4, 5]);
                    ctx.beginPath();
                    ctx.arc(0, 0, r + 6.5, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.setLineDash([]);
                    ctx.restore();

                    // 低调缓息外涟漪
                    const wavePhase = ((t * 0.42 + i * 0.33) % 1);
                    const waveR = r + 4 + wavePhase * 11;
                    const waveA = (1 - wavePhase) * (isAct ? 0.42 : 0.24);
                    ctx.strokeStyle = `rgba(${toneRgb}, ${waveA.toFixed(3)})`;
                    ctx.lineWidth = 1.1;
                    ctx.beginPath();
                    ctx.arc(px, py, waveR, 0, Math.PI * 2);
                    ctx.stroke();
                } else {
                    ctx.strokeStyle = `rgba(248, 216, 146, ${isAct ? 0.72 : 0.36})`;
                    ctx.lineWidth = 1.2;
                    ctx.beginPath();
                    ctx.arc(px, py, r + 4.5, 0, Math.PI * 2);
                    ctx.stroke();
                }
            } else if (isAct || isHov) {
                const pulse = 0.5 + 0.5 * Math.sin(t * 3.4 + i);
                ctx.strokeStyle = isAct
                    ? `rgba(255, 224, 152, ${0.46 + pulse * 0.34})`
                    : `rgba(246, 208, 126, ${0.22 + pulse * 0.22})`;
                ctx.lineWidth = isAct ? 1.8 : 1.2;
                ctx.setLineDash([4, 4]);
                ctx.beginPath();
                ctx.arc(px, py, r + 4.5 + pulse * 2.5, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);
            }

            // 地面小椭圆阴影
            ctx.fillStyle = "rgba(6, 10, 18, 0.42)";
            ctx.beginPath();
            ctx.ellipse(n.x, n.y + r + 3, r * 0.72, 3.5, 0, 0, Math.PI * 2);
            ctx.fill();

            // 奶油贴纸底圆
            ctx.fillStyle = isAct ? "#fffaf0" : n.badge;
            ctx.strokeStyle = isAct ? "#e6a85c" : (isSecond ? "#d69c4f" : "#5a4238");
            ctx.lineWidth = isAct ? 2.3 : (isSecond ? 1.9 : 1.5);
            ctx.beginPath();
            ctx.arc(px, py, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // 贴纸内专属手绘小插画
            ctx.save();
            ctx.translate(px, py);
            const iconScale = r / 17.5;
            ctx.scale(iconScale, iconScale);
            drawStickerIcon(ctx, n.kind, t, n.data.icon);
            ctx.restore();

            // 左上角迷你序标气泡（藏珍亮星标 ✦，重温后标 ✓）
            const br = compactMap ? 6.2 : 7.5;
            const visitedStar = isSpecial && visitedFeatures.has(n.data.featureKey);
            ctx.fillStyle = isAct ? "#e66b88" : (visitedStar ? "#c69948" : (isSpecial ? "#d69538" : "#5a4238"));
            ctx.beginPath();
            ctx.arc(px - r * 0.72, py - r * 0.72, br, 0, Math.PI * 2);
            ctx.fill();
            ctx.font = `600 ${compactMap ? 8 : 9}px "Cormorant Garamond", sans-serif`;
            ctx.fillStyle = "#fffaf0";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(isSpecial ? (visitedStar ? "✓" : "✦") : String(i + 1), px - r * 0.72, py - r * 0.72 + 0.5);

            // 可爱奶油手写风地名小标签（下半场模式附日期徽章）
            const rawLabel = n.data.shortName || n.data.city || "";
            const label = (mapState.mode === "second" && !compactMap && n.data.shortDate)
                ? `${n.data.shortDate} · ${rawLabel}`
                : rawLabel;
            const fontSize = compactMap ? (isAct ? 10 : 9) : (isAct ? 12 : 11);
            ctx.font = `${isAct ? "600" : "500"} ${fontSize}px "Noto Serif SC", serif`;
            const tw = ctx.measureText(label).width;
            const lw = tw + (compactMap ? 10 : 14);
            const lh = compactMap ? 17 : 20;
            const lx = Math.max(12, Math.min(w - lw - 12, px - lw * 0.5));
            const ly = py + r + 4;

            ctx.fillStyle = isAct ? "#fff7e8" : (isSecond ? "rgba(22, 26, 40, 0.9)" : "rgba(18, 24, 38, 0.80)");
            ctx.strokeStyle = isAct ? "#e6a85c" : (isSecond ? "rgba(246, 212, 134, 0.52)" : "rgba(246, 228, 194, 0.28)");
            ctx.lineWidth = 1.2;
            drawRoundRectPath(ctx, lx, ly, lw, lh, lh * 0.5);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = isAct ? "#4a332a" : "#f7efe2";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(label, lx + lw * 0.5, ly + lh * 0.5 + 0.5);

            // 选中项头顶飘一颗小爱心
            if (isAct) {
                drawMiniHeart(ctx, px + r * 0.78, py - r * 0.78 - Math.sin(t * 5) * 2, compactMap ? 4.2 : 5.2, "#ff87ab");
            }
            ctx.restore();
        });

        // ===== 9. 点击冒泡小爱心/星星粒子 =====
        for (let i = mapState.pops.length - 1; i >= 0; i--) {
            const p = mapState.pops[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt * 1.4;
            if (p.life <= 0) { mapState.pops.splice(i, 1); continue; }
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life);
            if (p.heart) {
                drawMiniHeart(ctx, p.x, p.y, 4.5 * p.life, p.color);
            } else {
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, 2.2 * p.life, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
    }

    // ==================== 第四幕：年度之最、证据馆、意义、语录、秘密暗号 ====================
    const SECRET_ARCHIVE = [
        {
            key: "wheelchair",
            aliases: ["轮椅", "迪士尼轮椅", "守护"],
            tag: "SECRET 01 · 迪士尼的第二天",
            title: "关于「轮椅」的秘密承诺",
            body: "输入这个词，你会回到迪士尼的第二天。阳光很好，你坐在轮椅上，我推着你。路人可能觉得你是个行动不便的游客，但只有我们知道，这是一个关于「守护」的承诺。那晚之后，第二天我选择用轮椅推你走完整个乐园。这不是补偿，是本能。守护你，不需要理由。",
            effect: "gold"
        },
        {
            key: "thesis",
            aliases: ["论文致谢", "致谢", "毕业论文", "毕业论文致谢"],
            tag: "SECRET 02 · 人生最高光的时刻",
            title: "我这辈子收到过最重的情书",
            body: "你在你人生最高光的时刻，公开、永久地感谢了我。那是我这辈子，收到过最重的情书。现在，换我用整个网站，来回应你。",
            effect: "spotlight"
        },
        {
            key: "kid",
            aliases: ["小朋友", "我的小朋友", "宝宝", "周蕊蕊"],
            tag: "SECRET 03 · 专属称呼",
            title: "你可以永远在我面前做孩子",
            body: "这是我的专属称呼。它代表：你可以永远在我面前做孩子。不用假装坚强，不用事事完美。累了有轮椅，困了有肩膀，饿了有大学路的面包。今天快乐，永远快乐。",
            effect: "heart"
        }
    ];

    function bindHoloTilt(el) {
        if (REDUCED) return;
        el.addEventListener("mousemove", (e) => {
            const rect = el.getBoundingClientRect();
            const px = (e.clientX - rect.left) / rect.width;
            const py = (e.clientY - rect.top) / rect.height;
            el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
            el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
            const rx = (0.5 - py) * 7;
            const ry = (px - 0.5) * 7;
            el.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`;
        });
        el.addEventListener("mouseleave", () => {
            el.style.transform = "";
        });
    }

    function setupAct4() {
        // 4A: 年度之最
        const hlGrid = document.getElementById("ybHighlightsGrid");
        const highlights = Array.isArray(SETTINGS.highlights) ? SETTINGS.highlights : [];
        if (hlGrid && highlights.length) {
            const payload = highlights.map((h) => ({ src: h.img, date: h.label, title: h.title }));
            highlights.forEach((h, idx) => {
                const card = document.createElement("article");
                card.className = "yb-award-card yb-holo-card yb-reveal";
                card.dataset.cursor = "放大";
                const imgWrap = document.createElement("div");
                imgWrap.className = "yb-award-img";
                const img = document.createElement("img");
                img.alt = h.title || "";
                applySmartImage(img, h.img, { lazy: true });
                imgWrap.appendChild(img);

                const body = document.createElement("div");
                body.className = "yb-award-body";
                body.innerHTML = `
                    <span class="yb-award-label">✦ ${esc(h.label || "")}</span>
                    <h3>${esc(h.title || "")}</h3>
                    <p>${esc(h.text || "")}</p>
                `;
                card.append(imgWrap, body);
                card.addEventListener("click", () => openLightbox(payload, idx));
                bindHoloTilt(card);
                hlGrid.appendChild(card);
            });
        }

        // 4B: 这一年，我们留下的爱与承诺（斜向丝绒鎏金信封 × 4 张扇形弹性弹出信卡）
        const magicArena = document.getElementById("ybMagicArena");
        const magicFan = document.getElementById("ybMagicFan");
        const magicReader = document.getElementById("ybMagicReader");
        const magicReplayBtn = document.getElementById("ybMagicReplayBtn");
        const baseMilestones = Array.isArray(CFG.milestones) ? CFG.milestones.slice(0, 3) : [];
        const futurePromise = (SETTINGS.futurePromiseCard && typeof SETTINGS.futurePromiseCard === "object")
            ? SETTINGS.futurePromiseCard
            : {
                icon: "💍",
                badge: "PROMISE · FUTURE",
                shortTitle: "写给未来的承诺",
                title: "致未来 · 我给你的郑重承诺",
                desc: "前三张记录你一步步把我写进人生里的温柔；这一张，换我把余生的承诺郑重落款。",
                quote: "往后岁月，无论外界如何喧嚣变化，在我面前你永远拥有做小朋友的特权；我们继续并肩发光，谨记父亲的嘱托，把每一个平凡日子过成闪亮的纪念日。",
                clauses: ["永远留给你做小朋友的特权", "在更辽阔的舞台并肩托举", "走遍山海，过好每个纪念日", "谨记嘱托，余生护你周全"],
                stampLabel: "以爱落款 · 永久生效",
                photo: ""
            };

        const deckCards = [
            ...baseMilestones.map((m, idx) => ({
                badge: `MEMORY · 0${idx + 1}`,
                shortTitle: idx === 0 ? "毕业论文致谢" : (idx === 1 ? "永不凋零的花" : "最初的情书"),
                subTitle: idx === 0 ? "最重的一封情书" : (idx === 1 ? "亲手折下的温柔" : "书桌最显眼处"),
                icon: m.icon || "✦",
                title: m.title || "",
                desc: m.desc || "",
                quote: m.quote || "",
                img: m.img || "",
                isFuture: false
            })),
            {
                badge: futurePromise.badge || "PROMISE · FUTURE",
                shortTitle: futurePromise.shortTitle || "写给未来的承诺",
                subTitle: "继往开来 · 郑重落款",
                icon: futurePromise.icon || "💍",
                title: futurePromise.title || "致未来 · 我给你的郑重承诺",
                desc: futurePromise.desc || "",
                quote: futurePromise.quote || "",
                clauses: Array.isArray(futurePromise.clauses) ? futurePromise.clauses : [],
                stampLabel: futurePromise.stampLabel || "以爱落款 · 永久生效",
                img: futurePromise.photo || "",
                isFuture: true
            }
        ];

        let activeDeckIdx = 0;
        let promiseStamped = false;

        function renderDeckReader(idx) {
            if (!magicReader) return;
            const item = deckCards[idx];
            if (!item) return;
            activeDeckIdx = idx;

            if (magicFan) {
                magicFan.querySelectorAll(".yb-magic-card").forEach((el, i) => {
                    const sel = i === idx;
                    el.classList.toggle("is-selected", sel);
                    el.setAttribute("aria-selected", String(sel));
                });
            }

            magicReader.classList.toggle("is-future-reader", !!item.isFuture);
            if (!REDUCED) {
                magicReader.style.animation = "none";
                void magicReader.offsetWidth;
                magicReader.style.animation = "";
            }

            let quoteHtml = esc(item.quote || "");
            quoteHtml = quoteHtml.replace(
                /(最后，要特别感谢我的男朋友[^。]*。|山水一程，三生有幸[^。]*。)/g,
                "<mark>$1</mark>"
            );

            const hasPhoto = typeof item.img === "string" && item.img.trim();
            const clausesHtml = item.isFuture && item.clauses && item.clauses.length
                ? `<div class="yb-mr-clauses">${item.clauses.map((c) => `<span>✦ ${esc(c)}</span>`).join("")}</div>`
                : "";

            const promiseEmblemSvg = `<svg class="yb-mc-future-svg" viewBox="0 0 80 80" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
                <circle cx="32" cy="43" r="15" opacity="0.9"/>
                <circle cx="48" cy="43" r="15" opacity="0.72"/>
                <path d="M40 12 L42.5 21 L51.5 23.5 L42.5 26 L40 35 L37.5 26 L28.5 23.5 L37.5 21 Z" fill="rgba(255,238,184,0.88)" stroke="none"/>
                <circle cx="20" cy="24" r="1.8" fill="currentColor" stroke="none" opacity="0.75"/>
                <circle cx="60" cy="24" r="1.8" fill="currentColor" stroke="none" opacity="0.75"/>
            </svg>`;

            magicReader.innerHTML = `
                <div class="yb-mr-visual" id="ybMagicReaderVisual" ${hasPhoto ? 'data-cursor="放大"' : ""}>
                    ${hasPhoto
                        ? `<img id="ybMagicReaderImg" alt="${esc(item.title)}">`
                        : `<div class="yb-mr-future-emblem">
                                ${promiseEmblemSvg}
                                <span>For Our Forever</span>
                                <small>2026 → INFINITY</small>
                           </div>`}
                </div>
                <div class="yb-mr-body">
                    <span class="yb-mr-eyebrow">${esc(item.badge)}</span>
                    <h4 class="yb-mr-title">${esc(item.icon)} ${esc(item.title)}</h4>
                    <p class="yb-mr-desc">${esc(item.desc)}</p>
                    ${quoteHtml ? `<blockquote class="yb-mr-quote">${quoteHtml}</blockquote>` : ""}
                    ${clausesHtml}
                    ${item.isFuture ? `<button type="button" class="yb-promise-stamp-btn${promiseStamped ? " is-stamped" : ""}" id="ybPromiseStampBtn">${promiseStamped ? "✦ 已以爱落款 · 余生生效" : ("✦ " + esc(item.stampLabel))}</button>` : ""}
                </div>
            `;

            if (hasPhoto) {
                const rImg = document.getElementById("ybMagicReaderImg");
                if (rImg) applySmartImage(rImg, item.img, { noSize: true, lazy: true });
                const photoPayload = deckCards.filter((d) => d.img).map((d) => ({ src: d.img, date: d.badge, title: d.title }));
                const pIdx = Math.max(0, photoPayload.findIndex((p) => p.title === item.title));
                document.getElementById("ybMagicReaderVisual")?.addEventListener("click", () => {
                    openLightbox(photoPayload, pIdx);
                });
            }

            if (item.isFuture) {
                document.getElementById("ybPromiseStampBtn")?.addEventListener("click", (e) => {
                    promiseStamped = true;
                    e.currentTarget.classList.add("is-stamped");
                    e.currentTarget.textContent = "✦ 已以爱落款 · 余生生效";
                    if (atmoEngine) {
                        const r = e.currentTarget.getBoundingClientRect();
                        atmoEngine.burstAt(r.left + r.width / 2, r.top, {
                            count: 58,
                            heart: true,
                            colors: ["#fff4cf", "#f3cc78", "#f49cb8", "#ffffff"]
                        });
                    }
                    showToast("💍 承诺已以爱落款——2026 是起点，余生一起兑现。", 3600);
                });
            }
        }

        if (magicFan && magicArena && deckCards.length) {
            const fanLayouts = [
                { rot: "-6.5deg", y: "10px", tuckX: "110px", tuckRot: "-3deg", delay: "0.24s" },
                { rot: "-2.2deg", y: "-4px", tuckX: "36px",  tuckRot: "-1deg", delay: "0.34s" },
                { rot: "2.2deg",  y: "-4px", tuckX: "-36px", tuckRot: "1deg",  delay: "0.44s" },
                { rot: "6.5deg",  y: "10px", tuckX: "-110px",tuckRot: "3deg",  delay: "0.54s" }
            ];
            const cardPromiseSvg = `<svg class="yb-mc-future-svg" viewBox="0 0 80 80" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">
                <circle cx="32" cy="44" r="14.5" opacity="0.92"/>
                <circle cx="48" cy="44" r="14.5" opacity="0.72"/>
                <path d="M40 12 L42.5 21 L51.5 23.5 L42.5 26 L40 35 L37.5 26 L28.5 23.5 L37.5 21 Z" fill="rgba(255,238,184,0.9)" stroke="none"/>
                <circle cx="20" cy="24" r="1.6" fill="currentColor" stroke="none" opacity="0.7"/>
                <circle cx="60" cy="24" r="1.6" fill="currentColor" stroke="none" opacity="0.7"/>
            </svg>`;
            magicFan.innerHTML = "";
            deckCards.forEach((item, idx) => {
                const lay = fanLayouts[idx] || fanLayouts[0];
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "yb-magic-card" + (item.isFuture ? " is-future-card" : "");
                btn.setAttribute("role", "tab");
                btn.setAttribute("aria-selected", String(idx === 0));
                btn.dataset.cursor = item.isFuture ? "拆开承诺" : "细读信笺";
                btn.style.setProperty("--arc-rot", lay.rot);
                btn.style.setProperty("--arc-y", lay.y);
                btn.style.setProperty("--tuck-x", lay.tuckX);
                btn.style.setProperty("--tuck-rot", lay.tuckRot);
                btn.style.setProperty("--pop-delay", lay.delay);

                const hasPhoto = typeof item.img === "string" && item.img.trim();
                btn.innerHTML = `
                    <div class="yb-mc-frame">
                        <div class="yb-mc-media">
                            ${hasPhoto
                                ? `<img alt="${esc(item.shortTitle)}">`
                                : `<div class="yb-mc-future-art">
                                        ${cardPromiseSvg}
                                        <span class="yb-mc-future-latin">Promise</span>
                                   </div>`}
                            <span class="yb-mc-badge">${esc(item.badge)}</span>
                        </div>
                        <div class="yb-mc-foot">
                            <span class="yb-mc-title">${esc(item.shortTitle)}</span>
                            <span class="yb-mc-sub">${esc(item.subTitle)}</span>
                        </div>
                        <span class="yb-mc-glint" aria-hidden="true"></span>
                    </div>
                `;
                if (hasPhoto) {
                    const img = btn.querySelector("img");
                    if (img) applySmartImage(img, item.img, { lazy: true, smallCard: true });
                }
                btn.addEventListener("click", (e) => {
                    renderDeckReader(idx);
                    if (atmoEngine) {
                        const r = e.currentTarget.getBoundingClientRect();
                        atmoEngine.burstAt(r.left + r.width / 2, r.top + r.height * 0.35, {
                            count: item.isFuture ? 40 : 20,
                            colors: item.isFuture ? ["#fff5d4", "#f4ce7a", "#f49cb8"] : ["#ffe8ad", "#f2b8c8"]
                        });
                    }
                });
                magicFan.appendChild(btn);
            });

            let magicReplayTimer = null;
            let magicBurstTimer = null;

            function launchEnvelopeFan(withBurst, isReplay) {
                clearTimeout(magicReplayTimer);
                clearTimeout(magicBurstTimer);

                const fireLaunch = () => {
                    magicArena.classList.remove("is-tucking");
                    void magicArena.offsetWidth;
                    magicArena.classList.add("is-launched");
                    if (withBurst && atmoEngine) {
                        magicBurstTimer = setTimeout(() => {
                            const r = magicArena.getBoundingClientRect();
                            atmoEngine.burstAt(r.left + r.width * 0.5, r.top + r.height * 0.62, {
                                count: 46,
                                colors: ["#fff3cc", "#f2c872", "#e46b82", "#ffffff"]
                            });
                        }, 260);
                    }
                };

                if (isReplay && magicArena.classList.contains("is-launched")) {
                    // 先零延迟顺滑收回 4 张信卡并合上三角封盖，停顿一瞬后再掀盖弹性弹出
                    magicArena.classList.add("is-tucking");
                    magicArena.classList.remove("is-launched");
                    magicReplayTimer = setTimeout(fireLaunch, 580);
                } else {
                    magicArena.classList.remove("is-tucking", "is-launched");
                    void magicArena.offsetWidth;
                    magicReplayTimer = setTimeout(fireLaunch, 60);
                }
            }

            if ("IntersectionObserver" in window && !REDUCED) {
                let firstPop = false;
                const io = new IntersectionObserver((entries) => {
                    if (entries[0].isIntersecting && !firstPop) {
                        firstPop = true;
                        launchEnvelopeFan(true, false);
                        io.disconnect();
                    }
                }, { threshold: 0.25 });
                io.observe(magicArena);
            } else {
                magicArena.classList.add("is-launched");
            }

            magicReplayBtn?.addEventListener("click", () => {
                launchEnvelopeFan(true, true);
            });

            renderDeckReader(0);
        }

        // 4C: 这一年，你给我的底气与温度 × 2027+ 携手向前（方案 A：3D 双面多米诺翻牌）
        const meaningGrid = document.getElementById("ybMeaningGrid");
        const meaningTrack = document.getElementById("ybMeaningTrack");
        const meaningModeBtns = Array.from(document.querySelectorAll(".yb-meaning-mode-btn"));
        const meanings = Array.isArray(CFG.meaningToMe) ? CFG.meaningToMe : [];
        const futures = Array.isArray(SETTINGS.meaningFutures) ? SETTINGS.meaningFutures : [];

        if (meaningGrid && meanings.length) {
            const flipCards = [];
            meaningGrid.innerHTML = "";

            function syncMeaningSwitchUI() {
                if (!meaningTrack) return;
                const flippedCount = flipCards.filter((c) => c.classList.contains("is-flipped")).length;
                const side = flippedCount >= Math.ceil(flipCards.length / 2) ? "future" : "past";
                meaningTrack.dataset.side = side;
                meaningModeBtns.forEach((b) => {
                    const act = b.dataset.meaningSide === side;
                    b.classList.toggle("is-active", act);
                    b.setAttribute("aria-selected", String(act));
                });
            }

            meanings.forEach((m, idx) => {
                const f = futures[idx] || {
                    tag: `FUTURE 0${idx + 1} · 携手向前`,
                    title: "往后余生，与你并肩奔赴更辽阔的远方",
                    content: "2026 的每一步都让我更加笃定——未来的每一年，我都想继续牵紧你的手，把日子过成闪闪发光的风景。"
                };
                const card = document.createElement("article");
                card.className = "yb-flip-card yb-reveal";
                card.tabIndex = 0;
                card.setAttribute("role", "button");
                card.setAttribute("aria-pressed", "false");
                card.dataset.cursor = "翻面";
                card.innerHTML = `
                    <div class="yb-flip-inner">
                        <div class="yb-flip-face is-front">
                            <div class="yb-flip-top">
                                <span class="yb-meaning-no">2026 · CHAPTER 0${idx + 1}</span>
                                <span class="yb-flip-cue">翻看未来约定 ↻</span>
                            </div>
                            <h4>${esc(m.title || "")}</h4>
                            <p>${esc(m.content || "")}</p>
                        </div>
                        <div class="yb-flip-face is-back">
                            <div class="yb-flip-top">
                                <span class="yb-meaning-no">✦ ${esc(f.tag || ("FUTURE 0" + (idx + 1)))}</span>
                                <span class="yb-flip-cue">回到 2026 回忆 ↺</span>
                            </div>
                            <h4>${esc(f.title || "")}</h4>
                            <p>${esc(f.content || "")}</p>
                        </div>
                    </div>
                `;
                const toggleFlip = (e) => {
                    const flipped = card.classList.toggle("is-flipped");
                    card.setAttribute("aria-pressed", String(flipped));
                    syncMeaningSwitchUI();
                    if (atmoEngine && e && e.currentTarget) {
                        const r = e.currentTarget.getBoundingClientRect();
                        atmoEngine.burstAt(r.left + r.width / 2, r.top + r.height * 0.4, {
                            count: 18,
                            colors: flipped ? ["#fff4cf", "#f5ce7c", "#f4a8c0"] : ["#f2d28b", "#ffffff"]
                        });
                    }
                };
                card.addEventListener("click", toggleFlip);
                card.addEventListener("keydown", (e) => {
                    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleFlip(e); }
                });
                flipCards.push(card);
                meaningGrid.appendChild(card);
            });

            meaningModeBtns.forEach((btn) => {
                btn.addEventListener("click", () => {
                    const toFuture = btn.dataset.meaningSide === "future";
                    if (meaningTrack) meaningTrack.dataset.side = toFuture ? "future" : "past";
                    meaningModeBtns.forEach((b) => {
                        const act = b === btn;
                        b.classList.toggle("is-active", act);
                        b.setAttribute("aria-selected", String(act));
                    });
                    // 优雅的多米诺错落 3D 翻牌波浪
                    flipCards.forEach((c, i) => {
                        setTimeout(() => {
                            c.classList.toggle("is-flipped", toFuture);
                            c.setAttribute("aria-pressed", String(toFuture));
                        }, REDUCED ? 0 : i * 95);
                    });
                    if (toFuture) {
                        showToast("✦ 已翻转至 2027+ 未来约定 · 携手向前！");
                    }
                });
            });
        }

        // 4D: 语录跑马灯 & 年度三词
        const qTrack = document.getElementById("ybQuotesTrack");
        const quotes = Array.isArray(SETTINGS.quotes) ? SETTINGS.quotes : [];
        if (qTrack && quotes.length) {
            const renderItems = quotes.map((q) => `
                <article class="yb-quote-pill">
                    <p>「${esc(q.text || "")}」</p>
                    <cite>— ${esc(q.from || YEAR)}</cite>
                </article>
            `).join("");
            // 复制一份用于丝滑无缝循环
            qTrack.innerHTML = renderItems + (REDUCED ? "" : renderItems);
        }

        const kwGrid = document.getElementById("ybKeywordsGrid");
        const keywords = Array.isArray(SETTINGS.keywords) ? SETTINGS.keywords : [];
        if (kwGrid && keywords.length) {
            kwGrid.innerHTML = keywords.map((k, idx) => `
                <article class="yb-keyword-card yb-reveal">
                    <span class="yb-keyword-bg" aria-hidden="true">0${idx + 1}</span>
                    <span class="yb-keyword-word">${esc(k.word || "")}</span>
                    <p>${esc(k.note || "")}</p>
                </article>
            `).join("");
        }

        // 4E: 我们的共脑瞬间 · 双人脑电波同频仪（替代原秘密暗号板块）
        const theater = document.getElementById("ybSyncTheater");
        const canvas = document.getElementById("ybSyncCanvas");
        const tabsWrap = document.getElementById("ybSyncTabs");
        const meterEl = document.getElementById("ybSyncMeter");
        const codeEl = document.getElementById("ybSyncCode");
        const sceneEl = document.getElementById("ybSyncScene");
        const hisEl = document.getElementById("ybSyncHis");
        const herEl = document.getElementById("ybSyncHer");
        const noteEl = document.getElementById("ybSyncNote");
        const pulseBtn = document.getElementById("ybSyncPulseBtn");
        const livePromptEl = document.getElementById("ybSyncLivePrompt");
        const nextPromptBtn = document.getElementById("ybSyncNextPromptBtn");
        const hitBtn = document.getElementById("ybSyncHitBtn");
        const hitCountEl = document.getElementById("ybSyncHitCount");
        if (!theater || !canvas) return;

        const syncCfg = (SETTINGS.mindSync && typeof SETTINGS.mindSync === "object") ? SETTINGS.mindSync : {};
        const setEl = (id, val) => { const el = document.getElementById(id); if (el && val) el.textContent = val; };
        setEl("ybSyncKicker", syncCfg.kicker);
        setEl("ybSyncTitle", syncCfg.title);
        setEl("ybSyncSubtitle", syncCfg.subtitle);

        const defaultMoments = [
            { id: "signboard", short: "同一块招牌", code: "SYNC 01 · 街头视线", scene: "并肩走在街上，谁也没开口提醒", his: "「刚路过那块招牌，怎么写得这么有意思……」", her: "「诶！你快看那边那块招牌！！」", note: "转头发现，你正好也盯上了我刚在看的那一块。" },
            { id: "meme", short: "同一个梗", code: "SYNC 02 · 加密笑点", scene: "聊天聊到某个毫不相干的词，空气安静半秒", his: "「完了，脑子里自动播放起那个冷门梗……」", her: "「哈哈哈你是不是也突然想到了那个梗！！」", note: "不用解释前因后果，一个眼神就能接住彼此奇奇怪怪的脑洞。" },
            { id: "memory", short: "同一件旧事", code: "SYNC 03 · 记忆共振", scene: "某个普通的傍晚，一阵风吹过或路过熟悉的画面", his: "「突然想起来，那天我们好像也是这样……」", her: "「我刚刚正想说，这像不像那一次我们一起去……」", note: "原来那些一起走过的日子，也同步刻进了两个人的脑海里。" }
        ];
        const moments = Array.isArray(syncCfg.moments) && syncCfg.moments.length ? syncCfg.moments : defaultMoments;
        const prompts = Array.isArray(syncCfg.livePrompts) && syncCfg.livePrompts.length
            ? syncCfg.livePrompts
            : ["3-2-1 同时说出：今晚最想吃的一道美食！", "3-2-1 同时说出：今年最难忘的一次约会！"];

        mindSyncState.theater = theater;
        mindSyncState.canvas = canvas;
        mindSyncState.ctx = canvas.getContext("2d");
        mindSyncState.meterEl = meterEl;

        function resizeSyncCanvas() {
            const wrap = document.getElementById("ybSyncScopeWrap");
            if (!wrap || !mindSyncState.ctx) return;
            const cw = Math.floor(wrap.clientWidth || 0);
            const ch = Math.floor(wrap.clientHeight || 0);
            if (cw < 10 || ch < 10) return;
            const dpr = getCanvasDpr();
            mindSyncState.width = cw;
            mindSyncState.height = ch;
            canvas.width = Math.floor(cw * dpr);
            canvas.height = Math.floor(ch * dpr);
            mindSyncState.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        let pulseTimer = null;
        function triggerSyncResonance(intensity) {
            mindSyncState.phaseGap = Math.max(mindSyncState.phaseGap, intensity || 1.0);
            mindSyncState.flash = 1.0;
            theater.classList.add("is-pulsing");
            clearTimeout(pulseTimer);
            pulseTimer = setTimeout(() => theater.classList.remove("is-pulsing"), 760);
        }

        let curMomentIdx = 0;
        function renderMoment(idx, withPulse) {
            curMomentIdx = (idx + moments.length) % moments.length;
            const m = moments[curMomentIdx];
            if (codeEl) codeEl.textContent = m.code || `SYNC 0${curMomentIdx + 1}`;
            if (sceneEl) sceneEl.textContent = m.scene || "";
            if (hisEl) hisEl.textContent = m.his || "";
            if (herEl) herEl.textContent = m.her || "";
            if (noteEl) noteEl.textContent = m.note || "";
            if (tabsWrap) {
                Array.from(tabsWrap.children).forEach((btn, i) => {
                    const act = i === curMomentIdx;
                    btn.classList.toggle("is-active", act);
                    btn.setAttribute("aria-selected", String(act));
                });
            }
            if (withPulse) triggerSyncResonance(1.0);
        }

        if (tabsWrap) {
            tabsWrap.innerHTML = "";
            moments.forEach((m, i) => {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "yb-sync-tab";
                btn.setAttribute("role", "tab");
                btn.textContent = m.short || `共脑 ${i + 1}`;
                btn.addEventListener("click", () => renderMoment(i, true));
                tabsWrap.appendChild(btn);
            });
        }

        pulseBtn?.addEventListener("click", (e) => {
            triggerSyncResonance(1.15);
            if (atmoEngine) {
                const r = e.currentTarget.getBoundingClientRect();
                atmoEngine.burstAt(r.left + r.width / 2, r.top + r.height / 2, {
                    count: 30,
                    colors: ["#fff5d6", "#f2ca78", "#f49ebb"]
                });
            }
        });

        // 现场 3-2-1 共脑挑战与计数持久化
        const SYNC_COUNT_KEY = "yb2026_mind_sync_hits";
        let syncHits = 0;
        try { syncHits = Math.max(0, parseInt(localStorage.getItem(SYNC_COUNT_KEY) || "0", 10) || 0); } catch (_) {}
        if (hitCountEl) hitCountEl.textContent = String(syncHits);

        let promptIdx = 0;
        if (livePromptEl) livePromptEl.textContent = prompts[0];
        nextPromptBtn?.addEventListener("click", () => {
            promptIdx = (promptIdx + 1) % prompts.length;
            if (livePromptEl) livePromptEl.textContent = prompts[promptIdx];
            triggerSyncResonance(0.75);
        });

        hitBtn?.addEventListener("click", (e) => {
            syncHits += 1;
            try { localStorage.setItem(SYNC_COUNT_KEY, String(syncHits)); } catch (_) {}
            if (hitCountEl) hitCountEl.textContent = String(syncHits);
            triggerSyncResonance(1.3);
            if (atmoEngine) {
                const r = e.currentTarget.getBoundingClientRect();
                atmoEngine.burstAt(r.left + r.width / 2, r.top + r.height / 2, {
                    count: 52,
                    heart: true,
                    colors: ["#fff6d8", "#f2ca78", "#f49ebb", "#ffffff"]
                });
            }
            showToast(`⚡ 第 ${syncHits} 次现场共脑达成！我们果然永远调在同一个频道上 ✦`, 3200);
        });

        resizeSyncCanvas();
        window.addEventListener("resize", resizeSyncCanvas);
        if ("ResizeObserver" in window) {
            new ResizeObserver(() => resizeSyncCanvas()).observe(theater);
        }
        renderMoment(0, false);
    }

    const mindSyncState = {
        theater: null,
        canvas: null,
        ctx: null,
        meterEl: null,
        width: 1,
        height: 1,
        time: 0,
        phaseGap: 0.9,
        flash: 0
    };

    function renderMindSyncCanvas(dt) {
        const ctx = mindSyncState.ctx;
        if (!ctx || !mindSyncState.theater) return;
        const w = mindSyncState.width;
        const h = mindSyncState.height;
        if (w < 10 || h < 10) return;

        mindSyncState.time += REDUCED ? dt * 0.25 : dt;
        const t = mindSyncState.time;
        // 双波快速向 0 相位差磁吸咬合，呈现 100% 共振
        if (mindSyncState.phaseGap > 0.002) {
            mindSyncState.phaseGap *= Math.pow(0.06, dt);
            if (mindSyncState.phaseGap < 0.004) mindSyncState.phaseGap = 0;
        }
        if (mindSyncState.flash > 0) {
            mindSyncState.flash = Math.max(0, mindSyncState.flash - dt * 1.35);
        }

        const gap = mindSyncState.phaseGap;
        const syncPct = Math.round(100 - Math.min(18, gap * 16));
        if (mindSyncState.meterEl) {
            const label = syncPct >= 99 ? "⚡ 同频度 100% · MIND SYNC" : `⚡ 正在捕捉同频 · ${syncPct}%`;
            if (mindSyncState.meterEl.textContent !== label) mindSyncState.meterEl.textContent = label;
        }

        ctx.clearRect(0, 0, w, h);
        const cy = h * 0.56;
        const amp = Math.min(34, h * 0.24) * (1 + mindSyncState.flash * 0.22);
        const steps = perfTier === "lite" ? 48 : 84;

        // 柔和中心共鸣光带
        const syncFactor = 1 - Math.min(1, gap);
        const bgG = ctx.createRadialGradient(w * 0.5, cy, 4, w * 0.5, cy, w * 0.42);
        bgG.addColorStop(0, `rgba(255, 224, 158, ${0.14 * syncFactor + mindSyncState.flash * 0.14})`);
        bgG.addColorStop(0.55, `rgba(244, 158, 187, ${0.07 * syncFactor})`);
        bgG.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = bgG;
        ctx.fillRect(0, 0, w, h);

        function drawWave(phaseOffset, freqMul, glowCol, coreCol) {
            ctx.beginPath();
            for (let i = 0; i <= steps; i++) {
                const u = i / steps;
                const x = u * w;
                const env = Math.sin(u * Math.PI);
                const y = cy + Math.sin(u * Math.PI * 4.2 * freqMul - t * 3.1 + phaseOffset) * amp * env
                             + Math.sin(u * Math.PI * 8.4 - t * 4.4 + phaseOffset * 1.4) * (amp * 0.22) * env;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = glowCol;
            ctx.lineWidth = 5.5;
            ctx.stroke();
            ctx.strokeStyle = coreCol;
            ctx.lineWidth = 1.7;
            ctx.stroke();
        }

        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        // 我的脑波（香槟金）& 你的脑波（玫瑰粉）——随 gap → 0 精准叠合成炽热白金共振波！
        drawWave(-gap * 2.1, 1 + gap * 0.14, "rgba(242, 202, 120, 0.22)", "rgba(255, 232, 168, 0.92)");
        drawWave(gap * 2.1, 1 - gap * 0.12, "rgba(244, 158, 187, 0.22)", "rgba(255, 198, 220, 0.92)");

        // 当同频度逼近 100% 时，中心浮现一束纯净白金合波与脉动节点
        if (syncFactor > 0.72) {
            const al = (syncFactor - 0.72) / 0.28;
            drawWave(0, 1, `rgba(255, 248, 228, ${0.18 * al})`, `rgba(255, 252, 242, ${0.78 * al})`);
            for (let k = 1; k <= 3; k++) {
                const u = (k * 0.25 + (t * 0.12) % 0.25);
                const x = u * w;
                const env = Math.sin(u * Math.PI);
                const y = cy + Math.sin(u * Math.PI * 4.2 - t * 3.1) * amp * env
                             + Math.sin(u * Math.PI * 8.4 - t * 4.4) * (amp * 0.22) * env;
                ctx.fillStyle = `rgba(255, 250, 236, ${0.9 * al})`;
                ctx.beginPath();
                ctx.arc(x, y, 2.8 + mindSyncState.flash * 1.8, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();
    }

    // ==================== 终幕：3D 火漆情书 + 2027 放飞孔明灯 + 交互式烟花 ====================
    function setupAct5Finale() {
        // 5A: 立体火漆信封
        const env3d = document.getElementById("ybEnvelope3d");
        const sealBtn = document.getElementById("ybWaxSeal");
        const sheet = document.getElementById("ybLetterSheet");
        const tabsWrap = document.getElementById("ybLetterTabs");
        const resealBtn = document.getElementById("ybResealBtn");

        const envTo = document.getElementById("ybEnvTo");
        if (envTo && CFG.album && CFG.album.letterTo) envTo.textContent = CFG.album.letterTo;

        // 汇总本页可阅读的所有珍贵信件
        const letters = [];
        if (SETTINGS.finale && SETTINGS.finale.letter) {
            letters.push({
                tab: "2026 跨年终章",
                badge: "2026 跨年终章来信",
                date: `${YEAR}.12.31`,
                title: SETTINGS.finale.subtitle || "写在我们 2026 的最后一天",
                body: SETTINGS.finale.letter,
                sign: SETTINGS.finale.signature || "爱你的我"
            });
        }
        if (CFG.album && CFG.album.letter) {
            letters.push({
                tab: "写给蕊蕊的日常",
                badge: "手记 · 年末来信",
                date: `${YEAR}`,
                title: "大学路的面包与明天的早饭",
                body: CFG.album.letter,
                sign: CFG.album.signature || "周蕊蕊头号粉丝"
            });
        }
        (CFG.loveLetters || []).slice(0, 2).forEach((l) => {
            if (!l || !l.content) return;
            letters.push({
                tab: l.title || "情书",
                badge: `${l.from || "我"} 致 ${l.to || "宝宝"}`,
                date: String(l.date || YEAR).replace(/-/g, "."),
                title: l.title || "",
                body: l.content,
                sign: l.signature || ""
            });
        });

        function showLetter(idx) {
            const l = letters[idx];
            if (!l) return;
            const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
            set("ybLetterBadge", l.badge);
            set("ybLetterDate", l.date);
            set("ybLetterTitle", l.title);
            set("ybLetterSign", l.sign);
            const bodyEl = document.getElementById("ybLetterBody");
            if (bodyEl) {
                bodyEl.innerHTML = paragraphsHtml(l.body);
                bodyEl.querySelectorAll("p").forEach((p, i) => {
                    p.style.animationDelay = `${Math.min(i * 110, 650)}ms`;
                });
            }
            if (tabsWrap) {
                Array.from(tabsWrap.children).forEach((t, i) => t.classList.toggle("is-active", i === idx));
            }
        }

        if (tabsWrap && letters.length > 1) {
            tabsWrap.innerHTML = "";
            letters.forEach((l, i) => {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "yb-letter-tab" + (i === 0 ? " is-active" : "");
                btn.textContent = l.tab;
                btn.addEventListener("click", () => showLetter(i));
                tabsWrap.appendChild(btn);
            });
        }
        showLetter(0);

        let isUnsealing = false;
        if (sealBtn && env3d && sheet) {
            const isFinePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
            // 高定信封鼠标追踪金属扫光与微弱 3D 倾角（仅桌面精细指针启用）
            if (!REDUCED && isFinePointer) {
                env3d.addEventListener("mousemove", (e) => {
                    if (isUnsealing || env3d.classList.contains("is-opening")) return;
                    const rect = env3d.getBoundingClientRect();
                    const px = (e.clientX - rect.left) / rect.width;
                    const py = (e.clientY - rect.top) / rect.height;
                    env3d.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
                    env3d.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
                    const rx = (0.5 - py) * 5;
                    const ry = (px - 0.5) * 6;
                    env3d.style.transform = `perspective(1400px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
                });
                env3d.addEventListener("mouseleave", () => {
                    if (!isUnsealing) env3d.style.transform = "";
                });
            }

            function triggerUnseal(e) {
                if (isUnsealing) return;
                if (e) e.stopPropagation();
                isUnsealing = true;
                const rect = sealBtn.getBoundingClientRect();
                env3d.style.transform = "";
                if (atmoEngine) {
                    atmoEngine.burstAt(rect.left + rect.width / 2, rect.top + rect.height / 2, {
                        count: 68,
                        colors: ["#fff3cc", "#e6c682", "#d15b6a", "#fffaf0"]
                    });
                }
                env3d.classList.add("is-opening");
                setTimeout(() => {
                    env3d.classList.add("is-opened");
                    setTimeout(() => {
                        env3d.hidden = true;
                        sheet.hidden = false;
                        showLetter(0);
                    }, 380);
                }, 680);
            }

            // 点按火漆或信封任意位置均可立即丝滑拆封
            sealBtn.addEventListener("click", triggerUnseal);
            env3d.addEventListener("click", triggerUnseal);
        }

        if (resealBtn && env3d && sheet) {
            resealBtn.addEventListener("click", () => {
                isUnsealing = false;
                sheet.hidden = true;
                env3d.hidden = false;
                env3d.style.transform = "";
                env3d.classList.remove("is-opened", "is-opening");
            });
        }

        // 5B: 2027 愿望清单 & 放飞孔明灯
        const wishChipsEl = document.getElementById("ybWishChips");
        const wishForm = document.getElementById("ybWishForm");
        const wishInput = document.getElementById("ybWishInput");
        const WISH_STORAGE = "yb2027_custom_wishes";

        const baseWishes = (Array.isArray(SETTINGS.wishes) ? SETTINGS.wishes : [])
            .map((w) => (typeof w === "string" ? w : w && w.text))
            .filter(Boolean);
        let customWishes = [];
        try {
            const saved = JSON.parse(localStorage.getItem(WISH_STORAGE) || "[]");
            if (Array.isArray(saved)) customWishes = saved.filter((s) => typeof s === "string" && s.trim());
        } catch (_) {}

        function renderWishes() {
            if (!wishChipsEl) return;
            const all = [...baseWishes, ...customWishes];
            wishChipsEl.innerHTML = "";
            all.forEach((text) => {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "yb-wish-chip";
                btn.textContent = `🏮 ${text}`;
                btn.addEventListener("click", () => {
                    if (fwEngine) fwEngine.releaseLantern(text);
                    showToast(`🏮 已把「${text}」放飞到 2027 的星空`);
                });
                wishChipsEl.appendChild(btn);
            });
            if (fwEngine && !fwEngine._seeded) {
                fwEngine._seeded = true;
                fwEngine.seedLanterns(all);
            }
        }
        renderWishes();

        if (wishForm && wishInput) {
            wishForm.addEventListener("submit", (e) => {
                e.preventDefault();
                const val = wishInput.value.trim();
                if (!val) return;
                customWishes.push(val);
                try { localStorage.setItem(WISH_STORAGE, JSON.stringify(customWishes)); } catch (_) {}
                wishInput.value = "";
                renderWishes();
                if (fwEngine) {
                    fwEngine.releaseLantern(val);
                    fwEngine.launchTo(fwEngine.width * (0.3 + Math.random() * 0.4), fwEngine.height * 0.28, "heart");
                }
                showToast(`✨ 新愿望「${val}」已升入 2027 星海！`);
            });
        }

        // 5C: 跨年终章标题、倒计时与交互烟花
        const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
        set("ybFinaleTitle", SETTINGS.finale.title || "新年快乐");
        set("ybFinaleSub", SETTINGS.finale.subtitle || `${YEAR + 1}，也请多指教`);
        set("ybCountdownKicker", `${YEAR} → ${YEAR + 1} · GRAND FINALE`);

        let midnightFired = getNow() >= COUNTDOWN_TARGET;
        function updateCountdown() {
            const diff = COUNTDOWN_TARGET - getNow();
            const label = document.getElementById("ybCountdownLabel");
            const clock = document.getElementById("ybCdClock");
            if (diff <= 0) {
                if (label) label.textContent = `✦ ${YEAR + 1} 已经抵达 · 愿我们岁岁年年 ✦`;
                if (clock) clock.hidden = true;
                if (!midnightFired) {
                    midnightFired = true;
                    if (fwEngine) fwEngine.launchGrandShow(16000);
                    showToast(`🎆 ${YEAR + 1} 新年快乐！`, 4000);
                }
                return;
            }
            const sec = Math.floor(diff / 1000);
            set("ybCdD", pad(Math.floor(sec / 86400)));
            set("ybCdH", pad(Math.floor((sec % 86400) / 3600)));
            set("ybCdM", pad(Math.floor((sec % 3600) / 60)));
            set("ybCdS", pad(sec % 60));
            if (label) label.textContent = sec < 60 ? "马上就是新的一年了，一起倒数吧…" : `距离 ${YEAR + 1} 零点还有`;
        }
        updateCountdown();
        setInterval(updateCountdown, 250);

        // 烟花画布交互：点击夜空或桌面端拖拽即可发射专属烟花（移动端避免误触纵向滚屏）
        const skyStage = document.getElementById("ybSkyStage");
        const fwCanvas = document.getElementById("ybFireworksCanvas");
        if (skyStage && fwCanvas && fwEngine) {
            let lastDragFw = 0;
            skyStage.addEventListener("pointerdown", (e) => {
                if (e.target.closest("button, a, input, form")) return;
                const rect = fwCanvas.getBoundingClientRect();
                fwEngine.launchTo(e.clientX - rect.left, e.clientY - rect.top);
            });
            skyStage.addEventListener("pointermove", (e) => {
                if (e.pointerType !== "mouse" || e.buttons !== 1) return;
                if (e.target.closest("button, a, input, form")) return;
                const now = performance.now();
                if (now - lastDragFw < 240) return;
                lastDragFw = now;
                const rect = fwCanvas.getBoundingClientRect();
                fwEngine.launchTo(e.clientX - rect.left, e.clientY - rect.top);
            }, { passive: true });

            // 滚动到终幕夜空时，自动温柔地放一波迎宾烟花
            if ("IntersectionObserver" in window) {
                let welcomed = false;
                const io = new IntersectionObserver((entries) => {
                    if (entries[0].isIntersecting && !welcomed) {
                        welcomed = true;
                        fwEngine.resize();
                        setTimeout(() => fwEngine.launchGrandShow(7500), 400);
                    }
                }, { threshold: 0.22 });
                io.observe(skyStage);
            }
        }

        document.getElementById("ybLaunchShowBtn")?.addEventListener("click", () => {
            if (fwEngine) fwEngine.launchGrandShow(12000);
            showToast("🎆 专属 2027 跨年烟花盛典已点亮！");
        });
        document.getElementById("ybLaunchHeartBtn")?.addEventListener("click", () => {
            if (fwEngine) {
                fwEngine.launchTo(fwEngine.width * 0.5, fwEngine.height * 0.27, "heart");
                setTimeout(() => fwEngine.launchTo(fwEngine.width * 0.34, fwEngine.height * 0.34, "heart"), 350);
                setTimeout(() => fwEngine.launchTo(fwEngine.width * 0.66, fwEngine.height * 0.34, "heart"), 620);
            }
        });
        document.getElementById("ybBackTopBtn")?.addEventListener("click", () => {
            window.scrollTo({ top: 0, behavior: REDUCED ? "auto" : "smooth" });
        });
    }

    // ==================== 电影级灯箱 ====================
    const lightboxEl = document.getElementById("ybLightbox");
    const lbImg = document.getElementById("ybLightboxImg");
    const lbDate = document.getElementById("ybLightboxDate");
    const lbTitle = document.getElementById("ybLightboxTitle");
    const lbCount = document.getElementById("ybLightboxCount");
    const lbPrev = document.getElementById("ybLightboxPrev");
    const lbNext = document.getElementById("ybLightboxNext");
    let lbList = [];
    let lbIndex = 0;

    function renderLightbox() {
        const item = lbList[lbIndex];
        if (!item || !lbImg) return;
        applySmartImage(lbImg, item.src, { noSize: true });
        if (lbDate) lbDate.textContent = item.date || "";
        if (lbTitle) lbTitle.textContent = item.title || "";
        if (lbCount) lbCount.textContent = lbList.length > 1 ? `${lbIndex + 1} / ${lbList.length}` : "";
        if (lbPrev) lbPrev.hidden = lbList.length <= 1;
        if (lbNext) lbNext.hidden = lbList.length <= 1;
    }

    function openLightbox(items, startIndex = 0) {
        if (!lightboxEl || !items || !items.length) return;
        lbList = items;
        lbIndex = Math.max(0, Math.min(items.length - 1, startIndex));
        renderLightbox();
        lightboxEl.classList.add("is-open");
        lightboxEl.setAttribute("aria-hidden", "false");
    }

    function closeLightbox() {
        if (!lightboxEl) return;
        lightboxEl.classList.remove("is-open");
        lightboxEl.setAttribute("aria-hidden", "true");
    }

    function stepLightbox(dir) {
        if (lbList.length <= 1) return;
        lbIndex = (lbIndex + dir + lbList.length) % lbList.length;
        renderLightbox();
    }

    document.getElementById("ybLightboxClose")?.addEventListener("click", closeLightbox);
    lbPrev?.addEventListener("click", () => stepLightbox(-1));
    lbNext?.addEventListener("click", () => stepLightbox(1));
    lightboxEl?.addEventListener("click", (e) => { if (e.target === lightboxEl) closeLightbox(); });
    document.addEventListener("keydown", (e) => {
        if (lightboxEl && lightboxEl.classList.contains("is-open")) {
            if (e.key === "Escape") closeLightbox();
            else if (e.key === "ArrowLeft") stepLightbox(-1);
            else if (e.key === "ArrowRight") stepLightbox(1);
        } else if (e.key === "Escape") {
            const spot = document.getElementById("ybSpotlightModal");
            if (spot && spot.classList.contains("is-open")) {
                spot.classList.remove("is-open");
                spot.setAttribute("aria-hidden", "true");
            } else if (typeof closeSpecialFeature === "function" && featureState.open) {
                closeSpecialFeature();
            }
        }
    });

    // ==================== 顶栏纪念馆下拉 & 自动电影漫游 ====================
    function setupChromeControls() {
        const menu = document.getElementById("ybArchiveMenu");
        const toggle = document.getElementById("ybArchiveToggle");
        if (menu && toggle) {
            toggle.addEventListener("click", (e) => {
                e.stopPropagation();
                const open = menu.classList.toggle("is-open");
                toggle.setAttribute("aria-expanded", String(open));
            });
            document.addEventListener("click", () => {
                menu.classList.remove("is-open");
                toggle.setAttribute("aria-expanded", "false");
            });
        }

        // 自动缓慢电影巡航滚动（浮点累加 + 关闭 smooth 抢占，兼容 60/120/144Hz 屏、手机端与车机）
        const cruiseBtn = document.getElementById("ybCruiseBtn");
        let cruising = false;
        let cruisePos = 0;
        let lastAppliedY = 0;

        function instantScrollY(y) {
            const target = Math.max(0, Math.round(y));
            try {
                window.scrollTo({ top: target, left: 0, behavior: "instant" });
            } catch (_) {
                window.scrollTo(0, target);
            }
            lastAppliedY = window.scrollY || window.pageYOffset || target;
        }

        function setCruise(on) {
            cruising = on;
            document.documentElement.classList.toggle("is-cruising", on);
            if (on) {
                cruisePos = window.scrollY || window.pageYOffset || 0;
                lastAppliedY = cruisePos;
            }
            if (!cruiseBtn) return;
            cruiseBtn.setAttribute("aria-pressed", String(on));
            const icon = cruiseBtn.querySelector(".yb-cruise-icon");
            const txt = cruiseBtn.querySelector(".yb-cruise-text");
            if (icon) icon.textContent = on ? "❚❚" : "▶";
            if (txt) txt.textContent = on ? "暂停放映" : "自动放映";
        }

        if (cruiseBtn) {
            cruiseBtn.addEventListener("click", () => {
                if (!cruising) {
                    if (audioEl && audioEl.paused) startMusic();
                    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
                    const curY = window.scrollY || window.pageYOffset || 0;
                    setCruise(true);
                    if (maxScroll > 16 && curY >= maxScroll - 16) {
                        cruisePos = 0;
                        instantScrollY(0);
                        showToast("✦ 已回到序幕，开启缓慢电影放映");
                    } else {
                        showToast("✦ 已开启缓慢电影放映，滑动即可随时接管");
                    }
                } else {
                    setCruise(false);
                }
            });
        }

        window.addEventListener("wheel", () => { if (cruising) setCruise(false); }, { passive: true });
        window.addEventListener("touchmove", () => { if (cruising) setCruise(false); }, { passive: true });
        window.addEventListener("keydown", (e) => {
            if (!cruising) return;
            if (cruiseBtn && cruiseBtn.contains(e.target)) return;
            if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " ", "Escape"].includes(e.key)) {
                setCruise(false);
            }
        });

        const spotlightModalEl = document.getElementById("ybSpotlightModal");

        return {
            stepCruise(dt) {
                if (!cruising) return;
                // 若正在看灯箱大图或弹窗，暂停推进但不取消放映
                if ((lightboxEl && lightboxEl.classList.contains("is-open"))
                    || (spotlightModalEl && spotlightModalEl.classList.contains("is-open"))) {
                    return;
                }
                const curY = window.scrollY || window.pageYOffset || 0;
                // 若用户手动拖动了浏览器滚动条或点击右侧锚点跳转，自动交回控制权
                if (Math.abs(curY - lastAppliedY) > 96) {
                    setCruise(false);
                    return;
                }
                const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
                if (curY >= maxScroll - 4 && cruisePos >= maxScroll - 4) {
                    setCruise(false);
                    showToast("✦ 自动放映已抵达终章");
                    return;
                }
                const speed = window.innerWidth <= 640 ? 54 : 66;
                cruisePos = Math.min(maxScroll, cruisePos + dt * speed);
                const nextY = Math.round(cruisePos);
                if (nextY !== Math.round(lastAppliedY)) {
                    instantScrollY(nextY);
                }
            }
        };
    }

    // ==================== 滚动显影、实时情绪传感、导航联动 ====================
    function setupScrollChoreography() {
        const bar = document.getElementById("ybScrollBar");
        const railDots = Array.from(document.querySelectorAll(".yb-rail-dot"));
        const acts = Array.from(document.querySelectorAll(".yb-act"));

        // 滚动显现（支持分片异步挂载后增量纳管）
        let revealIO = null;
        function observeReveals() {
            const nodes = document.querySelectorAll(".yb-reveal:not(.is-visible)");
            if (!("IntersectionObserver" in window) || REDUCED) {
                nodes.forEach((n) => n.classList.add("is-visible"));
                return;
            }
            if (!revealIO) {
                revealIO = new IntersectionObserver((entries) => {
                    entries.forEach((en) => {
                        if (en.isIntersecting) {
                            en.target.classList.add("is-visible");
                            revealIO.unobserve(en.target);
                        }
                    });
                }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });
            }
            nodes.forEach((n) => {
                if (!n.dataset.revealObserved) {
                    n.dataset.revealObserved = "1";
                    revealIO.observe(n);
                }
            });
        }

        // 缓存情绪与导览节点列表 + rAF 合并滚动计算，避免长卷滑动触发布局抖动
        let moodNodes = [];
        let railTargets = [];
        function refreshScrollNodes() {
            moodNodes = Array.from(document.querySelectorAll(".yb-story-card[data-mood], .yb-reel-projector[data-mood], .yb-birthday-bridge[data-mood], .yb-triumph-section[data-mood], .yb-act[data-mood]"));
            railTargets = Array.from(document.querySelectorAll(".yb-act, #act-triumph"));
            observeReveals();
        }

        // 实时依据视口中线判定当前章节 & 情绪色谱
        function syncScrollMood() {
            const scrollY = window.scrollY || window.pageYOffset;
            const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
            const progress = Math.max(0, Math.min(1, scrollY / max));
            if (bar) bar.style.width = `${(progress * 100).toFixed(2)}%`;
            if (cosmosEngine) cosmosEngine.setScroll(progress);

            const mid = window.innerHeight * 0.45;
            let chosenMood = "cosmos";
            let chosenLabel = "序幕 · 星河初启";
            let bestDist = Infinity;

            for (let i = 0; i < moodNodes.length; i++) {
                const el = moodNodes[i];
                if (el.hidden) continue;
                const r = el.getBoundingClientRect();
                if (r.top <= mid && r.bottom >= mid) {
                    const dist = Math.abs((r.top + r.bottom) * 0.5 - mid);
                    const isSpecific = !el.classList.contains("yb-act");
                    const priority = isSpecific ? dist * 0.25 : dist + 400;
                    if (priority < bestDist) {
                        bestDist = priority;
                        chosenMood = el.dataset.mood;
                        chosenLabel = el.dataset.moodLabel || chosenLabel;
                    }
                }
            }
            applyMood(chosenMood, chosenLabel);

            let activeActId = railTargets[0] ? railTargets[0].id : "";
            for (let i = 0; i < railTargets.length; i++) {
                const act = railTargets[i];
                if (act.hidden) continue;
                const r = act.getBoundingClientRect();
                if (r.top <= mid + 60) activeActId = act.id;
            }
            railDots.forEach((dot) => dot.classList.toggle("is-active", dot.dataset.act === activeActId));
        }

        let scrollTicking = false;
        function scheduleScrollSync() {
            if (scrollTicking) return;
            scrollTicking = true;
            requestAnimationFrame(() => {
                scrollTicking = false;
                syncScrollMood();
            });
        }

        refreshScrollNodes();
        syncScrollMood();
        window.addEventListener("scroll", scheduleScrollSync, { passive: true });
        window.addEventListener("resize", scheduleScrollSync, { passive: true });
        return { refresh: refreshScrollNodes };
    }

    // ==================== 桌面自定义柔光光标 & 星尘拖尾 ====================
    function setupLuminousCursor() {
        if (REDUCED || !window.matchMedia || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
        const dot = document.getElementById("ybCursorDot");
        const ring = document.getElementById("ybCursorRing");
        const label = document.getElementById("ybCursorLabel");
        if (!dot || !ring) return;

        let mx = -100, my = -100;
        let rx = -100, ry = -100;
        let lastTrail = 0;

        window.addEventListener("mousemove", (e) => {
            document.body.classList.add("has-cursor");
            mx = e.clientX;
            my = e.clientY;
            dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;

            if (cosmosEngine) {
                cosmosEngine.setPointer((mx / window.innerWidth) * 2 - 1, -((my / window.innerHeight) * 2 - 1));
            }
            const now = performance.now();
            if (atmoEngine && now - lastTrail > 42) {
                lastTrail = now;
                atmoEngine.addCursorTrail(mx, my);
            }

            const overControl = e.target.closest("button, a, input, textarea, form");
            const target = e.target.closest("[data-cursor]");
            // 悬停普通按钮/输入框时不遮挡按钮文字；仅在照片、画廊、画布或火漆印章上展开提示圆环
            const allowBadge = target && (!overControl || overControl === target && target.id === "ybWaxSeal");
            if (allowBadge) {
                ring.classList.add("is-expanded");
                if (label) label.textContent = target.dataset.cursor || "";
            } else {
                ring.classList.remove("is-expanded");
                if (label) label.textContent = "";
            }
        }, { passive: true });

        function collapseCursor() {
            ring.classList.remove("is-expanded");
            if (label) label.textContent = "";
        }
        window.addEventListener("scroll", collapseCursor, { passive: true });
        window.addEventListener("click", collapseCursor, { passive: true });
        document.addEventListener("mouseleave", () => {
            collapseCursor();
            document.body.classList.remove("has-cursor");
        });

        return function stepCursor(dt) {
            const k = Math.min(1, dt * 11);
            rx += (mx - rx) * k;
            ry += (my - ry) * k;
            ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
        };
    }

    // ==================== 独立华章：《循此苦旅，终抵群星》四重破晓剧场 ====================
    const TRIUMPH_STAGES = [
        {
            id: "storm",
            index: "MOVEMENT I / IV",
            latin: "THROUGH THE TURBULENCE",
            mood: "winter",
            moodLabel: "特别篇 · 暗潮与迷雾",
            heading: "动荡来得猝不及防，好在我们并肩淋雨",
            paragraphs: [
                "今年下半年，我们都撞上了公司部门变动带来的动荡与迷茫。那些原本以为安稳的节奏突然被打乱，未来一度像起了一层厚厚的雾。",
                "焦虑过、犹豫过，但回头看最庆幸的是——风浪来的时候，我们没有各自慌张，而是牵紧手决定：既然旧的航道变了，那就一起去更好的地方。"
            ],
            nextLabel: "下一重 · 暗夜改简历",
            emblemCaption: "Amidst the Fog · Side by Side",
            emblemSvg: `
                <svg viewBox="0 0 160 160" fill="none" stroke="url(#triGold1)" stroke-width="1.4" stroke-linecap="round">
                    <defs><linearGradient id="triGold1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#c4dcf4"/><stop offset="100%" stop-color="#e6c682"/></linearGradient></defs>
                    <circle cx="80" cy="80" r="56" stroke-dasharray="4 6" opacity="0.55"/>
                    <circle cx="80" cy="80" r="38" opacity="0.35"/>
                    <path d="M80 26 L90 70 L134 80 L90 90 L80 134 L70 90 L26 80 L70 70 Z" fill="rgba(196,220,244,0.1)"/>
                    <circle cx="80" cy="80" r="6" fill="#fff4d6"/>
                    <path d="M36 42 L48 54 M112 108 L124 120 M122 40 L110 52 M44 116 L34 126" opacity="0.45"/>
                </svg>`
        },
        {
            id: "grind",
            index: "MOVEMENT II / IV",
            latin: "MIDNIGHT CRAFT & SECRET INTERVIEWS",
            mood: "amber",
            moodLabel: "特别篇 · 暗夜微光",
            heading: "空余时间一字一句打磨简历，趁领导不在偷偷去面试",
            paragraphs: [
                "从年初因为「一份简历」相遇，到下半年并肩坐在屏幕前一点一点地更新简历。每一个下班后的夜晚、每一个难得的周末午后，我们互相帮对方改措辞、抠细节、模拟问答。",
                "还记得那些趁领导不在偷偷溜出去面试的日子吗？心跳得飞快，像两个秘密执行任务的战友——有点紧张，但一想到你在等我的好消息，浑身就都是底气。"
            ],
            nextLabel: "下一重 · 龙华寺焚香",
            emblemCaption: "Midnight Lamp · Quiet Courage",
            emblemSvg: `
                <svg viewBox="0 0 160 160" fill="none" stroke="url(#triGold2)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
                    <defs><linearGradient id="triGold2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff1cc"/><stop offset="100%" stop-color="#f2b05c"/></linearGradient></defs>
                    <rect x="44" y="34" width="72" height="92" rx="6" fill="rgba(242,176,92,0.08)"/>
                    <line x1="58" y1="58" x2="102" y2="58"/>
                    <line x1="58" y1="74" x2="96" y2="74" opacity="0.78"/>
                    <line x1="58" y1="90" x2="104" y2="90" opacity="0.65"/>
                    <line x1="58" y1="106" x2="84" y2="106" opacity="0.5"/>
                    <path d="M98 112 L124 86 L130 92 L104 118 L94 120 Z" fill="rgba(255,241,204,0.25)"/>
                    <path d="M120 34 L123 42 L131 45 L123 48 L120 56 L117 48 L109 45 L117 42 Z" fill="#fff1cc"/>
                </svg>`
        },
        {
            id: "temple",
            index: "MOVEMENT III / IV",
            latin: "INCENSE AT LONGHUA TEMPLE",
            mood: "amber",
            moodLabel: "特别篇 · 龙华焚香祈愿",
            heading: "龙华寺的一缕檀香，托起我们最真诚的祈愿",
            paragraphs: [
                "我们一起去了龙华寺。在千年古塔下点起三柱清香，青烟袅袅升向天空的那一刻，心里忽然变得很静、很稳。",
                "我们在佛前认真祈求：愿所有的努力不被辜负，愿每一场面试都能有个好结果，愿我们都能去往更配得上自己的远方。"
            ],
            nextLabel: "最终重 · 破晓摘星",
            emblemCaption: "Longhua Pagoda · Rising Prayers",
            emblemSvg: `
                <svg viewBox="0 0 160 160" fill="none" stroke="url(#triGold3)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
                    <defs><linearGradient id="triGold3" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff4d2"/><stop offset="100%" stop-color="#e88a64"/></linearGradient></defs>
                    <path d="M80 22 L80 34"/>
                    <path d="M62 48 Q80 38 98 48 L92 54 L68 54 Z" fill="rgba(246,188,128,0.12)"/>
                    <path d="M56 70 Q80 58 104 70 L97 77 L63 77 Z" fill="rgba(246,188,128,0.12)"/>
                    <path d="M50 93 Q80 80 110 93 L102 101 L58 101 Z" fill="rgba(246,188,128,0.12)"/>
                    <path d="M44 118 Q80 104 116 118 L108 126 L52 126 Z" fill="rgba(246,188,128,0.16)"/>
                    <path d="M72 54 L72 64 M88 54 L88 64 M66 77 L66 87 M94 77 L94 87 M61 101 L61 112 M99 101 L99 112" opacity="0.65"/>
                    <path d="M80 140 C74 132, 86 128, 80 120" opacity="0.7"/>
                </svg>`
        },
        {
            id: "dawn",
            index: "MOVEMENT IV / IV",
            latin: "PER ASPERA AD ASTRA · WE MADE IT",
            mood: "finale",
            moodLabel: "特别篇 · 破晓摘星",
            heading: "拨云见日，愿望成真——我们真的非常棒！",
            paragraphs: [
                "龙华寺的青烟真的带回了好消息。凭借着自己的智慧、韧劲与勇气，我们两个人都拿到了更好的工作，稳稳接住了命运递来的新起点。",
                "原来所有看似颠簸的苦旅，都是为了把我们托举向更辽阔的群星。亲爱的，这一年我们不仅谈了一场很甜的恋爱，更成了彼此最可靠、最闪耀的战友——我们真的太棒了！"
            ],
            nextLabel: "重温这一路的勇气 ↻",
            emblemCaption: "MMXXVI · Ad Astra · Dual Triumph",
            emblemSvg: `
                <svg viewBox="0 0 160 160" fill="none" stroke="url(#triGold4)" stroke-width="1.5" stroke-linecap="round">
                    <defs><linearGradient id="triGold4" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fffaf0"/><stop offset="50%" stop-color="#f5cf7c"/><stop offset="100%" stop-color="#f2a8bc"/></linearGradient></defs>
                    <circle cx="80" cy="80" r="54" stroke-dasharray="3 5" opacity="0.5"/>
                    <path d="M58 46 L63 63 L80 68 L63 73 L58 90 L53 73 L36 68 L53 63 Z" fill="rgba(255,244,210,0.28)"/>
                    <path d="M104 66 L109 82 L125 87 L109 92 L104 108 L99 92 L83 87 L99 82 Z" fill="rgba(242,168,188,0.28)"/>
                    <path d="M44 124 Q80 102 116 124" opacity="0.8"/>
                    <circle cx="80" cy="40" r="2.5" fill="#fff6d9"/>
                    <circle cx="80" cy="112" r="2" fill="#f5cf7c"/>
                </svg>`
        }
    ];

    const triumphState = {
        canvas: null,
        ctx: null,
        theater: null,
        width: 1,
        height: 1,
        dpr: 1,
        stageIndex: 0,
        stageId: "storm",
        time: 0,
        rain: [],
        motes: [],
        smoke: [],
        goldLeaves: [],
        resumeTimer: null
    };

    function setupTriumphTheater() {
        const section = document.getElementById("act-triumph");
        const theater = document.getElementById("ybTriumphTheater");
        const canvas = document.getElementById("ybTriumphCanvas");
        if (!section || !theater || !canvas) return;

        triumphState.theater = theater;
        triumphState.canvas = canvas;
        triumphState.ctx = canvas.getContext("2d");

        function resizeTriumph() {
            const cw = Math.floor(theater.clientWidth || 0);
            const ch = Math.floor(theater.clientHeight || 0);
            if (!cw || !ch) return;
            triumphState.dpr = getCanvasDpr();
            triumphState.width = Math.max(260, cw);
            triumphState.height = Math.max(320, ch);
            canvas.width = Math.floor(triumphState.width * triumphState.dpr);
            canvas.height = Math.floor(triumphState.height * triumphState.dpr);
            triumphState.ctx.setTransform(triumphState.dpr, 0, 0, triumphState.dpr, 0, 0);
        }

        // 初始化四态粒子池
        for (let i = 0; i < 48; i++) {
            triumphState.rain.push({
                x: Math.random(), y: Math.random(),
                len: 28 + Math.random() * 44,
                spd: 0.45 + Math.random() * 0.55,
                alpha: 0.12 + Math.random() * 0.22
            });
        }
        for (let i = 0; i < 42; i++) {
            triumphState.motes.push({
                x: Math.random(), y: Math.random(),
                r: 1.4 + Math.random() * 3.4,
                vy: 0.035 + Math.random() * 0.06,
                phase: Math.random() * Math.PI * 2
            });
        }
        for (let i = 0; i < 56; i++) {
            triumphState.smoke.push({
                age: Math.random(),
                drift: (Math.random() - 0.5) * 0.6,
                size: 16 + Math.random() * 28,
                phase: Math.random() * Math.PI * 2
            });
        }

        function spawnGoldShower(count = 64) {
            if (REDUCED) return;
            for (let i = 0; i < count; i++) {
                triumphState.goldLeaves.push({
                    x: Math.random() * triumphState.width,
                    y: -10 - Math.random() * 140,
                    vx: (Math.random() - 0.5) * 65,
                    vy: 55 + Math.random() * 95,
                    w: 4 + Math.random() * 5,
                    h: 2.5 + Math.random() * 3.5,
                    rot: Math.random() * Math.PI * 2,
                    vrot: (Math.random() - 0.5) * 6,
                    life: 1,
                    decay: 0.22 + Math.random() * 0.16,
                    color: i % 3 === 0 ? "#f6b4c8" : (i % 2 === 0 ? "#ffeaa8" : "#e6be6c")
                });
            }
        }

        function spawnIncenseSparks(count = 26) {
            if (REDUCED) return;
            const ox = triumphState.width * 0.72;
            const oy = triumphState.height * 0.88;
            for (let i = 0; i < count; i++) {
                triumphState.goldLeaves.push({
                    x: ox + (Math.random() - 0.5) * 60,
                    y: oy,
                    vx: (Math.random() - 0.5) * 42,
                    vy: -(65 + Math.random() * 90),
                    w: 3, h: 3,
                    rot: 0, vrot: 2,
                    life: 1,
                    decay: 0.45 + Math.random() * 0.25,
                    color: i % 2 === 0 ? "#ffd98a" : "#ff9b70"
                });
            }
        }

        const tabs = Array.from(document.querySelectorAll(".yb-triumph-tab"));
        const idxEl = document.getElementById("ybTriumphIndex");
        const latinEl = document.getElementById("ybTriumphLatin");
        const headEl = document.getElementById("ybTriumphHeading");
        const copyEl = document.getElementById("ybTriumphCopy");
        const widgetEl = document.getElementById("ybTriumphWidget");
        const visualEl = document.getElementById("ybTriumphVisual");
        const barEl = document.getElementById("ybTriumphBar");
        const nextTextEl = document.getElementById("ybTriumphNextText");
        const storyBox = theater.querySelector(".yb-triumph-story");

        function renderStageWidget(stage) {
            clearInterval(triumphState.resumeTimer);
            triumphState.resumeTimer = null;
            if (!widgetEl) return;
            widgetEl.innerHTML = "";

            if (stage.id === "grind") {
                const steps = [
                    { file: "Resume_v1_初稿整理.pdf", tag: "22:15 · 下班后梳理" },
                    { file: "Resume_v3_深夜并肩改稿版.pdf", tag: "23:40 · 逐字打磨亮点" },
                    { file: "Resume_偷偷溜出去面试版.pdf", tag: "14:30 · 趁领导不在赴约" },
                    { file: "Better_Offer_Unlocked.✦", tag: "愿望兑现 · 智慧与勇气" }
                ];
                let stepIdx = 0;
                widgetEl.innerHTML = `
                    <div class="yb-resume-ticker">
                        <div class="yb-resume-row">
                            <span class="yb-resume-file" id="ybResumeFile">${esc(steps[0].file)}</span>
                            <span class="yb-resume-badge" id="ybResumeTag">${esc(steps[0].tag)}</span>
                        </div>
                        <div class="yb-resume-steps" id="ybResumeSteps">
                            <i class="is-lit"></i><i></i><i></i><i></i>
                        </div>
                    </div>
                `;
                triumphState.resumeTimer = setInterval(() => {
                    stepIdx = (stepIdx + 1) % steps.length;
                    const fEl = document.getElementById("ybResumeFile");
                    const tEl = document.getElementById("ybResumeTag");
                    const sEl = document.getElementById("ybResumeSteps");
                    if (fEl) fEl.textContent = steps[stepIdx].file;
                    if (tEl) tEl.textContent = steps[stepIdx].tag;
                    if (sEl) Array.from(sEl.children).forEach((bar, i) => bar.classList.toggle("is-lit", i <= stepIdx));
                }, 2100);
            } else if (stage.id === "temple") {
                widgetEl.innerHTML = `
                    <div class="yb-temple-box">
                        <button type="button" class="yb-incense-btn" id="ybIncenseBtn">🕯️ 再续一柱祈愿香</button>
                        <div class="yb-fortune-slip" id="ybFortuneSlip" hidden>
                            <span class="yb-fortune-seal">上上签</span>
                            <div class="yb-fortune-text">
                                <strong>龙华古刹祈愿回响：</strong><br>
                                所求皆如愿，所行化坦途。面试必胜，前程似锦，双双得偿所愿！
                            </div>
                        </div>
                    </div>
                `;
                document.getElementById("ybIncenseBtn")?.addEventListener("click", (e) => {
                    spawnIncenseSparks(34);
                    const slip = document.getElementById("ybFortuneSlip");
                    if (slip) slip.hidden = false;
                    if (atmoEngine) {
                        const r = e.currentTarget.getBoundingClientRect();
                        atmoEngine.burstAt(r.left + r.width / 2, r.top, { count: 32, colors: ["#ffe6a3", "#ffaa78", "#fff7e6"] });
                    }
                    showToast("🕯️ 青烟袅袅上升——龙华寺的祈愿，如今全都应验了！");
                });
            } else if (stage.id === "dawn") {
                widgetEl.innerHTML = `
                    <div class="yb-dawn-medals">
                        <div class="yb-medal-card yb-holo-card">
                            <b>✦ 她的破局勋章</b>
                            <span>智慧果敢 · 拿下更好的新起点</span>
                        </div>
                        <div class="yb-medal-card yb-holo-card">
                            <b>✦ 我的破局勋章</b>
                            <span>并肩托举 · 奔赴更辽阔的舞台</span>
                        </div>
                    </div>
                    <button type="button" class="yb-cheer-btn" id="ybCheerBtn">🥂 为我们的勇敢与智慧干杯</button>
                `;
                widgetEl.querySelectorAll(".yb-medal-card").forEach(bindHoloTilt);
                document.getElementById("ybCheerBtn")?.addEventListener("click", (e) => {
                    spawnGoldShower(90);
                    if (atmoEngine) {
                        const r = e.currentTarget.getBoundingClientRect();
                        atmoEngine.burstAt(r.left + r.width / 2, r.top, { count: 68, heart: true, colors: ["#fff6d6", "#f5cf7c", "#f4a8be"] });
                    }
                    showToast("🥂 2026 最好的战绩：彼此托举，共同发光——我们真的非常棒！", 3800);
                });
            }
        }

        function renderStageVisual(stage) {
            if (!visualEl) return;
            const photoCfg = SETTINGS.triumphPhotos && SETTINGS.triumphPhotos[stage.id];
            if (photoCfg && typeof photoCfg === "string" && photoCfg.trim()) {
                visualEl.innerHTML = "";
                const frame = document.createElement("figure");
                frame.className = "yb-triumph-photo-frame";
                frame.dataset.cursor = "放大";
                const img = document.createElement("img");
                img.alt = stage.heading;
                applySmartImage(img, photoCfg, { noSize: true, lazy: true });
                frame.appendChild(img);
                frame.addEventListener("click", () => openLightbox([{ src: photoCfg, date: "2026 下半场", title: stage.heading }], 0));
                visualEl.appendChild(frame);
                return;
            }
            visualEl.innerHTML = `
                <div class="yb-triumph-emblem">
                    ${stage.emblemSvg}
                    <span class="yb-triumph-emblem-cap">${esc(stage.emblemCaption)}</span>
                </div>
            `;
        }

        function setStage(idx, userTriggered) {
            const total = TRIUMPH_STAGES.length;
            triumphState.stageIndex = (idx + total) % total;
            const stage = TRIUMPH_STAGES[triumphState.stageIndex];
            triumphState.stageId = stage.id;
            theater.dataset.stage = stage.id;
            section.dataset.mood = stage.mood;
            section.dataset.moodLabel = stage.moodLabel;

            tabs.forEach((t, i) => t.classList.toggle("is-active", i === triumphState.stageIndex));
            if (idxEl) idxEl.textContent = stage.index;
            if (latinEl) latinEl.textContent = stage.latin;
            if (headEl) headEl.textContent = stage.heading;
            if (copyEl) copyEl.innerHTML = stage.paragraphs.map((p) => `<p>${esc(p)}</p>`).join("");
            if (barEl) barEl.style.width = `${((triumphState.stageIndex + 1) / total) * 100}%`;
            if (nextTextEl) nextTextEl.textContent = stage.nextLabel;

            if (storyBox && !REDUCED) {
                storyBox.style.animation = "none";
                void storyBox.offsetWidth;
                storyBox.style.animation = "";
            }

            renderStageWidget(stage);
            renderStageVisual(stage);

            if (userTriggered) {
                applyMood(stage.mood, stage.moodLabel);
                if (stage.id === "dawn") spawnGoldShower(55);
                if (stage.id === "temple") spawnIncenseSparks(18);
            }
        }

        tabs.forEach((tab, i) => tab.addEventListener("click", () => setStage(i, true)));
        document.getElementById("ybTriumphPrev")?.addEventListener("click", () => setStage(triumphState.stageIndex - 1, true));
        document.getElementById("ybTriumphNext")?.addEventListener("click", () => setStage(triumphState.stageIndex + 1, true));

        resizeTriumph();
        window.addEventListener("resize", resizeTriumph);
        if ("ResizeObserver" in window) {
            new ResizeObserver(() => resizeTriumph()).observe(theater);
        }
        setStage(0, false);
    }

    function renderTriumphCanvas(dt) {
        const ctx = triumphState.ctx;
        if (!ctx) return;
        const w = triumphState.width;
        const h = triumphState.height;
        triumphState.time += dt;
        const t = triumphState.time;
        const st = triumphState.stageId;

        ctx.clearRect(0, 0, w, h);

        if (st === "storm") {
            // I: 深蓝银雾 + 电影微雨光丝
            const g = ctx.createRadialGradient(w * 0.72, h * 0.25, 10, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
            g.addColorStop(0, "rgba(116, 158, 212, 0.16)");
            g.addColorStop(0.55, "rgba(32, 48, 82, 0.10)");
            g.addColorStop(1, "rgba(8, 10, 20, 0)");
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, w, h);

            ctx.save();
            ctx.lineCap = "round";
            triumphState.rain.forEach((r) => {
                r.y += r.spd * dt * 0.65;
                r.x -= r.spd * dt * 0.12;
                if (r.y > 1.15) { r.y = -0.15; r.x = Math.random() * 1.2; }
                const x = r.x * w;
                const y = r.y * h;
                const grad = ctx.createLinearGradient(x, y, x - 9, y + r.len);
                grad.addColorStop(0, "rgba(182, 216, 248, 0)");
                grad.addColorStop(1, `rgba(182, 216, 248, ${r.alpha})`);
                ctx.strokeStyle = grad;
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(x - 9, y + r.len);
                ctx.stroke();
            });
            ctx.restore();
        } else if (st === "grind") {
            // II: 深夜书桌台灯柔光锥 + 上升暖金微粒
            const lamp = ctx.createRadialGradient(w * 0.76, h * 0.18, 12, w * 0.68, h * 0.45, Math.max(w, h) * 0.68);
            lamp.addColorStop(0, "rgba(255, 214, 134, 0.22)");
            lamp.addColorStop(0.45, "rgba(242, 168, 88, 0.08)");
            lamp.addColorStop(1, "rgba(0, 0, 0, 0)");
            ctx.fillStyle = lamp;
            ctx.fillRect(0, 0, w, h);

            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            triumphState.motes.forEach((m) => {
                m.y -= m.vy * dt;
                if (m.y < -0.05) { m.y = 1.05; m.x = Math.random(); }
                const x = m.x * w + Math.sin(t * 1.1 + m.phase) * 14;
                const y = m.y * h;
                const a = 0.25 + 0.45 * Math.sin(t * 2.4 + m.phase);
                const mg = ctx.createRadialGradient(x, y, 0, x, y, m.r * 4);
                mg.addColorStop(0, `rgba(255, 224, 152, ${Math.max(0, a)})`);
                mg.addColorStop(1, "rgba(255, 196, 110, 0)");
                ctx.fillStyle = mg;
                ctx.beginPath();
                ctx.arc(x, y, m.r * 4, 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.restore();
        } else if (st === "temple") {
            // III: 龙华寺暖绯古刹微光 + 实时流体檀香青烟袅袅升腾
            const warm = ctx.createRadialGradient(w * 0.72, h * 0.88, 10, w * 0.72, h * 0.55, Math.max(w, h) * 0.65);
            warm.addColorStop(0, "rgba(246, 146, 92, 0.24)");
            warm.addColorStop(0.5, "rgba(180, 74, 58, 0.09)");
            warm.addColorStop(1, "rgba(0, 0, 0, 0)");
            ctx.fillStyle = warm;
            ctx.fillRect(0, 0, w, h);

            const ox = w * 0.72;
            const oy = h * 0.92;
            // 香头一点暖红星火
            const ember = ctx.createRadialGradient(ox, oy, 0, ox, oy, 16);
            ember.addColorStop(0, "rgba(255, 224, 148, 0.92)");
            ember.addColorStop(0.4, "rgba(242, 108, 74, 0.55)");
            ember.addColorStop(1, "rgba(242, 108, 74, 0)");
            ctx.fillStyle = ember;
            ctx.beginPath();
            ctx.arc(ox, oy, 16, 0, Math.PI * 2);
            ctx.fill();

            // 丝绸流体青烟粒子
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            triumphState.smoke.forEach((s) => {
                s.age += dt * 0.14;
                if (s.age > 1) s.age -= 1;
                const rise = s.age;
                const curl = Math.sin(rise * 7.5 - t * 1.4 + s.phase) * (14 + rise * 44)
                    + Math.cos(rise * 3.8 + t * 0.9) * rise * 26;
                const x = ox + curl + s.drift * rise * 50;
                const y = oy - rise * h * 0.88;
                const rad = s.size * (0.45 + rise * 1.85);
                const alpha = Math.sin(rise * Math.PI) * 0.12;
                const sg = ctx.createRadialGradient(x, y, 0, x, y, rad);
                sg.addColorStop(0, `rgba(255, 232, 198, ${alpha})`);
                sg.addColorStop(0.55, `rgba(232, 186, 148, ${alpha * 0.5})`);
                sg.addColorStop(1, "rgba(232, 186, 148, 0)");
                ctx.fillStyle = sg;
                ctx.beginPath();
                ctx.arc(x, y, rad, 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.restore();
        } else if (st === "dawn") {
            // IV: 破晓体积金晖光束（Volumetric God Rays）+ 升腾金尘
            const sunX = w * 0.72;
            const sunY = h * 0.52;
            const dawn = ctx.createRadialGradient(sunX, sunY, 15, sunX, sunY, Math.max(w, h) * 0.85);
            dawn.addColorStop(0, "rgba(255, 236, 178, 0.28)");
            dawn.addColorStop(0.38, "rgba(246, 184, 156, 0.14)");
            dawn.addColorStop(1, "rgba(0, 0, 0, 0)");
            ctx.fillStyle = dawn;
            ctx.fillRect(0, 0, w, h);

            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            ctx.translate(sunX, sunY);
            for (let r = 0; r < 7; r++) {
                const ang = (Math.PI * 2 * r) / 7 + t * 0.055;
                ctx.save();
                ctx.rotate(ang);
                const ray = ctx.createLinearGradient(0, 0, Math.max(w, h) * 0.72, 0);
                ray.addColorStop(0, "rgba(255, 236, 176, 0.12)");
                ray.addColorStop(1, "rgba(255, 236, 176, 0)");
                ctx.fillStyle = ray;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.max(w, h) * 0.72, -36);
                ctx.lineTo(Math.max(w, h) * 0.72, 36);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            }
            ctx.restore();

            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            triumphState.motes.forEach((m) => {
                m.y -= m.vy * 1.3 * dt;
                if (m.y < -0.05) { m.y = 1.05; m.x = Math.random(); }
                const x = m.x * w + Math.cos(t + m.phase) * 18;
                const y = m.y * h;
                const a = 0.35 + 0.55 * Math.sin(t * 3 + m.phase);
                ctx.fillStyle = `rgba(255, 238, 188, ${Math.max(0, a)})`;
                ctx.beginPath();
                ctx.arc(x, y, m.r * 0.85, 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.restore();
        }

        // 香槟金箔雨 & 祈愿星火（干杯 / 续香触发）
        for (let i = triumphState.goldLeaves.length - 1; i >= 0; i--) {
            const p = triumphState.goldLeaves[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.rot += p.vrot * dt;
            p.life -= p.decay * dt;
            if (p.life <= 0) { triumphState.goldLeaves.splice(i, 1); continue; }
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.scale(1, Math.cos(p.rot * 1.4));
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
            ctx.restore();
        }
    }

    // ==================== 片尾隐藏彩蛋 · 第五大道午夜圣诞橱窗（Coach 隐喻剧场） ====================
    const XMAS_HANGTAG_ICONS = {
        carriage: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 37 C12 22, 29 20, 31 37 Z" fill="rgba(246,214,140,0.1)"/>
            <path d="M18 24 L25 24 M21.5 24 L21.5 31"/>
            <circle cx="16" cy="42" r="5.2"/>
            <circle cx="28" cy="42" r="5.2"/>
            <path d="M31 35 L42 35 C46 35, 48 31, 50 26 C52 22, 55 21, 57 23 C55 25, 53 26, 52 29 L53 42 M45 35 L43 42 M49 35 L50 42"/>
            <path d="M7 48 Q32 45 57 48" opacity="0.55"/>
        </svg>`,
        clasp: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true">
            <circle cx="32" cy="32" r="22" opacity="0.38" stroke-dasharray="3 4"/>
            <path d="M43 21 A16 16 0 1 0 43 43" stroke-width="4.2"/>
            <rect x="27" y="29" width="10" height="6" rx="3" fill="currentColor" stroke="none"/>
            <circle cx="43" cy="21" r="1.8" fill="currentColor" stroke="none"/>
            <circle cx="43" cy="43" r="1.8" fill="currentColor" stroke="none"/>
        </svg>`,
        companion: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M22 25 C22 14, 42 14, 42 25"/>
            <path d="M14 25 L50 25 L53 49 C53 51, 51 53, 49 53 L15 53 C13 53, 11 51, 11 49 Z" fill="rgba(246,214,140,0.08)"/>
            <path d="M14 27 Q32 40 50 27"/>
            <path d="M35 35 A4 4 0 1 0 35 41" stroke-width="2.2"/>
            <path d="M45 25 L47 33 M44 33 L50 33 L50 42 L44 42 Z" stroke-width="1.3" opacity="0.82"/>
        </svg>`
    };

    const xmasState = {
        showcase: null,
        canvas: null,
        ctx: null,
        windowEl: null,
        width: 1,
        height: 1,
        dpr: 1,
        time: 0,
        litCount: 0,
        revealed: false,
        revealProgress: 0,
        snow: [],
        stardust: [],
        targets: []
    };

    // 采样平滑路径点集，用于星尘粒子的精准汇聚（1941 马车徽章 + 经典手袋轮廓 + 挂牌 + C 字扣）
    function samplePolyline(pts, count) {
        if (!pts || pts.length < 2 || count <= 0) return [];
        const segLens = [];
        let total = 0;
        for (let i = 0; i < pts.length - 1; i++) {
            const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
            segLens.push(d);
            total += d;
        }
        if (total < 1e-4) return [];
        const out = [];
        for (let k = 0; k < count; k++) {
            let target = (k / Math.max(1, count - 1)) * total;
            let acc = 0;
            for (let i = 0; i < segLens.length; i++) {
                if (acc + segLens[i] >= target || i === segLens.length - 1) {
                    const ratio = segLens[i] > 0 ? (target - acc) / segLens[i] : 0;
                    out.push([
                        pts[i][0] + (pts[i + 1][0] - pts[i][0]) * ratio,
                        pts[i][1] + (pts[i + 1][1] - pts[i][1]) * ratio
                    ]);
                    break;
                }
                acc += segLens[i];
            }
        }
        return out;
    }

    function sampleCubic(p0, p1, p2, p3, steps) {
        const out = [];
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const u = 1 - t;
            out.push([
                u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
                u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]
            ]);
        }
        return out;
    }

    function buildChristmasConstellationTargets() {
        const targets = [];
        const addPts = (arr, kind) => arr.forEach((p) => targets.push({ nx: p[0], ny: p[1], kind }));

        // 1. 经典结构感手袋外轮廓（居中主体）
        const bodyPts = [
            [-0.62, -0.06], [0.62, -0.06], [0.71, 0.56], [0.64, 0.64],
            [-0.64, 0.64], [-0.71, 0.56], [-0.62, -0.06]
        ];
        addPts(samplePolyline(bodyPts, 76), "bag");

        // 2. 标志性翻盖弧线
        const flapPts = sampleCubic([-0.63, -0.02], [-0.30, 0.34], [0.30, 0.34], [0.63, -0.02], 32);
        addPts(flapPts, "bag");

        // 3. 优雅拱形手柄（双线立体感）
        const handleOuter = sampleCubic([-0.34, -0.06], [-0.32, -0.58], [0.32, -0.58], [0.34, -0.06], 34);
        const handleInner = sampleCubic([-0.26, -0.06], [-0.24, -0.47], [0.24, -0.47], [0.26, -0.06], 20);
        addPts(handleOuter, "bag");
        addPts(handleInner, "bag");

        // 4. 右侧标志性悬挂小皮革吊牌（Leather Hangtag）
        const hangtagPts = [
            [0.44, -0.06], [0.51, 0.08], [0.46, 0.08], [0.56, 0.08],
            [0.56, 0.30], [0.46, 0.30], [0.46, 0.08]
        ];
        addPts(samplePolyline(hangtagPts, 24), "tag");

        // 5. 翻盖正中央鎏金「C」字旋扣
        const cPts = [];
        for (let i = 0; i <= 20; i++) {
            const a = 0.58 + (i / 20) * (Math.PI * 2 - 1.16);
            cPts.push([Math.cos(a) * 0.125, 0.25 + Math.sin(a) * 0.125]);
        }
        addPts(cPts, "clasp");

        // 6. 上方雪夜「1941 马车」微型星辉剪影
        const coachPts = [
            [-0.44, -0.78], [-0.42, -0.96], [-0.22, -0.98], [-0.18, -0.78], [-0.44, -0.78]
        ];
        addPts(samplePolyline(coachPts, 22), "carriage");
        for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2;
            targets.push({ nx: -0.38 + Math.cos(a) * 0.062, ny: -0.72 + Math.sin(a) * 0.062, kind: "carriage" });
            targets.push({ nx: -0.24 + Math.cos(a) * 0.062, ny: -0.72 + Math.sin(a) * 0.062, kind: "carriage" });
        }
        const horsePts = [
            [-0.18, -0.82], [0.06, -0.83], [0.16, -0.95], [0.28, -0.96],
            [0.34, -0.90], [0.24, -0.85], [0.22, -0.70], [0.10, -0.80], [0.06, -0.70]
        ];
        addPts(samplePolyline(horsePts, 22), "carriage");

        return targets;
    }

    function scatterChristmasStardust(fromBottom) {
        const w = xmasState.width || 600;
        const h = xmasState.height || 520;
        xmasState.revealProgress = 0;
        if (!xmasState.stardust.length) {
            xmasState.targets = buildChristmasConstellationTargets();
            xmasState.stardust = xmasState.targets.map((t, i) => ({
                x: w * 0.5 + (Math.random() - 0.5) * 120,
                y: h * (fromBottom ? 0.68 : 0.32) + (Math.random() - 0.5) * 90,
                vx: (Math.random() - 0.5) * 240,
                vy: -(120 + Math.random() * 210),
                size: t.kind === "clasp" ? (1.9 + Math.random() * 1.5) : (1.1 + Math.random() * 1.5),
                phase: Math.random() * Math.PI * 2,
                color: t.kind === "clasp" ? "#fff7dc"
                    : t.kind === "carriage" ? "#f4cf82"
                        : (i % 5 === 0 ? "#fff6df" : "#edd08a"),
                target: t
            }));
        } else {
            xmasState.stardust.forEach((p) => {
                const ang = Math.random() * Math.PI * 2;
                const spd = 90 + Math.random() * 220;
                p.vx = Math.cos(ang) * spd;
                p.vy = Math.sin(ang) * spd - (fromBottom ? 110 : 40);
                if (fromBottom) {
                    p.x = w * 0.5 + (Math.random() - 0.5) * 90;
                    p.y = h * 0.65 + (Math.random() - 0.5) * 60;
                }
            });
        }
    }

    function setupChristmasShowcase() {
        const section = document.getElementById("act-christmas");
        const showcase = document.getElementById("ybXmasShowcase");
        const canvas = document.getElementById("ybXmasCanvas");
        const postCue = document.getElementById("ybPostCreditsCue");
        const railDot = document.querySelector(".yb-rail-dot-xmas");
        if (!section || !showcase || !canvas) return;

        const xCfg = (SETTINGS.christmas && typeof SETTINGS.christmas === "object") ? SETTINGS.christmas : {};
        if (xCfg.enabled === false) {
            section.hidden = true;
            if (postCue) postCue.hidden = true;
            if (railDot) railDot.hidden = true;
            return;
        }

        const setEl = (id, v) => { const el = document.getElementById(id); if (el && v) el.textContent = v; };
        setEl("ybPostCreditsText", xCfg.teaser);
        setEl("ybXmasKicker", xCfg.dateLabel);
        setEl("ybXmasTitle", xCfg.title);
        setEl("ybXmasSubtitle", xCfg.subtitle);
        setEl("ybXmasRevealKicker", xCfg.revealKicker);
        setEl("ybXmasRevealLead", xCfg.revealLead);
        setEl("ybXmasRevealCue", xCfg.revealCue);
        setEl("ybXmasRevealSub", xCfg.revealSub);

        xmasState.showcase = showcase;
        xmasState.canvas = canvas;
        xmasState.ctx = canvas.getContext("2d");
        xmasState.windowEl = showcase.querySelector(".yb-xmas-stardust-window");

        // 初始化橱窗飘雪粒子池
        xmasState.snow = [];
        for (let i = 0; i < 46; i++) {
            xmasState.snow.push({
                x: Math.random(),
                y: Math.random(),
                r: 1.0 + Math.random() * 2.4,
                vy: 0.035 + Math.random() * 0.065,
                phase: Math.random() * Math.PI * 2,
                gold: i % 4 === 0
            });
        }

        function resizeXmas() {
            const cw = Math.floor(showcase.clientWidth || 0);
            const ch = Math.floor(showcase.clientHeight || 0);
            if (!cw || !ch) return;
            xmasState.dpr = getCanvasDpr();
            xmasState.width = Math.max(260, cw);
            xmasState.height = Math.max(320, ch);
            canvas.width = Math.floor(xmasState.width * xmasState.dpr);
            canvas.height = Math.floor(xmasState.height * xmasState.dpr);
            xmasState.ctx.setTransform(xmasState.dpr, 0, 0, xmasState.dpr, 0, 0);
        }

        const defaultClues = [
            {
                id: "carriage",
                roman: "I",
                tagTitle: "1941 · 鎏金马车",
                eyebrow: "CLUE 01 · HORSE & CARRIAGE",
                text: "今晚圣诞老人换了一架从 1941 年驶来的鎏金马车，穿过第五大道的初雪，替我来见你。"
            },
            {
                id: "clasp",
                roman: "II",
                tagTitle: "C · 鎏金旋扣",
                eyebrow: "CLUE 02 · SIGNATURE CLASP",
                text: "它的暗号以 C 开头——既是 Christmas，也是 Cherish，更是想一直陪在你身侧的偏爱。"
            },
            {
                id: "companion",
                roman: "III",
                tagTitle: "2027 · 随身底气",
                eyebrow: "CLUE 03 · FOR YOUR NEW STAGE",
                text: "今年我们并肩闯过了风浪、迎来了新舞台；明年起，让它替我装下你的口红、工牌、小情绪，和每一次昂首向前的底气。"
            }
        ];
        const clues = Array.isArray(xCfg.clues) && xCfg.clues.length ? xCfg.clues.slice(0, 3) : defaultClues;

        const hangtagsWrap = document.getElementById("ybXmasHangtags");
        const eyebrowEl = document.getElementById("ybXmasClueEyebrow");
        const clueTextEl = document.getElementById("ybXmasClueText");
        const dotsWrap = document.getElementById("ybXmasClueDots");
        const boxEl = document.getElementById("ybXmasBox");
        const turnlockBtn = document.getElementById("ybXmasTurnlock");
        const boxHintEl = document.getElementById("ybXmasBoxHint");
        const sealedStage = document.getElementById("ybXmasSealedStage");
        const revealStage = document.getElementById("ybXmasRevealStage");
        const revealCard = document.getElementById("ybXmasRevealCard");
        const replayBtn = document.getElementById("ybXmasReplayBtn");
        const musicToggleBtn = document.getElementById("ybXmasMusicToggleBtn");
        const resetBtn = document.getElementById("ybXmasResetBtn");

        const litSet = new Set();
        let turnlockNudged = false;
        let isUnwrapping = false;

        if (hangtagsWrap) {
            hangtagsWrap.innerHTML = "";
            clues.forEach((clue, idx) => {
                const iconKey = XMAS_HANGTAG_ICONS[clue.id] ? clue.id : ["carriage", "clasp", "companion"][idx % 3];
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "yb-hangtag-btn";
                btn.dataset.index = String(idx);
                btn.dataset.cursor = "点亮";
                btn.style.setProperty("--sway-delay", `${(idx * 0.85).toFixed(2)}s`);
                btn.innerHTML = `
                    <span class="yb-hangtag-chain" aria-hidden="true"></span>
                    <span class="yb-hangtag-body">
                        <span class="yb-hangtag-icon">${XMAS_HANGTAG_ICONS[iconKey]}</span>
                        <span class="yb-hangtag-roman">CLUE ${esc(clue.roman || String(idx + 1))}</span>
                        <span class="yb-hangtag-title">${esc(clue.tagTitle || "")}</span>
                        <span class="yb-hangtag-state">轻点解锁</span>
                    </span>
                `;
                btn.addEventListener("click", (e) => {
                    const newlyLit = !litSet.has(idx);
                    litSet.add(idx);
                    xmasState.litCount = litSet.size;
                    showcase.dataset.lit = String(litSet.size);

                    hangtagsWrap.querySelectorAll(".yb-hangtag-btn").forEach((b, i) => {
                        b.classList.toggle("is-active", i === idx);
                        if (litSet.has(i)) {
                            b.classList.add("is-lit");
                            const st = b.querySelector(".yb-hangtag-state");
                            if (st) st.textContent = "✦ 已点亮";
                        }
                    });

                    if (dotsWrap) {
                        Array.from(dotsWrap.children).forEach((d, i) => d.classList.toggle("is-lit", i < litSet.size));
                    }
                    if (eyebrowEl) {
                        eyebrowEl.textContent = `${clue.eyebrow || ("CLUE 0" + (idx + 1))}  ·  ${litSet.size} / ${clues.length}`;
                    }
                    if (clueTextEl) {
                        clueTextEl.textContent = clue.text || "";
                        if (!REDUCED) {
                            clueTextEl.style.animation = "none";
                            void clueTextEl.offsetWidth;
                            clueTextEl.style.animation = "";
                        }
                    }

                    if (atmoEngine) {
                        const r = e.currentTarget.getBoundingClientRect();
                        atmoEngine.burstAt(r.left + r.width / 2, r.top + r.height * 0.55, {
                            count: newlyLit ? 38 : 18,
                            colors: ["#fff4cf", "#f3cd78", "#d95b6c", "#ffffff"]
                        });
                    }

                    if (litSet.size >= clues.length && boxEl) {
                        boxEl.classList.add("is-ready");
                        if (boxHintEl) boxHintEl.textContent = "✦ 全部线索已集齐！请轻点金色「C」字旋扣，开启圣诞惊喜 ✦";
                        if (newlyLit) showToast("✨ 三枚皮革挂牌已全部点亮，现在旋开金色「C」扣吧！", 3200);
                    } else if (boxHintEl) {
                        boxHintEl.textContent = `已点亮 ${litSet.size} / ${clues.length} 枚挂牌，继续点亮或轻点金色「C」扣`;
                    }
                });
                hangtagsWrap.appendChild(btn);
            });
        }

        function triggerUnwrap(e) {
            if (isUnwrapping) return;
            if (litSet.size < clues.length && !turnlockNudged) {
                turnlockNudged = true;
                const left = clues.length - litSet.size;
                showToast(`还有 ${left} 枚皮革挂牌线索未看哦～再点一次「C」扣也可直接拆开 ✦`, 3200);
                if (boxHintEl) boxHintEl.textContent = `还差 ${left} 枚线索未点亮（再点一次金色「C」扣也可直接拆开）`;
                return;
            }
            isUnwrapping = true;

            // 在用户点击手势内同步切换为《Jingle Bells》，确保手机与桌面端 100% 播放
            switchToChristmasMusic(false);

            if (atmoEngine && turnlockBtn) {
                const r = turnlockBtn.getBoundingClientRect();
                atmoEngine.burstAt(r.left + r.width / 2, r.top + r.height / 2, {
                    count: 82,
                    colors: ["#fff6d8", "#f4ce7a", "#d44d5e", "#74c298", "#ffffff"]
                });
            }
            if (boxEl) boxEl.classList.add("is-unwrapping");
            if (boxHintEl) boxHintEl.textContent = "✦ 正在旋开金色「C」字搭扣……";

            setTimeout(() => {
                if (sealedStage) sealedStage.hidden = true;
                if (revealStage) revealStage.hidden = false;
                showcase.dataset.state = "revealed";
                xmasState.revealed = true;
                resizeXmas();
                scatterChristmasStardust(true);

                setTimeout(() => {
                    if (revealCard) revealCard.classList.add("is-visible");
                    if (atmoEngine && revealCard) {
                        const r = revealCard.getBoundingClientRect();
                        atmoEngine.burstAt(r.left + r.width / 2, Math.max(80, r.top + 20), {
                            count: 48,
                            heart: true,
                            colors: ["#fff4cf", "#f2ca74", "#e46b78"]
                        });
                    }
                }, REDUCED ? 80 : 1250);
            }, REDUCED ? 100 : 720);
        }

        turnlockBtn?.addEventListener("click", triggerUnwrap);

        replayBtn?.addEventListener("click", (e) => {
            scatterChristmasStardust(false);
            if (atmoEngine) {
                const r = e.currentTarget.getBoundingClientRect();
                atmoEngine.burstAt(r.left + r.width / 2, r.top, {
                    count: 44,
                    colors: ["#fff5d6", "#f2ca74", "#ffffff"]
                });
            }
            showToast("✦ 星尘正在重新为你勾勒圣诞惊喜轮廓");
        });

        musicToggleBtn?.addEventListener("click", () => {
            if (activeAudioMode === "christmas") {
                startMusic();
                showToast("♪ 已切回《新年快乐》");
            } else {
                switchToChristmasMusic(false);
            }
        });

        resetBtn?.addEventListener("click", () => {
            isUnwrapping = false;
            turnlockNudged = false;
            xmasState.revealed = false;
            xmasState.revealProgress = 0;
            showcase.dataset.state = "sealed";
            if (boxEl) boxEl.classList.remove("is-unwrapping");
            if (revealCard) revealCard.classList.remove("is-visible");
            if (revealStage) revealStage.hidden = true;
            if (sealedStage) sealedStage.hidden = false;
            if (boxHintEl) {
                boxHintEl.textContent = litSet.size >= clues.length
                    ? "✦ 全部线索已集齐！请轻点金色「C」字旋扣，开启圣诞惊喜 ✦"
                    : "先点亮 3 枚皮革挂牌，再轻点中央金色「C」字旋扣";
            }
            resizeXmas();
        });

        resizeXmas();
        window.addEventListener("resize", resizeXmas);
        if ("ResizeObserver" in window) {
            new ResizeObserver(() => resizeXmas()).observe(showcase);
        }
    }

    function renderChristmasCanvas(dt) {
        const ctx = xmasState.ctx;
        if (!ctx || !xmasState.showcase) return;
        const w = xmasState.width;
        const h = xmasState.height;
        if (w < 10 || h < 10) return;

        xmasState.time += dt;
        const t = xmasState.time;
        ctx.clearRect(0, 0, w, h);

        // 1. 橱窗顶光暖金柔晕（随点亮线索层层升温）
        const glowStrength = xmasState.revealed ? 0.24 : (0.08 + xmasState.litCount * 0.045);
        const topGlow = ctx.createRadialGradient(w * 0.5, h * 0.16, 12, w * 0.5, h * 0.28, Math.max(w, h) * 0.62);
        topGlow.addColorStop(0, `rgba(255, 224, 146, ${glowStrength})`);
        topGlow.addColorStop(0.55, `rgba(42, 118, 82, ${glowStrength * 0.45})`);
        topGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = topGlow;
        ctx.fillRect(0, 0, w, h);

        // 2. 橱窗内部温柔初雪与金尘
        for (let i = 0; i < xmasState.snow.length; i++) {
            const s = xmasState.snow[i];
            if (!REDUCED) {
                s.y += s.vy * dt * (xmasState.revealed ? 1.15 : 0.85);
                s.x += Math.sin(t * 0.85 + s.phase) * 0.012 * dt;
                if (s.y > 1.05) { s.y = -0.05; s.x = Math.random(); }
                if (s.x > 1.05) s.x = -0.05;
                if (s.x < -0.05) s.x = 1.05;
            }
            const sx = s.x * w;
            const sy = s.y * h;
            const tw = 0.45 + 0.55 * Math.sin(t * 2.4 + s.phase);
            ctx.fillStyle = s.gold
                ? `rgba(252, 222, 144, ${0.42 * tw})`
                : `rgba(255, 252, 246, ${0.38 * tw})`;
            ctx.beginPath();
            ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
            ctx.fill();
        }

        // 3. 旋开「C」扣后：流动星尘 + 鎏金细丝勾勒「1941 马车 & 经典手袋轮廓」
        if (!xmasState.revealed) return;
        xmasState.revealProgress = Math.min(1, xmasState.revealProgress + dt * (REDUCED ? 2 : 0.52));
        const prog = xmasState.revealProgress;

        // 精准定位透明星尘视窗中央，确保桌面端与移动端绝不压字
        let cx = w * 0.5;
        let cy = h * 0.30;
        let scale = Math.min(w * 0.30, 128);
        if (xmasState.windowEl) {
            const sr = xmasState.showcase.getBoundingClientRect();
            const wr = xmasState.windowEl.getBoundingClientRect();
            if (wr.width > 40 && wr.height > 40) {
                cx = (wr.left - sr.left) + wr.width * 0.5;
                cy = (wr.top - sr.top) + wr.height * 0.54;
                scale = Math.min(wr.width * 0.36, wr.height * 0.46, 136);
            }
        }

        // 柔美星晕底光
        const halo = ctx.createRadialGradient(cx, cy, 8, cx, cy, scale * 1.48);
        halo.addColorStop(0, `rgba(252, 222, 142, ${0.18 * prog})`);
        halo.addColorStop(0.55, `rgba(196, 72, 88, ${0.08 * prog})`);
        halo.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, scale * 1.48, 0, Math.PI * 2);
        ctx.fill();

        // 渐显香槟金丝轮廓线（采用零 shadowBlur 的轻量叠色发光，车机软件渲染速度提升 10 倍）
        const lineAlpha = Math.max(0, (prog - 0.18) / 0.82);
        if (lineAlpha > 0.01) {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.globalCompositeOperation = "lighter";
            ctx.lineCap = "round";
            ctx.lineJoin = "round";

            const S = scale;
            const sway = Math.sin(t * 2.1) * 0.025;

            // A. 经典结构感手袋本体
            ctx.strokeStyle = `rgba(250, 222, 152, ${0.68 * lineAlpha})`;
            ctx.lineWidth = 1.65;
            ctx.beginPath();
            ctx.moveTo(-0.62 * S, -0.06 * S);
            ctx.lineTo(0.62 * S, -0.06 * S);
            ctx.lineTo(0.71 * S, 0.56 * S);
            ctx.quadraticCurveTo(0.71 * S, 0.64 * S, 0.63 * S, 0.64 * S);
            ctx.lineTo(-0.63 * S, 0.64 * S);
            ctx.quadraticCurveTo(-0.71 * S, 0.64 * S, -0.71 * S, 0.56 * S);
            ctx.closePath();
            ctx.stroke();

            // B. 弧形前翻盖 & 车线虚线
            ctx.strokeStyle = `rgba(255, 236, 184, ${0.78 * lineAlpha})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(-0.63 * S, -0.02 * S);
            ctx.bezierCurveTo(-0.30 * S, 0.34 * S, 0.30 * S, 0.34 * S, 0.63 * S, -0.02 * S);
            ctx.stroke();

            ctx.save();
            ctx.setLineDash([3, 5]);
            ctx.strokeStyle = `rgba(246, 214, 140, ${0.38 * lineAlpha})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(-0.56 * S, 0.01 * S);
            ctx.bezierCurveTo(-0.26 * S, 0.27 * S, 0.26 * S, 0.27 * S, 0.56 * S, 0.01 * S);
            ctx.stroke();
            ctx.restore();

            // C. 双层优雅拱形手柄
            ctx.strokeStyle = `rgba(250, 222, 152, ${0.74 * lineAlpha})`;
            ctx.lineWidth = 1.75;
            ctx.beginPath();
            ctx.moveTo(-0.34 * S, -0.06 * S);
            ctx.bezierCurveTo(-0.32 * S, -0.58 * S, 0.32 * S, -0.58 * S, 0.34 * S, -0.06 * S);
            ctx.stroke();

            ctx.lineWidth = 1.0;
            ctx.strokeStyle = `rgba(255, 240, 198, ${0.46 * lineAlpha})`;
            ctx.beginPath();
            ctx.moveTo(-0.26 * S, -0.06 * S);
            ctx.bezierCurveTo(-0.24 * S, -0.47 * S, 0.24 * S, -0.47 * S, 0.26 * S, -0.06 * S);
            ctx.stroke();

            // D. 右侧摇曳小皮革挂牌（Hangtag）
            ctx.save();
            ctx.translate(0.45 * S, -0.06 * S);
            ctx.rotate(sway);
            ctx.strokeStyle = `rgba(255, 234, 174, ${0.72 * lineAlpha})`;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(0.05 * S, 0.14 * S);
            ctx.stroke();
            ctx.beginPath();
            ctx.roundRect ? ctx.roundRect(0.005 * S, 0.14 * S, 0.105 * S, 0.21 * S, 3) : ctx.rect(0.005 * S, 0.14 * S, 0.105 * S, 0.21 * S);
            ctx.stroke();
            ctx.restore();

            // E. 中心鎏金「C」字旋扣 + 星芒呼吸光点
            const claspPulse = 0.72 + 0.28 * Math.sin(t * 3.1);
            ctx.strokeStyle = `rgba(255, 246, 214, ${0.95 * lineAlpha * claspPulse})`;
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.arc(0, 0.25 * S, 0.125 * S, 0.56, Math.PI * 2 - 0.56);
            ctx.stroke();
            ctx.fillStyle = `rgba(255, 245, 210, ${0.85 * lineAlpha})`;
            ctx.fillRect(-0.045 * S, 0.232 * S, 0.09 * S, 0.036 * S);

            // F. 上方微型雪夜「1941 马车」徽章
            ctx.strokeStyle = `rgba(246, 216, 146, ${0.62 * lineAlpha})`;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(-0.44 * S, -0.78 * S);
            ctx.quadraticCurveTo(-0.43 * S, -0.98 * S, -0.31 * S, -0.98 * S);
            ctx.quadraticCurveTo(-0.19 * S, -0.98 * S, -0.18 * S, -0.78 * S);
            ctx.closePath();
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(-0.38 * S, -0.72 * S, 0.06 * S, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(-0.24 * S, -0.72 * S, 0.06 * S, 0, Math.PI * 2);
            ctx.stroke();
            // 奔马简影
            ctx.beginPath();
            ctx.moveTo(-0.18 * S, -0.82 * S);
            ctx.lineTo(0.06 * S, -0.83 * S);
            ctx.quadraticCurveTo(0.14 * S, -0.96 * S, 0.28 * S, -0.96 * S);
            ctx.lineTo(0.34 * S, -0.90 * S);
            ctx.moveTo(0.08 * S, -0.83 * S);
            ctx.lineTo(0.05 * S, -0.70 * S);
            ctx.moveTo(0.22 * S, -0.84 * S);
            ctx.lineTo(0.25 * S, -0.70 * S);
            ctx.stroke();

            // 雪地流光弧线与 1941 微标
            ctx.strokeStyle = `rgba(242, 208, 134, ${0.34 * lineAlpha})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(-0.56 * S, -0.65 * S);
            ctx.quadraticCurveTo(0, -0.69 * S, 0.56 * S, -0.65 * S);
            ctx.stroke();

            ctx.font = `italic ${Math.max(10, Math.round(S * 0.11))}px "Cormorant Garamond", Georgia, serif`;
            ctx.textAlign = "center";
            ctx.fillStyle = `rgba(248, 224, 162, ${0.72 * lineAlpha})`;
            ctx.fillText("EST. 1941", 0, -0.56 * S);

            ctx.restore();
        }

        // 4. 240+ 颗磁吸汇聚星尘粒子（围绕手袋与马车轮廓闪耀）
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const spring = REDUCED ? 12 : 4.2;
        const damp = Math.pow(0.84, dt * 60);
        for (let i = 0; i < xmasState.stardust.length; i++) {
            const p = xmasState.stardust[i];
            const tx = cx + p.target.nx * scale + Math.sin(t * 1.6 + p.phase) * 1.4;
            const ty = cy + p.target.ny * scale + Math.cos(t * 1.4 + p.phase) * 1.4;
            p.vx = (p.vx + (tx - p.x) * spring * dt * 3.8) * damp;
            p.vy = (p.vy + (ty - p.y) * spring * dt * 3.8) * damp;
            p.x += p.vx * dt;
            p.y += p.vy * dt;

            const tw = 0.48 + 0.52 * Math.sin(t * 3.4 + p.phase);
            ctx.globalAlpha = Math.min(1, prog * 1.4) * tw;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    // ==================== 片尾双彩蛋 II：米兰星夜的幸运珠宝匣（玫瑰金 × 白珍珠母贝四叶草项链） ====================
    const cloverState = {
        showcase: null,
        canvas: null,
        ctx: null,
        windowEl: null,
        width: 1,
        height: 1,
        dpr: 1,
        time: 0,
        litCount: 0,
        revealed: false,
        revealProgress: 0,
        motes: [],
        stardust: []
    };

    function buildCloverStardustTargets() {
        const pts = [];
        const add = (nx, ny, kind) => pts.push({ nx, ny, kind });

        // 1. 柔和垂坠的玫瑰金纤细锁骨链（双侧悬链线）
        for (let i = 0; i <= 76; i++) {
            const u = -1 + (2 * i) / 76;
            const nx = u * 0.92;
            const ny = -0.82 + (1 - u * u) * 0.78;
            add(nx, ny, "chain");
        }

        // 2. 吊坠扣环与 4 片对称立体白贝母四叶草花瓣（中心在 (0, 0.34)）
        const cx = 0;
        const cy = 0.34;
        const R = 0.34;
        for (let leaf = 0; leaf < 4; leaf++) {
            const baseAng = -Math.PI * 0.5 + (leaf * Math.PI) / 2;
            for (let k = 0; k < 28; k++) {
                const t = (k / 28) * Math.PI * 2;
                // 心形柔美四叶草花瓣参数曲线（绕底座旋转 90° × 4）
                const lx = Math.sin(t) * 0.56 * R;
                const ly = -(0.54 - 0.50 * Math.cos(t) - 0.14 * Math.cos(2 * t)) * R * 1.18 - 0.04;
                const rx = lx * Math.cos(baseAng + Math.PI * 0.5) - ly * Math.sin(baseAng + Math.PI * 0.5);
                const ry = lx * Math.sin(baseAng + Math.PI * 0.5) + ly * Math.cos(baseAng + Math.PI * 0.5);
                add(cx + rx, cy + ry, "petal");
            }
        }
        // 花蕊星钻簇
        for (let i = 0; i < 16; i++) {
            const a = (i / 16) * Math.PI * 2;
            const rr = 0.03 + (i % 3) * 0.02;
            add(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, "core");
        }

        // 3. 上方微型米兰展翅飞翼暗喻（位于 (0, -0.34)）
        [-1, 1].forEach((side) => {
            for (let i = 0; i < 16; i++) {
                const u = i / 15;
                const wx = side * (0.07 + u * 0.34);
                const wy = -0.34 - Math.sin(u * Math.PI * 0.85) * 0.13 + (i % 2) * 0.035;
                add(wx, wy, "wing");
            }
        });
        return pts;
    }

    function setupCloverShowcase() {
        const section = document.getElementById("act-clover");
        const cueWrap = document.getElementById("ybCloverCue");
        const cueText = document.getElementById("ybCloverCueText");
        const showcase = document.getElementById("ybCloverShowcase");
        const canvas = document.getElementById("ybCloverCanvas");
        if (!section || !showcase || !canvas) return;

        const cfg = (SETTINGS.cloverGift && typeof SETTINGS.cloverGift === "object") ? SETTINGS.cloverGift : {};
        if (cfg.enabled === false) {
            section.hidden = true;
            if (cueWrap) cueWrap.hidden = true;
            return;
        }

        const setEl = (id, val) => { const el = document.getElementById(id); if (el && val) el.textContent = val; };
        setEl("ybCloverCueText", cfg.teaser);
        setEl("ybCloverKicker", cfg.dateLabel);
        setEl("ybCloverTitle", cfg.title);
        setEl("ybCloverSubtitle", cfg.subtitle);
        setEl("ybCloverRevealKicker", cfg.revealKicker);
        setEl("ybCloverRevealLead", cfg.revealLead);
        setEl("ybCloverRevealCue", cfg.revealCue);
        setEl("ybCloverRevealSub", cfg.revealSub);

        const defaultClues = [
            { id: "milan", roman: "I", tagTitle: "1975 · 米兰飞翼", eyebrow: "CLUE 01 · MILANESE WINGS", text: "它来自 1975 年的米兰星夜，带着一对温柔展翅的飞翼，替我守护你往后每一次自由奔赴。" },
            { id: "clover", roman: "II", tagTitle: "四叶 · 白贝母光", eyebrow: "CLUE 02 · MOTHER OF PEARL", text: "十万株三叶草里才藏着一株四叶草——玫瑰金细框嵌着柔润白贝母，四片花瓣写着平安、顺遂、幸运与偏爱。" },
            { id: "collarbone", roman: "III", tagTitle: "锁骨 · 贴近心跳", eyebrow: "CLUE 03 · CLOSE TO YOUR HEART", text: "包袋陪你昂首走向新舞台，而这一份，只想静静落在你锁骨与心跳最近的地方，代我日夜陪伴。" },
            { id: "blessing", roman: "IV", tagTitle: "2027 · 平安顺遂", eyebrow: "CLUE 04 · PEACE & FORTUNE", text: "新的一年，我不求你时刻光芒万丈，只愿这份贴身幸运护你岁岁平安、事事顺遂、所念皆如愿。" }
        ];
        const clues = Array.isArray(cfg.clues) && cfg.clues.length >= 4 ? cfg.clues.slice(0, 4) : defaultClues;
        const tagIcons = ["🪽", "🍀", "🤍", "✨"];

        cloverState.showcase = showcase;
        cloverState.canvas = canvas;
        cloverState.ctx = canvas.getContext("2d");
        cloverState.windowEl = showcase.querySelector(".yb-clover-stardust-window");

        // 初始化珍珠微尘光点池
        const moteCount = perfTier === "lite" ? 24 : (perfTier === "balanced" ? 36 : 48);
        cloverState.motes = [];
        for (let i = 0; i < moteCount; i++) {
            cloverState.motes.push({
                x: Math.random(),
                y: Math.random(),
                r: 0.9 + Math.random() * 2.1,
                vy: 0.014 + Math.random() * 0.028,
                phase: Math.random() * Math.PI * 2,
                rose: i % 2 === 0
            });
        }

        // 初始化玫瑰金 × 白珍珠母贝星尘粒子池
        const targets = buildCloverStardustTargets();
        const dustPalette = {
            chain: "#f4baa9",
            petal: "#fff9f6",
            core: "#ffffff",
            wing: "#e8a090"
        };
        cloverState.stardust = targets.map((t, i) => ({
            target: t,
            x: 0,
            y: 0,
            vx: 0,
            vy: 0,
            size: t.kind === "core" ? 2.2 : (t.kind === "petal" ? (1.35 + (i % 3) * 0.45) : (1.05 + (i % 2) * 0.4)),
            phase: Math.random() * Math.PI * 2,
            color: i % 5 === 0 ? "#f8d8cc" : (dustPalette[t.kind] || "#fffaf7")
        }));

        function resizeClover() {
            if (!cloverState.ctx || !cloverState.showcase) return;
            const cw = Math.floor(showcase.clientWidth || 0);
            const ch = Math.floor(showcase.clientHeight || 0);
            if (!cw || !ch) return;
            cloverState.dpr = getCanvasDpr();
            cloverState.width = cw;
            cloverState.height = ch;
            canvas.width = Math.floor(cw * cloverState.dpr);
            canvas.height = Math.floor(ch * cloverState.dpr);
            cloverState.ctx.setTransform(cloverState.dpr, 0, 0, cloverState.dpr, 0, 0);
        }

        function scatterCloverStardust(fromCenter) {
            const w = cloverState.width || 600;
            const h = cloverState.height || 520;
            const ox = w * 0.5;
            const oy = h * 0.34;
            cloverState.stardust.forEach((p) => {
                if (fromCenter) {
                    const ang = Math.random() * Math.PI * 2;
                    const spd = 95 + Math.random() * 210;
                    p.x = ox + (Math.random() - 0.5) * 18;
                    p.y = oy + (Math.random() - 0.5) * 18;
                    p.vx = Math.cos(ang) * spd;
                    p.vy = Math.sin(ang) * spd - 45;
                } else {
                    p.x = Math.random() * w;
                    p.y = Math.random() * h * 0.62;
                    p.vx = (Math.random() - 0.5) * 70;
                    p.vy = (Math.random() - 0.5) * 70;
                }
            });
            cloverState.revealProgress = 0;
        }

        const tagsWrap = document.getElementById("ybCloverTags");
        const eyebrowEl = document.getElementById("ybCloverClueEyebrow");
        const dotsWrap = document.getElementById("ybCloverClueDots");
        const textEl = document.getElementById("ybCloverClueText");
        const boxEl = document.getElementById("ybCloverBox");
        const claspBtn = document.getElementById("ybCloverClaspBtn");
        const boxHintEl = document.getElementById("ybCloverBoxHint");
        const sealedStage = document.getElementById("ybCloverSealedStage");
        const revealStage = document.getElementById("ybCloverRevealStage");
        const revealCard = document.getElementById("ybCloverRevealCard");
        const replayBtn = document.getElementById("ybCloverReplayBtn");
        const resetBtn = document.getElementById("ybCloverResetBtn");

        const litSet = new Set();
        let claspNudged = false;
        let isOpening = false;

        function syncPetalsUI() {
            for (let i = 0; i < 4; i++) {
                const petal = document.getElementById(`ybPetal${i}`);
                if (petal) petal.classList.toggle("is-lit", litSet.has(i));
            }
            if (dotsWrap) {
                Array.from(dotsWrap.children).forEach((d, i) => d.classList.toggle("is-lit", litSet.has(i)));
            }
        }

        if (tagsWrap) {
            tagsWrap.innerHTML = "";
            clues.forEach((clue, idx) => {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "yb-clover-tag-btn";
                btn.style.setProperty("--sway-delay", `${(idx * 0.55).toFixed(2)}s`);
                btn.dataset.cursor = "点亮";
                btn.innerHTML = `
                    <span class="yb-clover-tag-chain" aria-hidden="true"></span>
                    <span class="yb-clover-tag-body">
                        <span class="yb-clover-tag-medallion" aria-hidden="true">${tagIcons[idx] || "🍀"}</span>
                        <span class="yb-clover-tag-roman">PETAL ${esc(clue.roman || String(idx + 1))}</span>
                        <span class="yb-clover-tag-title">${esc(clue.tagTitle || "")}</span>
                        <span class="yb-clover-tag-state">轻点点亮</span>
                    </span>
                `;
                btn.addEventListener("click", (e) => {
                    const firstTime = !litSet.has(idx);
                    litSet.add(idx);
                    btn.classList.add("is-lit");
                    const st = btn.querySelector(".yb-clover-tag-state");
                    if (st) st.textContent = "✦ 已点亮";
                    cloverState.litCount = litSet.size;
                    showcase.dataset.lit = String(litSet.size);
                    syncPetalsUI();

                    if (eyebrowEl) eyebrowEl.textContent = `${clue.eyebrow || ("LUCKY PETAL 0" + (idx + 1))} · ${litSet.size} / ${clues.length}`;
                    if (textEl) textEl.textContent = clue.text || "";
                    if (boxHintEl) {
                        boxHintEl.textContent = litSet.size >= clues.length
                            ? "✦ 四片白贝母花瓣已全部点亮！轻点中央玫瑰金四叶草，打开幸运珠宝匣 ✦"
                            : `已点亮 ${litSet.size} / ${clues.length} 片幸运花瓣，继续轻点其余珍珠母贝叶签`;
                    }
                    if (firstTime && atmoEngine) {
                        const r = e.currentTarget.getBoundingClientRect();
                        atmoEngine.burstAt(r.left + r.width / 2, r.top + r.height / 2, {
                            count: 26,
                            colors: ["#fffaf7", "#f6c4b6", "#e69c8e", "#e8eff8"]
                        });
                    }
                });
                tagsWrap.appendChild(btn);
            });
        }

        function triggerOpenClover() {
            if (isOpening) return;
            if (litSet.size < clues.length && !claspNudged) {
                claspNudged = true;
                const left = clues.length - litSet.size;
                showToast(`还有 ${left} 片四叶草花瓣未点亮哦～再点一次中央四叶草也可直接打开 🍀`, 3200);
                if (boxHintEl) boxHintEl.textContent = `还差 ${left} 片花瓣未点亮（再点一次中央玫瑰金四叶草也可直接开启）`;
                return;
            }
            isOpening = true;
            // 确保打开瞬间 4 片花瓣全亮成白贝母柔光
            for (let i = 0; i < 4; i++) litSet.add(i);
            cloverState.litCount = 4;
            showcase.dataset.lit = "4";
            syncPetalsUI();

            if (atmoEngine && claspBtn) {
                const r = claspBtn.getBoundingClientRect();
                atmoEngine.burstAt(r.left + r.width / 2, r.top + r.height / 2, {
                    count: 84,
                    colors: ["#ffffff", "#fff2ec", "#f5bfb0", "#e29586", "#e6f0fa"]
                });
            }
            if (boxEl) boxEl.classList.add("is-unwrapping");
            if (boxHintEl) boxHintEl.textContent = "✦ 正在绽放玫瑰金白贝母四叶草……";

            setTimeout(() => {
                if (sealedStage) sealedStage.hidden = true;
                if (revealStage) revealStage.hidden = false;
                showcase.dataset.state = "revealed";
                cloverState.revealed = true;
                resizeClover();
                scatterCloverStardust(true);

                setTimeout(() => {
                    if (revealCard) revealCard.classList.add("is-visible");
                    if (atmoEngine && revealCard) {
                        const r = revealCard.getBoundingClientRect();
                        atmoEngine.burstAt(r.left + r.width / 2, Math.max(80, r.top + 20), {
                            count: 48,
                            heart: true,
                            colors: ["#ffffff", "#f6c6b8", "#e89d8f"]
                        });
                    }
                }, REDUCED ? 80 : 1220);
            }, REDUCED ? 100 : 720);
        }

        claspBtn?.addEventListener("click", triggerOpenClover);

        replayBtn?.addEventListener("click", (e) => {
            scatterCloverStardust(false);
            if (atmoEngine) {
                const r = e.currentTarget.getBoundingClientRect();
                atmoEngine.burstAt(r.left + r.width / 2, r.top, {
                    count: 42,
                    colors: ["#ffffff", "#f8d4c8", "#e8a496"]
                });
            }
            showToast("✦ 玫瑰金与白贝母星尘正在重新为你勾勒四叶草项链");
        });

        resetBtn?.addEventListener("click", () => {
            isOpening = false;
            claspNudged = false;
            cloverState.revealed = false;
            cloverState.revealProgress = 0;
            showcase.dataset.state = "sealed";
            if (boxEl) boxEl.classList.remove("is-unwrapping");
            if (revealCard) revealCard.classList.remove("is-visible");
            if (revealStage) revealStage.hidden = true;
            if (sealedStage) sealedStage.hidden = false;
            if (boxHintEl) {
                boxHintEl.textContent = "✦ 四片白贝母花瓣已全部点亮！轻点中央玫瑰金四叶草，打开幸运珠宝匣 ✦";
            }
            resizeClover();
        });

        resizeClover();
        window.addEventListener("resize", resizeClover);
        if ("ResizeObserver" in window) {
            new ResizeObserver(() => resizeClover()).observe(showcase);
        }
    }

    function renderCloverCanvas(dt) {
        const ctx = cloverState.ctx;
        if (!ctx || !cloverState.showcase) return;
        const w = cloverState.width;
        const h = cloverState.height;
        if (w < 10 || h < 10) return;

        cloverState.time += dt;
        const t = cloverState.time;
        ctx.clearRect(0, 0, w, h);

        // 1. 顶部玫瑰金 × 白珍珠母贝柔晕（随点亮花瓣层层提亮）
        const glowStrength = cloverState.revealed ? 0.25 : (0.07 + cloverState.litCount * 0.04);
        const topGlow = ctx.createRadialGradient(w * 0.5, h * 0.16, 12, w * 0.5, h * 0.28, Math.max(w, h) * 0.62);
        topGlow.addColorStop(0, `rgba(255, 232, 224, ${glowStrength})`);
        topGlow.addColorStop(0.52, `rgba(226, 152, 142, ${glowStrength * 0.48})`);
        topGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = topGlow;
        ctx.fillRect(0, 0, w, h);

        // 2. 珠宝匣内上升的玫瑰金与月白微尘
        for (let i = 0; i < cloverState.motes.length; i++) {
            const m = cloverState.motes[i];
            if (!REDUCED) {
                m.y -= m.vy * dt;
                m.x += Math.sin(t * 0.8 + m.phase) * 0.01 * dt;
                if (m.y < -0.05) { m.y = 1.05; m.x = Math.random(); }
            }
            const tw = 0.4 + 0.6 * Math.sin(t * 2.3 + m.phase);
            ctx.fillStyle = m.rose
                ? `rgba(244, 186, 174, ${0.42 * tw})`
                : `rgba(255, 250, 248, ${0.44 * tw})`;
            ctx.beginPath();
            ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
            ctx.fill();
        }

        // 3. 启匣后：星尘磁吸汇聚成「玫瑰金细锁骨链 + 白珍珠母贝四叶草吊坠 + 米兰飞翼微标」
        if (!cloverState.revealed) return;
        cloverState.revealProgress = Math.min(1, cloverState.revealProgress + dt * (REDUCED ? 2 : 0.52));
        const prog = cloverState.revealProgress;

        let cx = w * 0.5;
        let cy = h * 0.28;
        let scale = Math.min(w * 0.30, 128);
        if (cloverState.windowEl) {
            const sr = cloverState.showcase.getBoundingClientRect();
            const wr = cloverState.windowEl.getBoundingClientRect();
            if (wr.width > 40 && wr.height > 40) {
                cx = (wr.left - sr.left) + wr.width * 0.5;
                cy = (wr.top - sr.top) + wr.height * 0.50;
                scale = Math.min(wr.width * 0.36, wr.height * 0.48, 134);
            }
        }

        // 珍珠母贝柔美虹彩底晕
        const halo = ctx.createRadialGradient(cx, cy + scale * 0.30, 6, cx, cy + scale * 0.30, scale * 1.35);
        halo.addColorStop(0, `rgba(255, 248, 245, ${0.24 * prog})`);
        halo.addColorStop(0.45, `rgba(242, 182, 170, ${0.14 * prog})`);
        halo.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy + scale * 0.30, scale * 1.35, 0, Math.PI * 2);
        ctx.fill();

        const lineAlpha = Math.max(0, (prog - 0.16) / 0.84);
        if (lineAlpha > 0.01) {
            ctx.save();
            ctx.translate(cx, cy);
            const sway = Math.sin(t * 1.75) * 0.032;
            const S = scale;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";

            // A. 纤细玫瑰金弧形锁骨链
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            ctx.strokeStyle = `rgba(246, 194, 180, ${0.78 * lineAlpha})`;
            ctx.lineWidth = 1.65;
            ctx.beginPath();
            ctx.moveTo(-0.92 * S, -0.82 * S);
            ctx.quadraticCurveTo(0, 0.74 * S, 0.92 * S, -0.82 * S);
            ctx.stroke();

            // 链条高光微闪点
            ctx.setLineDash([2, 8]);
            ctx.strokeStyle = `rgba(255, 246, 242, ${0.52 * lineAlpha})`;
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(-0.84 * S, -0.68 * S);
            ctx.quadraticCurveTo(0, 0.66 * S, 0.84 * S, -0.68 * S);
            ctx.stroke();
            ctx.restore();

            // B. 微微晃动的玫瑰金白贝母四叶草吊坠主体
            ctx.save();
            ctx.translate(0, -0.02 * S);
            ctx.rotate(sway);

            // 玫瑰金吊坠扣环
            ctx.strokeStyle = `rgba(248, 202, 188, ${0.86 * lineAlpha})`;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.ellipse(0, 0.04 * S, 0.035 * S, 0.065 * S, 0, 0, Math.PI * 2);
            ctx.stroke();

            // 四片立体白珍珠母贝心形花瓣（柔和贝母珠光填充 + 玫瑰金细镶边）
            const py = 0.36 * S;
            const pR = 0.31 * S;
            const shimmer = 0.82 + 0.18 * Math.sin(t * 2.4);
            for (let leaf = 0; leaf < 4; leaf++) {
                ctx.save();
                ctx.translate(0, py);
                ctx.rotate((leaf * Math.PI) / 2);

                const mop = ctx.createRadialGradient(-pR * 0.16, -pR * 0.56, 2, 0, -pR * 0.45, pR * 0.9);
                mop.addColorStop(0, `rgba(255, 255, 255, ${0.56 * lineAlpha * shimmer})`);
                mop.addColorStop(0.55, `rgba(246, 236, 244, ${0.34 * lineAlpha})`);
                mop.addColorStop(1, `rgba(240, 198, 188, ${0.22 * lineAlpha})`);
                ctx.fillStyle = mop;
                ctx.strokeStyle = `rgba(246, 192, 178, ${0.92 * lineAlpha})`;
                ctx.lineWidth = 1.9;

                ctx.beginPath();
                ctx.moveTo(0, -0.02 * S);
                ctx.bezierCurveTo(-0.32 * pR, -0.44 * pR, -0.64 * pR, -0.84 * pR, -0.34 * pR, -1.04 * pR);
                ctx.bezierCurveTo(-0.14 * pR, -1.16 * pR, 0, -0.96 * pR, 0, -0.80 * pR);
                ctx.bezierCurveTo(0, -0.96 * pR, 0.14 * pR, -1.16 * pR, 0.34 * pR, -1.04 * pR);
                ctx.bezierCurveTo(0.64 * pR, -0.84 * pR, 0.32 * pR, -0.44 * pR, 0, -0.02 * S);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.restore();
            }

            // 中心玫瑰金星钻花蕊 + 十字星芒
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            const starPulse = 0.65 + 0.35 * Math.sin(t * 3.4);
            ctx.fillStyle = `rgba(255, 252, 248, ${0.95 * lineAlpha * starPulse})`;
            ctx.beginPath();
            ctx.arc(0, py, 0.058 * S, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = `rgba(255, 244, 238, ${0.85 * lineAlpha * starPulse})`;
            ctx.lineWidth = 1.25;
            const ray = 0.14 * S * starPulse;
            ctx.beginPath();
            ctx.moveTo(-ray, py); ctx.lineTo(ray, py);
            ctx.moveTo(0, py - ray); ctx.lineTo(0, py + ray);
            ctx.stroke();
            ctx.restore();
            ctx.restore();

            // C. 上方微型米兰飞翼暗喻 + MILAN · EST. 1975
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            ctx.strokeStyle = `rgba(246, 198, 186, ${0.64 * lineAlpha})`;
            ctx.lineWidth = 1.25;
            [-1, 1].forEach((side) => {
                ctx.beginPath();
                ctx.moveTo(side * 0.06 * S, -0.34 * S);
                ctx.quadraticCurveTo(side * 0.24 * S, -0.50 * S, side * 0.42 * S, -0.42 * S);
                ctx.moveTo(side * 0.08 * S, -0.30 * S);
                ctx.quadraticCurveTo(side * 0.22 * S, -0.42 * S, side * 0.36 * S, -0.35 * S);
                ctx.moveTo(side * 0.09 * S, -0.26 * S);
                ctx.quadraticCurveTo(side * 0.19 * S, -0.33 * S, side * 0.29 * S, -0.29 * S);
                ctx.stroke();
            });
            ctx.font = `italic ${Math.max(10, Math.round(S * 0.105))}px "Cormorant Garamond", Georgia, serif`;
            ctx.textAlign = "center";
            ctx.fillStyle = `rgba(248, 214, 204, ${0.74 * lineAlpha})`;
            ctx.fillText("MILAN · EST. 1975", 0, -0.18 * S);
            ctx.restore();

            ctx.restore();
        }

        // 4. 240+ 颗玫瑰金与白珍珠母贝星尘粒子磁吸汇聚
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const spring = REDUCED ? 12 : 4.2;
        const damp = Math.pow(0.84, dt * 60);
        for (let i = 0; i < cloverState.stardust.length; i++) {
            const p = cloverState.stardust[i];
            const tx = cx + p.target.nx * scale + Math.sin(t * 1.5 + p.phase) * 1.3;
            const ty = cy + p.target.ny * scale + Math.cos(t * 1.3 + p.phase) * 1.3;
            p.vx = (p.vx + (tx - p.x) * spring * dt * 3.8) * damp;
            p.vy = (p.vy + (ty - p.y) * spring * dt * 3.8) * damp;
            p.x += p.vx * dt;
            p.y += p.vy * dt;

            const tw = 0.48 + 0.52 * Math.sin(t * 3.2 + p.phase);
            ctx.globalAlpha = Math.min(1, prog * 1.4) * tw;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    // ==================== 2026 下半场 · 三大独立全屏华丽专题剧场 ====================
    const featureState = {
        modal: null,
        canvas: null,
        ctx: null,
        body: null,
        scrollEl: null,
        width: 1,
        height: 1,
        dpr: 1,
        open: false,
        key: "qixi", // "qixi" | "birthday" | "blessing"
        time: 0,
        // 七夕：星尘鹊桥 + 东海河灯 + 星海
        qixiStars: [],
        qixiBridge: [],
        qixiBridgeLit: false,
        qixiBridgeProg: 0,
        qixiLanterns: [],
        // 东方明珠生日：霓虹流光波 + 漂浮许愿烛光 + 拟物尼泊尔押花手账本 × 九重印象派活画状态
        birthdayCandles: [],
        birthdaySparks: [],
        pearlWave: 0,
        journalIndex: 0,
        journalStamped: false,
        journalScene: "",
        journalCanvas: null,
        journalCtx: null,
        journalW: 0,
        journalH: 0,
        journalDpr: 1,
        journalResizeObs: null,
        journalArtTime: 0,
        journalParticles: [],
        journalBurst: [],
        roseWindowOpen: false,
        roseSunriseProg: 0,
        candleGust: 0,
        candleReignite: 0,
        candleWishCount: 0,
        journalTurnFn: null,
        // 父亲嘱托：丁达尔微尘光柱 + 暖金起誓年轮波纹
        blessingDust: [],
        blessingRipples: [],
        blessingVowed: false
    };

    let openSpecialFeature = null;
    let closeSpecialFeature = null;

    function setupSpecialFeatures() {
        const modal = document.getElementById("ybFeatureModal");
        const canvas = document.getElementById("ybFeatureCanvas");
        const body = document.getElementById("ybFeatureBody");
        const scrollEl = document.getElementById("ybFeatureScroll");
        const closeBtn = document.getElementById("ybFeatureClose");
        const tabs = Array.from(document.querySelectorAll(".yb-ft-tab"));
        if (!modal || !canvas || !body) return;

        featureState.modal = modal;
        featureState.canvas = canvas;
        featureState.ctx = canvas.getContext("2d");
        featureState.body = body;
        featureState.scrollEl = scrollEl;

        // 初始化三座专题专属粒子池
        for (let i = 0; i < 90; i++) {
            featureState.qixiStars.push({
                x: Math.random(), y: Math.random() * 0.68,
                r: 0.7 + Math.random() * 1.9,
                phase: Math.random() * Math.PI * 2
            });
        }
        for (let i = 0; i < 240; i++) {
            const u = i / 239;
            featureState.qixiBridge.push({
                u,
                offsetY: (Math.random() - 0.5) * 26,
                x: 0, y: 0, vx: 0, vy: 0,
                size: 1.0 + Math.random() * 2.1,
                phase: Math.random() * Math.PI * 2,
                color: i % 3 === 0 ? "#ffd990" : (i % 2 === 0 ? "#ff9ec4" : "#9bd4ff")
            });
        }
        for (let i = 0; i < 42; i++) {
            featureState.birthdayCandles.push({
                x: Math.random(), y: Math.random(),
                r: 1.4 + Math.random() * 3.0,
                vy: 0.025 + Math.random() * 0.045,
                phase: Math.random() * Math.PI * 2
            });
        }
        for (let i = 0; i < 72; i++) {
            featureState.blessingDust.push({
                x: Math.random(), y: Math.random(),
                r: 0.9 + Math.random() * 2.3,
                vx: 0.008 + Math.random() * 0.016,
                vy: 0.012 + Math.random() * 0.022,
                phase: Math.random() * Math.PI * 2
            });
        }

        function resizeFeatureCanvas() {
            const cw = Math.floor(modal.clientWidth || window.innerWidth);
            const ch = Math.floor(modal.clientHeight || window.innerHeight);
            if (!cw || !ch) return;
            featureState.dpr = getCanvasDpr();
            featureState.width = cw;
            featureState.height = ch;
            canvas.width = Math.floor(cw * featureState.dpr);
            canvas.height = Math.floor(ch * featureState.dpr);
            featureState.ctx.setTransform(featureState.dpr, 0, 0, featureState.dpr, 0, 0);
        }

        function spawnQixiLantern() {
            featureState.qixiLanterns.push({
                x: 0.14 + Math.random() * 0.72,
                y: 0.72 + Math.random() * 0.18,
                vx: (Math.random() - 0.5) * 0.014,
                vy: -(0.004 + Math.random() * 0.006),
                scale: 0.7 + Math.random() * 0.55,
                phase: Math.random() * Math.PI * 2,
                life: 1
            });
            if (featureState.qixiLanterns.length > 26) featureState.qixiLanterns.shift();
        }

        function igniteQixiBridge() {
            featureState.qixiBridgeLit = true;
            featureState.qixiBridgeProg = 0;
            const w = featureState.width || window.innerWidth;
            const h = featureState.height || window.innerHeight;
            featureState.qixiBridge.forEach((p, idx) => {
                const fromLeft = idx % 2 === 0;
                p.x = w * (fromLeft ? 0.16 : 0.84) + (Math.random() - 0.5) * 30;
                p.y = h * 0.30 + (Math.random() - 0.5) * 30;
                p.vx = (fromLeft ? 1 : -1) * (140 + Math.random() * 140);
                p.vy = -(40 + Math.random() * 90);
            });
            for (let i = 0; i < 4; i++) spawnQixiLantern();
            showToast("🌌 星尘已汇聚成桥 · 临港的第一个七夕为你点亮！", 3200);
        }

        function triggerPearlBirthdayWave() {
            featureState.pearlWave = 1.0;
            const w = featureState.width || window.innerWidth;
            const h = featureState.height || window.innerHeight;
            const tx = w * 0.5;
            const ty = h * 0.22;
            for (let i = 0; i < 58; i++) {
                const ang = Math.random() * Math.PI * 2;
                const spd = 45 + Math.random() * 185;
                featureState.birthdaySparks.push({
                    x: tx, y: ty,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd - 35,
                    life: 1,
                    size: 1.6 + Math.random() * 2.4,
                    color: i % 3 === 0 ? "#ff9ec4" : (i % 2 === 0 ? "#ffe59e" : "#ffffff")
                });
            }
            showToast("🎂 东方明珠已点亮生日流光，祝我们的故事岁岁如初！", 3200);
        }

        function triggerBlessingVow() {
            featureState.blessingVowed = true;
            const w = featureState.width || window.innerWidth;
            const h = featureState.height || window.innerHeight;
            for (let i = 0; i < 3; i++) {
                featureState.blessingRipples.push({
                    x: w * 0.5,
                    y: h * 0.55,
                    r: 18 + i * 24,
                    alpha: 0.9 - i * 0.16,
                    speed: 135 + i * 28
                });
            }
            const sealEl = document.getElementById("ybVowSeal");
            const noteEl = document.getElementById("ybVowSignedNote");
            const btnEl = document.getElementById("ybVowBtn");
            if (sealEl) sealEl.classList.add("is-stamped");
            if (noteEl) noteEl.hidden = false;
            if (btnEl) btnEl.textContent = "✦ 已郑重接下嘱托 · 一生护她周全";
            showToast("🕯️ 谨记嘱托，护她周全——2026.10.24 已刻入心底。", 3800);
        }

        const sfCfg = (SETTINGS.specialFeatures && typeof SETTINGS.specialFeatures === "object") ? SETTINGS.specialFeatures : {};

        function renderQixiPavilion() {
            const c = sfCfg.qixi || {};
            const storyList = Array.isArray(c.story) && c.story.length ? c.story : [
                "2026 年 8 月 19 日，我们在临港度过了人生里的第一个七夕。",
                "海风温柔，星河清澈，属于我们的第一座鹊桥在这一晚轻轻亮起。"
            ];
            const atlasFallback = (SETTINGS.secondHalfAtlas || []).find((s) => s && s.featureKey === "qixi");
            const photos = (Array.isArray(c.photos) && c.photos.filter(Boolean).length)
                ? c.photos.filter(Boolean)
                : ((atlasFallback && Array.isArray(atlasFallback.photos)) ? atlasFallback.photos.filter(Boolean) : []);
            body.innerHTML = `
                <div class="yb-fp-hero">
                    <p class="yb-kicker">${esc(c.kicker || "SPECIAL PAVILION I · 2026.08.19 · LINGANG")}</p>
                    <h2 class="yb-fp-title">${esc(c.title || "临港 · 我们的第一个七夕")}</h2>
                    <p class="yb-fp-sub">${esc(c.subtitle || "")}</p>
                    <div class="yb-fp-actions">
                        <button type="button" class="yb-fp-cta" id="ybQixiIgniteBtn">✦ 点亮我们的第一座鹊桥</button>
                        <button type="button" class="yb-pill-btn yb-xmas-action-btn" id="ybQixiLanternBtn">🏮 放飞一盏临港河灯</button>
                    </div>
                </div>
                <div class="yb-fp-spacer">
                    <span>✦ 轻点按钮或静观临港东海之上的星尘鹊桥 ✦</span>
                </div>
                <div class="yb-fp-glass">
                    <div class="yb-fp-story">${storyList.map((p) => `<p>${esc(p)}</p>`).join("")}</div>
                    ${c.quote ? `<blockquote class="yb-fp-quote">「${esc(c.quote)}」</blockquote>` : ""}
                    ${photos.length ? `<div class="yb-fp-photo-grid" id="ybFeaturePhotos"></div>` : ""}
                </div>
            `;
            document.getElementById("ybQixiIgniteBtn")?.addEventListener("click", igniteQixiBridge);
            document.getElementById("ybQixiLanternBtn")?.addEventListener("click", () => {
                spawnQixiLantern();
                spawnQixiLantern();
                showToast("🏮 一盏七夕河灯顺着临港晚风飘向了东海…");
            });
            mountFeaturePhotos(photos, "2026.08.19 · 临港第一个七夕");
            if (!featureState.qixiBridgeLit) {
                setTimeout(() => { if (featureState.open && featureState.key === "qixi") igniteQixiBridge(); }, 480);
            }
        }

        function detachJournalArtCanvas() {
            if (featureState.journalResizeObs) {
                try { featureState.journalResizeObs.disconnect(); } catch (_) {}
                featureState.journalResizeObs = null;
            }
            featureState.journalCanvas = null;
            featureState.journalCtx = null;
            featureState.journalScene = "";
            featureState.journalW = 0;
            featureState.journalH = 0;
            featureState.journalBurst = [];
        }

        function seedJournalScene(scene) {
            featureState.journalScene = scene || "";
            featureState.journalArtTime = 0;
            featureState.journalParticles = [];
            featureState.journalBurst = [];
            const density = perfTier === "lite" ? 0.48 : (perfTier === "balanced" ? 0.75 : 1.0);
            const count = (n) => Math.max(4, Math.round(n * density));

            if (scene === "butterfly") {
                const cols = ["#fff5cc", "#ffd2e2", "#b8e2ff", "#e6ccff"];
                for (let i = 0; i < count(24); i++) {
                    featureState.journalParticles.push({
                        x: 0.45 + Math.random() * 0.34,
                        y: 0.24 + Math.random() * 0.58,
                        rx: 2.2 + Math.random() * 3.4,
                        ry: 1.2 + Math.random() * 1.8,
                        vy: -(0.012 + Math.random() * 0.022),
                        phase: Math.random() * Math.PI * 2,
                        color: cols[i % cols.length]
                    });
                }
            } else if (scene === "sunset") {
                const cols = ["#ff4e3b", "#ff7e3a", "#ffa844", "#ff687c", "#ffe286"];
                for (let i = 0; i < count(60); i++) {
                    featureState.journalParticles.push({
                        kind: i < count(42) ? "dab" : "mote",
                        x: 0.52 + Math.random() * 0.26,
                        y: 0.05 + Math.random() * 0.68,
                        rx: 4.5 + Math.random() * 6.5,
                        ry: 1.8 + Math.random() * 2.8,
                        rot: -0.55 + Math.random() * 1.1,
                        vy: -(0.014 + Math.random() * 0.024),
                        phase: Math.random() * Math.PI * 2,
                        color: cols[i % cols.length]
                    });
                }
            } else if (scene === "goldenPeak") {
                const skyCols = ["#ffb9b4", "#ffd49e", "#e8b4de", "#ff9684"];
                const goldCols = ["#ffe876", "#ffbe52", "#ff9268", "#fff5bc"];
                for (let i = 0; i < count(24); i++) {
                    featureState.journalParticles.push({
                        kind: "cloud",
                        x: 0.49 + Math.random() * 0.28,
                        y: 0.26 + Math.random() * 0.25,
                        rx: 9 + Math.random() * 11,
                        ry: 2.4 + Math.random() * 2.6,
                        vx: 0.005 + Math.random() * 0.009,
                        phase: Math.random() * Math.PI * 2,
                        color: skyCols[i % skyCols.length]
                    });
                }
                for (let i = 0; i < count(32); i++) {
                    const u = Math.random();
                    const spread = u * 0.115;
                    featureState.journalParticles.push({
                        kind: "peak",
                        x: 0.625 + (Math.random() - 0.5) * 2 * spread,
                        y: 0.525 + u * 0.215,
                        rx: 4 + Math.random() * 5.2,
                        ry: 1.8 + Math.random() * 2.2,
                        rot: (Math.random() - 0.5) * 0.8,
                        phase: Math.random() * Math.PI * 2,
                        color: goldCols[i % goldCols.length]
                    });
                }
                const birdCount = Math.max(4, Math.round(7 * density));
                for (let i = 0; i < birdCount; i++) {
                    featureState.journalParticles.push({
                        kind: "bird",
                        x: 0.50 + Math.random() * 0.26,
                        y: 0.29 + Math.random() * 0.19,
                        vx: (i % 2 === 0 ? 1 : -1) * (0.014 + Math.random() * 0.016),
                        scale: 0.72 + Math.random() * 0.55,
                        phase: Math.random() * Math.PI * 2
                    });
                }
            } else if (scene === "huaniaoWaves") {
                const waveCols = ["#1c5eb0", "#2f8be0", "#64cbf4", "#f5fcff"];
                for (let band = 0; band < 3; band++) {
                    for (let i = 0; i < count(22); i++) {
                        featureState.journalParticles.push({
                            kind: "wave",
                            band,
                            u: Math.random(),
                            offset: (Math.random() - 0.5) * 0.065,
                            rx: 6 + Math.random() * 8,
                            ry: 1.8 + Math.random() * 2.4,
                            phase: Math.random() * Math.PI * 2,
                            color: waveCols[i % waveCols.length]
                        });
                    }
                }
                for (let i = 0; i < count(32); i++) {
                    const leftGlass = i % 2 === 0;
                    featureState.journalParticles.push({
                        kind: "glint",
                        x: leftGlass ? (0.18 + Math.random() * 0.28) : (0.50 + Math.random() * 0.30),
                        y: 0.25 + Math.random() * 0.60,
                        r: 1.5 + Math.random() * 2.4,
                        phase: Math.random() * Math.PI * 2
                    });
                }
            } else if (scene === "sakura") {
                const canopyCols = ["#ff98c0", "#ffc4dc", "#ff74a8", "#ffeef5"];
                for (let i = 0; i < count(26); i++) {
                    featureState.journalParticles.push({
                        kind: "canopy",
                        x: 0.24 + Math.random() * 0.24,
                        y: 0.28 + Math.random() * 0.28,
                        rx: 5 + Math.random() * 6,
                        ry: 2.5 + Math.random() * 3.2,
                        rot: Math.random() * Math.PI,
                        phase: Math.random() * Math.PI * 2,
                        color: canopyCols[i % canopyCols.length]
                    });
                }
                const petalCols = ["#ffb4d0", "#ffd9e9", "#ff8cb8", "#fff5f9"];
                for (let i = 0; i < count(46); i++) {
                    featureState.journalParticles.push({
                        kind: "petal",
                        x: 0.22 + Math.random() * 0.66,
                        y: 0.20 + Math.random() * 0.68,
                        vx: 0.026 + Math.random() * 0.036,
                        vy: 0.024 + Math.random() * 0.034,
                        size: 3.4 + Math.random() * 4.2,
                        rot: Math.random() * Math.PI * 2,
                        vrot: (Math.random() - 0.5) * 2.8,
                        phase: Math.random() * Math.PI * 2,
                        color: petalCols[i % petalCols.length]
                    });
                }
            } else if (scene === "littlePrince") {
                const swirlCols = ["#3888f0", "#68d8ef", "#8cc4ff", "#ffe98c", "#b8e6ff"];
                for (let i = 0; i < count(62); i++) {
                    const ring = (i % 4) / 3;
                    featureState.journalParticles.push({
                        kind: "swirl",
                        radius: 0.028 + ring * 0.092 + Math.random() * 0.018,
                        angle: Math.random() * Math.PI * 2,
                        speed: (0.28 + (1 - ring) * 0.42) * (i % 5 === 0 ? -0.7 : 1),
                        rx: 4.2 + Math.random() * 5.2,
                        ry: 1.4 + Math.random() * 1.8,
                        phase: Math.random() * Math.PI * 2,
                        color: swirlCols[i % swirlCols.length]
                    });
                }
                for (let i = 0; i < count(18); i++) {
                    featureState.journalParticles.push({
                        kind: "star",
                        x: 0.595 + Math.random() * 0.215,
                        y: 0.325 + Math.random() * 0.50,
                        r: 1.8 + Math.random() * 2.6,
                        phase: Math.random() * Math.PI * 2
                    });
                }
            } else if (scene === "roseWindow") {
                const roseCols = ["#e4364a", "#ff687c", "#b81d34", "#ffd2d8"];
                for (let i = 0; i < count(30); i++) {
                    featureState.journalParticles.push({
                        kind: "petal",
                        x: 0.48 + Math.random() * 0.40,
                        y: 0.08 + Math.random() * 0.78,
                        vx: -(0.008 + Math.random() * 0.018),
                        vy: 0.016 + Math.random() * 0.026,
                        size: 3.5 + Math.random() * 4.2,
                        rot: Math.random() * Math.PI * 2,
                        vrot: (Math.random() - 0.5) * 2.5,
                        phase: Math.random() * Math.PI * 2,
                        color: roseCols[i % roseCols.length]
                    });
                }
                const sunCols = ["#ffe98a", "#ffa256", "#ff6e54", "#fff6cc"];
                for (let i = 0; i < count(22); i++) {
                    featureState.journalParticles.push({
                        kind: "sunriseDab",
                        x: 0.64 + Math.random() * 0.11,
                        y: 0.40 + Math.random() * 0.20,
                        rx: 5 + Math.random() * 7,
                        ry: 1.7 + Math.random() * 2.1,
                        phase: Math.random() * Math.PI * 2,
                        color: sunCols[i % sunCols.length]
                    });
                }
            } else if (scene === "autumnLeaves") {
                const canopyCols = ["#f6be3c", "#ffdc64", "#e38c26", "#ffe992"];
                for (let i = 0; i < count(34); i++) {
                    featureState.journalParticles.push({
                        kind: "canopy",
                        x: 0.27 + Math.random() * 0.52,
                        y: 0.16 + Math.random() * 0.38,
                        rx: 5 + Math.random() * 6.5,
                        ry: 2.2 + Math.random() * 2.8,
                        rot: Math.random() * Math.PI,
                        phase: Math.random() * Math.PI * 2,
                        color: canopyCols[i % canopyCols.length]
                    });
                }
                const leafCols = ["#f4b634", "#ffd654", "#de7f22", "#c8591c", "#ffea8c"];
                for (let i = 0; i < count(56); i++) {
                    featureState.journalParticles.push({
                        kind: "leaf",
                        x: 0.25 + Math.random() * 0.56,
                        y: 0.15 + Math.random() * 0.72,
                        vx: (Math.random() - 0.46) * 0.024,
                        vy: 0.028 + Math.random() * 0.036,
                        size: 3.8 + Math.random() * 4.8,
                        rot: Math.random() * Math.PI * 2,
                        vrot: (Math.random() - 0.5) * 3.2,
                        phase: Math.random() * Math.PI * 2,
                        color: leafCols[i % leafCols.length]
                    });
                }
            } else if (scene === "eternalCandle") {
                const confettiCols = ["#ff7eb6", "#ffe45e", "#6ec8ff", "#ff9668", "#d8a0ff", "#fff3be"];
                for (let i = 0; i < count(34); i++) {
                    featureState.journalParticles.push({
                        kind: "confetti",
                        x: 0.53 + Math.random() * 0.29,
                        y: 0.41 + Math.random() * 0.35,
                        vy: -(0.016 + Math.random() * 0.028),
                        size: 3 + Math.random() * 3.6,
                        rot: Math.random() * Math.PI * 2,
                        vrot: (Math.random() - 0.5) * 2.2,
                        phase: Math.random() * Math.PI * 2,
                        color: confettiCols[i % confettiCols.length]
                    });
                }
            }
        }

        function spawnJournalBurst(nx, ny, palette, countNum) {
            const density = perfTier === "lite" ? 0.5 : (perfTier === "balanced" ? 0.78 : 1.0);
            const n = Math.max(10, Math.round(countNum * density));
            for (let i = 0; i < n; i++) {
                const ang = Math.random() * Math.PI * 2;
                const spd = 0.08 + Math.random() * 0.26;
                featureState.journalBurst.push({
                    x: nx,
                    y: ny,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd - 0.06,
                    size: 3.4 + Math.random() * 4.4,
                    rot: Math.random() * Math.PI * 2,
                    vrot: (Math.random() - 0.5) * 5,
                    life: 1,
                    color: palette[i % palette.length]
                });
            }
            if (featureState.journalBurst.length > 90) {
                featureState.journalBurst.splice(0, featureState.journalBurst.length - 90);
            }
        }

        function mountJournalArtCanvas(canvasEl, scene) {
            detachJournalArtCanvas();
            if (!canvasEl || !scene) return;
            const ctx = canvasEl.getContext("2d");
            if (!ctx) return;
            featureState.journalCanvas = canvasEl;
            featureState.journalCtx = ctx;
            seedJournalScene(scene);

            const syncSize = () => {
                if (!featureState.journalCanvas || !featureState.journalCtx) return;
                const rect = canvasEl.getBoundingClientRect();
                const cw = Math.floor(rect.width || canvasEl.clientWidth || 0);
                const ch = Math.floor(rect.height || canvasEl.clientHeight || 0);
                if (cw < 10 || ch < 10) return;
                const dpr = getCanvasDpr();
                featureState.journalW = cw;
                featureState.journalH = ch;
                featureState.journalDpr = dpr;
                canvasEl.width = Math.floor(cw * dpr);
                canvasEl.height = Math.floor(ch * dpr);
                featureState.journalCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
            };
            syncSize();
            if (typeof ResizeObserver === "function") {
                const ro = new ResizeObserver(syncSize);
                ro.observe(canvasEl);
                featureState.journalResizeObs = ro;
            }
        }

        function renderBirthdayPavilion() {
            const c = sfCfg.birthday || {};
            const pages = Array.isArray(c.journalPages) && c.journalPages.length ? c.journalPages : [
                { pageNo: "PAGE 01", scene: "butterfly", date: "2026.09.01", title: "Happy Birthday", quote: "Happy Birthday", caption: "你亲手做给我的尼泊尔手工手账本。", photo: "images/journal/1.webp", thumb: "images/journal/thumbs/1.webp", aspect: "4 / 3" }
            ];
            const coverPhoto = c.coverPhoto || "images/journal/0.webp";
            const coverThumb = c.coverThumb || "images/journal/thumbs/0.webp";
            const totalViews = pages.length + 2; // 0: 封面(0.webp), 1..9: 9大活画跨页(1..9.webp), 10: 封底珍藏印章页
            featureState.journalIndex = Math.max(0, Math.min(totalViews - 1, featureState.journalIndex));

            const lightboxAlbum = [
                { src: coverPhoto, date: "2026.09.01 · 封面", title: c.journalTitle || "尼泊尔押花手工手账本" },
                ...pages.map((p) => ({
                    src: p.photo || "",
                    date: `${p.pageNo || ""} · ${p.date || "2026.09.01"}`,
                    title: `${p.title || ""}${p.quote ? " · 「" + p.quote + "」" : ""}`
                }))
            ].filter((item) => item.src);

            body.innerHTML = `
                <div class="yb-fp-hero">
                    <p class="yb-kicker">${esc(c.kicker || "SPECIAL PAVILION II · 2026.09.01 · ORIENTAL PEARL")}</p>
                    <h2 class="yb-fp-title">${esc(c.title || "东方明珠下 · 我的第一个生日")}</h2>
                    <p class="yb-fp-sub">${esc(c.subtitle || "")}</p>
                    <div class="yb-fp-actions">
                        <button type="button" class="yb-fp-cta" id="ybPearlWishBtn">🕯️ 点亮东方明珠生日星光</button>
                    </div>
                </div>
                <div class="yb-fp-spacer">
                    <span>✦ 解开椰壳扣棉绳 · 亲手翻阅会呼吸的九重印象派手作画册 ✦</span>
                </div>
                <div class="yb-lokta-stage">
                    <div class="yb-lokta-book" id="ybLoktaBook">
                        <div class="yb-lokta-flipper" id="ybLoktaFlipper" aria-hidden="true"></div>
                        <div class="yb-lokta-spread" id="ybLoktaSpread"></div>
                    </div>
                    <div class="yb-lokta-nav">
                        <button type="button" class="yb-pill-btn yb-xmas-action-btn" id="ybJournalPrev">‹ 上一页</button>
                        <span class="yb-lokta-counter" id="ybJournalCounter">封面</span>
                        <button type="button" class="yb-pill-btn yb-xmas-action-btn" id="ybJournalNext">解扣翻开 ›</button>
                    </div>
                    <div class="yb-lokta-thumbs" id="ybJournalThumbs" role="tablist" aria-label="手账本页码快速导览"></div>
                </div>
                ${c.intro ? `<div class="yb-fp-glass" style="margin-top:1.6rem"><div class="yb-fp-story"><p>${esc(c.intro)}</p></div></div>` : ""}
            `;

            const spreadEl = document.getElementById("ybLoktaSpread");
            const flipperEl = document.getElementById("ybLoktaFlipper");
            const counterEl = document.getElementById("ybJournalCounter");
            const prevBtn = document.getElementById("ybJournalPrev");
            const nextBtn = document.getElementById("ybJournalNext");
            const thumbsEl = document.getElementById("ybJournalThumbs");

            function buildThumbStrip() {
                if (!thumbsEl) return;
                thumbsEl.innerHTML = "";
                const items = [
                    { idx: 0, label: "封面", thumb: coverThumb },
                    ...pages.map((p, i) => ({
                        idx: i + 1,
                        label: `${pad(i + 1)} ${String(p.title || "").split("·")[0].trim().slice(0, 5)}`,
                        thumb: p.thumb || thumbPath(p.photo || "")
                    })),
                    { idx: totalViews - 1, label: "封底印章", badge: "🪷" }
                ];
                items.forEach((item) => {
                    const btn = document.createElement("button");
                    btn.type = "button";
                    btn.className = "yb-lokta-thumb-btn";
                    btn.dataset.jIdx = String(item.idx);
                    btn.setAttribute("role", "tab");
                    if (item.thumb) {
                        const img = document.createElement("img");
                        img.className = "yb-lokta-thumb-img";
                        img.alt = item.label;
                        img.loading = "lazy";
                        img.decoding = "async";
                        img.src = item.thumb;
                        btn.appendChild(img);
                    } else {
                        const b = document.createElement("span");
                        b.className = "yb-lokta-thumb-badge";
                        b.textContent = item.badge || "✦";
                        btn.appendChild(b);
                    }
                    const lab = document.createElement("span");
                    lab.className = "yb-lokta-thumb-label";
                    lab.textContent = item.label;
                    btn.appendChild(lab);
                    btn.addEventListener("click", () => jumpToJournal(item.idx));
                    thumbsEl.appendChild(btn);
                });
            }

            function syncThumbActive(idx) {
                if (!thumbsEl) return;
                thumbsEl.querySelectorAll(".yb-lokta-thumb-btn").forEach((btn) => {
                    const act = Number(btn.dataset.jIdx) === idx;
                    btn.classList.toggle("is-active", act);
                    btn.setAttribute("aria-selected", String(act));
                    if (act) {
                        try { btn.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", inline: "center", block: "nearest" }); } catch (_) {}
                    }
                });
            }

            function toggleRoseWindow() {
                featureState.roseWindowOpen = !featureState.roseWindowOpen;
                const wrap = document.getElementById("ybRoseShutterWrap");
                const btn = document.getElementById("ybRoseWindowBtn");
                if (wrap) wrap.classList.toggle("is-open", featureState.roseWindowOpen);
                if (btn) {
                    btn.textContent = featureState.roseWindowOpen ? "🌹 合上玫瑰木窗" : "🌹 推开玫瑰窗看日出";
                }
                if (featureState.roseWindowOpen) {
                    spawnJournalBurst(0.70, 0.51, ["#ffe688", "#ff9e58", "#e8384e", "#ff6d80", "#fff4c6"], 36);
                    showToast("🌅 推开玫瑰窗——莫奈式的金色日出与花瓣迎面而来！", 3200);
                }
            }

            function blowEternalCandle() {
                featureState.candleGust = 1.0;
                featureState.candleReignite = 1.0;
                featureState.candleWishCount += 1;
                const stat = document.getElementById("ybCandleWishStat");
                const btn = document.getElementById("ybCandleBlowBtn");
                if (stat) {
                    stat.textContent = `✦ 已许下第 ${featureState.candleWishCount} 个愿望 · 蜡烛永不熄灭`;
                }
                if (btn) {
                    btn.textContent = "🌬️ 再吹一次 · 许下新的愿望";
                }
                setTimeout(() => {
                    if (featureState.open && featureState.key === "birthday" && featureState.journalScene === "eternalCandle") {
                        spawnJournalBurst(0.66, 0.495, ["#ffe982", "#ff82b8", "#6ec8ff", "#ffaa5c", "#ffffff"], 40);
                    }
                }, 260);
                showToast(`🕯️ 吹不灭的！第 ${featureState.candleWishCount} 个愿望已寄给星光，烛火又更亮地燃起啦 ✨`, 3400);
            }

            function renderJournalPage(dir) {
                if (!spreadEl) return;
                detachJournalArtCanvas();
                if (dir && flipperEl && !REDUCED) {
                    flipperEl.classList.remove("flip-next", "flip-prev");
                    void flipperEl.offsetWidth;
                    flipperEl.classList.add(dir > 0 ? "flip-next" : "flip-prev");
                }
                const idx = featureState.journalIndex;
                syncThumbActive(idx);

                if (idx === 0) {
                    spreadEl.innerHTML = `
                        <div class="yb-lokta-cover-view" id="ybLoktaCoverBtn" role="button" tabindex="0" aria-label="解开椰壳棉绳扣，翻开尼泊尔押花手工手账本">
                            <div class="yb-lokta-cover-media">
                                <img id="ybLoktaCoverImg" alt="${esc(c.journalTitle || "尼泊尔押花手工手账本")}">
                                <div class="yb-lokta-cover-scrim" aria-hidden="true"></div>
                                <div class="yb-lokta-cover-overlay">
                                    <div class="yb-lokta-cover-text">
                                        <p class="yb-lokta-cover-kicker">NEPAL PRESSED-FLOWER LOKTA JOURNAL · 10 PAGES</p>
                                        <h3 class="yb-lokta-cover-title">${esc(c.journalTitle || "尼泊尔押花手工手账本")}</h3>
                                        <p class="yb-lokta-cover-sub">${esc(c.journalSubtitle || "2026.09.01 · 亲手制作的九重印象派回忆")}</p>
                                    </div>
                                    <span class="yb-coconut-clasp" id="ybCoconutClasp">
                                        <span class="yb-coconut-btn-disc" aria-hidden="true"></span>
                                        <span class="yb-coconut-cord" aria-hidden="true"></span>
                                        <span>解开椰壳棉绳 · 翻开手账本 ›</span>
                                    </span>
                                </div>
                            </div>
                        </div>
                    `;
                    const coverImg = document.getElementById("ybLoktaCoverImg");
                    if (coverImg) {
                        applySmartImage(coverImg, coverPhoto, { noSize: true, preferThumb: perfTier === "lite" || IS_SLOW_NET });
                    }
                    const coverBtn = document.getElementById("ybLoktaCoverBtn");
                    const openFromCover = () => {
                        if (!coverBtn || coverBtn.classList.contains("is-untying")) return;
                        coverBtn.classList.add("is-untying");
                        setTimeout(() => {
                            if (featureState.open && featureState.key === "birthday" && featureState.journalIndex === 0) {
                                turnJournal(1);
                            }
                        }, REDUCED ? 20 : 380);
                    };
                    coverBtn?.addEventListener("click", openFromCover);
                    coverBtn?.addEventListener("keydown", (e) => {
                        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openFromCover(); }
                    });
                    if (counterEl) counterEl.textContent = `封面 · 0 / ${pages.length}`;
                } else if (idx === totalViews - 1) {
                    spreadEl.innerHTML = `
                        <div class="yb-lokta-endpaper">
                            <div class="yb-lokta-endpaper-frame">
                                <p class="yb-kicker" style="color:#8e5e30">ENDPAPER · PERMANENT KEEPSAKE</p>
                                <h3 class="yb-lokta-endpaper-title">常翻常新 · 永生难忘</h3>
                                <p style="max-width:28em;margin:0.8rem auto 1.1rem;font-family:var(--serif);line-height:1.95;color:#543927;font-size:0.94rem">
                                    从烤边蓝蝶到日落黄昏、日落金山、花鸟岛的海浪、樱花树下、小王子星空、玫瑰窗里的日出、金黄落叶，再到那只永不熄灭的生日蜡烛——谢谢你把那么多温柔的夜晚，亲手装订进这本独一无二的尼泊尔手工纸里。
                                </p>
                                <button type="button" class="yb-lokta-stamp-btn${featureState.journalStamped ? " is-stamped" : ""}" id="ybLoktaStampBtn">
                                    ${featureState.journalStamped ? "✦ 已盖章 · " : "盖上珍藏印章 · "}${esc(c.stampText || "永生难忘 · 永久珍藏")}
                                </button>
                            </div>
                        </div>
                    `;
                    document.getElementById("ybLoktaStampBtn")?.addEventListener("click", (e) => {
                        featureState.journalStamped = true;
                        e.currentTarget.classList.add("is-stamped");
                        e.currentTarget.textContent = `✦ 已盖章 · ${c.stampText || "永生难忘 · 永久珍藏"}`;
                        triggerPearlBirthdayWave();
                    });
                    if (counterEl) counterEl.textContent = `封底 · 珍藏页`;
                } else {
                    const p = pages[idx - 1];
                    const isWide = String(p.aspect || "").replace(/\s+/g, "") === "16/9";
                    const isRose = p.interactive === "roseWindow";
                    const isCandle = p.interactive === "eternalCandle";

                    if (isRose) {
                        // 每次翻到第 7 页，让玫瑰窗默认轻轻虚掩，等待亲手推开看日出
                        featureState.roseWindowOpen = false;
                        featureState.roseSunriseProg = 0;
                    }

                    spreadEl.innerHTML = `
                        <div class="yb-lokta-living-wrap">
                            <div class="yb-lokta-canvas-frame${isWide ? " is-ratio-wide" : ""}">
                                <img class="yb-lokta-spread-img" id="ybLoktaImg" alt="${esc(p.title || "")}">
                                <canvas class="yb-journal-art-canvas" id="ybJournalArtCanvas" aria-hidden="true"></canvas>
                                <div class="yb-lokta-gutter" aria-hidden="true"></div>
                                ${p.badge ? `<span class="yb-lokta-scene-pill">${esc(p.badge)}</span>` : ""}
                                <button type="button" class="yb-lokta-zoom-btn" id="ybLoktaZoomBtn" title="高清大图端详她的手作细节">🔍 放大原图</button>
                                ${isRose ? `
                                    <button type="button" class="yb-rose-shutter-wrap" id="ybRoseShutterWrap" aria-label="推开玫瑰墙上的木窗看日出">
                                        <span class="yb-rose-shutter-tip">🌹 轻点推开玫瑰窗看日出</span>
                                        <span class="yb-rose-shutter-frame">
                                            <span class="yb-rose-shutter-glow" aria-hidden="true"></span>
                                            <span class="yb-rose-shutter-leaf is-left" aria-hidden="true"></span>
                                            <span class="yb-rose-shutter-leaf is-right" aria-hidden="true"></span>
                                        </span>
                                    </button>
                                ` : ""}
                                ${isCandle ? `
                                    <button type="button" class="yb-candle-hotspot" id="ybCandleHotspot" title="试着吹灭这只永不熄灭的蜡烛" aria-label="试着吹灭这只永不熄灭的蜡烛">
                                        <span class="yb-candle-hotspot-ring" aria-hidden="true"></span>
                                    </button>
                                ` : ""}
                                <button type="button" class="yb-lokta-corner-btn is-prev" id="ybCornerPrev" title="翻回上一页" aria-label="翻回上一页"></button>
                                <button type="button" class="yb-lokta-corner-btn is-next" id="ybCornerNext" title="翻到下一页" aria-label="翻到下一页"></button>
                            </div>
                            <div class="yb-lokta-folio-bar">
                                <div class="yb-lokta-folio-copy">
                                    <div class="yb-lokta-folio-head">
                                        <span class="yb-lokta-page-meta">${esc(p.pageNo || "")} · ${esc(p.date || "")}</span>
                                        <h3 class="yb-lokta-page-title">${esc(p.title || "")}</h3>
                                    </div>
                                    ${p.quote ? `<p class="yb-lokta-hand-quote">「${esc(p.quote)}」</p>` : ""}
                                    <p class="yb-lokta-page-text">${esc(p.caption || p.text || "")}</p>
                                </div>
                                ${(isRose || isCandle) ? `
                                    <div class="yb-lokta-folio-actions">
                                        ${isRose ? `<button type="button" class="yb-lokta-prop-btn" id="ybRoseWindowBtn">🌹 推开玫瑰窗看日出</button>` : ""}
                                        ${isCandle ? `
                                            <button type="button" class="yb-lokta-prop-btn is-golden" id="ybCandleBlowBtn">🌬️ 试着吹灭蜡烛许愿</button>
                                            <span class="yb-lokta-wish-stat" id="ybCandleWishStat">${featureState.candleWishCount > 0 ? `✦ 已许下第 ${featureState.candleWishCount} 个愿望 · 蜡烛永不熄灭` : "轻点烛火或按钮 · 许下无限愿望"}</span>
                                        ` : ""}
                                    </div>
                                ` : ""}
                            </div>
                        </div>
                    `;

                    const imgEl = document.getElementById("ybLoktaImg");
                    if (imgEl && p.photo) {
                        applySmartImage(imgEl, p.photo, { noSize: true, preferThumb: perfTier === "lite" || IS_SLOW_NET });
                    }
                    const artCanvas = document.getElementById("ybJournalArtCanvas");
                    mountJournalArtCanvas(artCanvas, p.scene || "butterfly");

                    document.getElementById("ybCornerPrev")?.addEventListener("click", () => turnJournal(-1));
                    document.getElementById("ybCornerNext")?.addEventListener("click", () => turnJournal(1));
                    document.getElementById("ybLoktaZoomBtn")?.addEventListener("click", () => {
                        const targetIdx = Math.min(lightboxAlbum.length - 1, idx);
                        openLightbox(lightboxAlbum, targetIdx);
                    });
                    if (isRose) {
                        document.getElementById("ybRoseShutterWrap")?.addEventListener("click", toggleRoseWindow);
                        document.getElementById("ybRoseWindowBtn")?.addEventListener("click", toggleRoseWindow);
                    }
                    if (isCandle) {
                        document.getElementById("ybCandleHotspot")?.addEventListener("click", blowEternalCandle);
                        document.getElementById("ybCandleBlowBtn")?.addEventListener("click", blowEternalCandle);
                    }
                    if (counterEl) counterEl.textContent = `第 ${idx} / ${pages.length} 页`;
                }
                if (prevBtn) prevBtn.disabled = idx <= 0;
                if (nextBtn) nextBtn.textContent = idx >= totalViews - 1 ? "回到封面 ↺" : (idx === 0 ? "解扣翻开 ›" : "翻到下一页 ›");
            }

            function jumpToJournal(targetIdx) {
                const next = Math.max(0, Math.min(totalViews - 1, targetIdx));
                if (next === featureState.journalIndex) return;
                const dir = next > featureState.journalIndex ? 1 : -1;
                featureState.journalIndex = next;
                renderJournalPage(dir);
            }

            function turnJournal(delta) {
                if (delta > 0 && featureState.journalIndex >= totalViews - 1) {
                    featureState.journalIndex = 0;
                    renderJournalPage(-1);
                    return;
                }
                const next = Math.max(0, Math.min(totalViews - 1, featureState.journalIndex + delta));
                if (next === featureState.journalIndex) return;
                featureState.journalIndex = next;
                renderJournalPage(delta);
            }

            featureState.journalTurnFn = turnJournal;
            prevBtn?.addEventListener("click", () => turnJournal(-1));
            nextBtn?.addEventListener("click", () => turnJournal(1));
            document.getElementById("ybPearlWishBtn")?.addEventListener("click", triggerPearlBirthdayWave);

            // 手机端左右轻滑翻页
            const bookEl = document.getElementById("ybLoktaBook");
            if (bookEl) {
                let startX = 0;
                let startY = 0;
                bookEl.addEventListener("touchstart", (e) => {
                    startX = e.touches[0].clientX;
                    startY = e.touches[0].clientY;
                }, { passive: true });
                bookEl.addEventListener("touchend", (e) => {
                    const dx = e.changedTouches[0].clientX - startX;
                    const dy = e.changedTouches[0].clientY - startY;
                    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
                        turnJournal(dx < 0 ? 1 : -1);
                    }
                }, { passive: true });
            }

            buildThumbStrip();
            renderJournalPage(0);
        }

        function renderBlessingPavilion() {
            const c = sfCfg.blessing || {};
            const paras = Array.isArray(c.paragraphs) && c.paragraphs.length ? c.paragraphs : [
                "2026 年 10 月 24 日，你的父亲来上海看望你，并郑重交代我要好好照顾你、衷心祝愿我们幸福。"
            ];
            const homeCards = Array.isArray(c.homeCards) ? c.homeCards : [];
            const atlasFallback = (SETTINGS.secondHalfAtlas || []).find((s) => s && s.featureKey === "blessing");
            const photos = (Array.isArray(c.photos) && c.photos.filter(Boolean).length)
                ? c.photos.filter(Boolean)
                : ((atlasFallback && Array.isArray(atlasFallback.photos)) ? atlasFallback.photos.filter(Boolean) : []);
            body.innerHTML = `
                <div class="yb-fp-hero">
                    <p class="yb-kicker">${esc(c.kicker || "SPECIAL PAVILION III · 2026 AUTUMN · SHANGHAI")}</p>
                    <h2 class="yb-fp-title">${esc(c.title || "被两个家庭温柔托举的爱")}</h2>
                    <p class="yb-fp-sub">${esc(c.subtitle || "")}</p>
                </div>
                <div class="yb-blessing-letter">
                    ${c.fatherQuote ? `<blockquote class="yb-blessing-quote">${esc(c.fatherQuote)}</blockquote>` : ""}
                    ${homeCards.length ? `
                        <div class="yb-blessing-pair">
                            ${homeCards.map((hc) => `
                                <article class="yb-blessing-card">
                                    <span class="yb-bc-tag">${esc(hc.tag || "")}</span>
                                    <h4 class="yb-bc-title">${esc(hc.title || "")}</h4>
                                    <p class="yb-bc-text">${esc(hc.text || "")}</p>
                                </article>
                            `).join("")}
                        </div>
                    ` : ""}
                    <div class="yb-fp-story">${paras.map((p) => `<p>${esc(p)}</p>`).join("")}</div>
                    ${photos.length ? `<div class="yb-fp-photo-grid" id="ybFeaturePhotos"></div>` : ""}
                    <div class="yb-blessing-vow-zone">
                        <button type="button" class="yb-vow-btn" id="ybVowBtn">
                            ${featureState.blessingVowed ? "✦ 已郑重接下祝福与嘱托 · 一生护她周全" : ("✦ " + esc(c.vowButton || "郑重接下两家人的祝福 · 我答应您"))}
                        </button>
                        <div class="yb-vow-seal${featureState.blessingVowed ? " is-stamped" : ""}" id="ybVowSeal">${esc(c.vowSeal || "谨记嘱托\n护她周全")}</div>
                        <p class="yb-vow-signed-note" id="ybVowSignedNote"${featureState.blessingVowed ? "" : " hidden"}>${esc(c.vowSignedNote || "2026.10.24 铭记于心 · 余生慢慢兑现")}</p>
                    </div>
                </div>
            `;
            document.getElementById("ybVowBtn")?.addEventListener("click", triggerBlessingVow);
            mountFeaturePhotos(photos, "2026 · 被两个家庭温柔托举的爱");
        }

        function mountFeaturePhotos(photos, title) {
            const grid = document.getElementById("ybFeaturePhotos");
            if (!grid || !photos.length) return;
            const payload = photos.map((src) => ({ src, date: "2026 下半场", title }));
            photos.forEach((src, idx) => {
                const fig = document.createElement("figure");
                const img = document.createElement("img");
                img.alt = title;
                applySmartImage(img, src, { lazy: true });
                fig.appendChild(img);
                fig.addEventListener("click", () => openLightbox(payload, idx));
                grid.appendChild(fig);
            });
        }

        function renderCurrentFeature(key) {
            const valid = (key === "qixi" || key === "birthday" || key === "blessing") ? key : "qixi";
            detachJournalArtCanvas();
            featureState.key = valid;
            modal.dataset.feature = valid;
            tabs.forEach((tab) => {
                const act = tab.dataset.switchFeature === valid;
                tab.classList.toggle("is-active", act);
                tab.setAttribute("aria-selected", String(act));
            });
            if (scrollEl) scrollEl.scrollTop = 0;

            if (valid === "qixi") renderQixiPavilion();
            else if (valid === "birthday") renderBirthdayPavilion();
            else renderBlessingPavilion();

            markFeatureVisited(valid);
            resizeFeatureCanvas();
        }

        openSpecialFeature = function (key) {
            featureState.open = true;
            modal.classList.add("is-open");
            modal.setAttribute("aria-hidden", "false");
            document.body.style.overflow = "hidden";
            renderCurrentFeature(key);
            try { history.replaceState(null, "", `#special=${featureState.key}`); } catch (_) {}
        };

        closeSpecialFeature = function () {
            featureState.open = false;
            detachJournalArtCanvas();
            modal.classList.remove("is-open");
            modal.setAttribute("aria-hidden", "true");
            document.body.style.overflow = isLocked() ? "hidden" : "";
            try {
                if (location.hash && location.hash.startsWith("#special=")) {
                    history.replaceState(null, "", "#act-map");
                }
            } catch (_) {}
        };

        // 键盘左右方向键在手账本内翻页
        window.addEventListener("keydown", (e) => {
            if (!featureState.open || featureState.key !== "birthday" || !featureState.journalTurnFn) return;
            const lb = document.getElementById("ybLightbox");
            if (lb && lb.classList.contains("is-open")) return;
            if (e.key === "ArrowRight") { e.preventDefault(); featureState.journalTurnFn(1); }
            else if (e.key === "ArrowLeft") { e.preventDefault(); featureState.journalTurnFn(-1); }
        });

        closeBtn?.addEventListener("click", closeSpecialFeature);
        tabs.forEach((tab) => tab.addEventListener("click", () => {
            renderCurrentFeature(tab.dataset.switchFeature);
            try { history.replaceState(null, "", `#special=${featureState.key}`); } catch (_) {}
        }));

        // 绑定第三幕地图下方三座独立专题殿堂卡片
        document.querySelectorAll(".yb-pavilion-card[data-open-feature]").forEach((card) => {
            bindHoloTilt(card);
            const launch = () => openSpecialFeature(card.dataset.openFeature);
            card.addEventListener("click", launch);
            card.addEventListener("keydown", (e) => {
                if (e.key === "Enter" || e.key === " ") { e.preventDefault(); launch(); }
            });
        });

        // 支持 URL #special=qixi / #special=birthday / #special=blessing 直达
        const hashMatch = String(location.hash || "").match(/^#special=(qixi|birthday|blessing)$/);
        if (hashMatch) {
            setTimeout(() => openSpecialFeature(hashMatch[1]), 220);
        }

        window.addEventListener("resize", () => { if (featureState.open) resizeFeatureCanvas(); });
    }

    function renderFeatureCanvas(dt) {
        if (!featureState.open || !featureState.ctx) return;
        const ctx = featureState.ctx;
        const w = featureState.width;
        const h = featureState.height;
        if (w < 10 || h < 10) return;

        featureState.time += dt;
        const t = featureState.time;
        ctx.clearRect(0, 0, w, h);

        if (featureState.key === "qixi") {
            // ===== 专题一 Canvas：临港星海 + 双星鹊桥 + 东海星潮倒影 + 河灯 =====
            // 1. 闪烁星海
            featureState.qixiStars.forEach((s) => {
                const tw = 0.35 + 0.65 * Math.sin(t * 2.4 + s.phase);
                ctx.fillStyle = `rgba(232, 242, 255, ${0.72 * tw})`;
                ctx.beginPath();
                ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
                ctx.fill();
            });

            // 2. 织女 & 牛郎双星
            const lx = w * 0.16, ly = h * 0.32;
            const rx = w * 0.84, ry = h * 0.32;
            [[lx, ly, "#b8e2ff"], [rx, ry, "#ffb8d2"]].forEach(([sx, sy, col]) => {
                const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, 38);
                g.addColorStop(0, "rgba(255,255,255,0.95)");
                g.addColorStop(0.28, col);
                g.addColorStop(1, "rgba(0,0,0,0)");
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(sx, sy, 38, 0, Math.PI * 2);
                ctx.fill();
            });

            // 3. 星尘鹊桥弧线（点击点亮后从双星磁吸织成光桥）
            if (featureState.qixiBridgeLit) {
                featureState.qixiBridgeProg = Math.min(1, featureState.qixiBridgeProg + dt * 0.55);
                const prog = featureState.qixiBridgeProg;
                ctx.save();
                ctx.globalCompositeOperation = "lighter";
                const damp = Math.pow(0.84, dt * 60);
                featureState.qixiBridge.forEach((p) => {
                    const tx = lx + (rx - lx) * p.u;
                    const arch = Math.sin(p.u * Math.PI) * Math.min(125, h * 0.16);
                    const ty = ly - arch + p.offsetY * (0.45 + 0.55 * Math.sin(p.u * Math.PI)) + Math.sin(t * 2 + p.phase) * 2.5;
                    p.vx = (p.vx + (tx - p.x) * 14 * dt) * damp;
                    p.vy = (p.vy + (ty - p.y) * 14 * dt) * damp;
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    const tw = 0.45 + 0.55 * Math.sin(t * 3.6 + p.phase);
                    ctx.globalAlpha = Math.min(1, prog * 1.4) * tw;
                    ctx.fillStyle = p.color;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                    ctx.fill();
                });
                ctx.restore();
            }

            // 4. 下方临港东海波光倒影
            const seaTop = h * 0.68;
            const seaG = ctx.createLinearGradient(0, seaTop, 0, h);
            seaG.addColorStop(0, "rgba(18, 36, 76, 0.25)");
            seaG.addColorStop(1, "rgba(5, 10, 26, 0.85)");
            ctx.fillStyle = seaG;
            ctx.fillRect(0, seaTop, w, h - seaTop);

            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            for (let k = 0; k < 22; k++) {
                const ry0 = seaTop + (k / 22) * (h - seaTop);
                const waveW = 46 + Math.sin(t * 1.6 + k) * 24 + (featureState.qixiBridgeLit ? 60 : 0);
                const waveX = w * 0.5 + Math.sin(t * 0.9 + k * 0.7) * (w * 0.18);
                ctx.fillStyle = `rgba(255, 224, 152, ${0.06 + (featureState.qixiBridgeLit ? 0.08 : 0)})`;
                ctx.fillRect(waveX - waveW * 0.5, ry0, waveW, 1.8);
            }
            ctx.restore();

            // 5. 飘浮临港河灯
            for (let i = featureState.qixiLanterns.length - 1; i >= 0; i--) {
                const l = featureState.qixiLanterns[i];
                l.x += l.vx * dt + Math.sin(t * 1.2 + l.phase) * 0.004 * dt;
                l.y += l.vy * dt;
                if (l.y < 0.62) l.life -= dt * 0.35;
                if (l.life <= 0) { featureState.qixiLanterns.splice(i, 1); continue; }
                const x = l.x * w, y = l.y * h, s = 12 * l.scale;
                ctx.save();
                ctx.globalAlpha = Math.max(0, l.life);
                const lg = ctx.createRadialGradient(x, y, 0, x, y, s * 2.5);
                lg.addColorStop(0, "rgba(255, 232, 162, 0.85)");
                lg.addColorStop(0.5, "rgba(246, 152, 92, 0.28)");
                lg.addColorStop(1, "rgba(0,0,0,0)");
                ctx.fillStyle = lg;
                ctx.beginPath();
                ctx.arc(x, y, s * 2.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = "#fff5d2";
                ctx.beginPath();
                ctx.ellipse(x, y, s * 0.55, s * 0.35, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        } else if (featureState.key === "birthday") {
            // ===== 专题二 Canvas：陆家嘴东方明珠星辉夜景 + 生日流光波 + 漂浮烛光 =====
            const cx = w * 0.5;
            const base = h * 0.48;
            const towerH = Math.min(240, h * 0.36);

            // 暖粉与香槟金城市夜幕柔晕
            const bg = ctx.createRadialGradient(cx, base - towerH * 0.45, 16, cx, base - towerH * 0.45, Math.max(w, h) * 0.52);
            bg.addColorStop(0, `rgba(246, 154, 194, ${0.18 + featureState.pearlWave * 0.16})`);
            bg.addColorStop(0.55, "rgba(238, 196, 118, 0.07)");
            bg.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, w, h);

            // 发光东方明珠剪影
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            const pulse = 0.72 + 0.28 * Math.sin(t * 2.6) + featureState.pearlWave * 0.6;
            ctx.strokeStyle = `rgba(255, 218, 156, ${Math.min(1, 0.55 * pulse)})`;
            ctx.lineWidth = 2.1;
            ctx.beginPath();
            ctx.moveTo(cx, base - towerH);
            ctx.lineTo(cx, base);
            ctx.moveTo(cx - towerH * 0.24, base);
            ctx.lineTo(cx, base - towerH * 0.32);
            ctx.lineTo(cx + towerH * 0.24, base);
            ctx.stroke();

            // 三颗经典粉金灯球
            const spheres = [
                { y: base - towerH * 0.32, r: towerH * 0.105, c: "rgba(255, 148, 192, 0.85)" },
                { y: base - towerH * 0.67, r: towerH * 0.068, c: "rgba(255, 214, 134, 0.88)" },
                { y: base - towerH * 0.84, r: towerH * 0.028, c: "rgba(255, 246, 216, 0.95)" }
            ];
            spheres.forEach((sp) => {
                const sg = ctx.createRadialGradient(cx, sp.y, 0, cx, sp.y, sp.r * 3.1);
                sg.addColorStop(0, sp.c);
                sg.addColorStop(1, "rgba(0,0,0,0)");
                ctx.fillStyle = sg;
                ctx.beginPath();
                ctx.arc(cx, sp.y, sp.r * 3.1, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = `rgba(255, 238, 200, ${Math.min(1, 0.8 * pulse)})`;
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.arc(cx, sp.y, sp.r, 0, Math.PI * 2);
                ctx.stroke();
            });
            ctx.restore();

            if (featureState.pearlWave > 0) {
                featureState.pearlWave = Math.max(0, featureState.pearlWave - dt * 0.55);
            }

            // 漂浮许愿烛光微粒
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            featureState.birthdayCandles.forEach((c) => {
                c.y -= c.vy * dt;
                if (c.y < -0.05) { c.y = 1.05; c.x = Math.random(); }
                const x = c.x * w + Math.sin(t * 1.1 + c.phase) * 16;
                const y = c.y * h;
                const tw = 0.4 + 0.6 * Math.sin(t * 2.8 + c.phase);
                ctx.fillStyle = `rgba(255, 224, 148, ${0.42 * tw})`;
                ctx.beginPath();
                ctx.arc(x, y, c.r, 0, Math.PI * 2);
                ctx.fill();
            });

            // 许愿瞬间礼花粒子
            for (let i = featureState.birthdaySparks.length - 1; i >= 0; i--) {
                const sp = featureState.birthdaySparks[i];
                sp.x += sp.vx * dt;
                sp.y += sp.vy * dt;
                sp.vy += 90 * dt;
                sp.life -= dt * 0.72;
                if (sp.life <= 0) { featureState.birthdaySparks.splice(i, 1); continue; }
                ctx.globalAlpha = Math.max(0, sp.life);
                ctx.fillStyle = sp.color;
                ctx.beginPath();
                ctx.arc(sp.x, sp.y, sp.size * sp.life, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();

            // 同步驱动尼泊尔押花手账本九重印象派活画（仅当前打开内页 1..9 时绘制）
            renderJournalArtCanvas(dt);
        } else {
            // ===== 专题三 Canvas：斜射丁达尔暖阳微尘光柱 + 落款起誓暖金年轮 =====
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            const beamAmp = featureState.blessingVowed ? 1.45 : 1.0;
            for (let b = 0; b < 4; b++) {
                const ox = w * (0.08 + b * 0.18) + Math.sin(t * 0.35 + b) * 18;
                const rayG = ctx.createLinearGradient(ox, 0, ox + w * 0.34, h * 0.92);
                rayG.addColorStop(0, `rgba(252, 212, 134, ${0.11 * beamAmp})`);
                rayG.addColorStop(0.65, `rgba(232, 174, 96, ${0.045 * beamAmp})`);
                rayG.addColorStop(1, "rgba(0,0,0,0)");
                ctx.fillStyle = rayG;
                ctx.beginPath();
                ctx.moveTo(ox - 46, -20);
                ctx.lineTo(ox + 46, -20);
                ctx.lineTo(ox + w * 0.38 + 90, h + 20);
                ctx.lineTo(ox + w * 0.38 - 90, h + 20);
                ctx.closePath();
                ctx.fill();
            }

            // 静谧漂浮的金色尘埃
            featureState.blessingDust.forEach((d) => {
                d.x += d.vx * dt;
                d.y += d.vy * dt;
                if (d.x > 1.05) d.x = -0.05;
                if (d.y > 1.05) { d.y = -0.05; d.x = Math.random(); }
                const tw = 0.35 + 0.65 * Math.sin(t * 1.9 + d.phase);
                ctx.fillStyle = `rgba(255, 226, 162, ${0.42 * tw * beamAmp})`;
                ctx.beginPath();
                ctx.arc(d.x * w, d.y * h, d.r, 0, Math.PI * 2);
                ctx.fill();
            });

            // 郑重起誓年轮波纹
            for (let i = featureState.blessingRipples.length - 1; i >= 0; i--) {
                const rp = featureState.blessingRipples[i];
                rp.r += rp.speed * dt;
                rp.alpha -= dt * 0.36;
                if (rp.alpha <= 0) { featureState.blessingRipples.splice(i, 1); continue; }
                ctx.strokeStyle = `rgba(255, 218, 138, ${Math.max(0, rp.alpha)})`;
                ctx.lineWidth = 2.2;
                ctx.beginPath();
                ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.restore();
        }
    }

    // ==================== 尼泊尔押花手账本 · 九重印象派厚涂笔触活画引擎 ====================
    function paintImpastoDab(ctx, x, y, rx, ry, rot, color, alpha) {
        if (alpha <= 0.01) return;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function paintImpastoPetal(ctx, x, y, sz, rot, color, alpha) {
        if (alpha <= 0.01) return;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(-sz, 0);
        ctx.quadraticCurveTo(0, -sz * 0.62, sz, 0);
        ctx.quadraticCurveTo(0, sz * 0.62, -sz, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    function paintStarGlint(ctx, x, y, r, color, alpha) {
        if (alpha <= 0.02) return;
        ctx.save();
        ctx.translate(x, y);
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1, r * 0.34);
        ctx.beginPath();
        ctx.moveTo(-r * 2.1, 0);
        ctx.lineTo(r * 2.1, 0);
        ctx.moveTo(0, -r * 2.1);
        ctx.lineTo(0, r * 2.1);
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function renderJournalArtCanvas(dt) {
        const ctx = featureState.journalCtx;
        const scene = featureState.journalScene;
        const w = featureState.journalW;
        const h = featureState.journalH;
        if (!ctx || !scene || w < 10 || h < 10) return;

        const stepDt = REDUCED ? dt * 0.15 : dt;
        featureState.journalArtTime += stepDt;
        const t = featureState.journalArtTime;
        const s = Math.max(0.58, Math.min(1.45, Math.min(w, h) / 520));
        const pts = featureState.journalParticles;

        ctx.clearRect(0, 0, w, h);

        if (scene === "butterfly") {
            // 1. 压花花粉暖光油画笔触
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            for (let i = 0; i < pts.length; i++) {
                const p = pts[i];
                p.y += p.vy * stepDt;
                if (p.y < 0.22) { p.y = 0.84; p.x = 0.45 + Math.random() * 0.34; }
                const px = (p.x + Math.sin(t * 1.1 + p.phase) * 0.014) * w;
                const py = p.y * h;
                const al = 0.22 + 0.36 * (0.5 + 0.5 * Math.sin(t * 2.4 + p.phase));
                paintImpastoDab(ctx, px, py, p.rx * s, p.ry * s, t * 0.4 + p.phase, p.color, al);
            }
            ctx.restore();

            // 2. 浅蓝水彩蝴蝶在烤边 Happy Birthday 与雏菊压花间翩跹起舞
            const bx = (0.59 + Math.sin(t * 0.62) * 0.115) * w;
            const by = (0.56 + Math.sin(t * 1.24) * 0.145) * h;
            const vx = Math.cos(t * 0.62) * 0.115 * 0.62;
            const vy = Math.cos(t * 1.24) * 0.145 * 1.24;
            const heading = Math.atan2(vy, vx) + Math.PI * 0.5;
            const flap = 0.26 + 0.74 * Math.abs(Math.cos(t * 7.8));
            const bSize = 18 * s;

            ctx.save();
            ctx.translate(bx, by);
            ctx.rotate(heading);
            // 淡蓝光晕
            const bg = ctx.createRadialGradient(0, 0, 0, 0, 0, bSize * 2.1);
            bg.addColorStop(0, "rgba(182, 228, 255, 0.36)");
            bg.addColorStop(1, "rgba(182, 228, 255, 0)");
            ctx.fillStyle = bg;
            ctx.beginPath();
            ctx.arc(0, 0, bSize * 2.1, 0, Math.PI * 2);
            ctx.fill();

            // 左右双翅（上翅 + 下翅厚涂水彩质感）
            [-1, 1].forEach((side) => {
                ctx.save();
                ctx.scale(side * flap, 1);
                ctx.fillStyle = "rgba(136, 196, 236, 0.84)";
                ctx.beginPath();
                ctx.moveTo(0, -bSize * 0.12);
                ctx.bezierCurveTo(bSize * 0.9, -bSize * 1.15, bSize * 1.45, -bSize * 0.35, bSize * 0.88, bSize * 0.16);
                ctx.closePath();
                ctx.fill();

                ctx.fillStyle = "rgba(186, 228, 252, 0.78)";
                ctx.beginPath();
                ctx.moveTo(0, bSize * 0.08);
                ctx.bezierCurveTo(bSize * 0.96, bSize * 0.15, bSize * 0.86, bSize * 0.98, bSize * 0.18, bSize * 0.78);
                ctx.closePath();
                ctx.fill();

                ctx.fillStyle = "rgba(240, 250, 255, 0.62)";
                ctx.beginPath();
                ctx.ellipse(bSize * 0.52, -bSize * 0.28, bSize * 0.24, bSize * 0.13, -0.4, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            });
            // 蝶身与触角
            ctx.fillStyle = "rgba(42, 66, 94, 0.88)";
            ctx.beginPath();
            ctx.ellipse(0, 0.08 * bSize, bSize * 0.09, bSize * 0.42, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

        } else if (scene === "sunset") {
            // 左页薄荷绿百叶窗暖金 LOVE 暮光呼吸
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            const winPulse = 0.22 + 0.15 * Math.sin(t * 1.55);
            const winG = ctx.createRadialGradient(w * 0.38, h * 0.41, 4, w * 0.38, h * 0.41, w * 0.15);
            winG.addColorStop(0, `rgba(255, 214, 134, ${winPulse})`);
            winG.addColorStop(0.55, `rgba(255, 146, 96, ${winPulse * 0.45})`);
            winG.addColorStop(1, "rgba(255, 120, 80, 0)");
            ctx.fillStyle = winG;
            ctx.beginPath();
            ctx.arc(w * 0.38, h * 0.41, w * 0.15, 0, Math.PI * 2);
            ctx.fill();

            // 右页莫奈/梵高绯红日落花田随晚风摇曳
            const skyG = ctx.createRadialGradient(w * 0.64, h * 0.24, 6, w * 0.64, h * 0.34, w * 0.24);
            skyG.addColorStop(0, `rgba(255, 198, 108, ${0.18 + 0.09 * Math.sin(t * 1.1)})`);
            skyG.addColorStop(0.6, "rgba(255, 96, 68, 0.09)");
            skyG.addColorStop(1, "rgba(255, 70, 50, 0)");
            ctx.fillStyle = skyG;
            ctx.fillRect(w * 0.48, 0, w * 0.36, h * 0.82);

            for (let i = 0; i < pts.length; i++) {
                const p = pts[i];
                if (p.kind === "dab") {
                    const sway = Math.sin(t * 1.9 + p.phase + p.y * 5) * 6.5 * s;
                    const al = 0.16 + 0.22 * (0.5 + 0.5 * Math.sin(t * 2.1 + p.phase));
                    paintImpastoDab(ctx, p.x * w + sway, p.y * h, p.rx * s, p.ry * s, p.rot + Math.sin(t * 1.5 + p.phase) * 0.22, p.color, al);
                } else {
                    p.y += p.vy * stepDt;
                    if (p.y < 0.03) { p.y = 0.72; p.x = 0.52 + Math.random() * 0.25; }
                    const px = (p.x + Math.sin(t * 1.3 + p.phase) * 0.012) * w;
                    paintImpastoDab(ctx, px, p.y * h, p.rx * 0.42 * s, p.ry * 0.48 * s, p.phase, p.color, 0.48);
                }
            }
            ctx.restore();

        } else if (scene === "goldenPeak") {
            // 1. 珊瑚紫粉暮空流云笔触
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            const peakPulse = 0.28 + 0.16 * Math.sin(t * 1.45);
            const peakG = ctx.createRadialGradient(w * 0.625, h * 0.60, 4, w * 0.625, h * 0.62, w * 0.18);
            peakG.addColorStop(0, `rgba(255, 232, 128, ${peakPulse})`);
            peakG.addColorStop(0.45, `rgba(255, 162, 92, ${peakPulse * 0.56})`);
            peakG.addColorStop(1, "rgba(255, 118, 92, 0)");
            ctx.fillStyle = peakG;
            ctx.beginPath();
            ctx.arc(w * 0.625, h * 0.61, w * 0.18, 0, Math.PI * 2);
            ctx.fill();

            for (let i = 0; i < pts.length; i++) {
                const p = pts[i];
                if (p.kind === "cloud") {
                    p.x += p.vx * stepDt;
                    if (p.x > 0.77) p.x = 0.49;
                    const al = 0.14 + 0.12 * Math.sin(t * 1.3 + p.phase);
                    paintImpastoDab(ctx, p.x * w, p.y * h, p.rx * s, p.ry * s, -0.08, p.color, al);
                } else if (p.kind === "peak") {
                    const shim = 0.18 + 0.28 * (0.5 + 0.5 * Math.sin(t * 2.5 + p.phase));
                    paintImpastoDab(ctx, p.x * w, p.y * h + Math.sin(t * 1.6 + p.phase) * 1.8 * s, p.rx * s, p.ry * s, p.rot, p.color, shim);
                }
            }
            ctx.restore();

            // 2. 振翅掠过玫瑰晚霞的归鸟剪影
            ctx.save();
            ctx.strokeStyle = "rgba(38, 22, 26, 0.72)";
            ctx.lineCap = "round";
            for (let i = 0; i < pts.length; i++) {
                const b = pts[i];
                if (b.kind !== "bird") continue;
                b.x += b.vx * stepDt;
                if (b.x > 0.77) b.x = 0.50;
                if (b.x < 0.495) b.x = 0.765;
                const bx = b.x * w;
                const by = (b.y + Math.sin(t * 1.8 + b.phase) * 0.012) * h;
                const span = 8.5 * b.scale * s;
                const wingY = Math.sin(t * 6.4 + b.phase) * 4.6 * b.scale * s;
                ctx.lineWidth = Math.max(1.2, 1.7 * b.scale * s);
                ctx.beginPath();
                ctx.moveTo(bx - span, by - wingY);
                ctx.quadraticCurveTo(bx - span * 0.45, by - span * 0.42 - wingY * 0.4, bx, by);
                ctx.quadraticCurveTo(bx + span * 0.45, by - span * 0.42 - wingY * 0.4, bx + span, by - wingY);
                ctx.stroke();
            }
            ctx.restore();

        } else if (scene === "huaniaoWaves") {
            // 1. 右页三重斜向群青/钴蓝印象派海浪沿金沙温柔涌动
            ctx.save();
            ctx.beginPath();
            ctx.rect(w * 0.485, h * 0.21, w * 0.325, h * 0.66);
            ctx.clip();
            ctx.globalCompositeOperation = "screen";

            const bandCenters = [
                { x0: 0.51, y0: 0.38, x1: 0.66, y1: 0.23 },
                { x0: 0.50, y0: 0.58, x1: 0.76, y1: 0.26 },
                { x0: 0.51, y0: 0.78, x1: 0.80, y1: 0.46 }
            ];
            for (let i = 0; i < pts.length; i++) {
                const p = pts[i];
                if (p.kind !== "wave") continue;
                const bc = bandCenters[p.band];
                const surge = Math.sin(t * 1.42 - p.band * 1.15 + p.u * 2.2) * 0.026;
                const bx = bc.x0 + (bc.x1 - bc.x0) * p.u + p.offset + surge * 0.85;
                const by = bc.y0 + (bc.y1 - bc.y0) * p.u + p.offset + surge * 1.05;
                const al = 0.22 + 0.26 * (0.5 + 0.5 * Math.sin(t * 2.4 + p.phase));
                paintImpastoDab(ctx, bx * w, by * h, p.rx * s, p.ry * s, -0.66 + Math.sin(t + p.phase) * 0.08, p.color, al);
            }
            ctx.restore();

            // 2. 碎冰蓝玻璃与浪沫星钻闪烁（左右双页同步呼应）
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            for (let i = 0; i < pts.length; i++) {
                const g = pts[i];
                if (g.kind !== "glint") continue;
                const tw = Math.pow(0.5 + 0.5 * Math.sin(t * 3.2 + g.phase), 3);
                paintStarGlint(ctx, g.x * w, g.y * h, g.r * s, "#e4f8ff", tw * 0.78);
            }
            ctx.restore();

        } else if (scene === "sakura") {
            // 1. 右下角日落草地暖阳呼吸光晕
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            const sunPulse = 0.24 + 0.14 * Math.sin(t * 1.35);
            const sunG = ctx.createRadialGradient(w * 0.75, h * 0.64, 3, w * 0.75, h * 0.64, w * 0.14);
            sunG.addColorStop(0, `rgba(255, 232, 146, ${sunPulse})`);
            sunG.addColorStop(0.5, `rgba(255, 142, 74, ${sunPulse * 0.45})`);
            sunG.addColorStop(1, "rgba(255, 120, 60, 0)");
            ctx.fillStyle = sunG;
            ctx.beginPath();
            ctx.arc(w * 0.75, h * 0.64, w * 0.14, 0, Math.PI * 2);
            ctx.fill();

            // 2. 左上角厚涂粉樱树冠微风轻颤
            for (let i = 0; i < pts.length; i++) {
                const p = pts[i];
                if (p.kind !== "canopy") continue;
                const dx = Math.sin(t * 1.8 + p.phase) * 4 * s;
                const dy = Math.cos(t * 1.4 + p.phase) * 2.5 * s;
                paintImpastoDab(ctx, p.x * w + dx, p.y * h + dy, p.rx * s, p.ry * s, p.rot, p.color, 0.22);
            }
            ctx.restore();

            // 3. 跨页斜向飘舞的印象派粉白樱花瓣
            for (let i = 0; i < pts.length; i++) {
                const p = pts[i];
                if (p.kind !== "petal") continue;
                p.x += (p.vx + Math.sin(t * 1.9 + p.phase) * 0.012) * stepDt;
                p.y += (p.vy + Math.cos(t * 1.6 + p.phase) * 0.008) * stepDt;
                p.rot += p.vrot * stepDt;
                if (p.x > 0.89 || p.y > 0.90) {
                    p.x = 0.22 + Math.random() * 0.28;
                    p.y = 0.24 + Math.random() * 0.26;
                }
                const flutter = 0.68 + 0.32 * Math.sin(t * 3.8 + p.phase);
                paintImpastoPetal(ctx, p.x * w, p.y * h, p.size * s * flutter, p.rot, p.color, 0.84);
            }

        } else if (scene === "littlePrince") {
            // 1. 左页「你是落在我生命里的一束光」极柔暖光呼吸
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            const txtG = ctx.createRadialGradient(w * 0.41, h * 0.56, 8, w * 0.41, h * 0.56, w * 0.16);
            txtG.addColorStop(0, `rgba(255, 212, 118, ${0.12 + 0.06 * Math.sin(t * 1.3)})`);
            txtG.addColorStop(1, "rgba(255, 196, 98, 0)");
            ctx.fillStyle = txtG;
            ctx.beginPath();
            ctx.arc(w * 0.41, h * 0.56, w * 0.16, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // 2. 精确裁剪至右页立体星空盒：梵高《星月夜》同心旋涡短笔触 + 玫瑰光晕 + 垂坠星芒
            ctx.save();
            ctx.beginPath();
            ctx.rect(w * 0.585, h * 0.305, w * 0.237, h * 0.545);
            ctx.clip();
            ctx.globalCompositeOperation = "lighter";

            const cx = w * 0.70;
            const cy = h * 0.50;
            for (let i = 0; i < pts.length; i++) {
                const p = pts[i];
                if (p.kind === "swirl") {
                    const ang = p.angle + t * p.speed;
                    const px = cx + Math.cos(ang) * p.radius * w;
                    const py = cy + Math.sin(ang) * p.radius * h * 1.18;
                    const tangent = ang + Math.PI * 0.5;
                    const al = 0.22 + 0.24 * (0.5 + 0.5 * Math.sin(t * 2.2 + p.phase));
                    paintImpastoDab(ctx, px, py, p.rx * s, p.ry * s, tangent, p.color, al);
                } else if (p.kind === "star") {
                    const tw = Math.pow(0.5 + 0.5 * Math.sin(t * 2.9 + p.phase), 2.5);
                    paintStarGlint(ctx, p.x * w, p.y * h, p.r * s, "#fff4c6", tw * 0.88);
                }
            }

            // 小王子的红玫瑰微光与飘动红围巾高光
            const rosePulse = 0.26 + 0.16 * Math.sin(t * 2.1);
            const roseG = ctx.createRadialGradient(w * 0.695, h * 0.525, 2, w * 0.695, h * 0.525, w * 0.055);
            roseG.addColorStop(0, `rgba(255, 114, 134, ${rosePulse})`);
            roseG.addColorStop(1, "rgba(255, 92, 118, 0)");
            ctx.fillStyle = roseG;
            ctx.beginPath();
            ctx.arc(w * 0.695, h * 0.525, w * 0.055, 0, Math.PI * 2);
            ctx.fill();

            // 红围巾随星风轻拂短笔触
            for (let k = 0; k < 4; k++) {
                const sx = w * (0.715 + k * 0.011);
                const sy = h * 0.612 + Math.sin(t * 4.2 - k * 0.9) * 2.8 * s;
                paintImpastoDab(ctx, sx, sy, 4.5 * s, 1.5 * s, Math.cos(t * 4.2 - k) * 0.25, "#ff5c66", 0.42);
            }
            ctx.restore();

        } else if (scene === "roseWindow") {
            const target = featureState.roseWindowOpen ? 1 : 0;
            featureState.roseSunriseProg += (target - featureState.roseSunriseProg) * Math.min(1, dt * 2.6);
            const prog = featureState.roseSunriseProg;
            const wx = w * 0.698;
            const wy = h * 0.508;

            // 1. 推开玫瑰双扉后：莫奈《印象·日出》晨曦金光与放射状朝霞光束倾泻而出
            if (prog > 0.01) {
                ctx.save();
                ctx.globalCompositeOperation = "lighter";
                const dawnG = ctx.createRadialGradient(wx, wy, 4, wx, wy, w * (0.18 + prog * 0.24));
                dawnG.addColorStop(0, `rgba(255, 240, 168, ${0.56 * prog})`);
                dawnG.addColorStop(0.32, `rgba(255, 152, 82, ${0.34 * prog})`);
                dawnG.addColorStop(0.7, `rgba(255, 92, 92, ${0.12 * prog})`);
                dawnG.addColorStop(1, "rgba(255, 80, 70, 0)");
                ctx.fillStyle = dawnG;
                ctx.beginPath();
                ctx.arc(wx, wy, w * (0.18 + prog * 0.24), 0, Math.PI * 2);
                ctx.fill();

                // 扇形流动日出晨光射线
                const rayCount = perfTier === "lite" ? 6 : 11;
                for (let r = 0; r < rayCount; r++) {
                    const baseAng = -Math.PI * 0.92 + (r / (rayCount - 1)) * Math.PI * 1.42;
                    const ang = baseAng + Math.sin(t * 0.9 + r) * 0.05;
                    const len = w * (0.16 + 0.16 * prog) * (0.75 + 0.25 * Math.sin(t * 1.7 + r * 1.3));
                    const rayG = ctx.createLinearGradient(wx, wy, wx + Math.cos(ang) * len, wy + Math.sin(ang) * len);
                    rayG.addColorStop(0, `rgba(255, 238, 168, ${0.26 * prog})`);
                    rayG.addColorStop(1, "rgba(255, 180, 108, 0)");
                    ctx.fillStyle = rayG;
                    ctx.beginPath();
                    ctx.moveTo(wx, wy);
                    ctx.lineTo(wx + Math.cos(ang - 0.055) * len, wy + Math.sin(ang - 0.055) * len);
                    ctx.lineTo(wx + Math.cos(ang + 0.055) * len, wy + Math.sin(ang + 0.055) * len);
                    ctx.closePath();
                    ctx.fill();
                }

                // 窗内波光粼粼的印象派日出笔触
                for (let i = 0; i < pts.length; i++) {
                    const p = pts[i];
                    if (p.kind !== "sunriseDab") continue;
                    const shim = 0.24 + 0.34 * (0.5 + 0.5 * Math.sin(t * 2.8 + p.phase));
                    paintImpastoDab(ctx, p.x * w + Math.sin(t * 1.5 + p.phase) * 3.5 * s, p.y * h, p.rx * s, p.ry * s, -0.36, p.color, shim * prog);
                }
                ctx.restore();
            }

            // 2. 玫瑰花墙四周缓缓飘舞的绯红玫瑰瓣（推窗后随晨风飞舞更热烈）
            const speedBoost = 1 + prog * 0.9;
            for (let i = 0; i < pts.length; i++) {
                const p = pts[i];
                if (p.kind !== "petal") continue;
                p.x += (p.vx * speedBoost + Math.sin(t * 1.6 + p.phase) * 0.012) * stepDt;
                p.y += (p.vy * speedBoost) * stepDt;
                p.rot += p.vrot * stepDt;
                if (p.y > 0.92 || p.x < 0.36) {
                    p.x = 0.52 + Math.random() * 0.34;
                    p.y = 0.08 + Math.random() * 0.25;
                }
                paintImpastoPetal(ctx, p.x * w, p.y * h, p.size * s, p.rot, p.color, 0.72 + prog * 0.16);
            }

        } else if (scene === "autumnLeaves") {
            // 1. 跨页金秋树冠阳光厚涂点彩呼吸
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            const sunG = ctx.createRadialGradient(w * 0.54, h * 0.22, 10, w * 0.54, h * 0.34, w * 0.34);
            sunG.addColorStop(0, `rgba(255, 224, 128, ${0.18 + 0.07 * Math.sin(t * 1.1)})`);
            sunG.addColorStop(1, "rgba(255, 196, 86, 0)");
            ctx.fillStyle = sunG;
            ctx.fillRect(w * 0.22, h * 0.08, w * 0.62, h * 0.78);

            for (let i = 0; i < pts.length; i++) {
                const p = pts[i];
                if (p.kind !== "canopy") continue;
                const sway = Math.sin(t * 1.6 + p.phase) * 4.5 * s;
                const al = 0.16 + 0.16 * (0.5 + 0.5 * Math.sin(t * 2.1 + p.phase));
                paintImpastoDab(ctx, p.x * w + sway, p.y * h, p.rx * s, p.ry * s, p.rot, p.color, al);
            }
            ctx.restore();

            // 2. 满页打着旋儿飘落的金黄油画秋叶
            for (let i = 0; i < pts.length; i++) {
                const p = pts[i];
                if (p.kind !== "leaf") continue;
                p.x += (p.vx + Math.sin(t * 2.1 + p.phase) * 0.022) * stepDt;
                p.y += p.vy * stepDt;
                p.rot += p.vrot * stepDt;
                if (p.y > 0.89 || p.x < 0.22 || p.x > 0.82) {
                    p.x = 0.27 + Math.random() * 0.50;
                    p.y = 0.16 + Math.random() * 0.26;
                }
                const flip = 0.55 + 0.45 * Math.abs(Math.cos(t * 2.8 + p.phase));
                paintImpastoPetal(ctx, p.x * w, p.y * h, p.size * s * flip, p.rot, p.color, 0.86);
            }

        } else if (scene === "eternalCandle") {
            // 衰减吹气阵风 & 重燃辉煌脉冲
            if (featureState.candleGust > 0) {
                featureState.candleGust = Math.max(0, featureState.candleGust - dt * 1.18);
            }
            if (featureState.candleReignite > 0) {
                featureState.candleReignite = Math.max(0, featureState.candleReignite - dt * 0.65);
            }

            // 1. 左页 9 月 1 号红心日历温柔心跳微光
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            const heartBeat = 0.16 + 0.14 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.8), 2);
            const hG = ctx.createRadialGradient(w * 0.295, h * 0.365, 2, w * 0.295, h * 0.365, w * 0.06);
            hG.addColorStop(0, `rgba(255, 134, 152, ${heartBeat})`);
            hG.addColorStop(1, "rgba(255, 118, 138, 0)");
            ctx.fillStyle = hG;
            ctx.beginPath();
            ctx.arc(w * 0.295, h * 0.365, w * 0.06, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // 2. 右页星空花框内升腾的彩色印象派花瓣彩屑
            ctx.save();
            ctx.beginPath();
            ctx.rect(w * 0.515, h * 0.39, w * 0.32, h * 0.385);
            ctx.clip();
            for (let i = 0; i < pts.length; i++) {
                const p = pts[i];
                if (p.kind !== "confetti") continue;
                p.y += p.vy * stepDt;
                p.rot += p.vrot * stepDt;
                if (p.y < 0.39) {
                    p.y = 0.77;
                    p.x = 0.53 + Math.random() * 0.28;
                }
                const px = (p.x + Math.sin(t * 1.8 + p.phase) * 0.012) * w;
                paintImpastoPetal(ctx, px, p.y * h, p.size * s, p.rot, p.color, 0.72);
            }
            ctx.restore();

            // 3. 永不熄灭的印象派立体跳动烛焰（位于 (0.66w, 0.495h)）
            const fx = w * 0.66;
            const fy = h * 0.495;
            const gust = featureState.candleGust;
            let flameScale = 1.0 + 0.08 * Math.sin(t * 7.5);
            let flameTilt = Math.sin(t * 5.2) * 0.08;
            if (gust > 0.62) {
                // 吹气瞬间：烛火向右剧烈倾倒并缩成一点微弱星火
                const k = (gust - 0.62) / 0.38;
                flameScale = 0.26 + (1 - k) * 0.35;
                flameTilt = 0.68 * k;
                // 拂过烛焰的油画白风丝
                ctx.save();
                ctx.strokeStyle = `rgba(255, 250, 236, ${0.46 * k})`;
                ctx.lineWidth = 2 * s;
                for (let b = 0; b < 3; b++) {
                    const bx0 = fx - w * (0.14 - b * 0.02);
                    const by0 = fy + (b - 1) * 10 * s;
                    ctx.beginPath();
                    ctx.moveTo(bx0, by0);
                    ctx.quadraticCurveTo(fx - w * 0.02, by0 - 6 * s, fx + w * 0.09, by0 + 4 * s);
                    ctx.stroke();
                }
                ctx.restore();
            } else if (gust > 0) {
                // 吹不灭反弹重燃：瞬间比刚才更明亮温暖！
                const rebound = Math.sin((gust / 0.62) * Math.PI);
                flameScale = 1.0 + rebound * 0.46;
                flameTilt = -0.14 * rebound;
            }
            const boost = 1 + featureState.candleReignite * 0.38;

            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            const auraR = w * 0.14 * Math.max(0.55, flameScale) * boost;
            const auraG = ctx.createRadialGradient(fx, fy, 2, fx, fy, auraR);
            auraG.addColorStop(0, `rgba(255, 244, 178, ${Math.min(0.88, 0.56 * boost)})`);
            auraG.addColorStop(0.38, `rgba(255, 166, 92, ${Math.min(0.55, 0.30 * boost)})`);
            auraG.addColorStop(0.72, `rgba(255, 118, 164, ${0.14 * boost})`);
            auraG.addColorStop(1, "rgba(255, 100, 140, 0)");
            ctx.fillStyle = auraG;
            ctx.beginPath();
            ctx.arc(fx, fy, auraR, 0, Math.PI * 2);
            ctx.fill();

            // 多层厚涂跳动火焰
            ctx.translate(fx, fy + 10 * s);
            ctx.rotate(flameTilt);
            ctx.scale(flameScale, flameScale);
            const fH = 28 * s;
            const fW = 11.5 * s;
            // 外焰橙红油画笔触
            ctx.fillStyle = "rgba(255, 134, 62, 0.78)";
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.bezierCurveTo(-fW, -fH * 0.25, -fW * 0.85, -fH * 0.82, Math.sin(t * 9.2) * 2.4 * s, -fH * 1.18);
            ctx.bezierCurveTo(fW * 0.85, -fH * 0.82, fW, -fH * 0.25, 0, 0);
            ctx.fill();
            // 中焰明黄
            ctx.fillStyle = "rgba(255, 224, 104, 0.88)";
            ctx.beginPath();
            ctx.moveTo(0, -1 * s);
            ctx.bezierCurveTo(-fW * 0.66, -fH * 0.22, -fW * 0.55, -fH * 0.68, Math.sin(t * 11) * 1.5 * s, -fH * 0.92);
            ctx.bezierCurveTo(fW * 0.55, -fH * 0.68, fW * 0.66, -fH * 0.22, 0, -1 * s);
            ctx.fill();
            // 焰心暖白
            ctx.fillStyle = "rgba(255, 253, 236, 0.96)";
            ctx.beginPath();
            ctx.ellipse(0, -fH * 0.34, fW * 0.28, fH * 0.26, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // 通用庆祝礼花笔触池（第 7 页推开玫瑰窗 / 第 9 页永不熄灭重燃时爆发）
        if (featureState.journalBurst.length) {
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            for (let i = featureState.journalBurst.length - 1; i >= 0; i--) {
                const bp = featureState.journalBurst[i];
                bp.x += bp.vx * dt;
                bp.y += bp.vy * dt;
                bp.vy += 0.16 * dt;
                bp.rot += bp.vrot * dt;
                bp.life -= dt * 0.72;
                if (bp.life <= 0) {
                    featureState.journalBurst.splice(i, 1);
                    continue;
                }
                paintImpastoPetal(ctx, bp.x * w, bp.y * h, bp.size * s * (0.4 + 0.6 * bp.life), bp.rot, bp.color, bp.life * 0.92);
            }
            ctx.restore();
        }
    }

    // ==================== 2B：7.20 生日伏笔时空分界门（金墨流光 · 逐句低语与星门邀请） ====================
    const bridgeState = {
        bridge: null,
        card: null,
        canvas: null,
        ctx: null,
        width: 1,
        height: 1,
        dpr: 1,
        time: 0,
        motes: [],
        ripples: []
    };

    function setupBirthdayBridge() {
        const bridge = document.getElementById("ybBirthdayBridge");
        const card = document.getElementById("ybBridgeCard");
        const canvas = document.getElementById("ybBridgeCanvas");
        const inviteBtn = document.getElementById("ybBridgeInviteBtn");
        const replayBtn = document.getElementById("ybBridgeReplayBtn");
        if (!bridge || !card) return;

        bridgeState.bridge = bridge;
        bridgeState.card = card;
        bridgeState.canvas = canvas;
        bridgeState.ctx = canvas ? canvas.getContext("2d") : null;

        for (let i = 0; i < 24; i++) {
            bridgeState.motes.push({
                x: Math.random(),
                y: Math.random(),
                r: 0.9 + Math.random() * 2.1,
                vy: 0.028 + Math.random() * 0.048,
                phase: Math.random() * Math.PI * 2,
                rose: i % 3 === 0
            });
        }

        function resizeBridge() {
            if (!canvas || !bridgeState.ctx) return;
            const cw = Math.floor(card.clientWidth || 0);
            const ch = Math.floor(card.clientHeight || 0);
            if (!cw || !ch) return;
            bridgeState.dpr = getCanvasDpr();
            bridgeState.width = cw;
            bridgeState.height = ch;
            canvas.width = Math.floor(cw * bridgeState.dpr);
            canvas.height = Math.floor(ch * bridgeState.dpr);
            bridgeState.ctx.setTransform(bridgeState.dpr, 0, 0, bridgeState.dpr, 0, 0);
        }

        function spawnBridgeRipple(nx, ny, count) {
            const w = bridgeState.width || 600;
            const h = bridgeState.height || 360;
            for (let i = 0; i < (count || 2); i++) {
                bridgeState.ripples.push({
                    x: nx * w,
                    y: ny * h,
                    r: 8 + i * 16,
                    alpha: 0.58 - i * 0.14,
                    speed: 120 + i * 26
                });
            }
        }

        let awakenedAt = 0;
        function triggerAwaken() {
            awakenedAt = performance.now();
            bridge.classList.remove("is-instant", "is-ignited");
            bridge.classList.add("is-awakened");
            // 顶部金丝垂落触达卡片瞬间（~780ms），在顶部中心漾开柔和星尘波纹
            setTimeout(() => {
                if (bridge.classList.contains("is-awakened")) {
                    spawnBridgeRipple(0.5, 0.06, 2);
                }
            }, REDUCED ? 0 : 760);
        }

        if ("IntersectionObserver" in window && !REDUCED) {
            let triggered = false;
            const io = new IntersectionObserver((entries) => {
                if (entries[0].isIntersecting && !triggered) {
                    triggered = true;
                    triggerAwaken();
                    io.disconnect();
                }
            }, { threshold: 0.24 });
            io.observe(bridge);
        } else {
            bridge.classList.add("is-awakened", "is-instant");
        }

        // 若文字仍在缓缓浮现，轻点卡片空白处可立即柔和显影完毕（绝不阻挡按钮点击）
        card.addEventListener("click", (e) => {
            if (e.target.closest("button, a")) return;
            if (bridge.classList.contains("is-awakened") && performance.now() - awakenedAt < 6200) {
                bridge.classList.add("is-instant");
            }
        });

        // 重映这段低语
        replayBtn?.addEventListener("click", (e) => {
            e.stopPropagation();
            bridge.classList.remove("is-awakened", "is-instant", "is-ignited");
            void bridge.offsetWidth;
            setTimeout(triggerAwaken, 80);
        });

        // 温柔电影运镜滚动进入下半场首映
        function cinematicScrollTo(el, durationMs) {
            if (!el) return;
            const targetY = Math.max(0, window.scrollY + el.getBoundingClientRect().top - 72);
            if (REDUCED) {
                window.scrollTo(0, targetY);
                return;
            }
            const startY = window.scrollY || window.pageYOffset;
            const delta = targetY - startY;
            const t0 = performance.now();
            function easeInOutCubic(x) {
                return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
            }
            function step(now) {
                const p = Math.min(1, (now - t0) / durationMs);
                window.scrollTo(0, startY + delta * easeInOutCubic(p));
                if (p < 1) requestAnimationFrame(step);
            }
            requestAnimationFrame(step);
        }

        inviteBtn?.addEventListener("click", (e) => {
            e.stopPropagation();
            bridge.classList.add("is-ignited");
            spawnBridgeRipple(0.5, 0.78, 3);
            if (atmoEngine) {
                const r = inviteBtn.getBoundingClientRect();
                atmoEngine.burstAt(r.left + r.width / 2, r.top + r.height / 2, {
                    count: 46,
                    colors: ["#fff4cf", "#f4ce7a", "#f5a6bf", "#ffffff"]
                });
            }
            const target = document.getElementById("act-triumph") || document.getElementById("ybPremiereZone");
            setTimeout(() => cinematicScrollTo(target, 1080), REDUCED ? 0 : 380);
        });

        resizeBridge();
        window.addEventListener("resize", resizeBridge);
        if ("ResizeObserver" in window) {
            new ResizeObserver(() => resizeBridge()).observe(card);
        }
    }

    function renderBridgeCanvas(dt) {
        const ctx = bridgeState.ctx;
        if (!ctx || !bridgeState.card) return;
        const w = bridgeState.width;
        const h = bridgeState.height;
        if (w < 10 || h < 10) return;

        bridgeState.time += dt;
        const t = bridgeState.time;
        ctx.clearRect(0, 0, w, h);

        // 轻柔上升的暖金与玫瑰星尘微粒（按性能档位自动缩放）
        const cap = perfTier === "lite" ? 10 : (perfTier === "balanced" ? 16 : bridgeState.motes.length);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < cap; i++) {
            const m = bridgeState.motes[i];
            if (!REDUCED) {
                m.y -= m.vy * dt;
                if (m.y < -0.05) { m.y = 1.05; m.x = Math.random(); }
            }
            const x = m.x * w + Math.sin(t * 0.9 + m.phase) * 14;
            const y = m.y * h;
            const tw = 0.25 + 0.55 * Math.sin(t * 2.1 + m.phase);
            ctx.fillStyle = m.rose
                ? `rgba(246, 174, 198, ${Math.max(0, tw * 0.68)})`
                : `rgba(252, 222, 146, ${Math.max(0, tw * 0.78)})`;
            ctx.beginPath();
            ctx.arc(x, y, m.r, 0, Math.PI * 2);
            ctx.fill();
        }

        // 垂落触达 / 点击邀请时漾开的金粉涟漪
        for (let i = bridgeState.ripples.length - 1; i >= 0; i--) {
            const rp = bridgeState.ripples[i];
            rp.r += rp.speed * dt;
            rp.alpha -= dt * 0.45;
            if (rp.alpha <= 0) { bridgeState.ripples.splice(i, 1); continue; }
            ctx.strokeStyle = `rgba(252, 220, 144, ${Math.max(0, rp.alpha)})`;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.restore();
    }

    // ==================== 三篇章专属交互引擎：你这一年 / 我这一年 / 双星合流 ====================
    const HER_ART_VIGNETTES = {
        love: {
            glow: "rgba(248, 174, 204, 0.28)",
            cap: "STAR 01 · SPRING BLOSSOM",
            sub: "初春微风里，樱花与心动同时落进眼里",
            svg: `<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
                <circle cx="48" cy="48" r="36" stroke="rgba(255,212,226,0.28)" stroke-width="1" stroke-dasharray="3 4"/>
                <path d="M48 68 C44 63, 24 50, 24 36 C24 28, 30 23, 37 23 C42 23, 46 26, 48 31 C50 26, 54 23, 59 23 C66 23, 72 28, 72 36 C72 50, 52 63, 48 68 Z" stroke="#ffd4e4" stroke-width="1.8" fill="rgba(246,166,198,0.16)"/>
                <circle cx="48" cy="44" r="3" fill="#fff4d6"/>
            </svg>`
        },
        defense: {
            glow: "rgba(246, 206, 148, 0.28)",
            cap: "STAR 02 · THESIS & DEFENSE",
            sub: "灯下无数遍打磨，把我的名字写进了毕业致谢",
            svg: `<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
                <rect x="24" y="20" width="48" height="58" rx="6" stroke="#f7d698" stroke-width="1.6" fill="rgba(246,204,132,0.08)"/>
                <line x1="34" y1="36" x2="62" y2="36" stroke="rgba(255,234,196,0.68)" stroke-width="1.5" stroke-linecap="round"/>
                <line x1="34" y1="46" x2="58" y2="46" stroke="rgba(255,234,196,0.48)" stroke-width="1.5" stroke-linecap="round"/>
                <line x1="34" y1="56" x2="52" y2="56" stroke="rgba(255,234,196,0.36)" stroke-width="1.5" stroke-linecap="round"/>
                <path d="M58 67 L61 60 L64 67 L70 68 L65 72 L66 78 L61 75 L56 78 L57 72 L52 68 Z" fill="#ffd8e6" opacity="0.9"/>
            </svg>`
        },
        graduation: {
            glow: "rgba(252, 214, 134, 0.30)",
            cap: "STAR 03 · SUMMER GRADUATION",
            sub: "六月向日葵与白裙，学生时代最明媚的句点",
            svg: `<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
                <polygon points="48,22 76,36 48,50 20,36" stroke="#ffe2a4" stroke-width="1.8" fill="rgba(250,214,136,0.14)"/>
                <path d="M30 43 V58 C30 64, 66 64, 66 58 V43" stroke="#ffd8e6" stroke-width="1.6"/>
                <line x1="74" y1="37" x2="74" y2="59" stroke="#f7d288" stroke-width="1.6" stroke-linecap="round"/>
                <circle cx="74" cy="61" r="3.2" fill="#ffe9b8"/>
            </svg>`
        },
        home: {
            glow: "rgba(250, 198, 134, 0.28)",
            cap: "STAR 04 · JUNE NEW HOME",
            sub: "六月搬进青浦小窝 · 暖灯亮起，日子有了自己的温度",
            svg: `<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
                <path d="M20 48 L48 24 L76 48" stroke="#ffd99c" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M27 45 V72 H69 V45" stroke="rgba(255,226,204,0.72)" stroke-width="1.6"/>
                <rect x="41" y="51" width="14" height="14" rx="2" fill="rgba(255,220,148,0.34)" stroke="#ffe5ad" stroke-width="1.4"/>
                <line x1="48" y1="51" x2="48" y2="65" stroke="#ffe5ad" stroke-width="1"/>
                <line x1="41" y1="58" x2="55" y2="58" stroke="#ffe5ad" stroke-width="1"/>
                <circle cx="48" cy="37" r="2.6" fill="#ffd0e2"/>
            </svg>`
        },
        firstjob: {
            glow: "rgba(182, 206, 255, 0.24)",
            cap: "STAR 05 · FIRST CHAPTER AT WORK",
            sub: "从实习生到产品经理 · 勇敢踏进更广阔的大人世界",
            svg: `<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
                <rect x="20" y="34" width="56" height="38" rx="8" stroke="#f6d8a2" stroke-width="1.7" fill="rgba(246,210,150,0.08)"/>
                <path d="M36 34 V28 C36 25, 39 23, 42 23 H54 C57 23, 60 25, 60 28 V34" stroke="#ffd4e4" stroke-width="1.6"/>
                <path d="M20 48 Q48 56 76 48" stroke="rgba(255,232,196,0.5)" stroke-width="1.3"/>
                <circle cx="48" cy="52" r="3" fill="#ffe7b6"/>
            </svg>`
        },
        qixi: {
            glow: "rgba(156, 198, 255, 0.28)",
            cap: "STAR 06 · FIRST QIXI IN LINGANG",
            sub: "东海晚风与星河之下，我们的第一座鹊桥",
            svg: `<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
                <path d="M16 64 Q48 34 80 64" stroke="#ffd6e6" stroke-width="1.8" stroke-dasharray="4 4"/>
                <circle cx="31" cy="34" r="3.5" fill="#ffd2e4"/>
                <circle cx="65" cy="34" r="3.5" fill="#ffe2a4"/>
                <path d="M35 34 Q48 25 61 34" stroke="rgba(255,238,204,0.52)" stroke-width="1.2"/>
                <path d="M20 72 Q36 67 48 72 T76 72" stroke="rgba(166,214,255,0.52)" stroke-width="1.4" stroke-linecap="round"/>
            </svg>`
        },
        storm: {
            glow: "rgba(242, 184, 134, 0.26)",
            cap: "STAR 07 · THROUGH THE STORM",
            sub: "穿越迷雾与风浪，凭清醒与韧劲杀出重围",
            svg: `<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
                <path d="M16 70 L38 40 L52 54 L68 30 L82 70 Z" stroke="#f7cf92" stroke-width="1.7" fill="rgba(246,198,128,0.10)" stroke-linejoin="round"/>
                <circle cx="68" cy="24" r="4" fill="#fff2cc"/>
                <path d="M56 24 H80 M68 12 V36" stroke="rgba(255,238,194,0.45)" stroke-width="1.1"/>
            </svg>`
        },
        shine: {
            glow: "rgba(255, 206, 174, 0.34)",
            cap: "STAR 08 · SHINING ON A NEW STAGE",
            sub: "换上更辽阔的舞台 · 你的光芒耀眼得让人移不开眼",
            svg: `<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
                <circle cx="48" cy="48" r="32" stroke="rgba(255,214,186,0.28)" stroke-width="1" stroke-dasharray="2 5"/>
                <path d="M48 16 L54 42 L80 48 L54 54 L48 80 L42 54 L16 48 L42 42 Z" stroke="#ffe4b2" stroke-width="1.7" fill="rgba(255,204,218,0.22)" stroke-linejoin="round"/>
                <circle cx="48" cy="48" r="5" fill="#fff8e8"/>
            </svg>`
        }
    };

    const herState = {
        canvas: null,
        ctx: null,
        w: 0,
        h: 0,
        t: 0,
        stars: [],
        points: [],
        active: 0,
        litSet: new Set([0]),
        ripples: [],
        motes: [],
        tourTimer: null,
        touring: false
    };

    function setupHerYear() {
        const cfg = (SETTINGS.herYear && typeof SETTINGS.herYear === "object") ? SETTINGS.herYear : {};
        const stars = Array.isArray(cfg.stars) && cfg.stars.length ? cfg.stars : [];
        if (!stars.length) return;
        herState.stars = stars;

        const setText = (id, v) => { const el = document.getElementById(id); if (el && v) el.textContent = v; };
        setText("ybHerKicker", cfg.kicker);
        setText("ybHerTitle", cfg.title);
        setText("ybHerSubtitle", cfg.subtitle);
        setText("ybHerCrownQuote", cfg.crownQuote);
        setText("ybHerCrownSign", cfg.crownSign);

        const nodesWrap = document.getElementById("ybHerNodes");
        const dotsWrap = document.getElementById("ybHerDots");
        const canvas = document.getElementById("ybHerCanvas");
        const arcWrap = document.getElementById("ybHerArcWrap");
        if (!nodesWrap || !canvas || !arcWrap) return;

        herState.canvas = canvas;
        herState.ctx = canvas.getContext("2d");

        // 计算 8 颗成长星辰的柔和上升星轨归一化坐标（左下初春 → 右上星冕）
        const n = stars.length;
        herState.points = stars.map((_, i) => {
            const p = n > 1 ? i / (n - 1) : 0.5;
            const nx = 0.07 + p * 0.86;
            const wave = Math.sin(p * Math.PI * 1.8) * 0.065;
            const ny = 0.76 - p * 0.50 - wave;
            return { nx, ny };
        });

        // 背景星尘微粒
        herState.motes = Array.from({ length: 28 }, () => ({
            x: Math.random(),
            y: Math.random(),
            r: 0.9 + Math.random() * 1.5,
            vy: 0.012 + Math.random() * 0.022,
            phase: Math.random() * Math.PI * 2,
            rose: Math.random() < 0.6
        }));

        nodesWrap.innerHTML = "";
        if (dotsWrap) dotsWrap.innerHTML = "";

        stars.forEach((st, idx) => {
            const pt = herState.points[idx];
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "yb-her-node";
            btn.setAttribute("role", "tab");
            btn.style.setProperty("--nx", `${(pt.nx * 100).toFixed(2)}%`);
            btn.style.setProperty("--ny", `${(pt.ny * 100).toFixed(2)}%`);
            btn.innerHTML = `
                <span class="yb-her-node-star" aria-hidden="true">${esc(st.icon || "✦")}</span>
                <span class="yb-her-node-label">${esc(st.tag || st.title || "")}</span>
                <span class="yb-her-node-month">${esc(st.month || "")}</span>
            `;
            btn.addEventListener("click", () => {
                stopTour();
                selectHerStar(idx, true);
            });
            nodesWrap.appendChild(btn);

            if (dotsWrap) {
                const dot = document.createElement("button");
                dot.type = "button";
                dot.setAttribute("aria-label", `查看第 ${idx + 1} 颗星：${st.tag || ""}`);
                dot.addEventListener("click", () => {
                    stopTour();
                    selectHerStar(idx, true);
                });
                dotsWrap.appendChild(dot);
            }
        });

        function resizeHerCanvas() {
            const rect = arcWrap.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, perfTier === "lite" ? 1 : 1.5);
            herState.w = Math.max(260, Math.round(rect.width));
            herState.h = Math.max(180, Math.round(rect.height));
            canvas.width = Math.round(herState.w * dpr);
            canvas.height = Math.round(herState.h * dpr);
            herState.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        resizeHerCanvas();
        herState.resize = resizeHerCanvas;
        window.addEventListener("resize", resizeHerCanvas, { passive: true });

        function spawnHerRipple(idx) {
            const pt = herState.points[idx];
            if (!pt || !herState.w) return;
            const topOffset = 54;
            const usableH = Math.max(120, herState.h - topOffset - 16);
            herState.ripples.push({
                x: pt.nx * herState.w,
                y: topOffset + pt.ny * usableH,
                r: 10,
                speed: 78,
                alpha: 0.72
            });
            if (herState.ripples.length > 8) herState.ripples.shift();
        }

        function selectHerStar(idx, animate) {
            const total = herState.stars.length;
            if (!total) return;
            herState.active = (idx + total) % total;
            herState.litSet.add(herState.active);
            const st = herState.stars[herState.active];

            const card = document.getElementById("ybHerCard");
            if (card && animate && !REDUCED) {
                card.classList.remove("is-switching");
                void card.offsetWidth;
                card.classList.add("is-switching");
            }

            const img = document.getElementById("ybHerImg");
            const art = document.getElementById("ybHerArt");
            const visual = document.getElementById("ybHerVisual");
            const hasPhoto = !!(st.img && String(st.img).trim());

            if (hasPhoto) {
                if (img) {
                    img.hidden = false;
                    img.alt = st.title || st.tag || "你这一年";
                    applySmartImage(img, st.img, { noSize: true, lazy: true });
                }
                if (art) art.hidden = true;
                if (visual) visual.dataset.cursor = "放大";
            } else {
                const v = HER_ART_VIGNETTES[st.art] || HER_ART_VIGNETTES.shine;
                if (img) img.hidden = true;
                if (art) {
                    art.hidden = false;
                    art.style.setProperty("--her-art-glow", v.glow);
                    art.innerHTML = `
                        ${v.svg}
                        <span class="yb-her-art-cap">${esc(v.cap)}</span>
                        <span class="yb-her-art-sub">${esc(v.sub)}</span>
                    `;
                }
                if (visual) visual.dataset.cursor = "下一颗星";
            }

            setText("ybHerStamp", `STAR ${pad(herState.active + 1)} / ${pad(total)}`);
            setText("ybHerMonth", st.month || "2026");
            setText("ybHerTag", `${st.icon || "✦"} ${st.tag || ""}`);
            setText("ybHerCardTitle", st.title || "");
            setText("ybHerStory", st.story || "");
            setText("ybHerEye", st.myEye || "");

            const badge = document.getElementById("ybHerProgressBadge");
            if (badge) {
                badge.textContent = herState.litSet.size >= total
                    ? `✦ 全部 ${total} 颗成长星辰已点亮 · 2026 的你熠熠生辉`
                    : `✦ 已点亮 ${herState.litSet.size} / ${total} 颗成长星辰`;
            }

            Array.from(nodesWrap.children).forEach((el, i) => {
                const isAct = i === herState.active;
                el.classList.toggle("is-active", isAct);
                el.classList.toggle("is-lit", herState.litSet.has(i) || i <= herState.active);
                el.setAttribute("aria-selected", String(isAct));
                if (isAct && animate && window.innerWidth <= 760) {
                    el.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
                }
            });
            if (dotsWrap) {
                Array.from(dotsWrap.children).forEach((d, i) => d.classList.toggle("is-active", i === herState.active));
            }
            if (animate) spawnHerRipple(herState.active);
        }

        const tourBtn = document.getElementById("ybHerTourBtn");
        const tourText = document.getElementById("ybHerTourText");
        function stopTour() {
            herState.touring = false;
            clearInterval(herState.tourTimer);
            herState.tourTimer = null;
            if (tourBtn) tourBtn.setAttribute("aria-pressed", "false");
            if (tourText) tourText.textContent = "自动巡礼她的一年";
        }
        function startTour() {
            herState.touring = true;
            if (tourBtn) tourBtn.setAttribute("aria-pressed", "true");
            if (tourText) tourText.textContent = "暂停自动巡礼";
            clearInterval(herState.tourTimer);
            herState.tourTimer = setInterval(() => {
                if (herState.active >= herState.stars.length - 1) {
                    stopTour();
                    showToast("✨ 全部 8 颗成长星辰巡礼完毕——2026 的你真的超棒！");
                    return;
                }
                selectHerStar(herState.active + 1, true);
            }, 4200);
        }

        tourBtn?.addEventListener("click", () => {
            if (herState.touring) stopTour();
            else {
                if (herState.active >= herState.stars.length - 1) selectHerStar(0, true);
                startTour();
            }
        });

        document.getElementById("ybHerPrev")?.addEventListener("click", () => {
            stopTour();
            selectHerStar(herState.active - 1, true);
        });
        document.getElementById("ybHerNext")?.addEventListener("click", () => {
            stopTour();
            selectHerStar(herState.active + 1, true);
        });

        document.getElementById("ybHerVisual")?.addEventListener("click", () => {
            const cur = herState.stars[herState.active];
            if (!cur) return;
            if (cur.img && String(cur.img).trim()) {
                const payload = herState.stars
                    .filter((s) => s.img && String(s.img).trim())
                    .map((s) => ({ src: s.img, date: `2026 · ${s.month}`, title: `${s.tag} · ${s.title}` }));
                const idx = Math.max(0, payload.findIndex((p) => p.src === cur.img));
                openLightbox(payload, idx);
            } else {
                stopTour();
                selectHerStar(herState.active + 1, true);
            }
        });

        selectHerStar(0, false);
    }

    function renderHerCanvas(dt) {
        const ctx = herState.ctx;
        if (!ctx || !herState.w || !herState.h) return;
        const w = herState.w, h = herState.h;
        herState.t += dt;
        const t = herState.t;
        ctx.clearRect(0, 0, w, h);

        // 移动端横排列表不画曲线以免与按钮错位，只保留柔光星尘
        const drawCurve = w > 760 && herState.points.length > 1;
        const topOffset = 54;
        const usableH = Math.max(120, h - topOffset - 16);

        ctx.save();
        if (drawCurve) {
            const coords = herState.points.map((pt) => ({
                x: pt.nx * w,
                y: topOffset + pt.ny * usableH
            }));

            // 底层完整未点亮星轨虚线
            ctx.beginPath();
            ctx.moveTo(coords[0].x, coords[0].y);
            for (let i = 1; i < coords.length; i++) {
                const prev = coords[i - 1];
                const cur = coords[i];
                const cx = (prev.x + cur.x) * 0.5;
                ctx.quadraticCurveTo(prev.x, prev.y, cx, (prev.y + cur.y) * 0.5);
                if (i === coords.length - 1) ctx.lineTo(cur.x, cur.y);
            }
            ctx.strokeStyle = "rgba(246, 178, 206, 0.20)";
            ctx.lineWidth = 1.6;
            ctx.setLineDash([5, 6]);
            ctx.stroke();
            ctx.setLineDash([]);

            // 已点亮成长星轨光弧（玫瑰粉 → 暖金）
            const activeEnd = Math.max(0, Math.min(coords.length - 1, herState.active));
            if (activeEnd > 0) {
                const grad = ctx.createLinearGradient(coords[0].x, coords[0].y, coords[activeEnd].x, coords[activeEnd].y);
                grad.addColorStop(0, "rgba(246, 166, 198, 0.72)");
                grad.addColorStop(1, "rgba(255, 224, 152, 0.94)");

                ctx.beginPath();
                ctx.moveTo(coords[0].x, coords[0].y);
                for (let i = 1; i <= activeEnd; i++) {
                    const prev = coords[i - 1];
                    const cur = coords[i];
                    const cx = (prev.x + cur.x) * 0.5;
                    ctx.quadraticCurveTo(prev.x, prev.y, cx, (prev.y + cur.y) * 0.5);
                    if (i === activeEnd) ctx.lineTo(cur.x, cur.y);
                }
                ctx.strokeStyle = grad;
                ctx.lineWidth = 3.2;
                ctx.stroke();
            }

            // 当前活跃星辰呼吸光晕
            const ac = coords[activeEnd];
            if (ac) {
                const rad = 32 + Math.sin(t * 2.6) * 6;
                const rg = ctx.createRadialGradient(ac.x, ac.y, 2, ac.x, ac.y, rad);
                rg.addColorStop(0, "rgba(255, 224, 196, 0.44)");
                rg.addColorStop(0.55, "rgba(246, 164, 198, 0.16)");
                rg.addColorStop(1, "rgba(246, 164, 198, 0)");
                ctx.fillStyle = rg;
                ctx.beginPath();
                ctx.arc(ac.x, ac.y, rad, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // 上升星尘微粒
        ctx.globalCompositeOperation = "lighter";
        const cap = perfTier === "lite" ? 12 : herState.motes.length;
        for (let i = 0; i < cap; i++) {
            const m = herState.motes[i];
            if (!REDUCED) {
                m.y -= m.vy * dt;
                if (m.y < -0.05) { m.y = 1.05; m.x = Math.random(); }
            }
            const x = m.x * w + Math.sin(t * 0.8 + m.phase) * 10;
            const y = m.y * h;
            const tw = 0.25 + 0.55 * Math.sin(t * 2.0 + m.phase);
            ctx.fillStyle = m.rose
                ? `rgba(248, 174, 204, ${Math.max(0, tw * 0.55)})`
                : `rgba(252, 222, 152, ${Math.max(0, tw * 0.62)})`;
            ctx.beginPath();
            ctx.arc(x, y, m.r, 0, Math.PI * 2);
            ctx.fill();
        }

        // 点击星辰时漾开的玫瑰金涟漪
        for (let i = herState.ripples.length - 1; i >= 0; i--) {
            const rp = herState.ripples[i];
            rp.r += rp.speed * dt;
            rp.alpha -= dt * 0.65;
            if (rp.alpha <= 0) { herState.ripples.splice(i, 1); continue; }
            ctx.strokeStyle = `rgba(255, 208, 214, ${Math.max(0, rp.alpha)})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.restore();
    }

    // 第二篇章 · 《我这一年》流动世界 × 纹丝不动的鎏金北极星锚点
    const himState = { canvas: null, ctx: null, w: 0, h: 0, t: 0, streams: [] };

    function setupMyYear() {
        const cfg = (SETTINGS.myYear && typeof SETTINGS.myYear === "object") ? SETTINGS.myYear : {};
        const setText = (id, v) => { const el = document.getElementById(id); if (el && v) el.textContent = v; };
        setText("ybHimKicker", cfg.kicker);
        setText("ybHimTitle", cfg.title);
        setText("ybHimSubtitle", cfg.subtitle);
        setText("ybHimAnchorMeta", cfg.anchorMeta);
        setText("ybHimAnchorOath", cfg.anchorPromise);

        const grid = document.getElementById("ybHimPillars");
        const pillars = Array.isArray(cfg.pillars) ? cfg.pillars : [];
        if (grid && pillars.length) {
            grid.classList.remove("yb-him-journal");
            grid.classList.add("yb-him-prose");
            grid.innerHTML = pillars.map((p, idx) => {
                const rawText = String(p.text || "");
                const hl = String(p.highlight || "").trim();
                let bodyHtml = esc(rawText);
                if (hl && rawText.includes(hl)) {
                    bodyHtml = esc(rawText).replace(esc(hl), `<em class="yb-prose-glow">${esc(hl)}</em>`);
                }
                const whisper = p.whisper || p.tag || "";
                return `
                    <article class="yb-prose-stanza${idx === 0 ? " is-lit" : ""}" data-stanza-idx="${idx}">
                        <span class="yb-prose-aura" aria-hidden="true"></span>
                        ${whisper ? `<p class="yb-prose-whisper">${esc(whisper)}</p>` : ""}
                        <h3 class="yb-prose-title">${esc(p.title || "")}</h3>
                        <p class="yb-prose-body">${bodyHtml}</p>
                        ${idx < pillars.length - 1 ? `<span class="yb-prose-sep" aria-hidden="true"><i></i><b>✦</b><i></i></span>` : ""}
                    </article>
                `;
            }).join("");

            // 深夜台灯聚光灯效果：滚到哪一段，哪一段柔光苏醒，其余退成静谧淡影
            const stanzas = Array.from(grid.querySelectorAll(".yb-prose-stanza"));
            let manualLockUntil = 0;
            function focusStanza(activeIdx) {
                stanzas.forEach((el, i) => {
                    el.classList.toggle("is-lit", i === activeIdx);
                    el.classList.toggle("is-near", Math.abs(i - activeIdx) === 1);
                });
            }
            stanzas.forEach((el, idx) => {
                el.addEventListener("click", () => {
                    manualLockUntil = performance.now() + 900;
                    focusStanza(idx);
                });
                el.addEventListener("mouseenter", () => {
                    if (window.matchMedia && window.matchMedia("(hover: hover)").matches) {
                        focusStanza(idx);
                    }
                });
            });

            if (!REDUCED && stanzas.length > 1) {
                let proseTick = false;
                function syncProseSpotlight() {
                    proseTick = false;
                    if (performance.now() < manualLockUntil) return;
                    const gRect = grid.getBoundingClientRect();
                    if (gRect.bottom < -120 || gRect.top > window.innerHeight + 120) return;
                    const mid = window.innerHeight * 0.48;
                    let bestIdx = 0;
                    let bestDist = Infinity;
                    for (let i = 0; i < stanzas.length; i++) {
                        const r = stanzas[i].getBoundingClientRect();
                        const dist = Math.abs((r.top + r.bottom) * 0.5 - mid);
                        if (dist < bestDist) { bestDist = dist; bestIdx = i; }
                    }
                    focusStanza(bestIdx);
                }
                const onProseScroll = () => {
                    if (proseTick) return;
                    proseTick = true;
                    requestAnimationFrame(syncProseSpotlight);
                };
                window.addEventListener("scroll", onProseScroll, { passive: true });
                window.addEventListener("resize", onProseScroll, { passive: true });
                syncProseSpotlight();
            } else {
                stanzas.forEach((el) => el.classList.add("is-lit"));
            }
        }

        const stage = document.getElementById("ybHimStage");
        const canvas = document.getElementById("ybHimCanvas");
        if (!stage || !canvas) return;
        himState.canvas = canvas;
        himState.ctx = canvas.getContext("2d");

        himState.streams = Array.from({ length: 34 }, () => {
            const side = Math.random() < 0.5 ? -1 : 1;
            return {
                x: Math.random(),
                y: Math.random(),
                vx: (0.045 + Math.random() * 0.085) * side,
                vy: (Math.random() - 0.5) * 0.015,
                len: 26 + Math.random() * 64,
                alpha: 0.14 + Math.random() * 0.28,
                warm: Math.random() < 0.45
            };
        });

        function resizeHim() {
            const rect = stage.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, perfTier === "lite" ? 1 : 1.5);
            himState.w = Math.max(260, Math.round(rect.width));
            himState.h = Math.max(220, Math.round(rect.height));
            canvas.width = Math.round(himState.w * dpr);
            canvas.height = Math.round(himState.h * dpr);
            himState.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        resizeHim();
        himState.resize = resizeHim;
        window.addEventListener("resize", resizeHim, { passive: true });
    }

    function renderHimCanvas(dt) {
        const ctx = himState.ctx;
        if (!ctx || !himState.w || !himState.h) return;
        const w = himState.w, h = himState.h;
        himState.t += dt;
        const t = himState.t;
        ctx.clearRect(0, 0, w, h);

        const cx = w * 0.5, cy = h * 0.5;
        ctx.save();

        // 四周变幻流转的星风轨迹（象征千变万化的世界）
        const cap = perfTier === "lite" ? 14 : himState.streams.length;
        for (let i = 0; i < cap; i++) {
            const s = himState.streams[i];
            if (!REDUCED) {
                s.x += s.vx * dt;
                s.y += s.vy * dt;
                if (s.x > 1.15) s.x = -0.15;
                if (s.x < -0.15) s.x = 1.15;
                if (s.y > 1.1) s.y = -0.1;
                if (s.y < -0.1) s.y = 1.1;
            }
            const x = s.x * w;
            const y = s.y * h;
            // 靠近中央锚点时柔缓淡出，让中心始终宁静坚定
            const distNorm = Math.hypot((x - cx) / (w * 0.45), (y - cy) / (h * 0.55));
            const fade = Math.max(0.12, Math.min(1, distNorm * 1.1));
            const dx = s.vx > 0 ? -s.len : s.len;
            const lg = ctx.createLinearGradient(x, y, x + dx, y);
            const col = s.warm ? "244, 206, 134" : "188, 208, 245";
            lg.addColorStop(0, `rgba(${col}, ${(s.alpha * fade).toFixed(3)})`);
            lg.addColorStop(1, `rgba(${col}, 0)`);
            ctx.strokeStyle = lg;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + dx, y - s.vy * 42);
            ctx.stroke();
        }

        // 中央纹丝不动的鎏金经线与呼吸圆环（象征“坚定地站在你身边”）
        const beam = ctx.createLinearGradient(cx, 0, cx, h);
        beam.addColorStop(0, "rgba(246, 208, 132, 0)");
        beam.addColorStop(0.5, "rgba(246, 208, 132, 0.24)");
        beam.addColorStop(1, "rgba(246, 208, 132, 0)");
        ctx.strokeStyle = beam;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx, 12);
        ctx.lineTo(cx, h - 12);
        ctx.stroke();

        for (let rIdx = 0; rIdx < 2; rIdx++) {
            const phase = ((t * 0.26 + rIdx * 0.5) % 1);
            const rad = 28 + phase * Math.min(w, h) * 0.42;
            const a = (1 - phase) * 0.22;
            ctx.strokeStyle = `rgba(248, 214, 142, ${a.toFixed(3)})`;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.arc(cx, cy, rad, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.restore();
    }

    // 第三篇章 · 《以上种种，汇聚成了我们这一年》无框时空隧道汇聚引擎（方案 A · 记忆残影吸入奇点 → 诗句缓浮）
    const mergeState = {
        canvas: null,
        ctx: null,
        stage: null,
        w: 0,
        h: 0,
        t: 0,
        phase: "waiting", // waiting | playing | settled
        vortexT: 0,
        revealed: false,
        triggeredOnce: false,
        streaks: [],
        fragments: [],
        thumbImgs: [],
        sparks: []
    };

    function setupMergeBridge() {
        const cfg = (SETTINGS.mergeBridge && typeof SETTINGS.mergeBridge === "object") ? SETTINGS.mergeBridge : {};
        const setText = (id, v) => { const el = document.getElementById(id); if (el && v) el.textContent = v; };
        setText("ybMergeKicker", cfg.kicker);
        setText("ybMergeSubtitle", cfg.subtitle);
        const lEl = document.getElementById("ybMergeLeftTag");
        const rEl = document.getElementById("ybMergeRightTag");
        if (lEl && cfg.leftTag) lEl.innerHTML = `<i></i> ${esc(cfg.leftTag)}`;
        if (rEl && cfg.rightTag) rEl.innerHTML = `${esc(cfg.rightTag)} <i></i>`;

        // 将主标题拆成逐字缓浮节点（玫瑰象牙 → 柔白 → 香槟金平滑过渡，窄屏在逗号处优雅换行）
        const titleEl = document.getElementById("ybMergeTitle");
        const titleStr = String(cfg.title || "以上种种，汇聚成了我们这一年");
        if (titleEl) {
            const chars = Array.from(titleStr);
            const palette = ["#ffdbe9", "#ffe3ee", "#ffeaf2", "#fff1f5", "#fff7f2", "#fffaf2", "#fff8ea", "#fff2dc", "#fee9c7", "#fde2b4", "#fcdba4", "#fbd496", "#f9ce8c"];
            titleEl.innerHTML = chars.map((ch, idx) => {
                const col = palette[Math.min(palette.length - 1, Math.floor((idx / Math.max(1, chars.length - 1)) * palette.length))];
                const delay = 140 + idx * 62;
                const br = (ch === "，" || ch === ",") ? `<span class="yb-mchar-br" aria-hidden="true"></span>` : "";
                return `<span class="yb-mchar" style="--mc:${col};--md:${delay}ms">${esc(ch)}</span>${br}`;
            }).join("");
        }

        const stage = document.getElementById("ybMergeStage");
        const canvas = document.getElementById("ybMergeCanvas");
        if (!stage || !canvas) return;
        mergeState.stage = stage;
        mergeState.canvas = canvas;
        mergeState.ctx = canvas.getContext("2d");

        // 预加载至多 4 张已缓存 400px 缩略图，供桌面/中端移动端的记忆微片吸入使用（lite 档不绘制位图）
        const thumbCandidates = [];
        const pushThumb = (src) => {
            if (!src || thumbCandidates.length >= 4) return;
            const th = thumbPath(src);
            if (th && !thumbCandidates.includes(th)) thumbCandidates.push(th);
        };
        if (SETTINGS.herYear && Array.isArray(SETTINGS.herYear.stars)) {
            SETTINGS.herYear.stars.forEach((s) => pushThumb(s && s.img));
        }
        (CFG.heartbeatMoments || []).forEach((m) => pushThumb(m && m.img));
        mergeState.thumbImgs = thumbCandidates.map((src) => {
            const im = new Image();
            im.decoding = "async";
            im.src = src;
            return im;
        });

        // 从前两章动态提取真实浏览过的记忆标签
        const herTags = (SETTINGS.herYear && Array.isArray(SETTINGS.herYear.stars) && SETTINGS.herYear.stars.length)
            ? SETTINGS.herYear.stars.map((s) => s.tag).filter(Boolean)
            : ["顾村樱花", "论文致谢", "毕业白裙", "六月小窝", "初入职场", "临港七夕", "熬过风波", "新舞台发光"];
        const himTags = (SETTINGS.myYear && Array.isArray(SETTINGS.myYear.pillars) && SETTINGS.myYear.pillars.length)
            ? SETTINGS.myYear.pillars.map((p) => String(p.whisper || p.title || "").split("·").pop().trim()).filter(Boolean)
            : ["关于偏爱", "关于忐忑", "关于照料", "关于远方", "关于安心", "关于余生"];

        function buildVortexPool() {
            const isNarrow = window.innerWidth <= 640;
            const tier = perfTier;
            const streakCount = tier === "lite" ? 14 : (isNarrow || tier === "balanced" ? 24 : 42);
            const textLimit = tier === "lite" ? 8 : (isNarrow || tier === "balanced" ? 8 : 10);
            const photoLimit = tier === "lite" ? 0 : (isNarrow || tier === "balanced" ? 2 : 4);

            mergeState.streaks = Array.from({ length: streakCount }, (_, i) => ({
                angle: (Math.PI * 2 * i) / streakCount + (Math.random() - 0.5) * 0.22,
                phase: Math.random(),
                speed: 0.65 + Math.random() * 0.65,
                rose: i % 2 === 0,
                width: 0.8 + Math.random() * 1.1
            }));

            const frags = [];
            const combined = [];
            const maxLen = Math.max(herTags.length, himTags.length);
            for (let i = 0; i < maxLen; i++) {
                if (herTags[i]) combined.push({ text: herTags[i], rose: true });
                if (himTags[i]) combined.push({ text: himTags[i], rose: false });
            }

            const pickedTexts = combined.slice(0, textLimit);
            const totalFrags = pickedTexts.length + Math.min(photoLimit, mergeState.thumbImgs.length);
            pickedTexts.forEach((item, idx) => {
                // 上半弧偏重分布，营造“刚看过的上方章节被吸入”的真实空间感
                const spread = -Math.PI * 0.92 + (idx / Math.max(1, totalFrags - 1)) * Math.PI * 1.84;
                frags.push({
                    kind: "text",
                    text: item.text,
                    rose: item.rose,
                    startAngle: spread + (Math.random() - 0.5) * 0.25,
                    spin: (item.rose ? 1 : -1) * (1.85 + Math.random() * 0.75),
                    startR: 0.72 + Math.random() * 0.34,
                    delay: (idx / Math.max(1, totalFrags)) * 0.52,
                    dur: 1.08 + Math.random() * 0.24
                });
            });

            const pCount = Math.min(photoLimit, mergeState.thumbImgs.length);
            for (let pi = 0; pi < pCount; pi++) {
                const ang = -Math.PI * 0.78 + (pi / Math.max(1, pCount)) * Math.PI * 1.56;
                frags.push({
                    kind: "photo",
                    img: mergeState.thumbImgs[pi],
                    rose: pi % 2 === 0,
                    startAngle: ang,
                    spin: (pi % 2 === 0 ? 1 : -1) * 2.1,
                    startR: 0.78 + (pi % 2) * 0.16,
                    delay: 0.12 + pi * 0.16,
                    dur: 1.18
                });
            }
            mergeState.fragments = frags;
        }

        mergeState.sparks = Array.from({ length: 28 }, (_, i) => ({
            u: Math.random(),
            speed: 0.13 + Math.random() * 0.15,
            fromLeft: i % 2 === 0,
            spread: (Math.random() - 0.5) * 26,
            r: 1.0 + Math.random() * 1.5
        }));

        function resizeMerge() {
            const rect = stage.getBoundingClientRect();
            const isNarrow = window.innerWidth <= 640;
            const maxDpr = perfTier === "lite" ? 1 : (isNarrow || perfTier === "balanced" ? 1.25 : 1.5);
            const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
            mergeState.w = Math.max(260, Math.round(rect.width));
            mergeState.h = Math.max(280, Math.round(rect.height));
            canvas.width = Math.round(mergeState.w * dpr);
            canvas.height = Math.round(mergeState.h * dpr);
            mergeState.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        resizeMerge();
        mergeState.resize = resizeMerge;
        window.addEventListener("resize", resizeMerge, { passive: true });

        function playMergeVortex() {
            if (REDUCED) {
                mergeState.phase = "settled";
                mergeState.revealed = true;
                stage.classList.add("is-revealed");
                return;
            }
            resizeMerge();
            buildVortexPool();
            mergeState.phase = "playing";
            mergeState.vortexT = 0;
            mergeState.revealed = false;
            stage.classList.remove("is-revealed");
            if (cosmosEngine && cosmosEngine.triggerWarp) {
                cosmosEngine.triggerWarp(0.45);
            }
        }
        mergeState.play = playMergeVortex;

        document.getElementById("ybMergeReplayBtn")?.addEventListener("click", () => {
            playMergeVortex();
        });

        // 滑到视口时自动播放一次时空汇聚（不锁滚动条；移动端与桌面端节奏一致）
        if (REDUCED) {
            mergeState.phase = "settled";
            mergeState.revealed = true;
            stage.classList.add("is-revealed");
        } else if ("IntersectionObserver" in window) {
            const triggerIO = new IntersectionObserver((entries) => {
                if (entries[0].isIntersecting && !mergeState.triggeredOnce) {
                    mergeState.triggeredOnce = true;
                    playMergeVortex();
                    triggerIO.disconnect();
                }
            }, { threshold: 0.3 });
            triggerIO.observe(stage);
        } else {
            mergeState.triggeredOnce = true;
            playMergeVortex();
        }
    }

    function renderMergeCanvas(dt) {
        const ctx = mergeState.ctx;
        if (!ctx || !mergeState.w || !mergeState.h) return;
        const w = mergeState.w, h = mergeState.h;
        mergeState.t += dt;
        const t = mergeState.t;
        ctx.clearRect(0, 0, w, h);

        const cx = w * 0.5, cy = h * 0.5;
        const maxR = Math.hypot(cx, cy);
        const isNarrow = w <= 640;

        ctx.save();
        ctx.globalCompositeOperation = "lighter";

        // ===== 阶段一/二：时空隧道吸入与奇点轻绽（0.0s ~ 3.4s） =====
        if (mergeState.phase === "playing") {
            mergeState.vortexT += dt;
            const vt = mergeState.vortexT;

            // 1. 纵深透视时空环（0.0 ~ 2.0s 收缩吸入中心）
            const tunnelFade = vt < 1.55 ? Math.min(1, vt / 0.3) : Math.max(0, 1 - (vt - 1.55) / 0.75);
            if (tunnelFade > 0.01) {
                for (let ri = 0; ri < 4; ri++) {
                    const p = ((vt * 0.75 + ri * 0.25) % 1);
                    const inv = 1 - p;
                    const rx = maxR * 0.92 * inv * inv + 14;
                    const ry = rx * (isNarrow ? 0.68 : 0.54);
                    const alpha = Math.sin(p * Math.PI) * 0.22 * tunnelFade;
                    ctx.strokeStyle = ri % 2 === 0
                        ? `rgba(248, 178, 206, ${alpha.toFixed(3)})`
                        : `rgba(246, 212, 140, ${alpha.toFixed(3)})`;
                    ctx.lineWidth = 1.1;
                    ctx.beginPath();
                    ctx.ellipse(cx, cy, rx, ry, vt * 0.25 + ri * 0.4, 0, Math.PI * 2);
                    ctx.stroke();
                }

                // 2. 向心螺旋时空流线
                for (let i = 0; i < mergeState.streaks.length; i++) {
                    const s = mergeState.streaks[i];
                    const p = (vt * s.speed + s.phase) % 1;
                    const rOuter = maxR * (1 - p * p) * 0.96 + 10;
                    const rInner = Math.max(6, rOuter - (isNarrow ? 34 : 58) * (0.4 + p * 0.8));
                    const a0 = s.angle + p * 1.15;
                    const a1 = a0 + 0.16;
                    const x0 = cx + Math.cos(a0) * rOuter;
                    const y0 = cy + Math.sin(a0) * rOuter * (isNarrow ? 0.72 : 0.62);
                    const x1 = cx + Math.cos(a1) * rInner;
                    const y1 = cy + Math.sin(a1) * rInner * (isNarrow ? 0.72 : 0.62);
                    const alpha = Math.sin(p * Math.PI) * 0.46 * tunnelFade;
                    ctx.strokeStyle = s.rose
                        ? `rgba(248, 178, 206, ${alpha.toFixed(3)})`
                        : `rgba(248, 214, 142, ${alpha.toFixed(3)})`;
                    ctx.lineWidth = s.width;
                    ctx.beginPath();
                    ctx.moveTo(x0, y0);
                    ctx.lineTo(x1, y1);
                    ctx.stroke();
                }
            }

            // 3. 真实记忆残影碎片（前两章关键词 + 缓存微缩图）沿对数螺旋坠入中心奇点
            const fragFont = `${isNarrow ? 11 : 12.5}px "Noto Serif SC", serif`;
            for (let i = 0; i < mergeState.fragments.length; i++) {
                const f = mergeState.fragments[i];
                const localT = (vt - f.delay) / f.dur;
                if (localT < 0 || localT > 1) continue;

                const ease = localT * localT * (2.2 - 1.2 * localT); // 柔和启动、末段加速吸入
                const rNorm = Math.max(0, 1 - Math.pow(ease, 1.45));
                const rad = maxR * f.startR * rNorm;
                const ang = f.startAngle + f.spin * Math.pow(ease, 1.28);
                const x = cx + Math.cos(ang) * rad;
                const y = cy + Math.sin(ang) * rad * (isNarrow ? 0.74 : 0.62);
                const scale = Math.max(0.12, 0.22 + 0.85 * rNorm);
                const alpha = localT < 0.16 ? (localT / 0.16) : (localT > 0.82 ? (1 - localT) / 0.18 : 1);

                // 碎片弧形拖尾
                const tailAng = ang - f.spin * 0.12;
                const tailRad = Math.min(maxR * 1.05, rad + (isNarrow ? 26 : 44));
                const tx = cx + Math.cos(tailAng) * tailRad;
                const ty = cy + Math.sin(tailAng) * tailRad * (isNarrow ? 0.74 : 0.62);
                const tg = ctx.createLinearGradient(x, y, tx, ty);
                const rgb = f.rose ? "250, 184, 212" : "250, 218, 148";
                tg.addColorStop(0, `rgba(${rgb}, ${(alpha * 0.58).toFixed(3)})`);
                tg.addColorStop(1, `rgba(${rgb}, 0)`);
                ctx.strokeStyle = tg;
                ctx.lineWidth = Math.max(0.8, 1.8 * scale);
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(tx, ty);
                ctx.stroke();

                ctx.save();
                ctx.translate(x, y);
                ctx.scale(scale, scale);
                ctx.globalAlpha = Math.max(0, alpha * 0.92);

                if (f.kind === "photo" && f.img && f.img.complete && f.img.naturalWidth > 0) {
                    const pw = isNarrow ? 34 : 44;
                    const ph = isNarrow ? 42 : 54;
                    ctx.globalCompositeOperation = "source-over";
                    ctx.rotate(ang * 0.18);
                    drawRoundRectPath(ctx, -pw * 0.5, -ph * 0.5, pw, ph, 6);
                    ctx.save();
                    ctx.clip();
                    ctx.drawImage(f.img, -pw * 0.5, -ph * 0.5, pw, ph);
                    ctx.restore();
                    ctx.strokeStyle = `rgba(${rgb}, 0.72)`;
                    ctx.lineWidth = 1.2;
                    drawRoundRectPath(ctx, -pw * 0.5, -ph * 0.5, pw, ph, 6);
                    ctx.stroke();
                } else if (f.kind === "text") {
                    ctx.font = fragFont;
                    ctx.textAlign = "center";
                    ctx.textBaseline = "middle";
                    const tw = ctx.measureText(f.text).width;
                    const pw = tw + 18;
                    const ph = 24;
                    ctx.fillStyle = f.rose ? "rgba(68, 26, 48, 0.52)" : "rgba(56, 38, 18, 0.52)";
                    ctx.strokeStyle = `rgba(${rgb}, 0.58)`;
                    ctx.lineWidth = 1;
                    drawRoundRectPath(ctx, -pw * 0.5, -ph * 0.5, pw, ph, 12);
                    ctx.fill();
                    ctx.stroke();
                    ctx.fillStyle = f.rose ? "#ffe8f2" : "#fff1d2";
                    ctx.fillText(f.text, 0, 0.5);
                }
                ctx.restore();
            }

            // 4. 奇点星核汇聚与双环轻绽（1.35s ~ 2.65s）
            const coreIn = Math.max(0, Math.min(1, (vt - 0.5) / 1.15));
            const coreOut = vt > 1.78 ? Math.max(0, 1 - (vt - 1.78) / 1.1) : 1;
            const coreAmp = coreIn * coreOut;
            if (coreAmp > 0.01) {
                const rad = 22 + coreIn * (isNarrow ? 64 : 92);
                const cg = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
                cg.addColorStop(0, `rgba(255, 248, 236, ${(0.55 * coreAmp).toFixed(3)})`);
                cg.addColorStop(0.35, `rgba(252, 204, 186, ${(0.28 * coreAmp).toFixed(3)})`);
                cg.addColorStop(1, "rgba(252, 204, 186, 0)");
                ctx.fillStyle = cg;
                ctx.beginPath();
                ctx.arc(cx, cy, rad, 0, Math.PI * 2);
                ctx.fill();
            }

            if (vt > 1.62 && vt < 2.85) {
                for (let k = 0; k < 2; k++) {
                    const rp = (vt - 1.62 - k * 0.14) / 0.95;
                    if (rp <= 0 || rp >= 1) continue;
                    const rr = 14 + Math.pow(rp, 0.72) * Math.min(w * 0.42, 260);
                    const ra = (1 - rp) * 0.44;
                    ctx.strokeStyle = k === 0
                        ? `rgba(250, 188, 214, ${ra.toFixed(3)})`
                        : `rgba(250, 222, 152, ${ra.toFixed(3)})`;
                    ctx.lineWidth = 1.4 - rp * 0.6;
                    ctx.beginPath();
                    ctx.arc(cx, cy, rr, 0, Math.PI * 2);
                    ctx.stroke();
                }
            }

            // 5. 1.92s 触发诗句逐字缓浮
            if (vt >= 1.92 && !mergeState.revealed && mergeState.stage) {
                mergeState.revealed = true;
                mergeState.stage.classList.add("is-revealed");
            }

            // 6. 3.3s 后平滑过渡到静谧双星光轨态
            if (vt >= 3.3) {
                mergeState.phase = "settled";
            }
        }

        // ===== 静谧常态：玫瑰金 × 香槟金双星光轨温柔交汇（演完后渐入，低算力） =====
        const calmAlpha = mergeState.phase === "settled"
            ? 1
            : (mergeState.phase === "playing" ? Math.max(0, Math.min(1, (mergeState.vortexT - 2.15) / 1.15)) : 0.25);

        if (calmAlpha > 0.01) {
            ctx.globalAlpha = calmAlpha;

            const gL = ctx.createLinearGradient(0, cy, cx, cy);
            gL.addColorStop(0, "rgba(246, 164, 198, 0.02)");
            gL.addColorStop(0.68, "rgba(248, 174, 206, 0.28)");
            gL.addColorStop(1, "rgba(255, 232, 214, 0.50)");
            ctx.strokeStyle = gL;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(0, cy + Math.sin(t * 0.85) * 18);
            ctx.bezierCurveTo(w * 0.18, cy - 48, w * 0.34, cy + 38, cx, cy);
            ctx.stroke();

            const gR = ctx.createLinearGradient(w, cy, cx, cy);
            gR.addColorStop(0, "rgba(244, 204, 126, 0.02)");
            gR.addColorStop(0.68, "rgba(246, 208, 134, 0.28)");
            gR.addColorStop(1, "rgba(255, 236, 210, 0.50)");
            ctx.strokeStyle = gR;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(w, cy - Math.sin(t * 0.85) * 18);
            ctx.bezierCurveTo(w * 0.82, cy + 48, w * 0.66, cy - 38, cx, cy);
            ctx.stroke();

            const coreRad = (isNarrow ? 64 : 88) + Math.sin(t * 2.0) * 10;
            const core = ctx.createRadialGradient(cx, cy, 4, cx, cy, coreRad);
            core.addColorStop(0, "rgba(255, 240, 222, 0.18)");
            core.addColorStop(0.48, "rgba(248, 192, 186, 0.08)");
            core.addColorStop(1, "rgba(248, 192, 186, 0)");
            ctx.fillStyle = core;
            ctx.beginPath();
            ctx.arc(cx, cy, coreRad, 0, Math.PI * 2);
            ctx.fill();

            const cap = perfTier === "lite" ? 12 : (isNarrow ? 18 : mergeState.sparks.length);
            for (let i = 0; i < cap; i++) {
                const sp = mergeState.sparks[i];
                if (!REDUCED) {
                    sp.u += sp.speed * dt;
                    if (sp.u > 1) sp.u -= 1;
                }
                const u = sp.u;
                const x = sp.fromLeft ? (u * cx) : (w - u * cx);
                const curveY = Math.sin(u * Math.PI * 1.5 + (sp.fromLeft ? 0 : Math.PI)) * (1 - u) * 30;
                const y = cy + curveY + sp.spread * (1 - u * 0.75);
                const alpha = Math.sin(u * Math.PI) * 0.64;
                ctx.fillStyle = sp.fromLeft
                    ? `rgba(255, 188, 214, ${Math.max(0, alpha).toFixed(3)})`
                    : `rgba(255, 224, 154, ${Math.max(0, alpha).toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(x, y, sp.r, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();
    }

    // ==================== 模块级故障隔离启动 & 视口按需唤醒 + 实时掉帧自适应 ====================
    function safeRun(name, fn) {
        try { return fn(); } catch (err) {
            if (window.console && console.warn) console.warn("[Yearbook]", name, err);
            return null;
        }
    }

    // 1. 首屏热路径：仅同步初始化序幕、顶栏与滚动监听，让首屏 1 帧秒开零阻塞
    safeRun("prologue", setupPrologue);
    const chrome = safeRun("chrome", setupChromeControls);
    const scrollCtrl = safeRun("scroll", setupScrollChoreography);
    const stepCursor = safeRun("cursor", setupLuminousCursor);

    // 若通过 URL #special=birthday 直达专题页，优先同步挂载专题剧场
    const hasSpecialHash = /^#special=(qixi|birthday|blessing)$/.test(String(location.hash || ""));
    if (hasSpecialHash) safeRun("specialFeatures", setupSpecialFeatures);

    // 2. 非首屏分片渐进挂载：错开主线程长任务，彻底消除打开网页瞬间的掉帧与僵硬
    function scheduleIdle(fn, delayMs) {
        if (typeof window.requestIdleCallback === "function") {
            setTimeout(() => window.requestIdleCallback(fn, { timeout: 600 }), delayMs);
        } else {
            setTimeout(fn, delayMs);
        }
    }

    scheduleIdle(() => {
        safeRun("herYear", setupHerYear);
        safeRun("myYear", setupMyYear);
        safeRun("mergeBridge", setupMergeBridge);
        safeRun("act1", setupAct1);
        safeRun("act2", setupAct2);
        if (scrollCtrl && scrollCtrl.refresh) scrollCtrl.refresh();
    }, 35);

    scheduleIdle(() => {
        safeRun("triumph", setupTriumphTheater);
        if (!hasSpecialHash) safeRun("specialFeatures", setupSpecialFeatures);
        safeRun("act3Map", setupAct3Map);
        if (scrollCtrl && scrollCtrl.refresh) scrollCtrl.refresh();
    }, 115);

    scheduleIdle(() => {
        safeRun("act4", setupAct4);
        safeRun("act5Finale", setupAct5Finale);
        safeRun("christmas", setupChristmasShowcase);
        safeRun("cloverGift", setupCloverShowcase);
        if (scrollCtrl && scrollCtrl.refresh) scrollCtrl.refresh();
    }, 210);

    // 若侦测到车机软件 WebGL 渲染器，自动步入 lite 档位确保全页流畅不掉帧
    function applyPerfTier(nextTier) {
        if (nextTier === perfTier) return;
        perfTier = nextTier;
        document.documentElement.dataset.perf = perfTier;
        if (cosmosEngine && cosmosEngine.setQuality) cosmosEngine.setQuality(perfTier);
        if (atmoEngine && atmoEngine.setQuality) atmoEngine.setQuality(perfTier);
        if (fwEngine && fwEngine.setQuality) fwEngine.setQuality(perfTier);
        window.dispatchEvent(new Event("resize"));
    }

    if (cosmosEngine && cosmosEngine.softwareGPU && !PERF_OVERRIDE) {
        applyPerfTier("lite");
    }

    // 统一视口门控：默认全部休眠（含首屏下方的 3D 星环），仅当滚近视口 220px 内才唤醒，彻底消除首屏离屏计算
    const visFlags = { her: false, him: false, merge: false, orbit: false, triumph: false, map: false, sync: false, sky: false, christmas: false, clover: false };
    if ("IntersectionObserver" in window) {
        const stagePairs = [
            ["her", document.getElementById("ybHerArcWrap")],
            ["him", document.getElementById("ybHimStage")],
            ["merge", document.getElementById("ybMergeStage")],
            ["orbit", document.getElementById("ybOrbitStage")],
            ["triumph", document.getElementById("ybTriumphTheater")],
            ["map", document.getElementById("ybMapWrap")],
            ["sync", document.getElementById("ybSyncTheater")],
            ["sky", document.getElementById("ybSkyStage")],
            ["christmas", document.getElementById("ybXmasShowcase")],
            ["clover", document.getElementById("ybCloverShowcase")]
        ];
        const visIO = new IntersectionObserver((entries) => {
            entries.forEach((en) => {
                const key = en.target.dataset.visKey;
                if (key) {
                    visFlags[key] = en.isIntersecting;
                    if (en.isIntersecting) {
                        if (key === "her" && herState.resize) herState.resize();
                        if (key === "him" && himState.resize) himState.resize();
                        if (key === "merge" && mergeState.resize) mergeState.resize();
                        if (key === "sky" && fwEngine) fwEngine.resize();
                    }
                }
            });
        }, { rootMargin: "220px 0px", threshold: 0.01 });
        stagePairs.forEach(([key, el]) => {
            if (!el) return;
            el.dataset.visKey = key;
            visIO.observe(el);
        });
    } else {
        visFlags.her = visFlags.him = visFlags.merge = visFlags.orbit = visFlags.triumph = visFlags.map = visFlags.sync = visFlags.sky = visFlags.christmas = visFlags.clover = true;
    }

    let resizeTimer = null;
    window.addEventListener("resize", () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            if (cosmosEngine) cosmosEngine.resize();
            if (atmoEngine) atmoEngine.resize();
            if (fwEngine) fwEngine.resize();
        }, 80);
    });

    // 主渲染循环（标签页隐藏挂起 + 全屏专题打开休眠底层 + 快速掉帧自愈看门狗）
    let lastTs = performance.now();
    let hidden = false;
    let fpsAccum = 0;
    let fpsFrames = 0;
    let slowWindows = 0;

    document.addEventListener("visibilitychange", () => {
        hidden = document.hidden;
        fpsAccum = 0;
        fpsFrames = 0;
        lastTs = performance.now();
    });

    function frame(now) {
        requestAnimationFrame(frame);
        if (hidden) return;
        const rawDelta = Math.max(0.001, (now - lastTs) / 1000);
        const dt = Math.min(0.05, rawDelta);
        lastTs = now;

        // 快速帧率看门狗：若连续 1.5s 低于 ~29fps，立即平滑降一档保流畅
        if (!PERF_OVERRIDE && perfTier !== "lite" && rawDelta < 0.25) {
            fpsAccum += rawDelta;
            fpsFrames++;
            if (fpsAccum >= 1.5) {
                const avgMs = (fpsAccum / Math.max(1, fpsFrames)) * 1000;
                if (avgMs > 34) {
                    slowWindows++;
                    if (slowWindows >= 1) {
                        slowWindows = 0;
                        applyPerfTier(perfTier === "high" ? "balanced" : "lite");
                    }
                } else {
                    slowWindows = 0;
                }
                fpsAccum = 0;
                fpsFrames = 0;
            }
        }

        // 全屏专题剧场打开时，彻底休眠底层 7 个背景画布，将 100% 算力集中给当前专题页
        if (featureState.open) {
            renderFeatureCanvas(dt);
            if (stepCursor) stepCursor(dt);
            return;
        }

        const pulse = sampleAudioPulse(now * 0.001);
        if (cosmosEngine) {
            cosmosEngine.setAudioPulse(pulse);
            cosmosEngine.render(dt);
        }
        if (atmoEngine) atmoEngine.render(dt);
        if (visFlags.her) renderHerCanvas(dt);
        if (visFlags.him) renderHimCanvas(dt);
        if (visFlags.merge) renderMergeCanvas(dt);
        if (visFlags.orbit) updateOrbitGallery(dt);
        if (visFlags.triumph) renderTriumphCanvas(dt);
        if (visFlags.map) renderConstellationMap(dt);
        if (visFlags.sync) renderMindSyncCanvas(dt);
        if (visFlags.christmas) renderChristmasCanvas(dt);
        if (visFlags.clover) renderCloverCanvas(dt);
        if (visFlags.sky && fwEngine) fwEngine.render(dt);
        if (chrome) chrome.stepCruise(dt);
        if (stepCursor) stepCursor(dt);
    }
    requestAnimationFrame(frame);
})();
