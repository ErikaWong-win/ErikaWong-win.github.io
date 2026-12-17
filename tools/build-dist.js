#!/usr/bin/env node
/**
 * 精简静态发布构建脚本（零依赖，仅用 Node 内置模块）
 * ------------------------------------------------------------------
 * 用法：npm run build
 * 输出：dist/（可直接部署至 腾讯云 EdgeOne Pages / Cloudflare Pages / 阿里云 OSS / 腾讯云 COS）
 *
 * 作用：
 * 1. 自动剔除 images/ 根目录里未直接加载的 ~800 MB 原始相机大图，只保留轻量高清 WebP（images/album/）、
 *    缩略图（images/thumbs/）和手账本（images/journal/）。
 * 2. 自动扫描 config.js 与页面源码中的图片引用：若有新上传但尚未生成 WebP 的引用图片，自动兜底拷贝进 dist/，
 *    确保线上零 404。
 * 3. 自动剔除仅本地使用的后台与工具（admin.html、server/、tools/、*.bak、.git 等）。
 * 4. 生成 Cloudflare Pages 兼容的 _headers 缓存规则，并校验单文件不超过 EdgeOne/CF 的 25 MiB 上限。
 */
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");
const MAX_SINGLE_FILE_BYTES = 25 * 1024 * 1024; // 25 MiB（EdgeOne Pages / Cloudflare Pages 单文件上限）

// 根目录直接发布的文件
const ROOT_FILES = [
    "index.html",
    "journal.html",
    "yearbook.html",
    "celebration.html",
    "CNAME"
];

// 完整复制的静态资源目录（会过滤掉管理后台文件与备份文件）
const STATIC_DIRS = [
    "css",
    "js",
    "fonts",
    "vendor",
    "audio",
    path.join("images", "album"),
    path.join("images", "thumbs"),
    path.join("images", "journal")
];

// 排除仅本地管理后台与临时备份文件
const EXCLUDED_REL_PATHS = new Set([
    "css/admin.css",
    "js/admin.js"
]);

function isExcludedFile(relPosix) {
    if (EXCLUDED_REL_PATHS.has(relPosix)) return true;
    if (relPosix.endsWith(".bak")) return true;
    const base = path.posix.basename(relPosix);
    if (base === ".DS_Store" || base === "Thumbs.db") return true;
    return false;
}

function toPosix(p) {
    return p.split(path.sep).join("/");
}

function copyFileSafe(srcAbs, dstAbs) {
    fs.mkdirSync(path.dirname(dstAbs), { recursive: true });
    fs.copyFileSync(srcAbs, dstAbs);
}

function copyDirRecursive(relDir) {
    const srcRoot = path.join(ROOT, relDir);
    if (!fs.existsSync(srcRoot)) return;
    const entries = fs.readdirSync(srcRoot, { withFileTypes: true });
    for (const entry of entries) {
        const relChild = path.join(relDir, entry.name);
        const relPosix = toPosix(relChild);
        if (entry.isDirectory()) {
            copyDirRecursive(relChild);
        } else if (entry.isFile()) {
            if (isExcludedFile(relPosix)) continue;
            copyFileSafe(path.join(ROOT, relChild), path.join(DIST, relChild));
        }
    }
}

function loadAlbumPhotoMap() {
    const albumJs = path.join(ROOT, "js", "album-photos.js");
    if (!fs.existsSync(albumJs)) return {};
    try {
        const src = fs.readFileSync(albumJs, "utf8");
        const fn = new Function(src + "\nreturn typeof ALBUM_PHOTOS !== 'undefined' ? ALBUM_PHOTOS : {};");
        return fn() || {};
    } catch (err) {
        console.warn("[build] 读取 js/album-photos.js 失败，将保守扫描原图:", err.message);
        return {};
    }
}

/**
 * 兜底检查：如果 config.js 或前端代码中引用了 images/<file> 原图，
 * 且 ALBUM_PHOTOS 中没有对应的 WebP 映射，则自动把该文件拷贝进 dist/images/，防止漏图 404。
 */
function copyUnmappedReferencedImages(albumMap) {
    const scanFiles = [
        "js/config.js",
        "index.html",
        "journal.html",
        "yearbook.html",
        "celebration.html",
        "js/journal.js",
        "js/yearbook.js",
        "js/script.js",
        "js/album.js",
        "js/cinema-hero.js"
    ];

    const rawRefs = new Set();
    const imgRe = /["'](images\/[^"'\s)]+\.(?:jpg|jpeg|png|webp|gif|svg|avif))["']/gi;
    for (const rel of scanFiles) {
        const abs = path.join(ROOT, rel);
        if (!fs.existsSync(abs)) continue;
        const text = fs.readFileSync(abs, "utf8");
        let m;
        while ((m = imgRe.exec(text)) !== null) {
            rawRefs.add(m[1]);
        }
    }

    const copiedFallback = [];
    const missingRefs = [];

    for (const ref of Array.from(rawRefs).sort()) {
        // 已整体复制的子目录跳过
        if (ref.startsWith("images/album/") || ref.startsWith("images/thumbs/") || ref.startsWith("images/journal/")) {
            const target = path.join(DIST, ref);
            if (!fs.existsSync(target)) missingRefs.push(ref);
            continue;
        }
        // 已存在 WebP 映射且映射目标已存在于 dist/ -> 跳过大原图
        const mapped = albumMap[ref];
        if (mapped && mapped[2] && fs.existsSync(path.join(DIST, mapped[2]))) {
            continue;
        }
        // 未映射的引用原图 -> 兜底复制进 dist/
        const srcAbs = path.join(ROOT, ref);
        if (fs.existsSync(srcAbs)) {
            copyFileSafe(srcAbs, path.join(DIST, ref));
            copiedFallback.push(ref);
        } else {
            // 若原图不存在但缩略图存在，不视为缺失（前端会自动回退）
            const thumbRel = "images/thumbs/" + path.posix.basename(ref);
            if (!fs.existsSync(path.join(DIST, thumbRel))) {
                missingRefs.push(ref);
            }
        }
    }

    return { copiedFallback, missingRefs };
}

