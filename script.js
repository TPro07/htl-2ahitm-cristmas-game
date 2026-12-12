const game = document.getElementById("game");
const player = document.getElementById("player");
const musicToggle = document.getElementById("music-toggle");
const startScreen = document.getElementById("start-screen");
const startButton = document.getElementById("start-button");
const gameOverScreen = document.getElementById("game-over-screen");
const finalScoreElement = document.getElementById("final-score");
const restartButton = document.getElementById("restart-button");
const scoreElement = document.getElementById("score");
const livesDisplay = document.getElementById("lives-display");
const lifeHearts = [...document.querySelectorAll(".life-heart")];
let score = 0;
const startingLives = 3;
let lives = startingLives;
let gameStarted = false;
let spawnTimer;
let audioContext;
let musicTimer;
let musicEnabled = false;
let musicNote = 0;

function renderLives() {
    lifeHearts.forEach((heart, index) => {
        const isActive = index < lives;
        heart.textContent = isActive ? "♥" : "♡";
        heart.classList.toggle("lost", !isActive);
    });
    livesDisplay.setAttribute("aria-label", `${lives} von ${startingLives} Leben`);
}

renderLives();
// Eigene Melodie
const melody = [659.25, 783.99, 987.77, 783.99, 698.46, 587.33, 523.25, 587.33, 659.25, 783.99, 698.46, 587.33, 523.25, 587.33, 659.25, 523.25];

function prepareAudio() {
    if (!audioContext) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return false;
        audioContext = new AudioContext();
    }
    if (audioContext.state === "suspended") audioContext.resume();
    return true;
}

function playTone(frequency, duration = 0.2, volume = 0.08, type = "sine", delay = 0) {
    if (!prepareAudio()) return;
    const start = audioContext.currentTime + delay;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
}

function startMusic() {
    if (musicTimer || !prepareAudio()) return;
    musicNote = 0;
    const playNextNote = () => {
        const frequency = melody[musicNote % melody.length];
        // Grundton plus leise Obertöne erzeugen einen glockenartigen Klang.
        playTone(frequency, 0.48, 0.026, "sine");
        playTone(frequency * 2, 0.25, 0.006, "sine");
        if (musicNote % 4 === 0) playTone(392, 0.72, 0.009, "sine");
        musicNote++;
    };
    playNextNote();
    musicTimer = setInterval(playNextNote, 560);
}

function stopMusic() {
    clearInterval(musicTimer);
    musicTimer = null;
}

musicToggle.addEventListener("click", () => {
    musicEnabled = !musicEnabled;
    musicToggle.textContent = musicEnabled ? "♫" : "♫";
    musicToggle.setAttribute("aria-pressed", String(musicEnabled));
    if (musicEnabled) startMusic();
    else stopMusic();
});

// Audio startet erst nach einer Nutzeraktion, damit der Browser es erlaubt.
game.addEventListener("pointerdown", prepareAudio, { 
    once: true 
});

function beginGame() {
    gameStarted = true;
    game.classList.add("started");
    startScreen.hidden = true;
    gameOverScreen.hidden = true;
    spawnTimer = setInterval(spawnItem, 1000);
}

function endGame() {
    gameStarted = false;
    clearInterval(spawnTimer);
    document.querySelectorAll(".snowflake").forEach((item) => {
        clearInterval(item.movementTimer);
        item.remove();
    });
    finalScoreElement.textContent = score;
    gameOverScreen.hidden = false;
}

function restartGame() {
    clearInterval(spawnTimer);
    document.querySelectorAll(".snowflake").forEach((item) => {
        clearInterval(item.movementTimer);
        item.remove();
    });
    score = 0;
    lives = startingLives;
    scoreElement.textContent = score;
    renderLives();
    beginGame();
}

startButton.addEventListener("click", () => {
    if (!gameStarted) beginGame();
});
restartButton.addEventListener("click", restartGame);

game.addEventListener("touchmove", (event) => {
    if (!gameStarted) return;
    event.preventDefault();

    // Position der Berührung (des Fingers)
    const gameRect = game.getBoundingClientRect();
    playerX = event.touches[0].clientX - gameRect.left;

    // Figur horizontal unter dem Finger positionieren
    const maxX = game.offsetWidth - player.offsetWidth;
    let x = playerX - player.offsetWidth / 2;

    // Grenzen-Check
    if (x < 0) x = 0;
    if (x > maxX) x = maxX;

    // Aktualisiere Spieler-Position
    player.style.transform = "none";
    player.style.left = x + "px";
}, { passive: false });

function spawnItem() {
    const item = document.createElement("div");
    item.classList.add("snowflake");
    item.textContent = "❄";
    item.setAttribute("aria-hidden", "true");
    item.style.left = Math.random() * (game.offsetWidth - 56) + "px";
    item.style.top = "-56px";
    game.appendChild(item);
    moveItem(item);
}

function moveItem(item) {
    let y = -56;

    item.movementTimer = setInterval(() => {
        if (!gameStarted) return;
        y += 5;
        item.style.top = y + "px";

        const itemRect = item.getBoundingClientRect();
        const playerRect = player.getBoundingClientRect();

        if (
            itemRect.left < playerRect.right &&
            itemRect.right > playerRect.left &&
            itemRect.top < playerRect.bottom &&
            itemRect.bottom > playerRect.top
        ) {
            item.remove();
            clearInterval(item.movementTimer);
            score++;
            scoreElement.textContent = score;
            // Heller Doppelton beim Fangen einer Schneeflocke.
            playTone(880, 0.16, 0.09, "sine");
            playTone(1174.66, 0.22, 0.07, "sine", 0.1);
            return;
        }

        if (y > game.offsetHeight) {
            item.remove();
            clearInterval(item.movementTimer);
            // Leiser, tiefer Ton, wenn eine Schneeflocke vorbeifliegt.
            playTone(330, 0.18, 0.035, "sine");
            lives--;
            renderLives();
            if (lives <= 0) endGame();
        }
    }, 20);
}

