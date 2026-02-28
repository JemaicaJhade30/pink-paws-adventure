// DOM elements
const startBtn = document.getElementById("startBtn");
const startScreen = document.getElementById("startScreen");
const ui = document.getElementById("ui");
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const characterLabel = document.getElementById("character");
const characterButtons = document.querySelectorAll(".character-option");
const gameOverScreen = document.getElementById("gameOverScreen");
const playAgainBtn = document.getElementById("playAgainBtn");

// Game variables
let score = 0;
let lives = 3;
let level = 1;
let nextLevelScore = 10;
let heartSpeed = 2;
let obstacleSpeed = 3;
let gameRunning = false;
let hitPaused = false;
let hitPauseStart = 0;
const HIT_PAUSE_MS = 1000; // 1 second pause to emphasize hit
let lastHitTree = null;
let pendingGameOver = false;

// Characters (all available from the start)
const characters = [
  { name: "Panda", emoji: "🐼" },
  { name: "Cat", emoji: "🐱" },
  { name: "Dog", emoji: "🐶" },
  { name: "Rabbit", emoji: "🐰" }
];
let currentCharacter = 0;
let selectedCharacter = 0;

// Player
let player = {
  x: 100,
  y: 350,
  size: 50,
  velocityY: 0,
  gravity: 0.8,
  jumpPower: -20,
  grounded: false
};

// Hearts
let hearts = [];
for (let i = 0; i < 5; i++) {
  hearts.push({
    x: Math.random() * 700 + 50,
    y: Math.random() * 250 + 50,
    size: 30
  });
}

// Obstacles you must avoid (flowers)
let obstacles = [];
for (let i = 0; i < 5; i++) {
  obstacles.push({
    x: Math.random() * 700 + 50,
    y: 400,
    width: 40,
    height: 40
  });
}

// Trees in the middle lane (dangerous obstacles)
let trees = [];
for (let i = 0; i < 3; i++) {
  trees.push({
    // start off to the right so they're spaced out
    x: canvas.width + i * 260,
    // slightly above the ground, in the middle path
    y: 320,
    width: 40,
    height: 60,
    wasHit: false // track if this specific tree already took a life
  });
}

function resetGameState() {
  score = 0;
  lives = 3;
  level = 1;
  nextLevelScore = 10;
  heartSpeed = 2;
  obstacleSpeed = 3;

  player.x = 100;
  player.y = 350;
  player.velocityY = 0;
  player.grounded = false;
  lastHitTree = null;
  hitPaused = false;
  pendingGameOver = false;

  // Rebuild hearts
  hearts = [];
  for (let i = 0; i < 5; i++) {
    hearts.push({
      x: Math.random() * 700 + 50,
      y: Math.random() * 250 + 50,
      size: 30
    });
  }

  // Rebuild flowers
  obstacles = [];
  for (let i = 0; i < 5; i++) {
    obstacles.push({
      x: Math.random() * 700 + 50,
      y: 400,
      width: 40,
      height: 40
    });
  }

  // Rebuild trees with wide spacing
  trees = [];
  for (let i = 0; i < 3; i++) {
    trees.push({
      x: canvas.width + i * 260,
      y: 320,
      width: 40,
      height: 60,
      wasHit: false
    });
  }

  document.getElementById("score").innerText = score;
  document.getElementById("lives").innerText = lives;
  document.getElementById("level").innerText = level;
}

// Character selection
characterButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    characterButtons.forEach(b => b.classList.remove("selected"));
    btn.classList.add("selected");
    selectedCharacter = parseInt(btn.dataset.index, 10);
    currentCharacter = selectedCharacter;
    characterLabel.innerText = characters[currentCharacter].name;
  });
});

// Controls
let keys = {};
document.addEventListener("keydown", e => {
  const key = e.code || e.key;
  keys[key] = true;

  // Prevent the page from scrolling when using arrows/space
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(key)) {
    e.preventDefault();
  }
});
document.addEventListener("keyup", e => {
  const key = e.code || e.key;
  keys[key] = false;
});

// Start game button
startBtn.addEventListener("click", () => {
  // Make sure we use the last chosen character
  currentCharacter = selectedCharacter;
  characterLabel.innerText = characters[currentCharacter].name;

  resetGameState();
  startScreen.style.display = "none";
  gameOverScreen.style.display = "none";
  canvas.style.display = "block";
  ui.style.display = "block";
  gameRunning = true;
});

// Play again from Game Over
playAgainBtn.addEventListener("click", () => {
  resetGameState();
  gameOverScreen.style.display = "none";
  startScreen.style.display = "block";
  canvas.style.display = "none";
  ui.style.display = "none";
  gameRunning = false;
});

