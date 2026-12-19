/* 花园跨页。画笔和纸上的颜色共用一条轨迹，笔尖为局部坐标的原点。 */
(() => {
    "use strict";

    const clamp = x => Math.max(0, Math.min(1, x));
    const lerp = (a, b, t) => a + (b - a) * t;
    const ease = x => x * x * (3 - 2 * x);
    const ramp = (a, b, x) => ease(clamp((x - a) / (b - a)));
    const tau = Math.PI * 2;
    function randomSequence(seed) {
        return () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
    }
    function surface(w, h) {
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(w);
        canvas.height = Math.ceil(h);
        return canvas;
    }

    // 对着两套本地手写字形描出的笔心。坐标以 150 单位的 em 方格为准，
    // 每条折线是一次落笔，分开的轮廓保留原笔顺与提按，行草连笔则一气写完。
    const headingPaths = {
        "蕊": [[38,38,54,32,94,36],[43,19,52,47],[85,15,76,36,67,49],[42,64,37,83],[55,73,69,85,92,85,84,68],[58,57,69,64],[91,57,104,63],[25,115,23,135],[37,122,47,138,65,140,65,122],[42,105,49,113],[61,102,68,109],[77,116,77,131],[88,125,103,139,124,135,115,119],[89,105,96,114],[106,102,127,115]],
        "你": [[54,31,38,64,12,98],[43,71,42,126],[88,22,74,52,56,73],[80,54,120,51,103,70],[94,74,92,132,75,127],[67,86,59,114],[117,97,133,112]],
        "的": [[55,29,24,67],[29,75,31,116],[34,63,68,55,60,113,51,107],[40,80,52,77],[34,108,58,102],[106,16,89,52,75,68],[94,58,128,53,118,119,105,139,87,130],[83,80,98,88]],
        "花": [[40,46,56,42,103,41],[53,18,58,60],[94,14,86,46,69,69],[62,61,37,98,13,127],[51,92,48,138],[80,66,80,118,96,136,133,136,132,108],[107,70,84,94,63,115]],
        "园": [[39,36,35,123],[46,24,70,17,112,28,114,128,103,136,88,127],[60,43,90,41],[48,67,91,61],[62,69,57,89,48,100],[75,65,79,91,93,97,93,78],[48,118,96,115]],
        "长": [[85,24,51,52],[18,74,73,55,104,56],[50,18,45,132,65,111],[58,64,93,97,134,119]],
        "好": [[50,29,29,82,63,119],[12,71,57,56],[61,57,46,89,16,115],[81,35,111,32,94,52],[95,56,102,97,96,127,76,119],[66,81,94,71,138,71]],
        "了": [[46,27,102,22,80,42],[77,44,86,69,82,112,58,132,44,116]],
        "以": [[22,58,35,83,34,111,24,128,60,82],[57,44,70,54],[105,44,95,79,72,111,44,131],[98,107,118,120,125,134]],
        "上": [[58,28,66,39,61,116],[62,67,88,61,96,66],[12,126,53,115,110,114,137,119]],
        "种": [[60,20,33,38],[17,67,46,54,75,52],[50,45,48,78,46,125],[47,58,34,84,12,108],[48,72,67,81],
            [76,52,85,82],[77,53,105,45,132,50,124,73],[85,78,108,73,128,74],[100,14,102,73,101,144]],
        "，": [[69,96,76,110,71,136]],
        "汇": [[41,22,56,37],[15,57,31,66],[22,121,29,134,32,114,50,75],[72,34,101,30,120,32],[68,40,69,89,63,122,100,116,133,123]],
        "聚": [[29,21,70,15],[40,24,36,59],[40,33,54,31],[37,44,52,42],[17,67,38,57,71,50],
            [62,16,63,66],[82,21,99,22,88,43,69,59],[76,32,97,49,133,60],
            [85,58,70,65,39,78],[59,79,24,112],[67,68,70,100,68,143],[65,96,49,114,32,126],
            [99,70,97,76,78,88],[72,85,91,100,106,112,90,116]],
        "成": [[48,61,75,50,96,50],[36,63,36,94,27,116,13,133],[39,84,65,79,58,108,52,117,41,108],
            [73,14,80,66,98,106,125,136,133,130,132,110],[106,73,92,104,67,128],[92,25,106,35]],
        "了": [[48,26,86,18,102,23,78,41],[72,40,83,66,84,94,73,121,60,133,43,117]],
        "我": [[60,30,31,54],[18,81,51,64,87,58,104,60],[49,55,53,98,47,128,37,136,25,120],[19,109,42,94,71,72],
            [69,15,76,65,98,116,124,139,131,121],[100,76,89,100,60,127],[89,30,99,42]],
        "们": [[59,19,41,51,15,83],[44,70,40,104,43,130],[72,33,84,44],[97,37,117,35,129,44,129,107,123,132,100,123]],
        "这": [[70,18,83,34],[54,51,79,44,110,41],[87,50,80,75,65,94,41,109],[64,64,89,84,104,103],
            [28,28,43,40],[12,76,35,68,30,89,35,106,49,119],[19,131,42,119,93,132,116,133,139,123]],
        "一": [[15,82,30,83,73,77,119,76,135,80]],
        "年": [[56,12,43,36,23,53],[61,29,85,25,100,25],[58,61,74,55,94,55],[50,50,50,84],
            [14,94,49,86,100,81,135,83],[77,35,79,75,76,145]]
    };
    const scriptPaths = {
        "八":[[44,70,18,103],[65,66,83,79,99,98,133,109]],
        "月":[[54,57,52,103,43,129,36,124],[51,47,102,40,111,53,109,130,86,119],[64,68,92,68],[58,97,101,84]],
        "小":[[76,47,82,60,81,122,60,112],[66,90,36,112,19,105],[103,91,128,107]],
        "情":[[23,65,11,83],[36,39,34,133],[38,62,55,55],[71,49,122,40],[75,65,114,57],[93,23,91,80],[64,88,109,78,140,75],[85,100,86,141],[89,98,113,90,112,143,102,142],[89,108,108,102],[89,126,112,118]],
        "书":[[28,54,88,51,71,76],[24,83,97,71,108,84,99,108,91,101],[56,30,61,147],[113,46,124,51]],
        "里":[[37,51,54,89],[49,45,109,42,98,85],[50,71,95,65],[55,88,98,84],[78,58,78,122],[40,109,100,103],[39,130,108,125]],
        "发":[[46,52,27,80,104,55],[82,35,57,93,33,130],[73,84,94,78,80,107,64,121],[72,95,102,129,130,141],[115,44,125,43]],
        "芽":[[21,46,123,40],[55,28,63,56],[103,25,82,61],[54,68,104,60],[70,72,36,96,111,83],[88,75,91,141,77,139],[84,97,48,126]],
        "到":[[13,40,80,32],[68,40,25,71,70,59],[71,55,81,62],[26,94,70,82],[57,71,55,105],[76,94,37,122],[114,49,106,70,99,54],[134,22,132,150]],
        "冬":[[54,39,38,56],[45,57,81,37,43,103,11,124],[40,74,85,79,125,95,139,94],[62,100,69,125],[69,134,82,141]],
        "天":[[34,49,78,42],[23,86,65,74,103,72],[49,51,57,76,45,111,27,126],[73,90,97,121,132,138]],
        "开":[[41,32,114,23],[21,76,85,55,126,55],[62,47,59,93,34,126],[91,37,88,144]],
        "成":[[20,70,94,56],[26,76,28,110,15,124],[31,92,62,82,46,120],[55,20,68,49,91,104,130,151,134,139],[100,81,87,107,67,126],[100,33,115,33]],
        "满":[[24,53,40,59],[24,77,36,98],[46,89,31,129],[58,65,126,55],[71,42,80,73],[112,36,95,74],[61,85,116,76],[63,102,66,132],[65,98,120,91,115,135,103,138],[89,81,75,124],[83,106,96,114],[105,92,94,122],[108,105,115,111]],
        "你": [[58,48,33,75,10,97],[43,85,40,111,42,130],[87,39,74,60,62,86],[72,76,102,68,130,62,111,79],
            [97,79,104,87,101,134,87,124],[78,104,65,122],[119,101,139,115]],
        "的": [[52,50,23,76],[15,80,24,104,35,128],[43,81,65,79,58,129,48,122,35,126],[34,103,54,98],
            [108,35,103,51,80,86],[76,86,102,83,132,77,126,108,118,139,104,132],[90,101,104,110]],
        "勇": [[48,32,73,33,107,23,89,46],[76,40,88,49],[55,57,61,91],[55,58,90,49,113,49,110,95],
            [65,69,99,66],[66,81,101,77],[87,49,84,91],[48,109,93,101,118,103,99,145,85,133],[98,93,72,123,50,145,28,149]],
        "敢": [[31,31,61,24,43,51],[10,64,38,57,67,49],[31,72,29,117],[35,86,54,78],[33,98,52,90],[4,128,33,118,60,103],
            [53,63,56,89,53,143],[105,23,93,42,74,65],[70,68,93,67,127,56],[103,74,102,86,91,106,75,117],[79,86,101,96,121,118,144,126]],
        "笃": [[40,39,28,58],[37,52,70,41],[55,52,59,64],[80,31,87,42,81,52],[86,48,118,38],[98,46,97,62],
            [50,79,90,75,79,100],[69,87,52,111,86,101,106,97,109,137,98,135],[32,133,66,126,102,119]],
        "定": [[65,26,71,50],[39,58,21,76],[46,57,91,50,119,51,99,63],[45,81,83,70],[72,76,72,118],
            [80,98,99,89],[53,91,38,115,19,131],[47,113,72,121,102,142,131,149]],
        "当": [[72,37,78,74],[33,67,43,63,67,53],[103,48,118,53],[48,86,88,76,114,83,102,132],[49,110,98,102],[51,132,96,124,102,132]],
        "遇": [[49,46,60,79],[49,39,102,35,114,40,101,75],[72,59,96,53],[59,79,99,73],[46,92,56,116],
            [41,95,88,85,114,86,107,125],[81,46,84,103,63,108,99,94],[98,97,105,102],
            [13,54,23,62],[12,87,20,95,27,117,36,123],[15,130,40,133,83,130,125,138,138,137]],
        "—": [[36,77,119,79]],
        "两": [[21,58,100,50,129,51],[30,81,36,115],[29,85,83,71,122,75,114,121,95,114],[69,61,66,78,49,102],
            [61,90,78,95],[99,61,92,85,79,108],[96,89,113,92]],
        "束": [[20,54,79,49,122,50],[34,72,50,101],[36,76,110,65,96,100],[52,100,92,92],[71,29,81,41,75,141,56,127],[76,96,48,121,23,143],[91,109,113,128,130,138]],
        "光": [[59,31,64,70],[30,55,36,64,59,51],[92,47,81,57],[18,86,50,76,94,69],[62,83,30,114,13,134],[67,95,66,134,78,143,119,142,128,130]],
        "在": [[45,56,109,51],[98,29,68,71,42,108,15,136],[45,87,52,103,47,147],[72,97,116,89],[99,82,100,118],[69,126,112,119,134,122]],
        "2": [[13,76,29,59,45,53,53,65,25,95,22,112,71,115]], "0": [[26,55,14,73,18,102,27,115,36,92,34,66,26,55]],
        "6": [[53,53,34,55,15,73,12,96,21,108,43,102,58,92,52,79,33,82,25,103]],
        "交": [[61,29,74,52],[25,66,96,49],[68,63,43,84,29,94],[80,75,103,67],[81,85,59,121,42,134,21,139],[54,100,79,116,100,137,129,145]],
        "照": [[38,52,32,91],[30,40,59,37,56,99],[36,70,55,61],[24,106,53,86],[76,50,123,45,104,91,92,79],
            [101,59,72,92],[77,94,84,110],[94,96,124,92,113,106,84,110],[45,120,20,138],[57,123,63,138],[79,123,90,136],[108,122,128,138]],
        "亮": [[62,25,68,42],[31,49,96,41],[42,64,50,83],[45,66,82,60,71,77,48,84],[26,97,10,114],
            [36,96,91,84,113,91,89,95],[56,103,44,114,25,150],[60,101,66,138,80,149,131,148,135,141]],
        "山": [[73,56,76,100],[24,89,34,116,47,117,82,103,106,103],[124,73,117,110,109,107]],
        "海": [[10,53,31,49],[13,67,23,99,22,132,36,104],[91,28,78,55],[90,54,125,43],[84,67,62,114,62,126,125,121],
            [81,72,122,69,106,145,97,139],[45,99,105,92,140,96],[97,78,102,92],[99,100,114,110]],
        "、": [[18,101,43,114,49,131]], "个": [[73,35,56,52,28,85],[75,48,98,61,123,68],[70,64,75,72,70,143]],
        "家": [[52,31,65,45],[24,54,13,80],[38,53,95,41,123,49,94,58],[46,72,81,65,38,96],[56,88,71,93,75,111,69,144,55,139],
            [57,101,28,124],[62,101,50,129,38,143],[107,74,87,94],[84,90,112,128,137,137]],
        "庭": [[60,24,75,44],[17,51,92,42,121,42],[47,63,24,108,14,146],[98,62,70,72],[74,87,111,80],[86,66,88,99],[69,109,103,100],
            [48,78,60,76,53,102,65,109,54,132],[33,120,64,124,92,132,131,144]],
        "和": [[68,40,29,53],[13,85,58,70,72,70],[55,61,65,67,59,133,46,122],[59,74,34,109,17,126],[57,85,82,90],
            [90,68,100,98],[94,71,135,65,121,87,100,94]],
        "起": [[25,58,66,48],[53,27,47,72],[11,82,74,71],[51,81,51,111],[52,97,78,89],[33,91,8,120],[31,108,50,112,104,142,142,147],
            [92,55,124,45,108,69],[90,79,114,70],[89,68,89,100,98,105,129,103]],
        "奔": [[23,68,91,55],[50,26,54,40,25,118,7,135],[70,70,88,84,116,126,141,134],[41,103,77,92],
            [60,83,67,114],[36,131,91,114],[49,114,52,144],[79,108,80,144]],
        "赴": [[21,64,64,57],[42,34,47,81],[14,90,69,78],[46,88,46,120],[56,101,74,96],[28,100,16,121,2,134],
            [34,113,51,122,94,129,123,142,145,142],[103,28,109,38,104,133],[94,78,118,77,137,81]],
        "未": [[39,55,87,48],[30,84,103,70],[72,28,78,41,70,143,56,131],[66,82,35,117,12,141],[88,92,117,118,135,121]],
        "来": [[39,50,96,42],[44,66,52,75,83,56],[96,61,76,85],[24,99,111,80],[70,27,76,41,71,145,61,133],
            [65,99,43,130,25,143],[79,97,94,105,113,132,128,137]],
        "。": [[43,119,35,124,37,136,50,136,52,127,43,119]],
        "上": [[46,46,60,67,64,112],[80,80,113,73],[23,116,103,110,126,114]],
        "，": [[79,104,83,119,64,147]],
        "汇": [[18,42,36,45],[19,64,30,109],[56,96,21,134],[73,75,122,64],[103,73,103,106,74,110,132,108]],
        "了": [[35,60,52,65,108,43,73,69],[73,67,81,96,76,134,57,128]],
        "我": [[66,44,35,56],[12,86,68,65,112,60],[57,61,58,135,38,125],[19,113,70,86],[78,20,92,89,125,145],[111,81,80,106],[122,42,139,46]],
        "们": [[53,44,17,82],[46,77,43,128],[80,46,70,55],[97,55,128,53,127,130,115,123],[68,69,72,75,69,124]],
        "一": [[18,84,42,91,98,81,134,86]],
        "这": [[74,32,82,56],[46,78,107,64],[90,75,78,104,54,120],[61,87,101,120],[19,40,26,51],[8,69,22,111,35,121],[9,127,31,134,79,129,136,138]]
    };


    // 用弧长采样，笔速不受相邻控制点的疏密影响。
    function path(points, soft = true) {
        const nodes = [];
        let length = 0;
        function push(x, y) {
            const last = nodes[nodes.length - 1];
            if (last) length += Math.hypot(x - last.x, y - last.y);
            nodes.push({x, y, length});
        }
        push(points[0], points[1]);
        for (let i = 0; i < points.length - 2; i += 2) {
            const n = soft ? 16 : 1;
            function coord(j, t) {
                const from = points[j], to = points[j+2];
                const a = (to - (points[j-2] ?? from)) * .45;
                const b = ((points[j+4] ?? to) - from) * .45;
                return lerp(from, to, ease(t)) + t * (1-t) * (a * (1-t) - b * t);
            }
            for (let k = 1; k <= n; k++) push(coord(i, k/n), coord(i+1, k/n));
        }
        function at(t) {
            const d = clamp(t) * length;
            let lo = 0, hi = nodes.length - 1;
            while (hi - lo > 1) {
                const mid = (hi + lo) >> 1;
                if (nodes[mid].length < d) lo = mid; else hi = mid;
            }
            const a = nodes[lo], b = nodes[hi];
            const f = (d - a.length) / (b.length - a.length || 1);
            return { x:lerp(a.x,b.x,f), y:lerp(a.y,b.y,f), angle:Math.atan2(b.y-a.y, b.x-a.x) };
        }
        return { nodes, length, at };
    }

    // 字形只栅格化一次。把每一个有墨的像素投影到离它最近的一段笔心上，
    // 记录墨迹抵达时间。提笔移动时没有墨迹，交叉处优先显示较早的一笔。
    function prepareGlyph(ch, title, size, color) {
        const face = title ? "Journal" : "LongCang";
        const lines = (title ? headingPaths[ch] : scriptPaths[ch] || headingPaths[ch]) || [[12,45,74,70,137,102]];
        const em = Math.ceil(size);
        const pad = Math.ceil(em * .15);
        const tile = surface(em + 2*pad, em + 2*pad);
        const ctx = tile.getContext("2d", {willReadFrequently:true});
        ctx.textBaseline = "middle";
        ctx.font = em + 'px "' + face + '", JournalPen, cursive';
        ctx.fillStyle = color;
        ctx.fillText(ch, pad, pad + em/2);
        const pixels = ctx.getImageData(0,0,tile.width,tile.height);
        const alpha = new Uint8Array(pixels.data.length/4);
        const arrival = new Float32Array(alpha.length);
        const paths = [];
        let units = 0;
        for (const line of lines) {
            const stroke = path(line, false);
            const duration = 24 + stroke.length;
            paths.push({stroke, start:units, duration});
            units += duration + 16;
        }
        const segments = [];
        for (const {stroke, start, duration} of paths) {
            stroke.nodes.slice(1).forEach((b, i) => {
                const a = stroke.nodes[i];
                const dx = b.x-a.x, dy = b.y-a.y;
                segments.push({a, dx, dy, len2:dx*dx+dy*dy || 1,
                    t:(start + duration*a.length/stroke.length)/units,
                    dt:duration*(b.length-a.length)/stroke.length/units});
            });
        }
        for (let i=0; i<alpha.length; i++) {
            alpha[i] = pixels.data[4*i+3];
            if (!alpha[i]) continue;
            const x = (i % tile.width + .5 - pad)*150/em;
            const y = (Math.floor(i / tile.width) + .5 - pad)*150/em;
            let nearest = Infinity;
            for (const s of segments) {
                const rx = x-s.a.x, ry = y-s.a.y;
                const u = clamp((rx*s.dx+ry*s.dy)/s.len2);
                const d = (rx-s.dx*u)**2 + (ry-s.dy*u)**2;
                if (d + 2 < nearest) {
                    nearest = d;
                    arrival[i] = s.t + s.dt*u;
                }
            }
        }
        function tip(fraction) {
            const time = fraction*units;
            let index=0;
            while (index+1<paths.length && paths[index+1].start<=time) index++;
            const p=paths[index];
            const t = (time-p.start) / p.duration;
            if (t>1 && paths[index+1]) {
                const a=p.stroke.at(1), b=paths[index+1].stroke.at(0);
                const f=ease(clamp((time-p.start-p.duration)/16));
                return {x:lerp(a.x,b.x,f), y:lerp(a.y,b.y,f)-3*Math.sin(Math.PI*f), pressure:0};
            }
            const point = p.stroke.at(clamp(t));
            point.pressure = t>=1 ? 0 : .22+.65*Math.sin(Math.PI*t)**.6;
            return point;
        }
        function print(target, x, y, f) {
            if (f < 1 || dirty) {
                for (let i=0; i<alpha.length; i++) {
                    if (alpha[i]) pixels.data[4*i+3] = f===1 ? alpha[i] :
                        alpha[i]*clamp((f-arrival[i])*units/11 + .65);
                }
                ctx.putImageData(pixels,0,0);
                dirty = f < 1;
            }
            target.drawImage(tile,Math.round(x)-pad,Math.round(y)-pad);
        }
        let dirty = false;
        return {print, tip, weight:Math.sqrt(units), em};
    }

    const rose = [156,55,79], ochre = [123,85,24], sepia = [82,51,36];
    const mix = (a,b,t) => a.map((v,i)=>Math.round(lerp(v,b[i],t)));
    const rgb = v => "rgb(" + v.join(",") + ")";

    function lettering(w,h,ratio,title,subtitle) {
        const steps = [];
        const narrow = w/h < 1.16;
        const breakAt = title.search(/[，,]/);
        const lines = narrow && breakAt>0 ? [title.slice(0,breakAt+1), title.slice(breakAt+1)] : [title];
        const titleSize = Math.min(h * (narrow?.072:.081), w * .84 / Math.max(...lines.map(s=>s.length)) / 1.06);
        const size = Math.min(h*.042, w*(narrow?.051:.025));
        const row = titleSize*1.24;
        const home = h*(narrow?.4:.433);
        const bodyY = home + row*(lines.length-1) + titleSize*.88 + size*.86;
        let clock = 0;
        function writeLine(str, y, fontSize, heading, duration, offset, palette) {
            const chars = Array.from(str);
            const gap = heading ? .074 : .015;
            const widths = chars.map(ch=>ch===" " ? .28 : /[0-9]/.test(ch) ? .51 : ch==="，" ? .66 : 1);
            const width = widths.reduce((a,b)=>a+b,0)+gap*(chars.length-1);
            fontSize = Math.min(fontSize, (narrow?.91:.84)*w/width);
            let x = (w-fontSize*width)*.5 + offset;
            const glyphs = [];
            chars.forEach((ch,i)=>{
                if (ch !== " ") {
                    const color = palette(i / Math.max(1,chars.length-1));
                    const g = prepareGlyph(ch,heading,fontSize*ratio,rgb(color));
                    const stress = heading && ch==="蕊" ? 1.23 : 1;
                    glyphs.push({ x:ch==="，" ? x-.17*fontSize : x, y:y-g.em/ratio*.5, color, g, weight:g.weight*stress,
                        travel: /[，。]/.test(ch) ? .31 : .15 });
                }
                x += (widths[i]+gap)*fontSize;
            });
            const total = glyphs.reduce((a,g)=>a+g.weight,0);
            for (const g of glyphs) {
                const span = duration*g.weight/total;
                steps.push({...g, start:clock, duration:span*(1-g.travel), heading});
                clock += span;
            }
        }
        let pos = 0;
        for (const [i,line] of lines.entries()) {
            if (i) clock += .16;
            const end = pos+line.length;
            writeLine(line,home+i*row,titleSize,true,5.16*line.length/title.length,
                lines.length>1 && !i ? -w*.083 : 0,
                t=>mix(rose,ochre,(pos+t*(line.length-1))/Math.max(1,title.length-1)));
            pos = end;
        }
        const underlineY = bodyY - size*.96;
        const len = Math.min(w*.68, titleSize*lines.at(-1).length*.93);
        const rule = path([w/2-len*.5,underlineY, w/2-len*.26,underlineY-titleSize*.075,
            w/2-len*.065,underlineY+titleSize*.012, w/2+len*.19,underlineY-titleSize*.11, w/2+len*.5,underlineY]);
        // 从题末回到左边起笔，手腕需要走过大半个跨页。
        steps.push({rule,start:clock+.33,duration:.58});
        clock += 1.20;
        const body = subtitle.split("\n");
        const bodySize = Math.min(size, (h*.846 - bodyY) / Math.max(1,(body.length-1)*1.56+.55));
        for (const [i,line] of body.entries()) {
            if (i) clock += narrow ? .17 : .23;
            writeLine(line,bodyY+i*bodySize*1.56,bodySize,false,4.4*line.length/subtitle.length,0,()=>sepia);
        }
        return {steps, duration:clock};
    }


    // 笔杆以截面半径和圆柱反光构造。只缓存不会形变的部分，毛束每帧单独计算。
    function brushStock() {
        const stock = surface(1080,132);
        const c = stock.getContext("2d");
        c.scale(2,2);
        c.translate(0,33);
        const rng = randomSequence(221);
        const wood = ["#220f0b","#4d2314","#984d26","#ba6e37","#803719","#713214","#562310","#3d1e11","#250f09","#562717"];
        const gold = ["#593419","#ae7730","#f9d988","#fffddc","#f0bc66","#ab6922","#713708","#f6cf74","#d1903e","#754420"];
        function roundSection(x1,x2,r1,r2,colors) {
            const grad = c.createLinearGradient(0,-r1,0,r1);
            colors.forEach((col,i)=>grad.addColorStop(i/(colors.length-1),col));
            c.fillStyle = grad;
            c.beginPath();
            c.moveTo(x1,-r1);
            c.lineTo(x2,-r2);
            c.bezierCurveTo(x2+3,-r2,x2+3,r2,x2,r2);
            c.lineTo(x1,r1);
            c.bezierCurveTo(x1+3,r1,x1+3,-r1,x1,-r1);
            c.fill();
        }
        // 胡桃木，沿笔杆收束的木纹和一道狭长的漆面高光。
        for (let i=115;i<=509;i++) {
            const u=(i-115)/394, radius=15.5-8.4*u+2.2*Math.sin(Math.PI*u);
            roundSection(i,i+1,radius,radius,wood);
        }
        roundSection(509,517,7.2,6.6,gold);
        roundSection(517,527,6.6,5,wood);
        for (let i=0;i<108;i++) {
            const y=(rng()-.5)*27;
            c.beginPath();
            c.moveTo(133,y);
            c.bezierCurveTo(230,y+(rng()-.5)*4,318,y*.85+rng(),506,y*.48);
            c.lineWidth=.25+rng()*.9;
            c.strokeStyle=i%3 ? "rgba(47,14,4,.16)" : "rgba(255,202,121,.22)";
            c.stroke();
        }
        c.strokeStyle="#ffe5b99c"; c.lineWidth=1.25;
        c.beginPath(); c.moveTo(144,-8); c.quadraticCurveTo(307,-7,474,-4); c.stroke();
        roundSection(60,130,22,15.7,gold);
        roundSection(61,70,22.6,22,gold);
        roundSection(72,74,21,21,gold);
        for (let i=0;i<100;i++) {
            c.fillStyle=i%2?"#fff6bc40":"#77411530";
            c.fillRect(76+rng()*42,-16+rng()*32,.5,1+rng()*2);
        }
        for (const x of [107,110,120,124,130,140,169,173,491,495]){
            const r = x>480 ? 8.2 : x>130 ? 15.7 : 23-(x-60)*.09;
            roundSection(x,x+2,r+.6,r+.3,gold);
            c.fillStyle="#4c240c77"; c.fillRect(x+2,-r,.8,r*2);
        }
        c.strokeStyle="#f9cf7d"; c.lineWidth=1;
        c.beginPath(); c.moveTo(145,-1); c.quadraticCurveTo(157,-2,157,-9);
        c.quadraticCurveTo(158,-2,167,-1); c.quadraticCurveTo(157,0,157,7);
        c.quadraticCurveTo(156,0,145,-1); c.stroke();
        return stock;
    }

    function makeBrush(el) {
        const brush = surface(1200,336);
        brush.className="garden-brush";
        brush.setAttribute("aria-hidden","true");
        el.closest(".volume").append(brush);
        const c = brush.getContext("2d");
        const stock = brushStock();
        const rng = randomSequence(222);
        const hairs = Array.from({length:96},(_,i)=>({
            side: (i/95)*2-1, spread:rng()-.5, shade:rng()-.5, offset:rng()*4
        }));
        let angle, bend, prev, wristX, wristY;
        function pose(tip,w,h,fine,lift,opacity,dt) {
            if (opacity<=0) { brush.hidden=true; prev=null; return; }
            brush.hidden=false;
            const {x,y,pressure,color} = tip;
            const size = Math.min(Math.max(w*.00095,.48), h*.00182,1.24) * (1-.19*fine);
            const dx = prev ? (x-prev.x)/size : 0, dy = prev ? (y-prev.y)/size : 0;
            const heading = -.28 - .74*clamp(y/h) - .34*fine + Math.sin(x/w*5+y/h)*.09;
            const inertia = 1-Math.exp(-dt*10);
            const speed = Math.tanh((dx*.6+dy*.75)/18);
            angle = prev ? lerp(angle,heading-speed*.14*(1-fine),inertia) : heading;
            bend = prev ? lerp(bend, speed*pressure*(fine?4:11),1-Math.exp(-dt*24)) : 0;
            // 握笔处有惯性。细小笔画由指尖完成，笔尾不会跟着每个折角跳动。
            const grip=1-Math.exp(-dt*18);
            wristX=prev ? lerp(wristX,x,grip) : x;
            wristY=prev ? lerp(wristY,y,grip) : y;
            const lagX=Math.tanh((wristX-x)/(size*56))*size*56*fine;
            const lagY=Math.tanh((wristY-y)/(size*56))*size*56*fine;
            const armX=Math.cos(angle)*size*490+lagX, armY=Math.sin(angle)*size*490+lagY;
            const tilt=Math.atan2(armY,armX), foreshorten=Math.hypot(armX,armY)/(490*size);
            prev = {x,y};
            brush.style.width = 600*size+"px";
            brush.style.opacity=opacity;
            brush.style.transform = "translate3d("+x+"px,"+y+"px,1px) rotate("+tilt+"rad) scaleX("+foreshorten+") translate(-5%,-50%)";
            c.setTransform(2,0,0,2,60,168);
            c.clearRect(-30,-84,600,168);
            const crush = pressure*(1-lift);
            const width = 1+19*(1-fine)*(.25+.75*crush)+2.4*crush;
            const root = 62 - crush*(fine?3:10);
            const slope = 7+lift*(24-18*fine);
            // 随离纸高度变化的两层投影，在笔尖处聚拢。
            c.save();
            c.translate(-2+lift*2, slope*.7);
            c.transform(1,.074,0,1,0,0);
            for (let k=0;k<10;k++) {
                const r=9+k*2.2+lift*6;
                c.fillStyle="rgba(65,32,12,"+(.024-lift*.012)+")";
                c.beginPath();
                c.moveTo(-4,-width*.5-k);c.quadraticCurveTo(25,-r,80,-r);
                c.lineTo(522+k,-r*.62);c.quadraticCurveTo(528+k,0,522+k,r*.62);c.lineTo(84,r);
                c.quadraticCurveTo(20,r,-4,width*.4+k);c.fill();
            }
            c.restore();
            c.save();
            c.scale(1,.6+width*.021);
            const contact = c.createRadialGradient(6,4,0,6,4,26);
            contact.addColorStop(0,"rgba(53,24,11,"+(.58*(1-lift))+")"); contact.addColorStop(1,"#42201000");
            c.fillStyle=contact; c.fillRect(-20,-23,54,55); c.restore();

            // 根部固定在铜箍里。按下时，外圈毛向两侧铺开，笔腹顺着运笔方向弯曲。
            const tuft = new Path2D();
            tuft.moveTo(root+3,-20);
            tuft.bezierCurveTo(26,bend-23,14,bend-width,0,-width*.8);
            tuft.quadraticCurveTo(-5,0,0,width*.8);
            tuft.bezierCurveTo(16,bend+width,27,bend+25,root+3,20);
            tuft.closePath();
            const g=c.createLinearGradient(root,0,0,0);
            g.addColorStop(0,"#402112"); g.addColorStop(.2,"#75401e");
            g.addColorStop(.46,"#ad723e"); g.addColorStop(.72,rgb(mix(color,[69,30,11],.33)));
            g.addColorStop(1,rgb(color));
            c.fillStyle=g; c.fill(tuft);
            for (const hair of hairs) {
                const {side,spread,shade,offset} = hair;
                const end = side*width*(1+spread*.21);
                c.beginPath();c.moveTo(root+4,side*20);
                c.bezierCurveTo(32,bend+side*23+spread*4,14,bend+end+spread*3,offset-2+side*side*4,end);
                c.lineWidth=.65+(shade+.5)*1.1;
                c.strokeStyle=shade-side*.24>.03?"#ffedc857":"#200f096b"; c.stroke();
                if (offset<2.4) {
                    c.strokeStyle=rgb(mix(color,shade>0?[255,245,203]:[37,17,8],Math.abs(shade)*.62));
                    c.lineWidth=1.4;
                    c.beginPath(); c.moveTo(-1+side*side*3,end);
                    c.quadraticCurveTo(9,end+bend*.63,11+offset*6,bend+lerp(end,side*22,.47));c.stroke();
                }
            }
            c.drawImage(stock,root-60,bend*.08-33,540,66);
        }
        return {pose, remove:()=>brush.remove(), hide:()=>{brush.hidden=true;prev=null;}};
    }


    // 画幅内百分比坐标。长边扫天空，侧锋勾树干，转笔后用短笔触沿花垄收拢。
    // 每行是运笔时长、提笔时长、相对铺色宽度、蘸色和经过的位置。
    const washes = [
        [.68,.10,1.04,[123,174,226], [93,9,76,6,58,12,40,9,23,12]],
        [.70,.10,1.02,[253,221,187], [32,22,46,19,63,23,85,16,98,21]],
        [.62,.09,.82,[111,139,161], [96,28,83,26,70,32,58,30,40,39,22,38]],
        [.44,.08,.76,[110,135,60], [17,39,7,35,12,19,5,4,18,7,27,14]],
        [.39,.07,.7,[99,68,33], [17,24,8,34,4,46,6,55,3,68]],
        [.63,.09,.91,[205,172,85], [5,53,24,47,41,43,57,47,73,35,89,36,98,31]],
        [.22,.08,.57,[183,117,68], [88,32,81,28,73,33,83,36]],
        [.74,.10,.98,[236,177,102], [97,45,81,46,61,53,46,50,21,58,3,62]],
        [.55,.09,1.06,[213,102,146], [4,74,17,67,27,71,43,65,53,68]],
        [.45,.10,1.05,[163,101,150], [42,73,23,81,9,79,2,91]],
        [.62,.10,1.10,[123,100,172], [3,96,14,92,26,97,38,87,54,76,68,67]],
        [.47,.07,1.14,[235,168,86], [61,62,74,64,88,57,96,58,92,72]],
        [.51,.08,1.06,[225,140,110], [98,70,85,75,71,70,62,82,53,84]],
        [.61,.09,1.10,[160,111,178], [46,96,62,94,72,88,82,94,96,89,99,80]],
        [.19,.06,.42,[255,213,166], [92,88,89,82,90,78]],
        [.20,.06,.38,[248,175,177], [83,81,80,76,82,72]],
        [.30,.02,.47,[241,186,156], [77,79,73,74,63,73,57,65]]
    ];

    const glide = t => lerp(t,ease(t),.56);
    function paintPaths(w,h) {
        let t=2.72;
        const result=washes.map(([time,flight,width,color,coords])=>{
            const curve=path(coords.map((n,i)=>n*.01*(i%2?h:w)));
            const step={start:t, duration:time*.89, width, color, curve};
            t+=step.duration+flight;
            return step;
        });
        const seed=sprout(w,h);
        return {strokes:result, seed, route:seed.concat(result), duration:t};
    }

    // 单独制作干刷触点。中心有颜料堆积，外缘可见分束的飞白和零星的短笔触。
    function dryBrush() {
        const stamp=surface(128,256), c=stamp.getContext("2d");
        const rng=randomSequence(372);
        for (let j=0;j<420;j++) {
            const y=rng()*2-1, width=(1-y*y);
            const len=7+Math.pow(rng(),.55)*82*width;
            const a=width*width*(.07+rng()*.63);
            c.fillStyle="rgba(0,0,0,"+a+")";
            c.fillRect(73-len+rng()*18,126+y*117,len,rng()*4.7+.6);
        }
        for (let j=0;j<145;j++) {
            c.fillStyle="rgba(0,0,0,"+(.06+rng()*.3)+")";
            c.beginPath();
            c.ellipse(22+rng()*62,5+rng()*246,3+rng()*13,1+rng()*3,rng()*.7-.35,0,tau);
            c.fill();
        }
        return stamp;
    }

    // 信笺和第一抹绿色都画在纸面上，后续的笔触会逐渐把它们染成花田。
    function seedLetters(ctx,w,h) {
        const scale=Math.min(w*.70,h*.72);
        ctx.save();ctx.translate(.48*w,.56*h);ctx.scale(scale,scale);
        const outline=(x,y,angle,shade)=>{
            ctx.save();ctx.translate(x,y);ctx.rotate(angle);
            ctx.fillStyle=shade;ctx.shadowColor="#6330133d";ctx.shadowBlur=scale*.028;ctx.shadowOffsetY=scale*.012;
            ctx.fillRect(-.5,-.258,1,.516);ctx.shadowColor="transparent";
            ctx.strokeStyle="#ac7c4540";ctx.lineWidth=.002;
            for(let i=0;i<5;i++) {
                ctx.beginPath();ctx.moveTo(-.43,-.125+i*.075);ctx.lineTo(.42,-.125+i*.075);ctx.stroke();
            }
            ctx.restore();
        };
        outline(.015,-.046,-.16,"#ffedcb");outline(-.044,.026,.14,"#fff7e9");
        outline(0,0,-.04,"#fffaef");
        ctx.rotate(-.04);
        ctx.textAlign="center";ctx.fillStyle="#9b6844";ctx.font='.047px JournalPen';
        ctx.fillText("08.29　·　22:24",0,-.151);
        ctx.font='.062px Journal';ctx.fillStyle="#663e28";
        ctx.fillText("把各种各样的小情书放一起",0,-.01);
        ctx.fillStyle="#aa473e";ctx.fillText("变成宝宝花园！",0,.14);
        ctx.restore();
    }

    function sprout(w,h) {
        const size=Math.min(w*.7,h*.72);
        const x=w*.48+size*.38, y=h*.56-size*.225;
        const coords=[[0,0,-.05,-.09,-.08,-.19,-.06,-.29],
            [-.075,-.17,-.14,-.22,-.205,-.23,-.14,-.17,-.075,-.17],
            [-.065,-.26,-.04,-.34,.035,-.39,.01,-.31,-.065,-.26]];
        return coords.map((p,i)=>({
            start:[.58,1.14,1.60][i],duration:[.46,.4,.4][i],width:.16,
            color:[[90,112,54],[115,139,57],[151,166,67]][i],
            curve:path(p.map((n,j)=>n*size+(j%2?y:x)))
        }));
    }

    function inkSprout(ctx,strokes,time,scale) {
        ctx.save();ctx.lineCap="round";ctx.lineJoin="round";
        strokes.forEach((s,i)=>{
            const f=glide(clamp((time-s.start)/s.duration));
            if(!f) return;
            ctx.strokeStyle=rgb(s.color);ctx.fillStyle=rgb(s.color);
            ctx.lineWidth=scale*(i?.005:.006);
            ctx.beginPath();
            for(let k=0;k<=32;k++){
                const p=s.curve.at(f*k/32);
                ctx.lineTo(p.x,p.y);
            }
            ctx.stroke();if(i)ctx.fill();
        });
        ctx.restore();
    }

    function primedPaper(ctx,w,h) {
        const paper=surface(256,256), g=paper.getContext("2d");
        const rng=randomSequence(413);
        const grain=g.createImageData(256,256);
        for(let i=0;i<grain.data.length;i+=4) {
            const n=(rng()+rng()-1)*9;
            grain.data.set([252+n,243+n,222+n,255],i);
        }
        g.putImageData(grain,0,0);
        for(let i=0;i<750;i++) {
            g.strokeStyle=rng()>.5?"#a9743811":"#fffef755";
            const x=rng()*256,y=rng()*256;
            g.beginPath();g.moveTo(x,y);g.lineTo(x+rng()*5-2,y+rng()*4-2);g.stroke();
        }
        ctx.globalCompositeOperation="source-over";
        ctx.globalAlpha=1;
        ctx.fillStyle=ctx.createPattern(paper,"repeat");ctx.fillRect(0,0,w,h);
        const tint=ctx.createRadialGradient(w*.43,h*.37,0,w*.46,h*.46,Math.hypot(w,h)*.6);
        tint.addColorStop(0,"#fffdf86b");tint.addColorStop(.75,"#fffcf211");tint.addColorStop(1,"#c091543d");
        ctx.fillStyle=tint;ctx.fillRect(0,0,w,h);
        seedLetters(ctx,w,h);
        ctx.globalCompositeOperation="destination-out";
    }

    function deposit(ctx,stamp,w,h,strokes,from,to) {
        const span=Math.min(h,w*1.25);
        function lay(delay, bloom) {
            for (const s of strokes) {
                const start=glide(clamp((from-delay-s.start)/s.duration));
                const stop=glide(clamp((to-delay-s.start)/s.duration));
                if (stop<=start) continue;
                const count=Math.ceil((stop-start)*s.curve.length/Math.max(1.7,span*.006));
                for(let i=1;i<=count;i++) {
                    const t=lerp(start,stop,i/count);
                    const pos=s.curve.at(t);
                    const pressure=.63+.37*Math.sin(Math.PI*t);
                    const spread=span*s.width*(bloom?.387:.207)*pressure;
                    const length=span*s.width*(bloom?.24:.112);
                    const offset=Math.sin(t*51+s.start)*.012*spread;
                    ctx.save();
                    ctx.translate(pos.x,pos.y);
                    ctx.rotate(pos.angle+.13*Math.sin(t*13+s.start));
                    ctx.globalAlpha=bloom?.30:.95;
                    ctx.drawImage(stamp,-length*.77,-spread*.5+offset,length,spread);
                    ctx.restore();
                }
            }
        }
        lay(0,false);
        lay(.13,true);
    }

    function airMove(a,b,t,height) {
        const lift=Math.sin(Math.PI*t);
        return {
            x:lerp(a.x,b.x,ease(t)),y:lerp(a.y,b.y,ease(t))-height*lift,
            color:mix(a.color,b.color,t), pressure:0,lift
        };
    }

    function paintingTip(w,h,painting,time) {
        let prev = {x:w*1.08,y:-h*.21,color:painting.route[0].color};
        let last=0;
        for (const s of painting.route) {
            if (time<s.start) {
                const f=clamp((time-last)/(s.start-last));
                return airMove(prev,{...s.curve.at(0),color:s.color},f,h*.021);
            }
            if (time<=s.start+s.duration) {
                const t=(time-s.start)/s.duration;
                const pressure=.18+.78*Math.sin(Math.PI*t)**.56;
                return {...s.curve.at(glide(t)),pressure:pressure*Math.min(s.width+.15,1),color:s.color,lift:0};
            }
            prev={...s.curve.at(1),color:s.color};last=s.start+s.duration;
        }
        return {...prev,pressure:0,lift:1};
    }


    // 笔后还未干的色料保留一会儿毛束划痕，再融入底画。
    function pigment(ctx, strokes, time, scale) {
        ctx.save();
        ctx.lineCap="round";
        for (const s of strokes) {
            const t=(time-s.start)/s.duration;
            if (t<=0 || time>s.start+s.duration+.32) continue;
            const head=glide(Math.min(1,t));
            const tail=glide(clamp(t-.26/s.duration));
            const fade=1-ramp(1,1+.32/s.duration,t);
            const fibers=Array.from({length:10},(_,i)=>s.curve.at(lerp(tail,head,i/9)));
            for (let j=-9;j<=9;j++) {
                const shine=(j+9)%4===1;
                ctx.strokeStyle=rgb(mix(s.color,shine?[255,253,220]:[115,64,45],shine?.71:.10));
                ctx.globalAlpha=fade*(shine?.44:.27);
                ctx.lineWidth=scale*(shine?.002:.006)*s.width;
                ctx.beginPath();
                for (let k=0;k<fibers.length;k++) {
                    const p=fibers[k];
                    const normal=(j+.6*Math.sin(j*2+k*.6))*scale*.0039*s.width;
                    const x=p.x-normal*Math.sin(p.angle), y=p.y+normal*Math.cos(p.angle);
                    if (k===Math.abs(j)%4) ctx.moveTo(x,y);
                    else if(k>Math.abs(j)%4) ctx.lineTo(x,y);
                }
                ctx.stroke();
            }
        }
        ctx.restore();
    }

    // 少量独立的前景花穗。花茎偏折量随高度递增，根部不动。
    function flowerBorder(w,h) {
        const rng=randomSequence(921);
        const scale=Math.min(h,w*1.23);
        const stems=Array.from({length:Math.round(70*w/scale)},(_,i)=>{
            const x=rng()*w, edge=Math.abs(x/w-.5)*2;
            const length=(.035+rng()*.19)*scale*(.42+.58*edge);
            return {x,length,lean:(rng()-.32)*.43, phase:i*1.841, alpha:.35+.36*rng(),
                col:["#f7c8d6","#ddaff2","#ac9fda","#805db1","#ffe3b7","#9d8fd2"][i%6]};
        });
        const buds=Array.from({length:72},(_,i)=>{
            const left=i<36;
            const x=left ? rng()*.40 : .6+rng()*.39;
            const y=h>w ? .8+rng()*.19 : .71+rng()*.28;
            return {x:x*w,y:y*h,angle:rng()*tau,size:scale*(.0025+.007*rng()),
                color:left ? ["#ffc5c6","#d65b83","#fff0e0"][i%3] : ["#ffd684","#f8a863","#ffeed2"][i%3],
                open:left ? 5.1+x*3+rng()*.8 : 7+(1-x)*3+rng()*.68};
        });
        // 左页的小樱花和右页的向日葵共用一组花瓣笔触，种子固定，重播时长在原位。
        const blooms=[
            [.044,.90,.028,5], [.093,.935,.043,5], [.18,.88,.027,5], [.238,.963,.032,5],
            [.77,.963,.038,16], [.844,.897,.052,17], [.929,.947,.042,15], [.982,.848,.028,14]
        ].map(([x,y,r,n],index)=>({
            x:x*w, y:y*h, r:r*scale, n, phase:rng()*tau, open:9.8+index*.23,
            petals:Array.from({length:n},(_,k)=>({
                angle:(k+rng()*.27)*tau/n, length:.8+rng()*.27,
                color:(n===5?["#fff0de","#f9acaa","#ffe0ce"]:["#ffb123","#f5cc58","#ffd987"])[k%3]
            }))
        }));
        function bloom(ctx,b,t) {
            const f=ramp(b.open,b.open+.88,t);
            if(!f) return;
            const sway=Math.sin(b.phase+t*1.41);
            const x=b.x+sway*b.r*.11, r=f*b.r;
            ctx.save();
            ctx.globalAlpha*=f*.91;
            ctx.strokeStyle="#67743d";ctx.lineWidth=b.r*.088;
            ctx.beginPath(); ctx.moveTo(b.x-b.r*.38,h);
            ctx.quadraticCurveTo(b.x-b.r*.25,b.y+b.r*1.6,x,b.y);ctx.stroke();
            ctx.translate(x,b.y);ctx.rotate(b.phase+sway*.047);
            for(const petal of b.petals) {
                ctx.save();ctx.rotate(petal.angle);
                ctx.fillStyle=petal.color;
                ctx.beginPath();
                ctx.ellipse(r*.55,0,r*.58*petal.length,r*(b.n===5?.38:.14),-.18,0,tau);
                ctx.fill();
                ctx.fillStyle=b.n===5?"#cf536c75":"#ffec8e9c";
                ctx.beginPath();ctx.ellipse(.49*r,.03*r,r*.31,r*.06,-.2,0,tau);ctx.fill();
                ctx.restore();
            }
            ctx.fillStyle=b.n===5?"#f7c469":"#894722";
            ctx.beginPath();ctx.arc(0,0,r*(b.n===5?.18:.39),0,tau);ctx.fill();
            ctx.fillStyle=b.n===5?"#fffbc3":"#c27e28";
            for(let j=0;j<b.n;j++) {
                ctx.rotate(2.4);
                ctx.fillRect(.066*r*Math.sqrt(j),0,.06*r,.07*r);
            }
            ctx.restore();
        }
        return function breeze(ctx,t) {
            ctx.save();
            const opacity=ctx.globalAlpha;
            for (const bud of buds) {
                const grow=ramp(bud.open,bud.open+.36,t);
                if (!grow) continue;
                const x=bud.x+Math.sin(t*1.54+bud.y*.08)*scale*.003;
                const r=bud.size*grow;
                ctx.globalAlpha=opacity*.82*grow;
                ctx.fillStyle=bud.color;
                ctx.beginPath();
                for(let k=0;k<4;k++) {
                    const a=bud.angle+1.6*k;
                    const px=x+r*.73*Math.cos(a), py=bud.y+r*.55*Math.sin(a);
                    ctx.moveTo(px,py);
                    ctx.ellipse(px,py,r*.97,r*.49,a+.3,0,tau);
                }
                ctx.fill();
                ctx.fillStyle="#fff4ac";
                ctx.beginPath();ctx.arc(x,bud.y,r*.46,0,tau);ctx.fill();
            }
            for (const p of stems) {
                const sway=Math.sin(p.x/scale*10-t*1.42)*.05+Math.cos(p.phase+t*1.15)*.018;
                const dx=p.length*(p.lean+sway);
                ctx.globalAlpha=p.alpha*opacity;
                ctx.lineWidth=Math.max(.6,scale*.002);
                ctx.strokeStyle="#716c42";
                ctx.beginPath(); ctx.moveTo(p.x,h);
                ctx.quadraticCurveTo(p.x+dx*.25,h-p.length*.56,p.x+dx,h-p.length);
                ctx.stroke();
                for (let k=0;k<7;k++) {
                    const u=k/22, flip=k%2?1:-1;
                    const x=p.x+dx*(1-u)**1.6+scale*.004*flip;
                    const y=h-p.length*(1-u);
                    ctx.fillStyle=k===0?"#ffeec9":p.col;
                    ctx.beginPath();
                    ctx.ellipse(x,y,scale*(.003+u*.008),scale*.008,.56*flip+p.lean+sway,0,tau);
                    ctx.fill();
                }
            }
            ctx.globalAlpha=opacity;
            for(const b of blooms) bloom(ctx,b,t);
            ctx.restore();
        };
    }

    function penPoint(step, t, ratio) {
        if (step.rule) return {...step.rule.at(t), pressure:.5*Math.sin(Math.PI*t), color:mix(rose,ochre,t),lift:0};
        const pt=step.g.tip(t);
        const s=step.g.em/ratio/150;
        // 连笔小字的转折很密，笔锋在相邻的小笔画间稍作缓冲。
        const windowSize=step.heading ? .009 : .18;
        let x=pt.x,y=pt.y;
        for(const k of [-1,-.5,.5,1]) {
            const near=step.g.tip(clamp(t+k*windowSize));
            x+=near.x; y+=near.y;
        }
        return {x:step.x+x*s/5, y:step.y+y*s/5, pressure:pt.pressure, color:step.color,lift:0};
    }
    function writeStep(ctx,step,t,ratio) {
        if (!step.rule) {
            step.g.print(ctx,step.x*ratio,step.y*ratio,t);
            return;
        }
        const curve=step.rule;
        const n=120;
        ctx.save();ctx.scale(ratio,ratio);
        ctx.lineCap="round";
        let prev=curve.at(0);
        for(let k=1;k<=Math.ceil(n*t);k++) {
            const f=Math.min(t,k/n), point=curve.at(f);
            ctx.globalAlpha=.56;
            ctx.lineWidth=Math.max(.65,curve.length*.0037*Math.sin(f*Math.PI)**.65);
            ctx.strokeStyle=rgb(mix([201,105,121],[193,129,47],f));
            ctx.beginPath();ctx.moveTo(prev.x,prev.y);ctx.lineTo(point.x,point.y);ctx.stroke();
            prev=point;
        }
        ctx.restore();
    }

    // 只在音乐播放时以笔压控制沙沙声。离开时淡出并释放循环声源。
    let sound;
    function rustle(level, fine) {
        if (!sound && level>0) {
            if (!window.AudioContext || !navigator.userActivation?.hasBeenActive) return;
            try {
                const ac=new AudioContext();
                const src=ac.createBufferSource(), filter=ac.createBiquadFilter(), gain=ac.createGain();
                const noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);
                const data=noise.getChannelData(0);
                for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
                src.buffer=noise;src.loop=true;filter.type="bandpass";filter.Q.value=.64;
                gain.gain.value=0;
                src.connect(filter).connect(gain).connect(ac.destination);src.start();
                sound={ac,gain,filter,src};
            } catch { return; }
        }
        if (!sound) return;
        const {ac,gain,filter}=sound;
        const now=ac.currentTime;
        gain.gain.setTargetAtTime(level*(fine?.017:.036),now,.024);
        filter.frequency.setTargetAtTime((fine?1780:760)+level*370,now,.05);
    }

    function releaseRustle() {
        if (!sound) return;
        const {ac,src,gain}=sound;
        sound=null;
        gain.gain.setTargetAtTime(0,ac.currentTime,.018);
        src.onended=()=>ac.close();
        src.stop(ac.currentTime+.12);
    }

    window.JournalGarden = function mount(root, options) {
        const paper=root.querySelector(".garden-paper");
        const wet=root.querySelector(".garden-wet");
        const ink=root.querySelector(".garden-ink");
        const light=root.querySelector(".garden-light");
        const skip=root.querySelector(".garden-skip");
        const replay=root.querySelector(".im-merge-replay");
        const ctx=paper.getContext("2d"), fresh=wet.getContext("2d"), pen=ink.getContext("2d");
        const stamp=dryBrush();
        const brush=makeBrush(root);
        let w,h,ratio,painting,letter,writingAt,endAt,breeze;
        let ready=false, ended=false, destroyed=false, next=0, time=0, age=0, quiet=0;
        let skipRequested=options.reduced, audioOn=false, lastPaint=0;
        const art=new Image();
        art.src="images/journal/garden.webp";
        const mounted = {
            frame, resize, destroy,
            get hold() { return !ended || age<4; }
        };

        function hush() {
            if (audioOn) { releaseRustle();audioOn=false; }
        }
        function destroy() {
            destroyed=true; hush();
            brush.remove();
        }
        function resize() {
            if (!ready || destroyed) return;
            const width=root.clientWidth, height=root.clientHeight;
            const density=Math.min(2,window.devicePixelRatio||1,Math.sqrt(2300000/(width*height)));
            if (!width || !height || (w===width && h===height && density===ratio)) return;
            w=width;h=height;ratio=density;
            for(const layer of [paper,ink,wet]) {
                layer.width=Math.round(w*ratio);layer.height=Math.round(h*ratio);
            }
            ctx.scale(ratio,ratio);
            painting=paintPaths(w,h);
            letter=lettering(w,h,ratio,options.title,options.subtitle);
            writingAt=painting.duration+.54;
            endAt=writingAt+letter.duration+.63;
            breeze=flowerBorder(w,h);
            next=0;lastPaint=0;
            if (ended || skipRequested) finish();
            else {
                primedPaper(ctx,w,h);
                if (time) draw(.016);
            }
        }
        function finish() {
            if(!ready || !w) {skipRequested=true;return;}
            hush(); brush.hide();
            ended=true; time=endAt; age=0;
            paper.style.opacity=0;light.style.opacity=1;
            fresh.clearRect(0,0,wet.width,wet.height);
            pen.clearRect(0,0,ink.width,ink.height);
            for(const step of letter.steps) writeStep(pen,step,1,ratio);
            root.classList.add("is-revealed");
            root.dataset.scene="complete";
            replay.hidden=false;
            if (document.activeElement===skip) replay.focus({preventScroll:true});
            skip.hidden=true;
            flowers(endAt);
        }
        function replayAll() {
            if(!ready || destroyed || !w) return;
            ended=false;skipRequested=false;next=0;time=0;lastPaint=0;age=0;
            root.classList.remove("is-revealed");
            root.dataset.scene="paper";
            paper.style.opacity=1;light.style.opacity=0;
            pen.clearRect(0,0,ink.width,ink.height);
            fresh.clearRect(0,0,wet.width,wet.height);
            primedPaper(ctx,w,h);
            skip.hidden=false;
            if(document.activeElement===replay) skip.focus({preventScroll:true});
            replay.hidden=true;
        }
        function flowers(at) {
            fresh.save();
            fresh.scale(ratio,ratio);
            breeze(fresh,at);
            fresh.restore();
        }
        function writingPoint(now) {
            const {steps}=letter;
            while(next<steps.length && steps[next].start+steps[next].duration<=now) {
                writeStep(pen,steps[next++],1,ratio);
            }
            const step=steps[next];
            if (step && now>=step.start) {
                const f=clamp((now-step.start)/step.duration);
                writeStep(fresh,step,f,ratio);
                return penPoint(step,f,ratio);
            }
            const prev=steps[next-1];
            const last=penPoint(prev,1,ratio);
            const since=now-prev.start-prev.duration;
            if(!step) return airMove(last,{x:w*1.08,y:h*.22,color:sepia},clamp(since/.63),h*.12);
            const gap=step.start-prev.start-prev.duration;
            return airMove(last,penPoint(step,0,ratio),clamp(since/gap),Math.min(gap*h*.28,h*.053));
        }
        function draw(dt) {
            const t=time, transition=painting.duration;
            if (t>=endAt) {finish();return;}
            const fine=ramp(transition-.08,writingAt,t);
            if (lastPaint<transition+.13) {
                if(lastPaint<2.05) {
                    ctx.save();ctx.globalCompositeOperation="source-over";
                    inkSprout(ctx,painting.seed,Math.min(t,2.05),Math.min(w,h));
                    ctx.restore();
                }
                deposit(ctx,stamp,w,h,painting.strokes,lastPaint,t);
                lastPaint=t;
            }
            paper.style.opacity=1-ramp(transition-.72,transition+.26,t);
            light.style.opacity=ramp(transition-.54,writingAt+.65,t);
            fresh.clearRect(0,0,wet.width,wet.height);
            if (t<transition+.32) {
                fresh.save();fresh.scale(ratio,ratio);
                pigment(fresh,painting.strokes,t,Math.min(w,h));
                fresh.restore();
            }
            if (t>5) {
                fresh.save();fresh.scale(ratio,ratio);
                fresh.globalAlpha=ramp(transition-.78,writingAt,t);
                breeze(fresh,t);fresh.restore();
            }
            let tip;
            if (t<transition) {
                root.dataset.scene="painting";
                tip=paintingTip(w,h,painting,t);
            } else if (t<writingAt) {
                root.dataset.scene="lifting";
                tip=airMove(paintingTip(w,h,painting,transition),penPoint(letter.steps[0],0,ratio),
                    (t-transition)/(writingAt-transition),h*.056);
            } else {
                tip=writingPoint(t-writingAt);
                root.dataset.scene=letter.steps[next]?.heading?"title":"writing";
            }
            const opacity=ramp(.05,.42,t)*(1-ramp(endAt-.42,endAt,t));
            brush.pose(tip,w,h,fine,tip.lift,opacity,dt);
            if (options.audible()) {
                rustle(opacity*tip.pressure, fine>.5);
                audioOn=true;
            } else hush();
        }
        function frame(dt, paused) {
            if (!ready || !w || destroyed || paused) { hush();return; }
            if (!ended) {
                time+=dt;
                draw(dt);
            } else {
                age+=dt;
                quiet+=dt;
                if(!options.reduced && quiet>.055) {
                    quiet=0;
                    fresh.clearRect(0,0,wet.width,wet.height);
                    flowers(endAt+age);
                }
            }
        }
        skip.onclick=finish;
        replay.onclick=replayAll;
        Promise.all([art.decode(),document.fonts.load("50px Journal", options.title),document.fonts.load("32px LongCang",options.subtitle),document.fonts.load("32px JournalPen","08.29")])
            .then(()=>{
                if (destroyed) return;
                ready=true;
                resize();
            })
            .catch(()=>{
                destroy();
                root.classList.add("garden-fallback");
                skip.hidden=true;
                ended=true;
                age=4;
            });
        return mounted;
    };
})();
