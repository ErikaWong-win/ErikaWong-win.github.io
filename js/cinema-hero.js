/**
 * 周年版首屏 · 电影感 3D 回忆（cinema-hero.js）
 * ------------------------------------------------------------------
 * 只在 anniversary 主题下初始化；生日版完全不加载 three.js。
 * 照片与文案来自 CONFIG.anniversary.hero.cards / hero.h1 / hero.subtitle。
 * 想换照片：改 js/config.js 里 anniversary.hero.cards 的 src / caption / note。
 */
(function () {
    "use strict";

    var root = document.getElementById("cinemaHero");
    if (!root) return;
    if (document.documentElement.dataset.siteTheme !== "anniversary") return;

    var CFG = (typeof CONFIG !== "undefined" && CONFIG) ? CONFIG : {};
    var HERO = (CFG.anniversary && CFG.anniversary.hero) || {};

    // 默认两张（config 里没配时的兜底）
    var DEFAULT_CARDS = [
        { src: "images/thumbs/IMG_20260314_154756.jpg", caption: "2026.03.14", note: "风把你的头发吹起来" },
        { src: "images/thumbs/island2.jpg", caption: "2026.05.06", note: "花开的时候，你正好回头" }
    ];

    var CARDS = (Array.isArray(HERO.cards) && HERO.cards.length ? HERO.cards : DEFAULT_CARDS)
        .map(function (card) {
            if (typeof card === "string") return { src: card, caption: "", note: "" };
            return {
                src: card && card.src ? card.src : "",
                caption: (card && card.caption) || "",
                note: (card && card.note) || ""
            };
        })
        .filter(function (card) { return card.src; });

    var reduceMotion = window.matchMedia
        ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
        : false;
    // 截图/低性能环境用：?cinema=static / ?cinema=focus
    var cinemaDebug = new URLSearchParams(location.search).get("cinema") || "";
    var staticMode = cinemaDebug === "static" || cinemaDebug === "focus";
    var focusFirst = cinemaDebug === "focus";
    root.setAttribute("data-cinema", cinemaDebug || "auto");

    // ==================== 首屏里的小信息 ====================
    function parseDate(value) {
        var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
        if (!m) return null;
        return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    }

    function dayDiff(a, b) {
        if (!a || !b) return null;
        var ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
        var ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
        return Math.round((ub - ua) / 86400000);
    }

    (function fillDays() {
        var now = new Date();
        var start = parseDate(CFG.startDate);
        var daysEl = document.getElementById("cinemaDays");
        var leftEl = document.getElementById("cinemaLeft");
        var days = dayDiff(start, now);
        if (daysEl && days !== null) daysEl.textContent = Math.max(0, days);

        var anniv = parseDate(CFG.anniversary && CFG.anniversary.date);
        var left = dayDiff(now, anniv);
        if (leftEl) {
            if (left === null) {
                leftEl.parentNode && (leftEl.parentNode.style.display = "none");
            } else if (left >= 0) {
                leftEl.textContent = left;
            } else {
                var daysLine = leftEl.closest ? leftEl.closest(".cinema-days") : null;
                if (daysLine) daysLine.innerHTML = "<span>" + Math.max(0, days) + "</span> 天在一起<span class=\"cinema-dot\">·</span>一周年快乐";
            }
        }
    })();

    // ==================== 按钮：滚动到时间轴 ====================
    function goTimeline() {
        var target = document.querySelector(".timeline-section");
        if (target) target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }

    var cta = document.getElementById("cinemaEnter");
    if (cta) cta.addEventListener("click", goTimeline);
    var hint = root.querySelector(".cinema-hint");
    if (hint) {
        hint.style.pointerEvents = "auto";
        hint.addEventListener("click", goTimeline);
    }

    // ==================== 聚焦注记（3D / 海报模式共用） ====================
    var noteEl = document.getElementById("cinemaNote");
    var noteDate = noteEl ? noteEl.querySelector(".cinema-note-date") : null;
    var noteText = noteEl ? noteEl.querySelector(".cinema-note-text") : null;

    function showNote(data) {
        if (!noteEl || !data) return;
        if (noteDate) noteDate.textContent = data.caption || "";
        if (noteText) noteText.textContent = data.note || "";
        root.classList.add("has-focus");
    }

    function hideNote() {
        root.classList.remove("has-focus");
    }

    // ==================== 是否支持 WebGL ====================
    function hasWebGL() {
        try {
            var canvas = document.createElement("canvas");
            return !!(window.WebGLRenderingContext &&
                (canvas.getContext("webgl") || canvas.getContext("experimental-webgl")));
        } catch (err) {
            return false;
        }
    }

    function fallback() {
        if (CARDS.length) {
            posterMode();
            return;
        }
        root.classList.add("is-fallback");
        root.classList.add("is-ready");
    }

    // ==================== 海报模式（file:// / 无 WebGL / 减少动态时使用） ====================
    // 本地双击打开时，file:// 的图片会污染 canvas，3D 贴图会变黑；
    // 这里直接用真实 <img> 拼一面拍立得墙，保证照片一定能看见。
    var POSTER_SPOTS = [
        { x: 24, y: 21, r: -4.5, s: 1.00 },
        { x: 45, y: 16, r: 2.5, s: 1.06 },
        { x: 67, y: 21, r: 4.5, s: 0.98 },
        { x: 31, y: 45, r: 3.0, s: 0.96 },
        { x: 54, y: 39, r: -3.2, s: 1.02 },
        { x: 74, y: 46, r: 5.0, s: 0.92 }
    ];

    function posterMode() {
        if (!root.classList.contains("is-poster")) {
            var wrap = document.createElement("div");
            wrap.className = "cinema-posters";
            wrap.setAttribute("aria-hidden", "true");

            CARDS.forEach(function (card, i) {
                var spot = POSTER_SPOTS[i % POSTER_SPOTS.length];
                var figure = document.createElement("figure");
                figure.className = "cinema-poster";
                figure.style.setProperty("--x", spot.x);
                figure.style.setProperty("--y", spot.y);
                figure.style.setProperty("--r", spot.r);
                figure.style.setProperty("--s", spot.s);
                figure.style.setProperty("--d", (i * 0.09).toFixed(2) + "s");

                var img = document.createElement("img");
                img.src = card.src;
                img.alt = card.note || "回忆";
                img.loading = i < 3 ? "eager" : "lazy";
                img.decoding = "async";

                var cap = document.createElement("figcaption");
                cap.textContent = card.caption || "";

                figure.appendChild(img);
                figure.appendChild(cap);
                figure.addEventListener("click", function (event) {
                    event.stopPropagation();
                    var isActive = figure.classList.contains("is-active");
                    clearPosterFocus();
                    if (!isActive) {
                        figure.classList.add("is-active");
                        showNote(card);
                    }
                });

                wrap.appendChild(figure);
            });

            root.insertBefore(wrap, root.querySelector(".cinema-scrim") || null);
            root.addEventListener("click", function (event) {
                if (!event.target.closest(".cinema-poster")) clearPosterFocus();
            });
            document.addEventListener("keydown", function (event) {
                if (event.key === "Escape") clearPosterFocus();
            });
        }

        root.classList.add("is-poster");
        root.classList.add("is-ready");
    }

    function clearPosterFocus() {
        var active = root.querySelector(".cinema-poster.is-active");
        if (active) active.classList.remove("is-active");
        hideNote();
    }

    // file:// 下 canvas 会被判定为跨域污染，纹理上传后是黑的，直接走海报模式
    if (location.protocol === "file:" || !hasWebGL()) {
        fallback();
        return;
    }

    // ==================== 加载 three.js（只在周年版） ====================
    var THREE_URL = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";

    if (typeof THREE !== "undefined") {
        start();
    } else {
        var script = document.createElement("script");
        script.src = THREE_URL;
        script.async = true;
        script.onload = function () { start(); };
        script.onerror = function () { fallback(); };
        document.head.appendChild(script);
    }

    // ==================== 主场景 ====================
    function start() {
        if (typeof THREE === "undefined") return fallback();

        var stage = document.getElementById("cinemaStage");
        if (!stage) return fallback();

        var scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(0x140d08, 0.02);

        var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
        camera.position.set(0, 0.65, 17);

        var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
        renderer.outputEncoding = THREE.sRGBEncoding;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.12;
        stage.appendChild(renderer.domElement);

        var clockOffset = 0;

        function sizeOf() {
            return {
                w: stage.clientWidth || window.innerWidth,
                h: stage.clientHeight || window.innerHeight
            };
        }

        var RENDER_N = 0;

        function cameraBaseZ() {
            var aspect = window.innerWidth / window.innerHeight;
            var many = (RENDER_N || CARDS.length) > 3;
            if (aspect < 0.85) return many ? 13.6 : 12.6;
            return many ? 14.6 : 12.2;
        }

        function resize() {
            var s = sizeOf();
            camera.aspect = s.w / s.h;
            camera.fov = s.w / s.h < 0.85 ? 50 : 42;
            camera.updateProjectionMatrix();
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
            renderer.setSize(s.w, s.h, false);
        }

        resize();
        window.addEventListener("resize", resize);

        // ---------- 纹理工具 ----------
        function radialTexture(center, mid, edge) {
            var c = document.createElement("canvas");
            c.width = c.height = 256;
            var g = c.getContext("2d");
            var grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
            grad.addColorStop(0, center);
            grad.addColorStop(0.28, mid);
            grad.addColorStop(0.62, edge);
            grad.addColorStop(1, "rgba(255,150,100,0)");
            g.fillStyle = grad;
            g.fillRect(0, 0, 256, 256);
            var tex = new THREE.CanvasTexture(c);
            tex.needsUpdate = true;
            return tex;
        }

        var glowTexture = radialTexture("rgba(255,236,204,1)", "rgba(255,198,146,0.5)", "rgba(255,162,108,0.12)");
        var dotTexture = (function () {
            var c = document.createElement("canvas");
            c.width = c.height = 64;
            var g = c.getContext("2d");
            var grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
            grad.addColorStop(0, "rgba(255,245,225,1)");
            grad.addColorStop(0.35, "rgba(255,220,170,.7)");
            grad.addColorStop(1, "rgba(255,200,140,0)");
            g.fillStyle = grad;
            g.fillRect(0, 0, 64, 64);
            return new THREE.CanvasTexture(c);
        })();
        var shadowTexture = (function () {
            var c = document.createElement("canvas");
            c.width = 256;
            c.height = 128;
            var g = c.getContext("2d");
            var grad = g.createRadialGradient(128, 64, 0, 128, 64, 120);
            grad.addColorStop(0, "rgba(0,0,0,.55)");
            grad.addColorStop(0.55, "rgba(0,0,0,.22)");
            grad.addColorStop(1, "rgba(0,0,0,0)");
            g.fillStyle = grad;
            g.fillRect(0, 0, 256, 128);
            return new THREE.CanvasTexture(c);
        })();

        // ---------- 光核 ----------
        var glowLayers = [];
        [[5.2, 0.42, 0.0], [8.6, 0.17, 1.7], [14, 0.08, 3.1]].forEach(function (cfg) {
            var sprite = new THREE.Sprite(new THREE.SpriteMaterial({
                map: glowTexture,
                blending: THREE.AdditiveBlending,
                transparent: true,
                depthWrite: false,
                opacity: 0,
                toneMapped: false
            }));
            sprite.scale.set(cfg[0], cfg[0], 1);
            sprite.position.set(0, 0.25, -2.5);
            sprite.userData = { baseOpacity: cfg[1], phase: cfg[2] };
            scene.add(sprite);
            glowLayers.push(sprite);
        });

        // ---------- 光尘 ----------
        function makeDust(count, size, opacity, spread) {
            var geo = new THREE.BufferGeometry();
            var pos = new Float32Array(count * 3);
            for (var i = 0; i < count; i++) {
                pos[i * 3] = (Math.random() - 0.5) * spread;
                pos[i * 3 + 1] = (Math.random() - 0.5) * spread * 0.62;
                pos[i * 3 + 2] = (Math.random() - 0.5) * spread * 0.5 - 2;
            }
            geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
            var mat = new THREE.PointsMaterial({
                size: size,
                map: dotTexture,
                transparent: true,
                opacity: 0,
                depthWrite: false,
                blending: THREE.AdditiveBlending,
                sizeAttenuation: true,
                color: 0xffe4bc,
                toneMapped: false
            });
            var points = new THREE.Points(geo, mat);
            points.userData = { baseOpacity: opacity, speed: 0.4 + Math.random() * 0.4 };
            scene.add(points);
            return points;
        }

        var dustNear = makeDust(420, 0.075, 0.55, 26);
        var dustFar = makeDust(260, 0.16, 0.22, 36);

        // ---------- 卡片纹理 ----------
        function roundRect(ctx, x, y, w, h, r) {
            ctx.beginPath();
            ctx.moveTo(x + r, y);
            ctx.arcTo(x + w, y, x + w, y + h, r);
            ctx.arcTo(x + w, y + h, x, y + h, r);
            ctx.arcTo(x, y + h, x, y, r);
            ctx.arcTo(x, y, x + w, y, r);
            ctx.closePath();
        }

        function drawSpaced(ctx, text, x, y, spacing) {
            var total = 0;
            var i;
            for (i = 0; i < text.length; i++) total += ctx.measureText(text[i]).width + spacing;
            total -= spacing;
            var cursor = x - total / 2;
            for (i = 0; i < text.length; i++) {
                ctx.fillText(text[i], cursor + ctx.measureText(text[i]).width / 2, y);
                cursor += ctx.measureText(text[i]).width + spacing;
            }
        }

        function grain(ctx, w, h, alpha) {
            for (var i = 0; i < 900; i++) {
                ctx.fillStyle = "rgba(0,0,0," + (Math.random() * alpha) + ")";
                ctx.fillRect(Math.random() * w, Math.random() * h, 1, 1);
            }
        }

        function buildFrontTexture(img, card, zoom, focusX, focusY) {
            var W = 640, H = 800;
            var c = document.createElement("canvas");
            c.width = W;
            c.height = H;
            var g = c.getContext("2d");

            // 相纸
            var paper = g.createLinearGradient(0, 0, 0, H);
            paper.addColorStop(0, "#FBF7EE");
            paper.addColorStop(1, "#F1E9DA");
            g.fillStyle = paper;
            roundRect(g, 0, 0, W, H, 18);
            g.fill();

            // 照片
            var PX = 40, PY = 38, PS = 560;
            var scale = Math.max(PS / img.width, PS / img.height) * zoom;
            var dw = img.width * scale;
            var dh = img.height * scale;
            var dx = PX - (dw - PS) * focusX;
            var dy = PY - (dh - PS) * focusY;
            g.save();
            roundRect(g, PX, PY, PS, PS, 8);
            g.clip();
            g.drawImage(img, dx, dy, dw, dh);

            // 暖色 + 暗角
            g.fillStyle = "rgba(255,186,128,0.06)";
            g.fillRect(PX, PY, PS, PS);
            var vig = g.createRadialGradient(PX + PS / 2, PY + PS / 2, PS * 0.28, PX + PS / 2, PY + PS / 2, PS * 0.78);
            vig.addColorStop(0, "rgba(0,0,0,0)");
            vig.addColorStop(1, "rgba(0,0,0,0.20)");
            g.fillStyle = vig;
            g.fillRect(PX, PY, PS, PS);
            g.restore();

            // 手写日期
            g.fillStyle = "#4A3B2A";
            g.textAlign = "center";
            g.textBaseline = "middle";
            g.font = '40px "Cormorant Garamond", Georgia, serif';
            if (card.caption) drawSpaced(g, card.caption, W / 2, 692, 5);

            // 朱印
            g.save();
            g.translate(560, 700);
            g.strokeStyle = "rgba(180,70,47,0.75)";
            g.lineWidth = 2;
            g.beginPath();
            g.arc(0, 0, 20, 0, Math.PI * 2);
            g.stroke();
            g.fillStyle = "rgba(180,70,47,0.85)";
            g.font = '20px "Noto Serif SC", serif';
            g.fillText("记", 0, 1);
            g.restore();

            grain(g, W, H, 0.05);

            // 纸边
            g.strokeStyle = "rgba(0,0,0,0.08)";
            g.lineWidth = 2;
            roundRect(g, 1, 1, W - 2, H - 2, 18);
            g.stroke();

            var tex = new THREE.CanvasTexture(c);
            tex.encoding = THREE.sRGBEncoding;
            tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
            return tex;
        }

        // ---------- 排版与卡片 ----------
        var cards = [];
        var cardMeshes = [];
        var raycaster = new THREE.Raycaster();
        var pointer = new THREE.Vector2(0, 0);
        var hovered = null;
        var focused = null;
        var dragging = false;
        var pointerDownAt = null;

        function layoutFor(i, n) {
            var narrow = window.innerWidth / window.innerHeight < 0.85;
            var many = n > 3;
            var t = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;

            // 竖屏 + 多张：2×2 照片墙，带一点前后景深
            if (many && narrow) {
                var col = i % 2;
                var row = Math.floor(i / 2);
                return {
                    x: (col ? 1 : -1) * 1.12,
                    y: row ? -1.05 : 1.5,
                    z: row ? 1.6 : 2.2,
                    rotZ: (col ? 2.2 : -2.2) / 57.3,
                    scale: 0.58,
                    zoom: 1 + (i % 3) * 0.05,
                    focusX: 0.5 + (i % 2 ? 0.04 : -0.04),
                    focusY: 0.44
                };
            }

            // 桌面 + 多张：等距铺开的长卷
            if (many) {
                return {
                    x: t * 5.7,
                    y: 1.2 + Math.sin(i * 1.9) * 0.22 - Math.abs(t) * 0.05,
                    z: 2.6 - Math.abs(t) * 1.5,
                    rotZ: -t * 0.07,
                    scale: 0.7 * (1 - Math.abs(t) * 0.04),
                    zoom: 1 + (i % 3) * 0.05,
                    focusX: 0.5 + (i % 2 ? 0.04 : -0.04),
                    focusY: 0.44
                };
            }

            // 两张：并排
            var spread = narrow ? 0.34 : 0.6;
            var radius = narrow ? 3.5 : 4.6;
            var angle = t * spread;
            return {
                x: Math.sin(angle) * radius,
                y: (narrow ? 1.06 : 1.28) + (i % 2 ? (narrow ? 0.32 : 0.18) : (narrow ? -0.2 : -0.1)),
                z: Math.cos(angle) * radius - 1.9,
                rotZ: -angle * (narrow ? 0.3 : 0.13),
                scale: (narrow ? 0.92 : 1) * (1 - Math.abs(t) * 0.1),
                zoom: 1 + (i % 3) * 0.05,
                focusX: 0.5 + (i % 2 ? 0.04 : -0.04),
                focusY: 0.44
            };
        }

        function loadImage(src) {
            return new Promise(function (resolve, reject) {
                var img = new Image();
                img.onload = function () { resolve(img); };
                img.onerror = reject;
                img.src = src;
            });
        }

        Promise.all(CARDS.map(function (card) {
            return loadImage(card.src).catch(function () { return null; });
        })).then(function (images) {
            var valid = [];
            CARDS.forEach(function (card, i) {
                if (images[i]) valid.push({ card: card, img: images[i] });
            });
            if (!valid.length) return fallback();

            // 竖屏放不下 6 张，只取前 4 张；桌面 6 张全上
            var narrowScreen = window.innerWidth / window.innerHeight < 0.85;
            if (narrowScreen && valid.length > 4) valid = valid.slice(0, 4);
            RENDER_N = valid.length;

            var n = valid.length;
            valid.forEach(function (item, i) {
                var layout = layoutFor(i, n);
                var frontTex = buildFrontTexture(item.img, item.card, layout.zoom, layout.focusX, layout.focusY);

                var front = new THREE.MeshBasicMaterial({ map: frontTex, transparent: true, opacity: 0, toneMapped: false, fog: false });
                var side = new THREE.MeshBasicMaterial({ color: 0xF5EEDF, transparent: true, opacity: 0, toneMapped: false, fog: false });
                var mesh = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.0, 0.05), [side, side, side, side, front, side]);

                mesh.position.set(0, 0, 0);
                mesh.scale.setScalar(0.18);
                scene.add(mesh);
                cardMeshes.push(mesh);

                var shadow = new THREE.Sprite(new THREE.SpriteMaterial({
                    map: shadowTexture,
                    transparent: true,
                    opacity: 0,
                    depthWrite: false
                }));
                shadow.scale.set(3.8, 1.45, 1);
                scene.add(shadow);

                cards.push({
                    mesh: mesh,
                    front: front,
                    side: side,
                    shadow: shadow,
                    layout: layout,
                    data: item.card,
                    phase: i * 1.7 + Math.random() * 0.8,
                    delay: 0.38 + i * 0.1,
                    intro: 0,
                    focus: 0,
                    targetFocus: 0,
                    shadowOpacity: 0
                });
            });

            // 初始明暗
            glowLayers.forEach(function (sprite) { sprite.material.opacity = 0; });
            dustNear.material.opacity = 0;
            dustFar.material.opacity = 0;

            if (staticMode) {
                // 调试/截图：跳过入场，等一帧后走正常渲染循环
                root.classList.add("is-static");
                requestAnimationFrame(function () {
                    cards.forEach(function (card, i) {
                        card.intro = 1;
                        if (focusFirst && i === 0) {
                            focused = card;
                            card.focus = 1;
                            card.targetFocus = 1;
                            showNote(card.data);
                        }
                    });
                    clockOffset = 8;
                    root.classList.add("is-ready");
                    animate();
                });
                return;
            }

            if (reduceMotion) {
                // 减少动态：不跑 3D，直接用静态封面
                fallback();
                return;
            }

            // 等卡片基本落定再让文字入场
            setTimeout(function () {
                root.classList.add("is-ready");
            }, 2400);

            animate();
        }).catch(function () {
            fallback();
        });

        // ---------- 单卡摆放 ----------
        var tmpPos = new THREE.Vector3();
        var tmpFocus = new THREE.Vector3();

        function placeCard(card, time, dt, isFocused) {
            var layout = card.layout;
            var float = time * 0.55;

            var idleX = layout.x + Math.sin(float + card.phase) * 0.07;
            var idleY = layout.y + Math.sin(float * 1.35 + card.phase) * 0.1;
            var idleZ = layout.z + Math.cos(float * 0.8 + card.phase) * 0.06;

            if (hovered === card && !focused) {
                idleY += 0.22;
                idleZ += 0.18;
            }

            var f = card.focus;
            var focusDist = window.innerWidth / window.innerHeight < 0.85 ? 9.8 : 7.8;
            camera.getWorldDirection(tmpFocus);
            var focusX = camera.position.x + tmpFocus.x * focusDist;
            var focusY = camera.position.y + tmpFocus.y * focusDist + 0.05;
            var focusZ = camera.position.z + tmpFocus.z * focusDist;

            var x = idleX + (focusX - idleX) * f;
            var y = idleY + (focusY - idleY) * f;
            var z = idleZ + (focusZ - idleZ) * f;

            // 入场
            var intro = card.intro;
            var startX = 0, startY = 0, startZ = 0;
            tmpPos.set(
                startX + (x - startX) * intro,
                startY + (y - startY) * intro,
                startZ + (z - startZ) * intro
            );
            card.mesh.position.copy(tmpPos);

            var scale = (0.18 + 0.82 * intro) * layout.scale * (hovered === card && !focused ? 1.04 : 1);
            card.mesh.scale.setScalar(scale);

            card.mesh.lookAt(camera.position);
            card.mesh.rotateZ(layout.rotZ * (1 - f) + Math.sin(float * 0.9 + card.phase) * 0.02 * (1 - f));

            // 阴影
            card.shadow.position.set(tmpPos.x, tmpPos.y - 1.95 * scale, tmpPos.z);
            card.shadow.material.opacity = card.intro * (0.34 - 0.1 * f) * (1 - f * 0.5);
        }

        function setCardOpacity(card, value) {
            card.front.opacity = value;
            card.side.opacity = value;
        }

        // ---------- 交互 ----------
        function updatePointer(event) {
            var rect = renderer.domElement.getBoundingClientRect();
            pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        }

        function pick() {
            if (!cardMeshes.length) return null;
            raycaster.setFromCamera(pointer, camera);
            var hits = raycaster.intersectObjects(cardMeshes, false);
            if (!hits.length) return null;
            for (var i = 0; i < cards.length; i++) {
                if (cards[i].mesh === hits[0].object) return cards[i];
            }
            return null;
        }

        function focusCard(card) {
            if (focused === card) {
                unfocus();
                return;
            }
            if (focused) focused.targetFocus = 0;
            focused = card;
            card.targetFocus = 1;
            showNote(card.data);
        }

        function unfocus() {
            if (focused) focused.targetFocus = 0;
            focused = null;
            hideNote();
        }

        renderer.domElement.addEventListener("pointermove", function (event) {
            updatePointer(event);
            if (reduceMotion) return;
            if (!focused) {
                var hit = pick();
                hovered = hit || null;
                renderer.domElement.style.cursor = hit ? "pointer" : "default";
            }
        }, { passive: true });

        renderer.domElement.addEventListener("pointerleave", function () {
            hovered = null;
            pointer.set(0, 0);
        });

        renderer.domElement.addEventListener("pointerdown", function (event) {
            dragging = false;
            pointerDownAt = { x: event.clientX, y: event.clientY, t: Date.now() };
            updatePointer(event);
        }, { passive: true });

        renderer.domElement.addEventListener("pointerup", function (event) {
            if (!pointerDownAt) return;
            var dx = event.clientX - pointerDownAt.x;
            var dy = event.clientY - pointerDownAt.y;
            var moved = Math.sqrt(dx * dx + dy * dy);
            var quick = Date.now() - pointerDownAt.t < 600;
            pointerDownAt = null;
            if (moved > 10 || !quick) return;

            updatePointer(event);
            var hit = pick();
            if (hit) {
                focusCard(hit);
            } else {
                unfocus();
            }
        }, { passive: true });

        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") unfocus();
        });

        // ---------- 渲染循环 ----------
        var raf = null;
        var running = true;
        var visible = true;
        var startTime = 0;
        var lastTime = 0;

        function animate() {
            if (!running || !visible) {
                raf = null;
                return;
            }
            raf = requestAnimationFrame(animate);
            var now = performance.now();
            if (!startTime) startTime = now;
            var time = (now - startTime) / 1000 + clockOffset;
            var dt = Math.min((now - (lastTime || now)) / 1000, 0.05);
            lastTime = now;

            // 相机
            var aspect = window.innerWidth / window.innerHeight;
            var baseZ = cameraBaseZ();
            var introT = Math.min(1, time / 3.2);
            var ease = introT < 0.5 ? 2 * introT * introT : 1 - Math.pow(-2 * introT + 2, 2) / 2;
            var z = 17 - (17 - baseZ) * ease;
            var targetX = focused ? 0 : pointer.x * 0.5;
            var targetY = focused ? 0.55 : 0.65 - pointer.y * 0.25;
            camera.position.x += (targetX - camera.position.x) * Math.min(1, dt * 3);
            camera.position.y += (targetY - camera.position.y) * Math.min(1, dt * 3);
            camera.position.z += (z - camera.position.z) * Math.min(1, dt * 4);
            camera.lookAt(0, 0.12, 0);

            // 光核
            glowLayers.forEach(function (sprite) {
                var base = sprite.userData.baseOpacity;
                var pulse = 0.82 + Math.sin(time * 0.9 + sprite.userData.phase) * 0.18;
                sprite.material.opacity = base * Math.min(1, time / 1.4) * pulse;
            });

            // 光尘
            dustNear.material.opacity = 0.5 * Math.min(1, time / 2.2);
            dustFar.material.opacity = 0.2 * Math.min(1, time / 2.6);
            dustNear.position.y = Math.sin(time * 0.16) * 0.4;
            dustNear.rotation.y = time * 0.02;
            dustFar.rotation.y = -time * 0.012;

            // 卡片
            var anyFocused = !!focused;
            cards.forEach(function (card) {
                var introTarget = Math.min(1, Math.max(0, (time - card.delay) / 1.8));
                var e = 1 - Math.pow(1 - introTarget, 5);
                card.intro += (e - card.intro) * Math.min(1, dt * 6);
                card.focus += (card.targetFocus - card.focus) * Math.min(1, dt * 7);

                placeCard(card, time, dt, card.focus > 0.01);

                var dim = anyFocused ? (focused === card ? 1 : 0.14) : 1;
                setCardOpacity(card, card.intro * dim);
                card.shadow.material.opacity *= dim;
            });

            renderer.render(scene, camera);
        }

        function startLoop() {
            if (!raf && running && visible) {
                lastTime = 0;
                raf = requestAnimationFrame(animate);
            }
        }

        // 进入视口才渲染（静态/降级模式不启动循环）
        if (!reduceMotion && !staticMode && "IntersectionObserver" in window) {
            var io = new IntersectionObserver(function (entries) {
                visible = entries[0].isIntersecting;
                if (visible) startLoop();
            }, { threshold: 0.05 });
            io.observe(root);
        }

        document.addEventListener("visibilitychange", function () {
            if (staticMode || reduceMotion) return;
            if (document.hidden) {
                running = false;
                if (raf) cancelAnimationFrame(raf);
                raf = null;
            } else {
                running = true;
                startLoop();
            }
        });

        // 首帧
        renderer.render(scene, camera);
    }
})();
