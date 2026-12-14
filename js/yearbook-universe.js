/**
 * 2026 年度放映 · 视觉特效引擎 (yearbook-universe.js)
 * ----------------------------------------------------------------------
 * 零外部依赖，兼容 HTTPS / 本地服务 / file://：
 *   1. CosmosShaderEngine: WebGL GLSL 流动星云 + 水下焦散光 + 3D 星河景深粒子 + 超空间穿越
 *   2. MoodAtmosphereEngine: 樱花花瓣 / 发光水母 / 暖金散景 / 童话星屑 / 海风流光 / 夏萤秋叶冬雪 / 交互粒子爆发
 *   3. FireworksLanternEngine: 物理拖尾光学辉光烟花（含爱心烟花、垂柳金丝、二次闪烁）+ 2027 放飞孔明灯
 */
(function (global) {
    "use strict";

    const REDUCED = !!(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);

    // 自动侦测设备性能档位（兼容车机浏览器 / 低配安卓 / iOS 手机 / 桌面端）
    function detectInitialQuality() {
        if (REDUCED) return "lite";
        const nav = global.navigator || {};
        const ua = String(nav.userAgent || "");
        const conn = nav.connection || nav.mozConnection || nav.webkitConnection;
        const saveData = !!(conn && (conn.saveData || /(^|-)2g$/i.test(String(conn.effectiveType || ""))));
        if (saveData) return "lite";

        const cores = Number(nav.hardwareConcurrency || 6);
        const mem = Number(nav.deviceMemory || 6);
        const isCar = /Tesla|NIO|LiAuto|BYD|CarPlay|Automotive|QNX|WebOS|Zeekr|XPeng|AITO|InCar|Android.*wv\b/i.test(ua);
        const isCoarse = !!(global.matchMedia && global.matchMedia("(pointer: coarse)").matches);
        const isSmall = Math.min(global.innerWidth || 1200, global.innerHeight || 800) < 768;

        if (cores <= 2 || mem <= 2) return "lite";
        if (isCar) return (cores <= 4 || mem <= 4) ? "lite" : "balanced";
        if (isSmall || isCoarse || cores <= 4 || mem <= 4) return "balanced";
        return "high";
    }

    const INITIAL_QUALITY = detectInitialQuality();

    // 10 种情绪光影色谱（RGB 0..1）
    const MOOD_PALETTES = {
        cosmos:     { c1: [0.035, 0.030, 0.068], c2: [0.15, 0.11, 0.22], c3: [0.90, 0.77, 0.51], accent: [0.94, 0.66, 0.73], caustics: 0.0 },
        sakura:     { c1: [0.065, 0.032, 0.065], c2: [0.24, 0.11, 0.19], c3: [0.96, 0.67, 0.78], accent: [0.99, 0.87, 0.89], caustics: 0.0 },
        confession: { c1: [0.075, 0.026, 0.045], c2: [0.28, 0.09, 0.14], c3: [0.96, 0.48, 0.54], accent: [0.95, 0.78, 0.56], caustics: 0.0 },
        aquarium:   { c1: [0.018, 0.055, 0.115], c2: [0.04, 0.18, 0.34], c3: [0.24, 0.84, 0.96], accent: [0.72, 0.44, 0.98], caustics: 1.0 },
        amber:      { c1: [0.065, 0.042, 0.025], c2: [0.22, 0.13, 0.07], c3: [0.95, 0.66, 0.34], accent: [0.87, 0.42, 0.32], caustics: 0.0 },
        disney:     { c1: [0.052, 0.030, 0.105], c2: [0.20, 0.10, 0.32], c3: [0.98, 0.46, 0.68], accent: [1.00, 0.84, 0.48], caustics: 0.0 },
        island:     { c1: [0.028, 0.068, 0.105], c2: [0.11, 0.22, 0.30], c3: [0.96, 0.60, 0.46], accent: [0.40, 0.78, 0.86], caustics: 0.35 },
        summer:     { c1: [0.028, 0.072, 0.060], c2: [0.09, 0.21, 0.17], c3: [0.84, 0.94, 0.48], accent: [0.48, 0.84, 0.72], caustics: 0.0 },
        autumn:     { c1: [0.072, 0.038, 0.022], c2: [0.24, 0.12, 0.06], c3: [0.90, 0.52, 0.28], accent: [0.94, 0.76, 0.44], caustics: 0.0 },
        winter:     { c1: [0.035, 0.052, 0.082], c2: [0.12, 0.17, 0.25], c3: [0.76, 0.86, 0.96], accent: [0.92, 0.84, 0.70], caustics: 0.0 },
        finale:     { c1: [0.028, 0.025, 0.058], c2: [0.14, 0.09, 0.20], c3: [0.96, 0.81, 0.49], accent: [0.92, 0.48, 0.58], caustics: 0.0 },
        christmas:  { c1: [0.022, 0.056, 0.044], c2: [0.08, 0.19, 0.14], c3: [0.95, 0.78, 0.44], accent: [0.78, 0.24, 0.30], caustics: 0.0 }
    };

    function lerp(a, b, t) { return a + (b - a) * t; }
    function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
    function lerpVec3(out, target, t) {
        out[0] += (target[0] - out[0]) * t;
        out[1] += (target[1] - out[1]) * t;
        out[2] += (target[2] - out[2]) * t;
    }

    // ==================== 1. WebGL 星云 + 水波焦散 + 3D 星河 ====================
    class CosmosShaderEngine {
        constructor(canvas) {
            this.canvas = canvas;
            this.gl = null;
            this.fallbackCtx = null;
            this.width = 1;
            this.height = 1;
            this.quality = INITIAL_QUALITY;
            this.dpr = 1;
            this.softwareGPU = false;
            this.activeStarCount = 1200;

            this.mood = "cosmos";
            this.cur = {
                c1: MOOD_PALETTES.cosmos.c1.slice(),
                c2: MOOD_PALETTES.cosmos.c2.slice(),
                c3: MOOD_PALETTES.cosmos.c3.slice(),
                accent: MOOD_PALETTES.cosmos.accent.slice(),
                caustics: 0
            };
            this.mouse = { x: 0, y: 0, tx: 0, ty: 0 };
            this.scrollProgress = 0;
            this.audioPulse = 0;
            this.warp = 0;
            this.warpTarget = 0;
            this.time = 0;

            this._initWebGL();
            if (!this.gl) {
                this._initFallback2D();
            }
            if (this.canvas) {
                // 车机/移动端系统收回显存时零黑屏无缝切至轻量 2D 星河
                this.canvas.addEventListener("webglcontextlost", (e) => {
                    e.preventDefault();
                    this.gl = null;
                    if (!this.fallbackCtx) this._initFallback2D();
                    this.resize();
                }, false);
            }
            this.setQuality(this.quality);
        }

        setQuality(tier) {
            if (tier !== "high" && tier !== "balanced" && tier !== "lite") return;
            this.quality = tier;
            if (this.starCount) {
                const limit = tier === "lite" ? 520 : (tier === "balanced" ? 960 : this.starCount);
                this.activeStarCount = Math.min(this.starCount, limit);
            }
            this.resize();
        }

        setMood(name) {
            if (MOOD_PALETTES[name]) this.mood = name;
        }

        setPointer(nx, ny) {
            this.mouse.tx = clamp(nx, -1, 1);
            this.mouse.ty = clamp(ny, -1, 1);
        }

        setScroll(p) {
            this.scrollProgress = clamp(p, 0, 1);
        }

        setAudioPulse(v) {
            this.audioPulse = clamp(v, 0, 1);
        }

        triggerWarp(intensity = 1.0) {
            if (REDUCED) return;
            this.warpTarget = Math.max(this.warpTarget, intensity);
            setTimeout(() => { this.warpTarget = 0; }, 950);
        }

        _compile(gl, type, src) {
            const sh = gl.createShader(type);
            gl.shaderSource(sh, src);
            gl.compileShader(sh);
            if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
                gl.deleteShader(sh);
                return null;
            }
            return sh;
        }

        _link(gl, vsSrc, fsSrc) {
            const vs = this._compile(gl, gl.VERTEX_SHADER, vsSrc);
            const fs = this._compile(gl, gl.FRAGMENT_SHADER, fsSrc);
            if (!vs || !fs) return null;
            const prog = gl.createProgram();
            gl.attachShader(prog, vs);
            gl.attachShader(prog, fs);
            gl.linkProgram(prog);
            if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
                gl.deleteProgram(prog);
                return null;
            }
            return prog;
        }

        _initWebGL() {
            if (!this.canvas) return;
            try {
                const gl = this.canvas.getContext("webgl", {
                    alpha: false,
                    antialias: false,
                    depth: false,
                    powerPreference: this.quality === "high" ? "high-performance" : "low-power"
                }) || this.canvas.getContext("experimental-webgl");
                if (!gl) return;

                // 侦测软件光栅化器（常见于无 GPU 加速的车机 WebView）：直接切换高颜值 2D 极光星河，避免片元着色器拖死帧率
                try {
                    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
                    if (dbg) {
                        const renderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "");
                        if (/SwiftShader|llvmpipe|Software|Microsoft Basic Render/i.test(renderer)) {
                            this.softwareGPU = true;
                            return;
                        }
                    }
                } catch (_) {}

                // ---- Program A: 全屏星云 + 极光 + 水波焦散着色器 ----
                const bgVS = `
                    attribute vec2 aPos;
                    varying vec2 vUv;
                    void main() {
                        vUv = aPos * 0.5 + 0.5;
                        gl_Position = vec4(aPos, 0.0, 1.0);
                    }
                `;
                const bgFS = `
                    precision mediump float;
                    varying vec2 vUv;
                    uniform vec2 uRes;
                    uniform float uTime;
                    uniform vec2 uMouse;
                    uniform float uScroll;
                    uniform float uAudio;
                    uniform float uWarp;
                    uniform float uCaustics;
                    uniform vec3 uC1;
                    uniform vec3 uC2;
                    uniform vec3 uC3;
                    uniform vec3 uAccent;

                    float hash(vec2 p) {
                        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
                    }

                    float noise(vec2 p) {
                        vec2 i = floor(p);
                        vec2 f = fract(p);
                        vec2 u = f * f * (3.0 - 2.0 * f);
                        return mix(
                            mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
                            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
                            u.y
                        );
                    }

                    float fbm(vec2 p) {
                        float v = 0.0;
                        float a = 0.5;
                        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
                        for (int i = 0; i < 3; i++) {
                            v += a * noise(p);
                            p = rot * p * 2.02 + vec2(1.3, 0.7);
                            a *= 0.5;
                        }
                        return v;
                    }

                    // 水族馆水波焦散图案
                    float causticsPattern(vec2 uv, float t) {
                        vec2 p = mod(uv * 6.28318, 6.28318) - 250.0;
                        vec2 i = p;
                        float c = 1.0;
                        float inten = 0.005;
                        for (int n = 0; n < 3; n++) {
                            float tn = t * (1.0 - (3.5 / float(n + 1)));
                            i = p + vec2(cos(tn - i.x) + sin(tn + i.y), sin(tn - i.y) + cos(tn + i.x));
                            c += 1.0 / length(vec2(p.x / (sin(i.x + tn) / inten), p.y / (cos(i.y + tn) / inten)));
                        }
                        c /= 3.0;
                        c = 1.17 - pow(c, 1.4);
                        return clamp(pow(abs(c), 8.0), 0.0, 1.0);
                    }

                    void main() {
                        vec2 aspect = vec2(uRes.x / max(uRes.y, 1.0), 1.0);
                        vec2 uv = (vUv - 0.5) * aspect;
                        float t = uTime * 0.14;

                        // 鼠标和滚动视差
                        vec2 p = uv * 1.45 + vec2(uMouse.x * 0.12, uMouse.y * 0.08 - uScroll * 0.65);

                        // 丝绸域扭曲星云（3 组 fbm 复用 q，相比 4 组×4 倍频降低 ~50% 片元算力，柔雾观感完全一致）
                        vec2 q = vec2(fbm(p + vec2(0.0, t * 0.6)), fbm(p + vec2(5.2, -t * 0.4)));
                        float n1 = fbm(p + 2.2 * q + vec2(t * 0.35, -t * 0.25));
                        float n2 = clamp(q.x * 0.55 + q.y * 0.45, 0.0, 1.0);

                        // 基础丝绒底色渐变
                        vec3 col = mix(uC1, uC2, smoothstep(0.18, 0.85, n1));

                        // 香槟/情绪主极光流带
                        float ribbon = smoothstep(0.42, 0.92, n1 * 0.65 + n2 * 0.55);
                        float glowBoost = 0.24 + uAudio * 0.18 + uWarp * 0.25;
                        col += uC3 * ribbon * glowBoost;

                        // 第二层浪漫副光晕（位于上方和右侧流转）
                        vec2 lightPos = vec2(sin(t * 1.1) * 0.38 - uMouse.x * 0.25, 0.28 + cos(t * 0.8) * 0.18 - uMouse.y * 0.18);
                        float dLight = length(uv - lightPos);
                        col += uAccent * exp(-dLight * 2.2) * (0.20 + uAudio * 0.14);

                        // 中心温暖光核（呼应首屏与穿越爆发）
                        float dCenter = length(uv);
                        col += uC3 * exp(-dCenter * 2.8) * (0.10 + uWarp * 0.42 + uAudio * 0.08);

                        // 深海水波焦散光（水族馆 / 花鸟岛自动融出）
                        if (uCaustics > 0.01) {
                            float caust = causticsPattern(uv * 0.55 + vec2(0.0, -uTime * 0.03), uTime * 0.45);
                            float mask = smoothstep(1.2, 0.0, dCenter) * (0.35 + 0.65 * vUv.y);
                            col += uC3 * caust * uCaustics * mask * 0.38;
                        }

                        // 电影感柔暗角
                        float vig = smoothstep(1.35, 0.28, length(uv * vec2(0.85, 1.0)));
                        col *= mix(0.55, 1.0, vig);

                        // 极微细胶片颗粒抗色带抖动
                        float grain = (hash(gl_FragCoord.xy + fract(uTime) * 100.0) - 0.5) * 0.018;
                        col += grain;

                        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
                    }
                `;

                // ---- Program B: 3D 景深星尘点云 + 超空间穿越 ----
                const starVS = `
                    attribute vec3 aSeed;
                    attribute float aSize;
                    attribute float aTint;
                    uniform float uTime;
                    uniform vec2 uMouse;
                    uniform float uScroll;
                    uniform float uWarp;
                    uniform float uAudio;
                    uniform float uDpr;
                    uniform float uAspect;
                    varying float vAlpha;
                    varying float vTint;
                    varying float vWarm;

                    void main() {
                        float speed = 0.032 + uWarp * 1.45;
                        float z = mod(aSeed.z - uTime * speed - uScroll * 1.4, 2.0);
                        if (z < 0.05) z += 2.0;

                        // 温柔呼吸浮动
                        float sway = sin(uTime * 0.45 + aSeed.x * 9.0 + aSeed.y * 7.0) * 0.035;
                        vec2 xy = aSeed.xy + vec2(sway, cos(uTime * 0.35 + aSeed.z * 6.0) * 0.025);
                        xy += vec2(-uMouse.x * 0.14, uMouse.y * 0.10) * (1.2 / (z + 0.35));

                        // 透视投影
                        float invZ = 1.0 / (z + 0.15);
                        vec2 proj = xy * invZ;
                        proj.x /= max(uAspect, 0.45);

                        gl_Position = vec4(proj, 0.0, 1.0);

                        float twinkle = 0.62 + 0.38 * sin(uTime * (1.4 + aTint * 2.4) + aSeed.x * 31.0);
                        float nearFade = smoothstep(0.06, 0.35, z);
                        float farFade = smoothstep(2.0, 1.15, z);
                        vAlpha = nearFade * farFade * twinkle * (0.72 + uAudio * 0.38 + uWarp * 0.45);
                        vTint = aTint;
                        vWarm = smoothstep(1.2, 0.25, z);

                        float pt = aSize * invZ * uDpr * (1.0 + uWarp * 0.85 + uAudio * 0.25);
                        gl_PointSize = clamp(pt, 1.0, 13.0 * uDpr);
                    }
                `;
                const starFS = `
                    precision mediump float;
                    varying float vAlpha;
                    varying float vTint;
                    varying float vWarm;
                    uniform vec3 uC3;
                    uniform vec3 uAccent;

                    void main() {
                        vec2 d = gl_PointCoord - vec2(0.5);
                        float r = length(d);
                        if (r > 0.5) discard;

                        // 柔和散景核心 + 外光晕
                        float core = exp(-r * r * 28.0);
                        float halo = exp(-r * r * 7.5) * 0.52;
                        float shape = core + halo;

                        vec3 ivory = vec3(1.0, 0.97, 0.92);
                        vec3 tint = mix(uC3, uAccent, vTint);
                        vec3 col = mix(ivory, tint, 0.58 * (1.0 - core * 0.65));
                        col = mix(col, ivory, vWarm * 0.25);

                        gl_FragColor = vec4(col, shape * vAlpha);
                    }
                `;

                const bgProg = this._link(gl, bgVS, bgFS);
                const starProg = this._link(gl, starVS, starFS);
                if (!bgProg || !starProg) return;

                this.gl = gl;
                this.bgProg = bgProg;
                this.starProg = starProg;

                // Quad buffer
                this.quadBuf = gl.createBuffer();
                gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
                gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

                // Starfield buffers (精简重叠过度绘制，视觉依旧璀璨)
                const isMobile = global.innerWidth < 768;
                this.starCount = REDUCED ? 420 : (isMobile ? 900 : 1400);
                const seeds = new Float32Array(this.starCount * 3);
                const sizes = new Float32Array(this.starCount);
                const tints = new Float32Array(this.starCount);
                for (let i = 0; i < this.starCount; i++) {
                    seeds[i * 3]     = (Math.random() - 0.5) * 3.4;
                    seeds[i * 3 + 1] = (Math.random() - 0.5) * 2.6;
                    seeds[i * 3 + 2] = Math.random() * 2.0;
                    const big = Math.random() > 0.92;
                    sizes[i] = big ? (3.6 + Math.random() * 4.5) : (1.1 + Math.random() * 2.3);
                    tints[i] = Math.random();
                }

                this.starSeedBuf = gl.createBuffer();
                gl.bindBuffer(gl.ARRAY_BUFFER, this.starSeedBuf);
                gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);

                this.starSizeBuf = gl.createBuffer();
                gl.bindBuffer(gl.ARRAY_BUFFER, this.starSizeBuf);
                gl.bufferData(gl.ARRAY_BUFFER, sizes, gl.STATIC_DRAW);

                this.starTintBuf = gl.createBuffer();
                gl.bindBuffer(gl.ARRAY_BUFFER, this.starTintBuf);
                gl.bufferData(gl.ARRAY_BUFFER, tints, gl.STATIC_DRAW);

                // Cache uniform/attrib locations
                this.bgLoc = {
                    aPos: gl.getAttribLocation(bgProg, "aPos"),
                    uRes: gl.getUniformLocation(bgProg, "uRes"),
                    uTime: gl.getUniformLocation(bgProg, "uTime"),
                    uMouse: gl.getUniformLocation(bgProg, "uMouse"),
                    uScroll: gl.getUniformLocation(bgProg, "uScroll"),
                    uAudio: gl.getUniformLocation(bgProg, "uAudio"),
                    uWarp: gl.getUniformLocation(bgProg, "uWarp"),
                    uCaustics: gl.getUniformLocation(bgProg, "uCaustics"),
                    uC1: gl.getUniformLocation(bgProg, "uC1"),
                    uC2: gl.getUniformLocation(bgProg, "uC2"),
                    uC3: gl.getUniformLocation(bgProg, "uC3"),
                    uAccent: gl.getUniformLocation(bgProg, "uAccent")
                };
                this.starLoc = {
                    aSeed: gl.getAttribLocation(starProg, "aSeed"),
                    aSize: gl.getAttribLocation(starProg, "aSize"),
                    aTint: gl.getAttribLocation(starProg, "aTint"),
                    uTime: gl.getUniformLocation(starProg, "uTime"),
                    uMouse: gl.getUniformLocation(starProg, "uMouse"),
                    uScroll: gl.getUniformLocation(starProg, "uScroll"),
                    uWarp: gl.getUniformLocation(starProg, "uWarp"),
                    uAudio: gl.getUniformLocation(starProg, "uAudio"),
                    uDpr: gl.getUniformLocation(starProg, "uDpr"),
                    uAspect: gl.getUniformLocation(starProg, "uAspect"),
                    uC3: gl.getUniformLocation(starProg, "uC3"),
                    uAccent: gl.getUniformLocation(starProg, "uAccent")
                };
            } catch (e) {
                this.gl = null;
            }
        }

        _initFallback2D() {
            if (!this.canvas) return;
            this.fallbackCtx = this.canvas.getContext("2d");
            this.fbStars = [];
            for (let i = 0; i < 220; i++) {
                this.fbStars.push({
                    x: Math.random(),
                    y: Math.random(),
                    r: Math.random() * 1.6 + 0.5,
                    p: Math.random() * Math.PI * 2
                });
            }
        }

        resize() {
            if (!this.canvas) return;
            const rawDpr = global.devicePixelRatio || 1;
            // 柔雾星云背景天然无需超采样，利用 GPU 硬件双线性平滑放大立省 70%+ 片元像素开销
            const cap = this.gl
                ? (this.quality === "lite" ? 0.55 : (this.quality === "balanced" ? 0.68 : 0.78))
                : (this.quality === "lite" ? 0.75 : 1.0);
            this.dpr = Math.min(rawDpr, cap);
            this.width = Math.max(1, global.innerWidth);
            this.height = Math.max(1, global.innerHeight);
            this.canvas.width = Math.max(1, Math.floor(this.width * this.dpr));
            this.canvas.height = Math.max(1, Math.floor(this.height * this.dpr));
            if (this.gl) {
                this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
            }
        }

        render(dt) {
            const target = MOOD_PALETTES[this.mood] || MOOD_PALETTES.cosmos;
            const k = Math.min(1, dt * 2.1);
            lerpVec3(this.cur.c1, target.c1, k);
            lerpVec3(this.cur.c2, target.c2, k);
            lerpVec3(this.cur.c3, target.c3, k);
            lerpVec3(this.cur.accent, target.accent, k);
            this.cur.caustics = lerp(this.cur.caustics, target.caustics, k);

            this.mouse.x = lerp(this.mouse.x, this.mouse.tx, Math.min(1, dt * 3.5));
            this.mouse.y = lerp(this.mouse.y, this.mouse.ty, Math.min(1, dt * 3.5));
            this.warp = lerp(this.warp, this.warpTarget, Math.min(1, dt * (this.warpTarget > this.warp ? 5.5 : 2.2)));
            this.time += REDUCED ? dt * 0.15 : dt;

            if (this.gl) {
                const gl = this.gl;
                // 1. Background nebula shader
                gl.disable(gl.BLEND);
                gl.useProgram(this.bgProg);
                gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
                gl.enableVertexAttribArray(this.bgLoc.aPos);
                gl.vertexAttribPointer(this.bgLoc.aPos, 2, gl.FLOAT, false, 0, 0);

                gl.uniform2f(this.bgLoc.uRes, this.canvas.width, this.canvas.height);
                gl.uniform1f(this.bgLoc.uTime, this.time);
                gl.uniform2f(this.bgLoc.uMouse, this.mouse.x, this.mouse.y);
                gl.uniform1f(this.bgLoc.uScroll, this.scrollProgress);
                gl.uniform1f(this.bgLoc.uAudio, this.audioPulse);
                gl.uniform1f(this.bgLoc.uWarp, this.warp);
                gl.uniform1f(this.bgLoc.uCaustics, this.cur.caustics);
                gl.uniform3fv(this.bgLoc.uC1, this.cur.c1);
                gl.uniform3fv(this.bgLoc.uC2, this.cur.c2);
                gl.uniform3fv(this.bgLoc.uC3, this.cur.c3);
                gl.uniform3fv(this.bgLoc.uAccent, this.cur.accent);
                gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

                // 2. Additive 3D starfield
                gl.enable(gl.BLEND);
                gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
                gl.useProgram(this.starProg);

                gl.bindBuffer(gl.ARRAY_BUFFER, this.starSeedBuf);
                gl.enableVertexAttribArray(this.starLoc.aSeed);
                gl.vertexAttribPointer(this.starLoc.aSeed, 3, gl.FLOAT, false, 0, 0);

                gl.bindBuffer(gl.ARRAY_BUFFER, this.starSizeBuf);
                gl.enableVertexAttribArray(this.starLoc.aSize);
                gl.vertexAttribPointer(this.starLoc.aSize, 1, gl.FLOAT, false, 0, 0);

                gl.bindBuffer(gl.ARRAY_BUFFER, this.starTintBuf);
                gl.enableVertexAttribArray(this.starLoc.aTint);
                gl.vertexAttribPointer(this.starLoc.aTint, 1, gl.FLOAT, false, 0, 0);

                gl.uniform1f(this.starLoc.uTime, this.time);
                gl.uniform2f(this.starLoc.uMouse, this.mouse.x, this.mouse.y);
                gl.uniform1f(this.starLoc.uScroll, this.scrollProgress);
                gl.uniform1f(this.starLoc.uWarp, this.warp);
                gl.uniform1f(this.starLoc.uAudio, this.audioPulse);
                gl.uniform1f(this.starLoc.uDpr, this.dpr);
                gl.uniform1f(this.starLoc.uAspect, this.width / Math.max(1, this.height));
                gl.uniform3fv(this.starLoc.uC3, this.cur.c3);
                gl.uniform3fv(this.starLoc.uAccent, this.cur.accent);
                gl.drawArrays(gl.POINTS, 0, this.activeStarCount || this.starCount);
                return;
            }

            // 高颜值轻量 2D 极光星河回退（车机软件渲染/低显存零黑屏保障）
            const ctx = this.fallbackCtx;
            if (!ctx) return;
            const w = this.canvas.width;
            const h = this.canvas.height;
            const rgb = (arr, a) => `rgba(${Math.round(arr[0] * 255)},${Math.round(arr[1] * 255)},${Math.round(arr[2] * 255)},${a})`;
            const bg = ctx.createLinearGradient(0, 0, 0, h);
            bg.addColorStop(0, rgb(this.cur.c2, 1));
            bg.addColorStop(0.58, rgb(this.cur.c1, 1));
            bg.addColorStop(1, "#06050a");
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, w, h);

            const gx1 = w * (0.5 + Math.sin(this.time * 0.25) * 0.16);
            const gy1 = h * (0.34 + Math.cos(this.time * 0.2) * 0.08);
            const glow = ctx.createRadialGradient(gx1, gy1, 0, gx1, gy1, Math.max(w, h) * 0.56);
            glow.addColorStop(0, rgb(this.cur.c3, 0.24));
            glow.addColorStop(0.55, rgb(this.cur.accent, 0.09));
            glow.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = glow;
            ctx.fillRect(0, 0, w, h);

            const starCap = this.quality === "lite" ? 120 : this.fbStars.length;
            for (let i = 0; i < starCap; i++) {
                const s = this.fbStars[i];
                const a = 0.35 + 0.55 * Math.abs(Math.sin(this.time + s.p));
                ctx.fillStyle = `rgba(255,246,230,${a})`;
                ctx.beginPath();
                ctx.arc(s.x * w, s.y * h, s.r * this.dpr, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    // ==================== 2. 四季氛围粒子层 + 流星 + 光标星尘 + 彩蛋爆发 ====================
    class MoodAtmosphereEngine {
        constructor(canvas) {
            this.canvas = canvas;
            this.ctx = canvas ? canvas.getContext("2d") : null;
            this.width = 1;
            this.height = 1;
            this.quality = INITIAL_QUALITY;
            this.dpr = 1;
            this.mood = "cosmos";
            this.time = 0;

            this.ambient = [];
            this.jellyfish = [];
            this.meteors = [];
            this.sparks = []; // 光标拖尾 & 点击/火漆/暗号粒子爆发
            this._dirty = true;

            this.resize();
            this._seedAmbient();
            this._seedJellyfish();
        }

        setQuality(tier) {
            if (tier !== "high" && tier !== "balanced" && tier !== "lite") return;
            this.quality = tier;
            this.resize();
        }

        setMood(name) {
            if (name === this.mood) return;
            this.mood = name;
            this._dirty = true;
        }

        resize() {
            if (!this.canvas) return;
            const cap = this.quality === "lite" ? 0.85 : (this.quality === "balanced" ? 1.0 : 1.15);
            this.dpr = Math.min(global.devicePixelRatio || 1, cap);
            this.width = Math.max(1, global.innerWidth);
            this.height = Math.max(1, global.innerHeight);
            this.canvas.width = Math.floor(this.width * this.dpr);
            this.canvas.height = Math.floor(this.height * this.dpr);
            if (this.ctx) this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
            this._dirty = true;
        }

        _seedAmbient() {
            const count = REDUCED ? 10 : (this.width < 768 ? 26 : 44);
            this.ambient = [];
            for (let i = 0; i < count; i++) {
                this.ambient.push({
                    x: Math.random() * this.width,
                    y: Math.random() * this.height,
                    vx: (Math.random() - 0.5) * 18,
                    vy: 14 + Math.random() * 28,
                    size: 5 + Math.random() * 9,
                    rot: Math.random() * Math.PI * 2,
                    vrot: (Math.random() - 0.5) * 1.4,
                    phase: Math.random() * Math.PI * 2,
                    depth: 0.4 + Math.random() * 0.75
                });
            }
        }

        _seedJellyfish() {
            const count = this.width < 768 ? 5 : 8;
            this.jellyfish = [];
            for (let i = 0; i < count; i++) {
                this.jellyfish.push({
                    x: Math.random() * this.width,
                    y: this.height * (0.15 + Math.random() * 0.9),
                    scale: 0.55 + Math.random() * 0.75,
                    speed: 12 + Math.random() * 14,
                    phase: Math.random() * Math.PI * 2,
                    hue: Math.random() > 0.45 ? 195 : 280,
                    alpha: 0
                });
            }
        }

        addCursorTrail(x, y) {
            if (REDUCED || this.sparks.length > 160) return;
            const palette = this.mood === "aquarium"
                ? ["#64e6ff", "#c78cff", "#ffffff"]
                : this.mood === "christmas"
                    ? ["#ffe49e", "#ffffff", "#e56a78", "#f3cc7a"]
                    : this.mood === "sakura" || this.mood === "confession"
                        ? ["#ffc3d8", "#ffe4b5", "#fff7fa"]
                        : ["#f2d28b", "#f4a7bc", "#fff6e5"];
            this.sparks.push({
                x: x + (Math.random() - 0.5) * 6,
                y: y + (Math.random() - 0.5) * 6,
                vx: (Math.random() - 0.5) * 18,
                vy: -8 - Math.random() * 22,
                size: 1.2 + Math.random() * 2.0,
                life: 1,
                decay: 1.4 + Math.random() * 0.8,
                color: palette[Math.floor(Math.random() * palette.length)],
                heart: false
            });
        }

        burstAt(x, y, options = {}) {
            if (REDUCED) return;
            const sparkLimit = this.quality === "lite" ? 80 : (this.quality === "balanced" ? 140 : 220);
            const scale = this.quality === "lite" ? 0.5 : (this.quality === "balanced" ? 0.72 : 1);
            const count = Math.max(10, Math.round((options.count || 42) * scale));
            if (this.sparks.length > sparkLimit) {
                this.sparks.splice(0, this.sparks.length - Math.floor(sparkLimit * 0.5));
            }
            const colors = options.colors || ["#f6d88b", "#fff3d6", "#f4a8be", "#ffffff"];
            const heart = !!options.heart;
            for (let i = 0; i < count; i++) {
                let vx, vy;
                if (heart) {
                    const t = (Math.PI * 2 * i) / count;
                    const hx = 16 * Math.pow(Math.sin(t), 3);
                    const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
                    const spd = 7 + Math.random() * 3;
                    vx = hx * spd;
                    vy = hy * spd;
                } else {
                    const ang = Math.random() * Math.PI * 2;
                    const spd = 45 + Math.random() * 190;
                    vx = Math.cos(ang) * spd;
                    vy = Math.sin(ang) * spd - 35;
                }
                this.sparks.push({
                    x,
                    y,
                    vx,
                    vy,
                    size: 1.8 + Math.random() * 2.8,
                    life: 1,
                    decay: 0.75 + Math.random() * 0.65,
                    color: colors[Math.floor(Math.random() * colors.length)],
                    gravity: heart ? 22 : 120,
                    heart: heart && Math.random() > 0.6
                });
            }
        }

        _spawnMeteor() {
            const fromLeft = Math.random() > 0.3;
            this.meteors.push({
                x: fromLeft ? Math.random() * this.width * 0.65 : this.width * (0.35 + Math.random() * 0.65),
                y: Math.random() * this.height * 0.32,
                vx: (fromLeft ? 1 : -1) * (420 + Math.random() * 260),
                vy: 150 + Math.random() * 130,
                len: 90 + Math.random() * 90,
                life: 1,
                decay: 1.15 + Math.random() * 0.5
            });
        }

        _drawSakuraPetal(ctx, p) {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            const flip = Math.cos(this.time * 1.9 + p.phase);
            ctx.scale(1, 0.35 + Math.abs(flip) * 0.65);
            const s = p.size * p.depth;

            const grad = ctx.createRadialGradient(-s * 0.2, -s * 0.2, 0, 0, 0, s);
            grad.addColorStop(0, "rgba(255, 240, 246, 0.92)");
            grad.addColorStop(0.55, "rgba(249, 178, 204, 0.78)");
            grad.addColorStop(1, "rgba(232, 128, 168, 0.25)");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(0, -s * 0.8);
            ctx.bezierCurveTo(s * 0.78, -s * 0.65, s * 0.72, s * 0.52, 0, s * 0.85);
            ctx.bezierCurveTo(-s * 0.72, s * 0.52, -s * 0.78, -s * 0.65, 0, -s * 0.8);
            ctx.fill();
            ctx.restore();
        }

        _drawJellyfish(ctx, j, dt) {
            const active = this.mood === "aquarium";
            j.alpha = lerp(j.alpha, active ? 0.68 : 0, Math.min(1, dt * 1.8));
            if (j.alpha < 0.015) return;

            const pulse = Math.sin(this.time * 2.1 + j.phase);
            j.y -= (j.speed + Math.max(0, pulse) * 14) * dt;
            j.x += Math.sin(this.time * 0.7 + j.phase) * 10 * dt;
            if (j.y < -90) {
                j.y = this.height + 90;
                j.x = Math.random() * this.width;
            }

            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            ctx.globalAlpha = j.alpha;
            ctx.translate(j.x, j.y);
            const r = 20 * j.scale;
            const sx = 1 + pulse * 0.12;
            const sy = 1 - pulse * 0.10;

            // 荧光柔晕
            const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.6);
            glow.addColorStop(0, `hsla(${j.hue}, 95%, 72%, 0.42)`);
            glow.addColorStop(0.5, `hsla(${j.hue + 25}, 90%, 60%, 0.14)`);
            glow.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(0, 0, r * 2.6, 0, Math.PI * 2);
            ctx.fill();

            // 伞盖
            ctx.save();
            ctx.scale(sx, sy);
            const bell = ctx.createRadialGradient(0, -r * 0.3, 2, 0, 0, r);
            bell.addColorStop(0, `hsla(${j.hue}, 100%, 88%, 0.85)`);
            bell.addColorStop(0.6, `hsla(${j.hue + 15}, 90%, 64%, 0.42)`);
            bell.addColorStop(1, `hsla(${j.hue + 35}, 85%, 58%, 0.08)`);
            ctx.fillStyle = bell;
            ctx.beginPath();
            ctx.arc(0, 0, r, Math.PI, 0, false);
            ctx.quadraticCurveTo(r * 0.5, r * 0.25, 0, r * 0.12);
            ctx.quadraticCurveTo(-r * 0.5, r * 0.25, -r, 0);
            ctx.fill();
            ctx.restore();

            // 飘动触须
            ctx.strokeStyle = `hsla(${j.hue + 20}, 95%, 76%, 0.42)`;
            ctx.lineWidth = 1.1;
            for (let t = -2; t <= 2; t++) {
                ctx.beginPath();
                const ox = t * (r * 0.28);
                ctx.moveTo(ox, r * 0.06);
                const len = r * (2.1 + (t % 2 === 0 ? 0.5 : 0));
                const wave1 = Math.sin(this.time * 2.6 + j.phase + t) * 7;
                const wave2 = Math.cos(this.time * 2.1 + j.phase + t * 1.4) * 10;
                ctx.bezierCurveTo(ox + wave1, len * 0.35, ox - wave2, len * 0.72, ox + wave1 * 0.8, len);
                ctx.stroke();
            }
            ctx.restore();
        }

        render(dt) {
            const ctx = this.ctx;
            if (!ctx) return;
            this.time += dt;

            // 1. 偶发流星（cosmos / finale / disney / island / christmas）
            if (!REDUCED && (this.mood === "cosmos" || this.mood === "finale" || this.mood === "disney" || this.mood === "island" || this.mood === "christmas")) {
                if (this.meteors.length < 2 && Math.random() < dt * 0.22) {
                    this._spawnMeteor();
                }
            }

            // 首屏 cosmos / finale 状态下无流星、无水母、无点击光粒时直接跳过全屏清屏与纹理上传，零 GPU 浪费
            const hasAmbientMood = !REDUCED && (
                this.mood === "sakura" || this.mood === "aquarium" || this.mood === "amber" ||
                this.mood === "confession" || this.mood === "island" || this.mood === "summer" ||
                this.mood === "disney" || this.mood === "autumn" || this.mood === "winter" ||
                this.mood === "christmas"
            );
            let hasJelly = this.mood === "aquarium";
            if (!hasJelly) {
                for (let i = 0; i < this.jellyfish.length; i++) {
                    if (this.jellyfish[i].alpha >= 0.015) { hasJelly = true; break; }
                }
            }
            const hasActive = hasAmbientMood || hasJelly || this.meteors.length > 0 || this.sparks.length > 0;
            if (!hasActive) {
                if (this._dirty) {
                    ctx.clearRect(0, 0, this.width, this.height);
                    this._dirty = false;
                }
                return;
            }
            this._dirty = true;
            ctx.clearRect(0, 0, this.width, this.height);
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            for (let i = this.meteors.length - 1; i >= 0; i--) {
                const m = this.meteors[i];
                m.x += m.vx * dt;
                m.y += m.vy * dt;
                m.life -= m.decay * dt;
                if (m.life <= 0) {
                    this.meteors.splice(i, 1);
                    continue;
                }
                const speed = Math.hypot(m.vx, m.vy) || 1;
                const tx = m.x - (m.vx / speed) * m.len;
                const ty = m.y - (m.vy / speed) * m.len;
                const grad = ctx.createLinearGradient(m.x, m.y, tx, ty);
                grad.addColorStop(0, `rgba(255, 246, 224, ${0.85 * m.life})`);
                grad.addColorStop(0.35, `rgba(230, 198, 130, ${0.42 * m.life})`);
                grad.addColorStop(1, "rgba(230, 198, 130, 0)");
                ctx.strokeStyle = grad;
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(m.x, m.y);
                ctx.lineTo(tx, ty);
                ctx.stroke();
            }
            ctx.restore();

            // 2. 深海荧光水母（仅 aquarium 渐显）
            for (let i = 0; i < this.jellyfish.length; i++) {
                this._drawJellyfish(ctx, this.jellyfish[i], dt);
            }

            // 3. 四季情绪粒子（按性能档位弹性控制渲染数量，低配车机同样保持丝滑）
            if (!REDUCED) {
                const ambCap = this.quality === "lite"
                    ? Math.max(12, Math.floor(this.ambient.length * 0.45))
                    : this.quality === "balanced"
                        ? Math.max(18, Math.floor(this.ambient.length * 0.7))
                        : this.ambient.length;
                for (let i = 0; i < ambCap; i++) {
                    const p = this.ambient[i];
                    if (this.mood === "sakura") {
                        p.x += (p.vx + Math.sin(this.time * 0.9 + p.phase) * 28 + 16) * dt * p.depth;
                        p.y += p.vy * 1.15 * dt * p.depth;
                        p.rot += p.vrot * dt;
                        if (p.y > this.height + 24) { p.y = -24; p.x = Math.random() * this.width; }
                        if (p.x > this.width + 24) p.x = -24;
                        if (p.x < -24) p.x = this.width + 24;
                        this._drawSakuraPetal(ctx, p);
                    } else if (this.mood === "aquarium") {
                        // 上升气泡光斑
                        p.y -= (18 + p.vy * 0.5) * dt * p.depth;
                        p.x += Math.sin(this.time * 1.4 + p.phase) * 12 * dt;
                        if (p.y < -20) { p.y = this.height + 20; p.x = Math.random() * this.width; }
                        ctx.save();
                        ctx.strokeStyle = `rgba(120, 232, 255, ${0.26 * p.depth})`;
                        ctx.fillStyle = `rgba(120, 232, 255, ${0.08 * p.depth})`;
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        ctx.arc(p.x, p.y, p.size * 0.42 * p.depth, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.stroke();
                        ctx.restore();
                    } else if (this.mood === "amber" || this.mood === "confession" || this.mood === "island" || this.mood === "summer") {
                        // 温柔浮尘 / 散景光斑 / 萤火虫
                        p.y -= (10 + p.vy * 0.32) * dt * p.depth;
                        p.x += Math.sin(this.time * 0.8 + p.phase) * 16 * dt;
                        if (p.y < -30) { p.y = this.height + 30; p.x = Math.random() * this.width; }
                        const glowR = (this.mood === "summer" ? 5 : 13) * p.depth;
                        const pulse = 0.45 + 0.55 * Math.sin(this.time * 2.2 + p.phase);
                        const color = this.mood === "confession" ? "246, 150, 172"
                            : this.mood === "island" ? "248, 178, 138"
                                : this.mood === "summer" ? "215, 242, 122"
                                    : "242, 186, 108";
                        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowR);
                        g.addColorStop(0, `rgba(${color}, ${0.42 * pulse})`);
                        g.addColorStop(1, `rgba(${color}, 0)`);
                        ctx.fillStyle = g;
                        ctx.beginPath();
                        ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
                        ctx.fill();
                    } else if (this.mood === "disney") {
                        // 闪烁四角童话金星屑
                        p.y -= 14 * dt * p.depth;
                        p.x += Math.cos(this.time * 0.9 + p.phase) * 10 * dt;
                        if (p.y < -20) { p.y = this.height + 20; p.x = Math.random() * this.width; }
                        const tw = Math.pow(0.5 + 0.5 * Math.sin(this.time * 3.6 + p.phase), 2);
                        const r = p.size * 0.55 * p.depth * (0.5 + tw * 0.7);
                        ctx.save();
                        ctx.globalCompositeOperation = "lighter";
                        ctx.translate(p.x, p.y);
                        ctx.fillStyle = `rgba(255, 224, 152, ${0.65 * tw})`;
                        ctx.beginPath();
                        ctx.moveTo(0, -r);
                        ctx.quadraticCurveTo(0, 0, r, 0);
                        ctx.quadraticCurveTo(0, 0, 0, r);
                        ctx.quadraticCurveTo(0, 0, -r, 0);
                        ctx.quadraticCurveTo(0, 0, 0, -r);
                        ctx.fill();
                        ctx.restore();
                    } else if (this.mood === "autumn") {
                        p.x += (p.vx + Math.sin(this.time + p.phase) * 24 + 14) * dt * p.depth;
                        p.y += p.vy * 0.95 * dt * p.depth;
                        p.rot += p.vrot * 0.9 * dt;
                        if (p.y > this.height + 24) { p.y = -24; p.x = Math.random() * this.width; }
                        if (p.x > this.width + 24) p.x = -24;
                        ctx.save();
                        ctx.translate(p.x, p.y);
                        ctx.rotate(p.rot);
                        ctx.fillStyle = `rgba(232, 134, 68, ${0.62 * p.depth})`;
                        ctx.beginPath();
                        ctx.ellipse(0, 0, p.size * 0.65 * p.depth, p.size * 0.35 * p.depth, 0, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.restore();
                    } else if (this.mood === "winter") {
                        p.x += Math.sin(this.time * 0.9 + p.phase) * 18 * dt;
                        p.y += p.vy * 0.85 * dt * p.depth;
                        if (p.y > this.height + 16) { p.y = -16; p.x = Math.random() * this.width; }
                        ctx.fillStyle = `rgba(235, 244, 255, ${0.55 * p.depth})`;
                        ctx.beginPath();
                        ctx.arc(p.x, p.y, p.size * 0.28 * p.depth, 0, Math.PI * 2);
                        ctx.fill();
                    } else if (this.mood === "christmas") {
                        // 景深初雪 + 暖金壁炉散景光斑（第五大道圣诞夜）
                        if (i % 3 === 0) {
                            // 悬浮暖金 / 勃艮第红圣诞串灯散景 Bokeh
                            p.y -= (8 + p.vy * 0.22) * dt * p.depth;
                            p.x += Math.sin(this.time * 0.65 + p.phase) * 14 * dt;
                            if (p.y < -36) { p.y = this.height + 36; p.x = Math.random() * this.width; }
                            const bokehR = (10 + p.size * 1.1) * p.depth;
                            const tw = 0.42 + 0.58 * Math.sin(this.time * 2.1 + p.phase);
                            const rgb = i % 6 === 0 ? "214, 78, 92" : "248, 212, 126";
                            const bg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, bokehR);
                            bg.addColorStop(0, `rgba(${rgb}, ${0.38 * tw})`);
                            bg.addColorStop(0.55, `rgba(${rgb}, ${0.12 * tw})`);
                            bg.addColorStop(1, `rgba(${rgb}, 0)`);
                            ctx.fillStyle = bg;
                            ctx.beginPath();
                            ctx.arc(p.x, p.y, bokehR, 0, Math.PI * 2);
                            ctx.fill();
                        } else {
                            // 温柔飘落的多层初雪（前景雪花带细微六角冰晶微光）
                            p.x += (Math.sin(this.time * 0.85 + p.phase) * 22 + 8) * dt * p.depth;
                            p.y += (14 + p.vy * 0.72) * dt * p.depth;
                            p.rot += p.vrot * 0.45 * dt;
                            if (p.y > this.height + 20) { p.y = -20; p.x = Math.random() * this.width; }
                            if (p.x > this.width + 20) p.x = -20;
                            const sr = Math.max(1.4, p.size * 0.34 * p.depth);
                            const sg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, sr * 2.2);
                            sg.addColorStop(0, `rgba(255, 252, 245, ${0.82 * p.depth})`);
                            sg.addColorStop(0.5, `rgba(246, 234, 210, ${0.32 * p.depth})`);
                            sg.addColorStop(1, "rgba(255, 255, 255, 0)");
                            ctx.fillStyle = sg;
                            ctx.beginPath();
                            ctx.arc(p.x, p.y, sr * 2.2, 0, Math.PI * 2);
                            ctx.fill();
                            if (p.depth > 0.82) {
                                ctx.save();
                                ctx.translate(p.x, p.y);
                                ctx.rotate(p.rot);
                                ctx.strokeStyle = `rgba(255, 248, 232, ${0.52 * p.depth})`;
                                ctx.lineWidth = 0.85;
                                for (let k = 0; k < 3; k++) {
                                    ctx.rotate(Math.PI / 3);
                                    ctx.beginPath();
                                    ctx.moveTo(-sr * 1.45, 0);
                                    ctx.lineTo(sr * 1.45, 0);
                                    ctx.stroke();
                                }
                                ctx.restore();
                            }
                        }
                    }
                }
            }

            // 4. 光标星尘 & 爆发粒子
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            for (let i = this.sparks.length - 1; i >= 0; i--) {
                const s = this.sparks[i];
                s.x += s.vx * dt;
                s.y += s.vy * dt;
                if (s.gravity) s.vy += s.gravity * dt;
                s.vx *= Math.pow(0.96, dt * 60);
                s.life -= s.decay * dt;
                if (s.life <= 0) {
                    this.sparks.splice(i, 1);
                    continue;
                }
                ctx.globalAlpha = Math.max(0, s.life);
                ctx.fillStyle = s.color;
                ctx.beginPath();
                ctx.arc(s.x, s.y, s.size * s.life, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
    }

    // ==================== 3. 物理级跨年烟花 + 2027 放飞孔明灯 ====================
    class FireworksLanternEngine {
        constructor(canvas) {
            this.canvas = canvas;
            this.ctx = canvas ? canvas.getContext("2d") : null;
            this.width = 1;
            this.height = 1;
            this.quality = INITIAL_QUALITY;
            this.dpr = 1;

            this.rockets = [];
            this.particles = [];
            this.flashes = [];
            this.lanterns = [];
            this.showEndAt = 0;
            this.nextAutoAt = 0;
            this.time = 0;

            this.resize();
        }

        setQuality(tier) {
            if (tier !== "high" && tier !== "balanced" && tier !== "lite") return;
            this.quality = tier;
            this.resize();
        }

        resize() {
            if (!this.canvas) return;
            const rect = this.canvas.parentElement
                ? this.canvas.parentElement.getBoundingClientRect()
                : { width: global.innerWidth, height: global.innerHeight };
            const cap = this.quality === "lite" ? 1.0 : (this.quality === "balanced" ? 1.25 : 1.5);
            this.dpr = Math.min(global.devicePixelRatio || 1, cap);
            this.width = Math.max(1, Math.floor(rect.width || global.innerWidth));
            this.height = Math.max(1, Math.floor(rect.height || global.innerHeight));
            this.canvas.width = Math.floor(this.width * this.dpr);
            this.canvas.height = Math.floor(this.height * this.dpr);
            if (this.ctx) this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        }

        seedLanterns(texts) {
            this.lanterns = [];
            const list = Array.isArray(texts) ? texts.slice(0, 12) : [];
            list.forEach((text, i) => {
                this.lanterns.push({
                    text,
                    x: this.width * (0.1 + ((i * 0.19) % 0.8) + (Math.random() - 0.5) * 0.06),
                    y: this.height * (0.18 + Math.random() * 0.72),
                    vy: 10 + Math.random() * 9,
                    phase: Math.random() * Math.PI * 2,
                    scale: 0.78 + Math.random() * 0.35,
                    fresh: false
                });
            });
        }

        releaseLantern(text) {
            if (!text) return;
            this.lanterns.push({
                text,
                x: this.width * (0.35 + Math.random() * 0.3),
                y: this.height + 24,
                vy: 24 + Math.random() * 8,
                phase: Math.random() * Math.PI * 2,
                scale: 1.08,
                fresh: true
            });
            if (this.lanterns.length > 20) this.lanterns.shift();
        }

        launchTo(targetX, targetY, style) {
            if (!this.ctx) return;
            const maxRockets = this.quality === "lite" ? 6 : (this.quality === "balanced" ? 10 : 14);
            if (this.rockets.length >= maxRockets) return;
            const palettes = [
                ["#fff6d9", "#f5ce78", "#e89f54"], // 香槟金
                ["#ffe6ef", "#ff8fb8", "#e85c8a"], // 樱花玫瑰
                ["#fff8e6", "#ffd479", "#ff85a2", "#9ecbff"], // 迪士尼星焰
                ["#e6f9ff", "#7ee4ff", "#c799ff"]  // 水母星蓝
            ];
            const palette = style === "heart"
                ? ["#ffe5ee", "#ff8ab5", "#ffd68a"]
                : palettes[Math.floor(Math.random() * palettes.length)];
            const styles = ["chrysanthemum", "willow", "doubleRing", "crackle", "heart"];
            const chosen = style || styles[Math.floor(Math.random() * styles.length)];

            const startX = clamp(targetX + (Math.random() - 0.5) * 140, this.width * 0.12, this.width * 0.88);
            const startY = this.height + 10;
            const travelTime = 0.65 + Math.random() * 0.25;
            const gravity = 260;

            this.rockets.push({
                x: startX,
                y: startY,
                vx: (targetX - startX) / travelTime,
                vy: (targetY - startY - 0.5 * gravity * travelTime * travelTime) / travelTime,
                gravity,
                t: 0,
                duration: travelTime,
                trail: [],
                style: chosen,
                palette
            });
        }

        launchGrandShow(durationMs = 11000) {
            if (!this.ctx) return;
            const now = performance.now();
            this.showEndAt = Math.max(this.showEndAt, now + durationMs);
            // 首波即刻三连绽放 + 一枚爱心烟花
            this.launchTo(this.width * 0.5, this.height * 0.26, "heart");
            setTimeout(() => this.launchTo(this.width * 0.28, this.height * 0.30, "willow"), 380);
            setTimeout(() => this.launchTo(this.width * 0.72, this.height * 0.28, "doubleRing"), 720);
            setTimeout(() => this.launchTo(this.width * 0.5, this.height * 0.22, "crackle"), 1450);
            this.nextAutoAt = now + 1850;
        }

        _explode(x, y, style, palette) {
            this.flashes.push({ x, y, r: 220, alpha: 0.32, color: palette[1] || "#f5ce78" });

            const maxPool = this.quality === "lite" ? 280 : (this.quality === "balanced" ? 540 : 900);
            const scale = this.quality === "lite" ? 0.48 : (this.quality === "balanced" ? 0.72 : 1.0);
            const baseCount = REDUCED ? 28 : (style === "willow" ? 86 : style === "heart" ? 72 : 92);
            const count = Math.max(20, Math.round(baseCount * scale));
            if (this.particles.length + count > maxPool) {
                this.particles.splice(0, Math.min(this.particles.length, (this.particles.length + count) - maxPool));
            }
            for (let i = 0; i < count; i++) {
                let vx, vy, decay, drag, gravity, size, crackle = false;
                const color = palette[i % palette.length];

                if (style === "heart") {
                    const t = (Math.PI * 2 * i) / count;
                    const hx = 16 * Math.pow(Math.sin(t), 3);
                    const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
                    const scale = (this.width < 600 ? 7.2 : 10.5) * (0.94 + Math.random() * 0.14);
                    vx = hx * scale;
                    vy = hy * scale;
                    drag = 0.945;
                    gravity = 42;
                    decay = 0.52 + Math.random() * 0.25;
                    size = 2.4 + Math.random() * 1.4;
                } else if (style === "willow") {
                    const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.18;
                    const spd = 70 + Math.random() * 175;
                    vx = Math.cos(ang) * spd;
                    vy = Math.sin(ang) * spd - 30;
                    drag = 0.952;
                    gravity = 128;
                    decay = 0.36 + Math.random() * 0.22;
                    size = 2.0 + Math.random() * 1.2;
                } else if (style === "doubleRing") {
                    const inner = i < count * 0.4;
                    const ang = (Math.PI * 2 * i) / (inner ? count * 0.4 : count * 0.6);
                    const spd = inner ? (85 + Math.random() * 22) : (180 + Math.random() * 35);
                    vx = Math.cos(ang) * spd;
                    vy = Math.sin(ang) * spd;
                    drag = 0.945;
                    gravity = 72;
                    decay = 0.58 + Math.random() * 0.25;
                    size = inner ? 2.5 : 2.1;
                } else {
                    const ang = Math.random() * Math.PI * 2;
                    const spd = (0.25 + Math.pow(Math.random(), 0.55) * 0.85) * 220;
                    vx = Math.cos(ang) * spd;
                    vy = Math.sin(ang) * spd;
                    drag = 0.948;
                    gravity = 88;
                    decay = 0.55 + Math.random() * 0.35;
                    size = 1.8 + Math.random() * 1.8;
                    crackle = style === "crackle" && Math.random() > 0.65;
                }

                this.particles.push({
                    x, y, px: x, py: y,
                    vx, vy, drag, gravity,
                    life: 1, decay, size, color,
                    crackle,
                    twinkle: Math.random() * Math.PI * 2
                });
            }
        }

        _drawLantern(ctx, l, dt) {
            l.y -= l.vy * dt;
            l.x += Math.sin(this.time * 0.65 + l.phase) * 10 * dt;
            if (l.y < -80) {
                l.y = this.height + 50;
                l.x = this.width * (0.1 + Math.random() * 0.8);
                l.fresh = false;
                l.vy = 10 + Math.random() * 9;
            }

            const flicker = 0.88 + 0.12 * Math.sin(this.time * 5.2 + l.phase);
            const s = l.scale;
            ctx.save();
            ctx.translate(l.x, l.y);
            ctx.rotate(Math.sin(this.time * 0.9 + l.phase) * 0.05);

            // 温暖光晕
            const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 38 * s);
            halo.addColorStop(0, `rgba(255, 206, 128, ${0.42 * flicker})`);
            halo.addColorStop(0.5, `rgba(242, 146, 78, ${0.14 * flicker})`);
            halo.addColorStop(1, "rgba(242, 146, 78, 0)");
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(0, 0, 38 * s, 0, Math.PI * 2);
            ctx.fill();

            // 孔明灯灯身
            const w = 13 * s;
            const h = 18 * s;
            const bodyGrad = ctx.createLinearGradient(0, -h * 0.6, 0, h * 0.6);
            bodyGrad.addColorStop(0, "rgba(235, 136, 76, 0.88)");
            bodyGrad.addColorStop(0.6, "rgba(255, 202, 126, 0.92)");
            bodyGrad.addColorStop(1, "rgba(255, 246, 210, 0.96)");
            ctx.fillStyle = bodyGrad;
            ctx.beginPath();
            ctx.moveTo(-w * 0.65, -h * 0.55);
            ctx.quadraticCurveTo(0, -h * 0.82, w * 0.65, -h * 0.55);
            ctx.quadraticCurveTo(w * 0.85, 0, w * 0.45, h * 0.55);
            ctx.lineTo(-w * 0.45, h * 0.55);
            ctx.quadraticCurveTo(-w * 0.85, 0, -w * 0.65, -h * 0.55);
            ctx.fill();

            // 愿望标签
            if (l.text) {
                ctx.font = `${Math.round(11 * clamp(s, 0.88, 1.15))}px "Noto Serif SC", serif`;
                ctx.textAlign = "center";
                ctx.fillStyle = l.fresh ? "rgba(255, 244, 214, 0.92)" : "rgba(247, 236, 212, 0.52)";
                const label = l.text.length > 14 ? l.text.slice(0, 14) + "…" : l.text;
                ctx.fillText(label, 0, h * 0.55 + 15);
            }
            ctx.restore();
        }

        render(dt) {
            const ctx = this.ctx;
            if (!ctx) return;
            this.time += dt;
            const now = performance.now();

            // 自动连放编排
            if (now < this.showEndAt && now >= this.nextAutoAt) {
                const isHeart = Math.random() < 0.22;
                this.launchTo(
                    this.width * (0.16 + Math.random() * 0.68),
                    this.height * (0.14 + Math.random() * 0.34),
                    isHeart ? "heart" : undefined
                );
                this.nextAutoAt = now + (REDUCED ? 1400 : 620 + Math.random() * 750);
            }

            // 清空并绘制极微弱余晖（保持底下的 WebGL 星空通透！）
            ctx.clearRect(0, 0, this.width, this.height);

            // 1. 天空环境反光
            for (let i = this.flashes.length - 1; i >= 0; i--) {
                const f = this.flashes[i];
                f.alpha -= dt * 0.9;
                if (f.alpha <= 0) { this.flashes.splice(i, 1); continue; }
                const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
                g.addColorStop(0, f.color);
                g.addColorStop(1, "rgba(0,0,0,0)");
                ctx.save();
                ctx.globalAlpha = f.alpha * 0.45;
                ctx.globalCompositeOperation = "lighter";
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            // 2. 漂浮孔明灯
            for (let i = 0; i < this.lanterns.length; i++) {
                this._drawLantern(ctx, this.lanterns[i], dt);
            }

            // 3. 升空火箭
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            for (let i = this.rockets.length - 1; i >= 0; i--) {
                const r = this.rockets[i];
                r.t += dt;
                r.x += r.vx * dt;
                r.y += r.vy * dt;
                r.vy += r.gravity * dt;
                r.trail.push({ x: r.x, y: r.y });
                if (r.trail.length > 10) r.trail.shift();

                if (r.trail.length > 1) {
                    const first = r.trail[0];
                    const grad = ctx.createLinearGradient(r.x, r.y, first.x, first.y);
                    grad.addColorStop(0, "rgba(255, 248, 224, 0.95)");
                    grad.addColorStop(1, "rgba(242, 184, 98, 0)");
                    ctx.strokeStyle = grad;
                    ctx.lineWidth = 2.2;
                    ctx.beginPath();
                    ctx.moveTo(r.trail[0].x, r.trail[0].y);
                    for (let j = 1; j < r.trail.length; j++) ctx.lineTo(r.trail[j].x, r.trail[j].y);
                    ctx.stroke();
                }

                if (r.t >= r.duration) {
                    this._explode(r.x, r.y, r.style, r.palette);
                    this.rockets.splice(i, 1);
                }
            }

            // 4. 烟花粒子拖尾 + 光学辉光
            for (let i = this.particles.length - 1; i >= 0; i--) {
                const p = this.particles[i];
                p.px = p.x;
                p.py = p.y;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                const dFactor = Math.pow(p.drag, dt * 60);
                p.vx *= dFactor;
                p.vy = p.vy * dFactor + p.gravity * dt;
                p.life -= p.decay * dt;

                if (p.life <= 0) {
                    this.particles.splice(i, 1);
                    continue;
                }

                const shimmer = p.crackle && p.life < 0.45
                    ? (Math.sin(this.time * 42 + p.twinkle) > 0.2 ? 1.4 : 0.15)
                    : 1;
                const alpha = clamp(p.life * shimmer, 0, 1);

                // 长尾迹线段
                ctx.globalAlpha = alpha * 0.82;
                ctx.strokeStyle = p.color;
                ctx.lineWidth = Math.max(1, p.size * p.life * 0.85);
                ctx.lineCap = "round";
                ctx.beginPath();
                ctx.moveTo(p.px - p.vx * 0.032, p.py - p.vy * 0.032);
                ctx.lineTo(p.x, p.y);
                ctx.stroke();

                // 核心亮点
                ctx.globalAlpha = alpha;
                ctx.fillStyle = "#fffdf6";
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size * 0.45 * p.life, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
    }

    global.YearbookUniverse = {
        CosmosShaderEngine,
        MoodAtmosphereEngine,
        FireworksLanternEngine,
        MOOD_PALETTES,
        INITIAL_QUALITY,
        detectInitialQuality
    };
})(window);
