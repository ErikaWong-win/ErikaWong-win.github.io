/**
 * 日期模型自检（零依赖）
 * 用法：node tools/date-check.js
 *
 * 约定：D+N，告白当天 D+0；一周年当天正好 D+365。
 */
"use strict";

const DAY_MS = 24 * 60 * 60 * 1000;

function parseDate(str) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || ""));
    if (!m) return new Date(NaN);
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function dayDiff(from, to) {
    const a = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
    const b = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
    return Math.round((b - a) / DAY_MS);
}

const START = parseDate("2026-03-13");
const cases = [
    ["2026-03-13", 0, "告白当天 = D+0"],
    ["2026-03-14", 1, "第二天 = D+1"],
    ["2026-11-18", 250, "今天 = D+250"],
    ["2027-03-12", 364, "一周年前一天"],
    ["2027-03-13", 365, "一周年当天 = D+365"],
    ["2028-03-13", 731, "两周年（2028 是闰年）"]
];

let failed = 0;
for (const [date, expected, label] of cases) {
    const actual = dayDiff(START, parseDate(date));
    const ok = actual === expected;
    if (!ok) failed++;
    console.log(`${ok ? "OK  " : "FAIL"}  ${date}  D+${actual}（期望 ${expected}）  ${label}`);
}

// 周年日必须能解析成一个合法日期
const anniv = parseDate("2027-03-13");
if (isNaN(anniv.getTime())) {
    failed++;
    console.log("FAIL  一周年日期解析失败");
}

// ==================== 年度总结（yearbook）口径 ====================
console.log("\n年度总结口径：");
const yearCases = [
    ["2026-02-28", "2026-12-31", 306, "初见 → 跨年"],
    ["2026-03-13", "2026-12-31", 293, "告白 → 跨年（年报里的“在一起 N 天”）"],
    ["2027-01-01", "2027-12-31", 364, "2027 全年（不是闰年）"]
];
for (const [from, to, expected, label] of yearCases) {
    const actual = dayDiff(parseDate(from), parseDate(to));
    const ok = actual === expected;
    if (!ok) failed++;
    console.log(`${ok ? "OK  " : "FAIL"}  ${from} → ${to}  ${actual} 天（期望 ${expected}）  ${label}`);
}

// 跨年夜倒计时：23:59:50 → 00:00:00 应剩 10 秒
const beforeMidnight = new Date(2026, 11, 31, 23, 59, 50);
const midnight = new Date(2027, 0, 1, 0, 0, 0);
const left = Math.round((midnight - beforeMidnight) / 1000);
if (left !== 10) {
    failed++;
    console.log(`FAIL  跨年夜倒计时剩余秒数应为 10，实际 ${left}`);
} else {
    console.log("OK    跨年夜倒计时 23:59:50 → 00:00:00 剩 10 秒");
}

if (failed > 0) {
    console.error(`\n${failed} 项检查未通过`);
    process.exit(1);
}
console.log("\n全部日期检查通过 ✅");