function writePlatformHeaders() {
    // Cloudflare Pages 兼容缓存规则（EdgeOne Pages 使用根目录 edgeone.json）
    const headersContent = [
        "/*",
        "  X-Content-Type-Options: nosniff",
        "  Referrer-Policy: strict-origin-when-cross-origin",
        "",
        "/images/*",
        "  Cache-Control: public, max-age=2592000, stale-while-revalidate=86400",
        "",
        "/fonts/*",
        "  Cache-Control: public, max-age=31536000, immutable",
        "",
        "/vendor/*",
        "  Cache-Control: public, max-age=31536000, immutable",
        "",
        "/audio/*",
        "  Cache-Control: public, max-age=2592000",
        "",
        "/*.html",
        "  Cache-Control: public, max-age=300, must-revalidate",
        ""
    ].join("\n");
    fs.writeFileSync(path.join(DIST, "_headers"), headersContent, "utf8");
}

function dirStats(dirAbs) {
    let files = 0;
    let bytes = 0;
    let largest = { rel: "", bytes: 0 };
    const oversized = [];

    function walk(cur) {
        for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
            const abs = path.join(cur, entry.name);
            if (entry.isDirectory()) {
                walk(abs);
            } else if (entry.isFile()) {
                const sz = fs.statSync(abs).size;
                const rel = toPosix(path.relative(dirAbs, abs));
                files++;
                bytes += sz;
                if (sz > largest.bytes) largest = { rel, bytes: sz };
                if (sz > MAX_SINGLE_FILE_BYTES) oversized.push({ rel, bytes: sz });
            }
        }
    }
    if (fs.existsSync(dirAbs)) walk(dirAbs);
    return { files, bytes, largest, oversized };
}

function mb(bytes) {
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
}

function main() {
    const t0 = Date.now();
    // 1. 清空旧 dist/
    fs.rmSync(DIST, { recursive: true, force: true });
    fs.mkdirSync(DIST, { recursive: true });

    // 2. 复制根目录前端入口文件
    for (const rel of ROOT_FILES) {
        const src = path.join(ROOT, rel);
        if (fs.existsSync(src)) {
            copyFileSafe(src, path.join(DIST, rel));
        }
    }

    // 3. 复制精简静态资源目录（不含 images/ 根目录 800MB 原始大图）
    for (const relDir of STATIC_DIRS) {
        copyDirRecursive(relDir);
    }

    // 4. 检查未进 ALBUM_PHOTOS 索引的引用图片并自动兜底
    const albumMap = loadAlbumPhotoMap();
    const { copiedFallback, missingRefs } = copyUnmappedReferencedImages(albumMap);

    // 5. 生成平台缓存规则
    writePlatformHeaders();

    // 6. 统计与体积校验
    const distInfo = dirStats(DIST);
    const rawImagesRootBytes = fs.existsSync(path.join(ROOT, "images"))
        ? fs.readdirSync(path.join(ROOT, "images"), { withFileTypes: true })
            .filter((e) => e.isFile())
            .reduce((sum, e) => sum + fs.statSync(path.join(ROOT, "images", e.name)).size, 0)
        : 0;

    console.log("========================================");
    console.log("  精简发布构建完成 -> dist/");
    console.log("========================================");
    console.log("输出文件数 :", distInfo.files);
    console.log("输出总大小 :", mb(distInfo.bytes), "(已剔除原图约 " + mb(rawImagesRootBytes) + ")");
    console.log("最大单文件 :", distInfo.largest.rel, "(" + mb(distInfo.largest.bytes) + ")");
    console.log("兜底复制图 :", copiedFallback.length ? copiedFallback.join(", ") : "无（所有引用图片均已走 WebP/缩略图）");
    console.log("构建耗时   :", (Date.now() - t0) + " ms");

    if (missingRefs.length) {
        console.warn("\n[警告] 以下引用路径在 dist/ 中未找到对应文件：");
        missingRefs.forEach((r) => console.warn("  -", r));
    }

    if (distInfo.oversized.length) {
        console.error("\n[错误] 存在超过 25 MiB 平台上限的单文件，请先压缩：");
        distInfo.oversized.forEach((f) => console.error("  -", f.rel, mb(f.bytes)));
        process.exit(1);
    }
}

main();
