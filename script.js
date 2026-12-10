const game = document.getElementById("game");
const player = document.getElementById("player");

game.addEventListener("touchmove", (event) => {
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

    const interval = setInterval(() => {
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
            clearInterval(interval);
            return;
        }

        if (y > game.offsetHeight) {
            item.remove();
            clearInterval(interval);
        }
    }, 20);
}

setInterval(spawnItem, 1000);
