// 临港七夕。灯体预绘一次，烛火、倒影与水纹跟随每盏灯的远近变化。
window.createQixiLake = function (canvas, sizeCanvas, reduced, onFinish) {
    const ctx = canvas.getContext("2d");
    const { sin, cos, PI } = Math;
    // Three near launches and five smaller ones further out, staggered for repeated taps.
    const lanes = [-.285, .29, .01, -.405, .405, -.14, .15, -.03];
    const lights = [];
    let width, height, time = 0, serial = 0;

    // 以莲花与水面接触处为原点，花瓣由后向前叠放。
    const paper = document.createElement("canvas");
    paper.width = 360;
    paper.height = 150;
    const pen = paper.getContext("2d");
    pen.setTransform(3, 0, 0, 3, 180, 150);
    function petal(d, tip, base, depth) {
        const path = new Path2D(d);
        const color = pen.createLinearGradient(0, -depth, 0, 0);
        color.addColorStop(0, tip);
        color.addColorStop(.55, "#ffae56");
        color.addColorStop(1, base);
        pen.fillStyle = color;
        pen.fill(path);
        pen.lineWidth = .75;
        pen.strokeStyle = "#fff2ab";
        pen.stroke(path);
    }
    for (const side of [-1, 1]) {
        pen.save();
        pen.scale(side, 1);
        petal("M0 -4 Q-7 -25 22 -41 Q31 -10 0 -4Z", "#ff8254", "#e55535", 41);
        petal("M1 -1 Q15 -27 46 -31 Q40 -4 1 -1Z", "#ff8665", "#cd4030", 31);
        petal("M0 -5 Q25 -21 56 -17 Q32 2 0 -5Z", "#ffdc88", "#ef6044", 17);
        pen.restore();
    }
    petal("M-27 -13 Q0 -28 27 -13 Q22 -1 0 -1 Q-22 -1 -27 -13Z", "#ffffc5", "#ed7934", 20);
    for (const side of [-1, 1]) {
        pen.save();
        pen.scale(side, 1);
        petal("M0 -2 Q7 -24 33 -25 Q27 -2 0 -2Z", "#fff5a9", "#ce3b38", 25);
        petal("M0 -1 Q16 -14 43 -9 Q28 1 0 -1Z", "#ffa679", "#c7343d", 10);
        pen.restore();
    }
    petal("M-16 -3 Q-12 -15 0 -23 Q12 -15 16 -3 Q0 2 -16 -3Z", "#fff3ae", "#f25542", 23);

    function glow(x, y, radius, alpha) {
        const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
        light.addColorStop(0, "rgba(255,229,118," + alpha + ")");
        light.addColorStop(.36, "rgba(255,140,35," + alpha * .55 + ")");
        light.addColorStop(1, "rgba(255,94,26,0)");
        ctx.fillStyle = light;
        ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }

    function lantern({ born, lane, seed, far }) {
        const age = reduced ? 1.25 : Math.max(0, time - born);
        const progress = Math.min(1, age / 7);
        const drift = 1 - (far ? .52 : 1) * (1 - progress) ** 2;
        const wave = age * 3.2 + seed;
        const x = width * (.5 + lane * (.8 + .2 * drift) + .012 * sin(wave * .6));
        const y = height * (.775 - .387 * drift + .009 * sin(wave));
        const scale = height / 187 * (1 - .85 * drift);
        const flicker = .93 + .05 * cos(13 * age) + .025 * sin(19 * age);
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        ctx.globalAlpha = Math.min(1, age * 4, (1 - progress) * 6);
        glow(0, -18, 99, .57);

        // 水面把花瓣的镜像切成错落的光斑。
        for (let i = 0; i < 21; i++) {
            const offset = sin(i * 2.7 + wave) * (i * .36 + 2);
            const span = 4 + 9 * (1 + cos(i * 8 - wave * .7));
            const row = i * 2.3 + 1;
            ctx.save();
            ctx.globalAlpha *= (1 - i / 21) * .6;
            ctx.drawImage(paper, 0, 144 - 6 * i, 360, 6, offset - 60, row, 120, 1.8);
            ctx.fillStyle = "#ffe698";
            ctx.fillRect(offset - span / 2, row, span, 1.4);
            ctx.restore();
        }
        for (let i = 0; i < 3; i++) {
            const phase = (age / 2.1 + i / 3) % 1;
            const radius = 28 + 99 * phase;
            ctx.strokeStyle = "rgba(255,219,134," + .48 * sin(PI * phase) + ")";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(-lane * phase * 45, 3 + 5 * phase, radius, .126 * radius, 0, 0, 2 * PI);
            ctx.stroke();
        }

        ctx.rotate(.028 * sin(wave));
        ctx.drawImage(paper, -60, -50, 120, 50);
        glow(0, -28, 43, .82 * flicker);
        ctx.translate(0, -24);
        ctx.scale(1, flicker);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-12, -2, 0, -13, 2 * sin(age * 6), -25);
        ctx.bezierCurveTo(3, -16, 13, -3, 0, 0);
        ctx.fillStyle = "#fffdda";
        ctx.fill();
        ctx.restore();
    }

    function draw() {
        if (!ctx) return;
        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = "#fff3c9";
        for (let i = 0; i < 29; i++) {
            const x = width * ((.17 + i * .618) % 1);
            const y = height * (.04 + .101 * (1 + sin(i * 42)));
            ctx.globalAlpha = .55 + .44 * cos(i * 2 + (reduced ? 0 : time * 2.6));
            ctx.beginPath();
            ctx.arc(x, y, .6 + i % 4 * .23, 0, 2 * PI);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
        lights.slice().sort((a, b) => b.far - a.far).forEach(lantern);
    }

    function resize() {
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        if (ctx) sizeCanvas(ctx, width, height);
        draw();
    }

    resize();
    return {
        resize,
        release() {
            if (lights.length >= lanes.length) lights.shift();
            time = performance.now() / 1000;
            const slot = serial % lanes.length;
            lights.push({ born: time, lane: lanes[slot], far: slot >= 3, seed: serial++ * 1.8 });
            draw();
        },
        frame(now) {
            time = now;
            const lifetime = reduced ? 3 : 7;
            while (lights.length && time - lights[0].born >= lifetime) lights.shift();
            if (!lights.length) onFinish();
            else if (!reduced) draw();
        }
    };
};
