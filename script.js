const $ = id => document.getElementById(id);
const game = $("game"), player = $("player"), music = $("music-toggle");
const hearts = [...document.querySelectorAll(".life-heart")];
const items = [], timers = [];
const types = {
    snowflake: { symbol: "❄", size: 56, interval: 1000, points: 1 },
    stone: { symbol: "🪨", size: 52, interval: 2800, points: -1 },
    "bonus-star": { symbol: "★", size: 52, interval: 6000, points: 2 }
};
let score = 0, lives = 3, playing = false;
let audio, musicTimer, musicOn = false;
const melody = [659.25, 783.99, 987.77, 783.99, 698.46, 587.33, 523.25, 587.33,
    659.25, 783.99, 698.46, 587.33, 523.25, 587.33, 659.25, 523.25];

function prepareAudio() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return false;
    audio ||= new Audio();
    if (audio.state === "suspended") audio.resume();
    return true;
}

function tone(hz, duration = 0.2, volume = 0.08, type = "sine", delay = 0) {
    if (!prepareAudio()) return;
    const start = audio.currentTime + delay;
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
}

music.onclick = () => {
    musicOn = !musicOn;
    music.setAttribute("aria-pressed", musicOn);
    clearInterval(musicTimer);
    if (!musicOn) return;
    let note = 0;
    const play = () => {
        const hz = melody[note % melody.length];
        tone(hz, 0.48, 0.026);
        tone(hz * 2, 0.25, 0.006);
        if (note++ % 4 === 0) tone(392, 0.72, 0.009);
    };
    play();
    musicTimer = setInterval(play, 560);
};

function render() {
    $("score").textContent = score;
    $("lives-display").setAttribute("aria-label", `${lives} von 3 Leben`);
    hearts.forEach((heart, i) => {
        heart.textContent = i < lives ? "♥" : "♡";
        heart.classList.toggle("lost", i >= lives);
    });
}

function stop() {
    playing = false;
    timers.splice(0).forEach(clearInterval);
    items.splice(0).forEach(item => item.el.remove());
}

function reset() {
    stop();
    score = 0;
    lives = 3;
    player.style.left = "50%";
    player.style.transform = "translateX(-50%)";
    render();
}

function spawn(type) {
    const { symbol, size } = types[type];
    const el = document.createElement("div");
    const x = Math.random() * Math.max(0, game.clientWidth - size);
    el.className = type;
    el.textContent = symbol;
    el.setAttribute("aria-hidden", "true");
    el.style.left = x + "px";
    el.style.top = -size + "px";
    game.appendChild(el);
    items.push({ el, type, y: -size });
}

function burst(el, bonus) {
    const r = el.getBoundingClientRect(), g = game.getBoundingClientRect();
    const effect = document.createElement("div");
    effect.className = "collect-effect" + (bonus ? " bonus" : "");
    effect.style.left = r.left - g.left + r.width / 2 + "px";
    effect.style.top = r.top - g.top + r.height / 2 + "px";
    effect.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 8; i++) {
        const p = document.createElement("span"), a = i * Math.PI / 4;
        const d = 24 + i % 2 * 10;
        p.className = "collect-particle";
        p.textContent = bonus ? "★" : "❄";
        p.style.setProperty("--dx", Math.cos(a) * d + "px");
        p.style.setProperty("--dy", Math.sin(a) * d + "px");
        p.style.animationDelay = i % 3 * 25 + "ms";
        effect.appendChild(p);
    }
    game.appendChild(effect);
    setTimeout(() => effect.remove(), 600);
}

function tick() {
    const r = player.getBoundingClientRect();
    const dx = r.width * 0.175, dy = r.height * 0.175;
    for (let i = items.length - 1; i >= 0; i--) {
        const item = items[i], { el, type } = item;
        item.y += 5 + Math.floor(score / 50);
        el.style.top = item.y + "px";
        const b = el.getBoundingClientRect();
        const hit = b.left < r.right - dx && b.right > r.left + dx &&
            b.top < r.bottom - dy && b.bottom > r.top + dy;
        if (!hit && item.y <= game.clientHeight) continue;

        if (hit) {
            burst(el, type === "bonus-star");
            const points = types[type].points;
            if (points > 0) score += points;
            else lives--;
            if (type === "stone") {
                tone(155, 0.28, 0.1, "triangle");
                tone(110, 0.22, 0.07, "sine", 0.04);
            } else {
                const notes = type === "bonus-star" ? [1046.5, 1318.5, 1568] : [880, 1174.66];
                notes.forEach((n, j) => tone(n, 0.2, 0.07, "sine", j * 0.1));
            }
        } else if (type === "snowflake") {
            lives--;
            tone(330, 0.18, 0.035);
        }
        el.remove();
        items.splice(i, 1);
        render();
        if (lives <= 0) {
            stop();
            $("final-score").textContent = score;
            $("game-over-screen").hidden = false;
            return;
        }
    }
}

function start() {
    if (playing) return;
    prepareAudio();
    reset();
    playing = true;
    game.classList.add("started");
    $("start-screen").hidden = $("game-over-screen").hidden = true;
    for (const [type, { interval }] of Object.entries(types))
        timers.push(setInterval(() => spawn(type), interval));
    timers.push(setInterval(tick, 20));
}

$("start-button").onclick = $("restart-button").onclick = start;
$("home-button").onclick = () => {
    reset();
    game.classList.remove("started");
    $("game-over-screen").hidden = true;
    $("start-screen").hidden = $("main-menu").hidden = false;
    $("rules-card").hidden = true;
    $("rules-button").setAttribute("aria-expanded", "false");
    $("start-button").focus();
};
$("rules-button").onclick = () => {
    $("main-menu").hidden = true;
    $("rules-card").hidden = false;
    $("rules-button").setAttribute("aria-expanded", "true");
    $("rules-title").focus();
};
$("back-button").onclick = () => {
    $("rules-card").hidden = true;
    $("main-menu").hidden = false;
    $("rules-button").setAttribute("aria-expanded", "false");
    $("rules-button").focus();
};

game.addEventListener("touchmove", e => {
    if (!playing) return;
    e.preventDefault();
    const x = e.touches[0].clientX - game.getBoundingClientRect().left - player.offsetWidth / 2;
    player.style.transform = "none";
    player.style.left = Math.max(0, Math.min(game.clientWidth - player.offsetWidth, x)) + "px";
}, { passive: false });
render();