// Update game
function update() {
  if (!gameRunning) return;

  // If we are in a short pause after hitting a tree, wait
  if (hitPaused) {
    const now = performance.now();
    if (now - hitPauseStart < HIT_PAUSE_MS) {
      return;
    }
    hitPaused = false;
  }

  // After the pause on the final hit, trigger Game Over
  if (pendingGameOver) {
    pendingGameOver = false;
    lives = 0;
    ui.style.display = "none";
    gameRunning = false;
    gameOverScreen.style.display = "block";
    return;
  }

  // Move player
  if (keys["ArrowRight"] || keys["KeyD"]) player.x += 5;
  if (keys["ArrowLeft"] || keys["KeyA"]) player.x -= 5;

  // Keep player inside the world
  if (player.x < 0) player.x = 0;
  if (player.x + player.size > canvas.width) {
    player.x = canvas.width - player.size;
  }

  // Jump
  if ((keys["Space"] || keys["ArrowUp"] || keys["KeyW"]) && player.grounded) {
    player.velocityY = player.jumpPower;
    player.grounded = false;
  }

  // Gravity
  player.velocityY += player.gravity;
  player.y += player.velocityY;

  // Ground
  if (player.y > 350) {
    player.y = 350;
    player.velocityY = 0;
    player.grounded = true;
  }

  // Scroll hearts to the left to create "adventure" feeling
  hearts.forEach(heart => {
    heart.x -= heartSpeed;
    if (heart.x < -heart.size) {
      heart.x = canvas.width + Math.random() * 200;
      heart.y = Math.random() * 250 + 50;
    }
  });

  // Scroll obstacles (flowers) to the left
  obstacles.forEach(obs => {
    obs.x -= obstacleSpeed;
    if (obs.x < -obs.width) {
      obs.x = canvas.width + Math.random() * 300;
    }
  });

  // Scroll trees to the left (dangerous obstacles)
  trees.forEach(tree => {
    tree.x -= obstacleSpeed * 0.6;
    if (tree.x < -tree.width) {
      // respawn far to the right so they are less frequent
      tree.x = canvas.width + 400 + Math.random() * 400;
      tree.wasHit = false; // new position = new tree to count
    }
  });

// Heart collision
  hearts.forEach((heart, index) => {
    if (
      player.x < heart.x + heart.size &&
      player.x + player.size > heart.x &&
      player.y < heart.y + heart.size &&
      player.y + player.size > heart.y
    ) {
      score++;
      hearts.splice(index, 1);
    }
  });

// Tree collision (3 different trees and you lose, with a 2s pause on each new tree)
for (let i = 0; i < trees.length; i++) {
  const tree = trees[i];
  if (
    !tree.wasHit && // only count this specific tree once
    player.x < tree.x + tree.width &&
    player.x + player.size > tree.x &&
    player.y < tree.y + tree.height &&
    player.y + player.size > tree.y
  ) {
    tree.wasHit = true;
    lastHitTree = tree;
    lives--;

    if (lives <= 0) {
      pendingGameOver = true;
    }
    // brief pause before continuing the run (or before Game Over)
    hitPaused = true;
    hitPauseStart = performance.now();
    break;
  }
}

  // Update UI
  document.getElementById("score").innerText = score;
  document.getElementById("lives").innerText = lives;

  // Check level completion
  if (score >= nextLevelScore) {
    level++;
    nextLevelScore += 10;
    heartSpeed += 0.5;
    obstacleSpeed += 0.7;
    lives = 3;

    // Reset player position for new level
    player.x = 100;
    player.y = 350;
    player.velocityY = 0;

    // Refresh hearts, obstacles, and trees positions
    hearts.forEach(heart => {
      heart.x = Math.random() * 700 + 50;
      heart.y = Math.random() * 250 + 50;
    });
    obstacles.forEach(obs => {
      obs.x = Math.random() * 700 + 50;
    });
    trees.forEach(tree => {
      tree.x = Math.random() * 800;
      tree.wasHit = false; // new level, trees can count again
    });

    document.getElementById("level").innerText = level;
    alert(`Level ${level}! 🎉`);
  }
}

// Draw game
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Player
  ctx.font = player.size + "px Arial";
  ctx.fillText(characters[currentCharacter].emoji, player.x, player.y);

  // Hearts
  ctx.font = "30px Arial";
  hearts.forEach(heart => {
    ctx.fillText("💖", heart.x, heart.y);
  });

  // Obstacles (flowers that hurt)
  ctx.font = "40px Arial";
  obstacles.forEach(obs => {
    ctx.fillText("🌸", obs.x, obs.y + obs.height - 10);
  });

  // Trees (obstacles in the middle)
  trees.forEach(tree => {
    ctx.fillText("🌳", tree.x, tree.y + tree.height - 10);
  });

  // Emphasize hit: show a big impact icon on the tree for the pause duration
  if (hitPaused && lastHitTree) {
    ctx.font = "60px Arial";
    ctx.fillText("💥", lastHitTree.x, lastHitTree.y + lastHitTree.height - 20);
  }
}

// Game loop
function gameLoop() {
  update();
  if (gameRunning) {
    draw();
  }
  requestAnimationFrame(gameLoop);
}

// start the loop; it will wait until gameRunning is true
gameLoop();