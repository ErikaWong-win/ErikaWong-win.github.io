/* Private annual album. All memories also work on a local file:// page. */
(() => {
    "use strict";
    const album = CONFIG.album || {};
    const year = String(album.year || CONFIG.yearbook?.year || new Date().getFullYear());
    const byId = id => document.getElementById(id);
    const memories = (CONFIG.story || [])
        .filter(item => item && !item.draft && /^\d{4}-\d{2}-\d{2}$/.test(item.date) && item.date.startsWith(year + "-"))
        .sort((a, b) => a.date.localeCompare(b.date));
    const keepsakes = (CONFIG.milestones || []).filter(item => item && (item.title || item.img || item.quote));
    const photos = typeof ALBUM_PHOTOS === "undefined" ? {} : ALBUM_PHOTOS;
    const placeByPhoto = new Map();
    (CONFIG.footprints || []).filter(place => place && String(place.date).startsWith(year + "-")).forEach(place => {
        (place.photos || []).forEach(src => placeByPhoto.set(originalPath(src), place.shortName || place.city));
    });
    const viewer = byId("viewer");
    const viewerBody = byId("viewerBody");
    const directory = [];
    let photoStep = null;

    function element(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text != null) node.textContent = text;
        return node;
    }

    // Some of the original notes use </br> for a line break.
    function clean(value) {
        return String(value || "").replace(/<\/?br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").trim();
    }

    function imagesOf(item) {
        return [item?.img].flat().filter(src => typeof src === "string" && src.trim());
    }

    function timeTag(date, short = false) {
        const time = element("time", "", (short ? date.slice(5) : date).replace(/-/g, "."));
        time.dateTime = date;
        return time;
    }

    function originalPath(source) {
        return source.replace(/^images\/thumbs\//, "images/");
    }

    function setPhoto(img, source, small = false) {
        const original = originalPath(source);
        const info = photos[original] || [];
        const thumb = original.replace(/^images\/(?!thumbs\/)/, "images/thumbs/");
        const jpgThumb = thumb.replace(/\.[a-z0-9]+$/i, ".jpg");
        const candidates = [...new Set([...(small ? [thumb, jpgThumb] : []), info[2], original, source, thumb].filter(Boolean))];
        if (info.length) {
            img.width = info[0];
            img.height = info[1];
        }
        img.decoding = "async";
        function nextSource() {
            if (candidates.length) img.src = candidates.shift();
            else img.onerror = null;
        }
        img.onerror = nextSource;
        nextSource();
    }

    function showDialog(title) {
        photoStep = null;
        viewerBody.replaceChildren();
        byId("viewerTitle").textContent = title;
        viewer.showModal();
        viewer.scrollTop = 0;
    }

    function showPhotos(title, sources, index = 0, note = "") {
        showDialog(title);
        const image = element("img", "full-photo");
        viewerBody.append(image);
        const counter = element("span");
        counter.setAttribute("aria-live", "polite");
        function display() {
            image.alt = sources.length > 1 ? title + "（第 " + (index + 1) + " 张）" : title;
            setPhoto(image, sources[index]);
            counter.textContent = (index + 1) + " / " + sources.length;
        }
        if (sources.length > 1) {
            const controls = element("div", "photo-controls");
            const previous = element("button", "", "上一张");
            const next = element("button", "", "下一张");
            photoStep = step => {
                index = (index + step + sources.length) % sources.length;
                display();
            };
            previous.onclick = () => photoStep(-1);
            next.onclick = () => photoStep(1);
            controls.append(previous, counter, next);
            viewerBody.append(controls);
        }
        if (note) viewerBody.append(element("p", "keepsake-story", clean(note)));
        display();
    }

    viewer.addEventListener("keydown", event => {
        if (!photoStep || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
        event.preventDefault();
        photoStep(event.key === "ArrowLeft" ? -1 : 1);
    });
    viewer.addEventListener("click", event => {
        if (event.target !== viewer) return;
        const r = viewer.getBoundingClientRect();
        if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) viewer.close();
    });
    byId("closeViewer").onclick = () => viewer.close();

    function storyPhotos(item, title) {
        const sources = imagesOf(item);
        if (!sources.length) return null;
        const group = element("div", "photo-group");
        const extras = element("div", "photo-extras");
        const pair = ["fireworks", "island"].includes(item.theme) && sources.length > 1;
        const companion = item.theme === "island" ? sources.length - 1 : 1;
        if (pair) group.classList.add("photo-pair");
        sources.forEach((src, i) => {
            const prominent = i === 0 || (pair && i === companion);
            const btn = element("button", prominent ? "photo-button" : "");
            btn.type = "button";
            btn.setAttribute("aria-label", "放大「" + title + "」的第 " + (i + 1) + " 张照片");
            const img = element("img");
            img.alt = title + (sources.length > 1 ? " · " + (i + 1) : "");
            img.loading = "lazy";
            setPhoto(img, src, !prominent || !photos[originalPath(src)]);
            btn.append(img);
            btn.addEventListener("click", () => showPhotos(title, sources, i));
            (prominent ? group : extras).append(btn);
        });
        if (extras.childElementCount) group.append(extras);
        return group;
    }

    function entry(item, index) {
        const title = clean(item.title) || item.date;
        const card = element("article", "entry");
        card.id = "entry-" + (index + 1);
        card.tabIndex = -1;
        const group = storyPhotos(item, title);
        if (group) card.append(group);
        else card.classList.add("text-only");
        const copy = element("div", "entry-copy");
        const meta = element("div", "entry-meta");
        meta.append(timeTag(item.date));
        const place = imagesOf(item).map(src => placeByPhoto.get(originalPath(src))).find(Boolean) || THEMES[item.theme]?.label;
        if (place) meta.append(element("span", "entry-place", place));
        copy.append(meta, element("h3", "", title), element("p", "entry-text", clean(item.desc)));
        card.append(copy);
        directory.push({ id: card.id, title, date: item.date });
        return card;
    }

    function buildJournal() {
        const journal = byId("journal");
        const months = new Map();
        memories.forEach(item => {
            const month = item.date.slice(5, 7);
            if (!months.has(month)) months.set(month, []);
            months.get(month).push(item);
        });
        const monthIndex = element("nav", "month-index");
        monthIndex.setAttribute("aria-label", "按月份翻阅");
        journal.append(monthIndex);
        let index = 0;
        // Leave a whole spread for a landscape memory and keep the confession with the following entry.
        const hasOwnSpread = item => ["island", "fireworks"].includes(item.theme);
        for (const [month, items] of months) {
            const section = element("div");
            section.id = "month-" + month;
            const link = element("a", "", Number(month) + " 月");
            link.href = "#" + section.id;
            monthIndex.append(link);
            for (let i = 0; i < items.length;) {
                const item = items[i++];
                const spread = element("div", "spread");
                spread.append(entry(item, index++));
                const next = items[i];
                if (next && next.theme !== "confession" && !hasOwnSpread(item) && !hasOwnSpread(next)) {
                    spread.append(entry(next, index++));
                    i++;
                } else {
                    spread.classList.add("single");
                }
                section.append(spread);
            }
            journal.append(section);
        }
        if (!memories.length) journal.append(element("p", "entry-text", "这一年的手记还没有落笔。"));
    }

    function buildKeepsakes() {
        const grid = byId("keepsakeGrid");
        keepsakes.forEach(item => {
            const title = clean(item.title) || "珍藏小物";
            const card = element("button", "keepsake");
            const sources = imagesOf(item);
            const note = [item.desc, item.quote].filter(Boolean).join("\n\n");
            if (sources.length) {
                const img = element("img");
                img.loading = "lazy";
                img.alt = "";
                setPhoto(img, sources[0], true);
                card.append(img);
            }
            card.append(element("h3", "", title));
            card.onclick = () => {
                if (sources.length) showPhotos(title, sources, 0, note);
                else {
                    showDialog(title);
                    viewerBody.append(element("p", "keepsake-story", clean(note)));
                }
            };
            grid.append(card);
        });
        byId("keepsakes").hidden = !keepsakes.length;
    }

    function buildLetter() {
        byId("letter").hidden = !album.letter?.trim();
        byId("letterTo").textContent = album.letterTo || "亲启";
        byId("letterSignature").textContent = album.signature || "";
        String(album.letter || "").trim().split(/\n\s*\n/).forEach(p => {
            byId("letterBody").append(element("p", "", p.trim()));
        });
        const envelope = byId("envelope");
        envelope.addEventListener("toggle", () => {
            if (envelope.open && envelope.firstElementChild.getBoundingClientRect().bottom > innerHeight * .65) {
                envelope.scrollIntoView({ block: "start" });
            }
        });
    }

    function openDirectory() {
        showDialog("相册目录");
        const nav = element("nav", "directory-links");
        const links = [...directory, { id: "keepsakes", title: "珍藏小物" }, { id: "letter", title: "年末来信" }];
        links.filter(link => !byId(link.id).hidden).forEach(link => {
            const a = element("a");
            a.href = "#" + link.id;
            if (link.date) a.append(timeTag(link.date, true));
            a.append(element("span", "", link.title));
            a.addEventListener("click", () => {
                viewer.close();
                const target = byId(link.id);
                target.tabIndex = -1;
                target.focus({ preventScroll: true });
                target.scrollIntoView();
            });
            nav.append(a);
        });
        viewerBody.append(nav);
    }

    function buildCover() {
        const title = album.title || "和你一起的";
        document.title = title + " " + year + "｜我们的手记";
        byId("albumTitle").textContent = title;
        byId("coverYear").textContent = year;
        byId("stampYear").textContent = year;
        byId("photoCaption").textContent = album.photoCaption || "";
        byId("signature").textContent = album.signature || "";
        byId("dedication").textContent = album.dedication || "";
        const firstPhoto = memories.flatMap(imagesOf)[0];
        const mainPhoto = album.coverPhoto || firstPhoto;
        if (mainPhoto) {
            setPhoto(byId("coverPhoto"), mainPhoto);
            byId("coverPrint").onclick = () => showPhotos(album.photoCaption || "封面照片", [mainPhoto]);
        } else {
            byId("coverPrint").hidden = true;
        }
        if (firstPhoto && firstPhoto !== mainPhoto) setPhoto(byId("backPhoto"), firstPhoto, true);
        else byId("backPrint").hidden = true;
    }

    function setupMusic() {
        const audio = byId("albumAudio");
        const button = byId("music");
        if (!CONFIG.music?.main) {
            button.hidden = true;
            return;
        }
        audio.src = CONFIG.music.main;
        audio.volume = 0.45;
        function update() {
            button.setAttribute("aria-pressed", String(!audio.paused));
            button.setAttribute("aria-label", audio.paused ? "播放背景音乐" : "暂停背景音乐");
            byId("musicLabel").textContent = audio.paused ? "背景音乐" : "音乐播放中";
        }
        audio.addEventListener("play", update);
        audio.addEventListener("pause", update);
        button.onclick = async () => {
            if (!audio.paused) return audio.pause();
            try {
                await audio.play();
                byId("audioStatus").textContent = "";
            } catch {
                byId("musicLabel").textContent = "重试音乐";
                byId("audioStatus").textContent = "音乐暂时无法播放，点按可重试。";
            }
        };
    }

    buildCover();
    buildJournal();
    buildKeepsakes();
    buildLetter();
    document.querySelectorAll(".main-nav a").forEach(a => { a.hidden = document.querySelector(a.hash).hidden; });
    byId("openDirectory").onclick = openDirectory;
    byId("mobileDirectory").onclick = openDirectory;
    setupMusic();
})();

