// Game Configuration
const GAME_WIDTH = 820;
const GAME_HEIGHT = 700;
const ROAD_LEFT = 100;
const ROAD_TOP = 50;
const ROAD_WIDTH = 620;
const ROAD_HEIGHT = 600;
const LANES = 3;
const LANE_WIDTH = ROAD_WIDTH / LANES;

// Colors
const BG_COLOR = '#1e1e28';
const ROAD_COLOR = '#323232';
const LANE_MARKER_COLOR = '#f0f0f0';
const EDGE_COLOR = '#c8b40a';
const CAR_COLOR = '#c83232';
const NPC_COLORS = ['#3264c8', '#32c864', '#c8c832', '#c86432', '#c832c8'];

// Physics
const CRUISE_SPEED = 3.2;
const BRAKE_DECEL = 0.18;
const MIN_SPEED = 0.0;
const MAX_SPEED = 8.0;
const FPS = 60;

// Game State
let gameState = 'start'; // 'start', 'playing', 'gameover'
let canvas, ctx;
let cameraCanvas, cameraCtx;
let videoElement;

// Game Variables
let playerCar = {
    x: 0,
    y: ROAD_TOP + ROAD_HEIGHT - 140,
    width: 50,
    height: 80,
    speed: CRUISE_SPEED,
    targetLane: 1, // 0, 1, or 2
    currentLane: 1,
    laneChangeProgress: 0,
    brake: false
};

let npcs = [];
let scrollOffset = 0;
let gameStartTime = 0;
let vehiclesDodged = 0;
let npcsPassedSet = new Set();
let lastNPCSpawn = 0;
const NPC_SPAWN_INTERVAL = 1200;
const MIN_NPC_GAP = 180;

// Gesture tracking
let currentFingers = 0;
let currentGesture = 'NO_HAND';
let lastGestureTime = 0;

// MediaPipe Hands
let hands, camera;
let handsReady = false;

// Lane positions
const lanePositions = [
    ROAD_LEFT + LANE_WIDTH * 0.5,
    ROAD_LEFT + LANE_WIDTH * 1.5,
    ROAD_LEFT + LANE_WIDTH * 2.5
];

// Initialize game
function init() {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    
    cameraCanvas = document.getElementById('cameraCanvas');
    cameraCtx = cameraCanvas.getContext('2d');
    
    videoElement = document.getElementById('videoElement');
    
    // Set initial position
    playerCar.x = lanePositions[1];
    
    // Event listeners
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    document.getElementById('startBtn').addEventListener('click', startGame);
    document.getElementById('restartBtn').addEventListener('click', restartGame);
    
    // Initialize MediaPipe
    initMediaPipe();
    
    // Start game loop
    gameLoop();
}

// MediaPipe initialization
function initMediaPipe() {
    hands = new Hands({
        locateFile: (file) => {
            return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
        }
    });
    
    hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5
    });
    
    hands.onResults(onHandsResults);
    
    // Camera setup
    camera = new Camera(videoElement, {
        onFrame: async () => {
            await hands.send({image: videoElement});
        },
        width: 640,
        height: 480
    });
    
    camera.start().then(() => {
        handsReady = true;
        document.getElementById('cameraStatus').textContent = 'Camera Active';
        setTimeout(() => {
            document.getElementById('cameraStatus').style.display = 'none';
        }, 2000);
    }).catch((err) => {
        console.error('Camera error:', err);
        document.getElementById('cameraStatus').textContent = 'Camera Error - Using Keyboard';
    });
}

// MediaPipe hand results
function onHandsResults(results) {
    // Clear camera canvas
    cameraCtx.save();
    cameraCtx.clearRect(0, 0, cameraCanvas.width, cameraCanvas.height);
    cameraCtx.fillStyle = '#000';
    cameraCtx.fillRect(0, 0, cameraCanvas.width, cameraCanvas.height);
    
    // Draw video frame
    cameraCtx.drawImage(results.image, 0, 0, cameraCanvas.width, cameraCanvas.height);
    
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const landmarks = results.multiHandLandmarks[0];
        const handedness = results.multiHandedness?.[0]?.label || 'Right';
        
        // Draw hand landmarks
        drawConnectors(cameraCtx, landmarks, HAND_CONNECTIONS, {color: '#00FF00', lineWidth: 2});
        drawLandmarks(cameraCtx, landmarks, {color: '#FF0000', lineWidth: 1, radius: 3});
        
        // Count fingers
        const fingers = countFingers(landmarks, handedness);
        currentFingers = fingers;
        
        // Update gesture
        if (fingers >= 2 && fingers <= 4) {
            currentGesture = `FINGERS_${fingers}`;
            handleGesture(fingers);
        } else {
            currentGesture = 'NO_HAND';
        }
        
        // Display finger count
        cameraCtx.fillStyle = '#00FFFF';
        cameraCtx.font = 'bold 24px Arial';
        cameraCtx.fillText(`Fingers: ${fingers}`, 10, cameraCanvas.height - 20);
        
        // Lane indicator
        let laneText = 'NO CONTROL';
        let laneColor = '#888';
        if (fingers === 2) {
            laneText = 'LEFT LANE';
            laneColor = '#00A5FF';
        } else if (fingers === 3) {
            laneText = 'MIDDLE LANE';
            laneColor = '#00FF00';
        } else if (fingers === 4) {
            laneText = 'RIGHT LANE';
            laneColor = '#FF0000';
        }
        cameraCtx.fillStyle = laneColor;
        cameraCtx.fillText(laneText, cameraCanvas.width - 200, cameraCanvas.height - 20);
    } else {
        // No hand detected
        currentFingers = 0;
        currentGesture = 'NO_HAND';
        cameraCtx.fillStyle = '#FF0000';
        cameraCtx.font = 'bold 18px Arial';
        cameraCtx.fillText('No hand detected', 10, 30);
    }
    
    cameraCtx.restore();
    
    // Update HUD
    document.getElementById('gesture').textContent = currentGesture;
}

// Count extended fingers
function countFingers(landmarks, handedness) {
    const fingers = [];
    
    // Thumb - horizontal check
    const thumbTip = landmarks[4];
    const thumbIP = landmarks[3];
    const thumbExtended = handedness === 'Right' ? thumbTip.x < thumbIP.x : thumbTip.x > thumbIP.x;
    fingers.push(thumbExtended);
    
    // Other fingers - vertical check
    const fingerTips = [8, 12, 16, 20];
    const fingerPIPs = [6, 10, 14, 18];
    
    for (let i = 0; i < 4; i++) {
        const tip = landmarks[fingerTips[i]];
        const pip = landmarks[fingerPIPs[i]];
        fingers.push(tip.y < pip.y);
    }
    
    return fingers.filter(f => f).length;
}

// Handle gesture input
function handleGesture(fingers) {
    if (gameState !== 'playing') return;
    
    // Map fingers to lanes: 2=left(0), 3=middle(1), 4=right(2)
    if (fingers === 2) {
        playerCar.targetLane = 0;
    } else if (fingers === 3) {
        playerCar.targetLane = 1;
    } else if (fingers === 4) {
        playerCar.targetLane = 2;
    }
    
    lastGestureTime = Date.now();
}

// Keyboard controls
let keyState = {
    left: false,
    right: false,
    brake: false
};

function handleKeyDown(e) {
    if (e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        if (gameState === 'start') {
            startGame();
        } else if (gameState === 'gameover') {
            restartGame();
        }
    }
    
    if (e.key === 'Escape') {
        if (gameState === 'gameover') {
            gameState = 'start';
            showScreen('start');
        }
    }
    
    if (gameState !== 'playing') return;
    
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keyState.left = true;
        playerCar.targetLane = Math.max(0, playerCar.targetLane - 1);
    }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keyState.right = true;
        playerCar.targetLane = Math.min(2, playerCar.targetLane + 1);
    }
    if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        keyState.brake = true;
        playerCar.brake = true;
    }
}

function handleKeyUp(e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keyState.left = false;
    }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keyState.right = false;
    }
    if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        keyState.brake = false;
        playerCar.brake = false;
    }
}

// Game control
function startGame() {
    gameState = 'playing';
    showScreen('playing');
    resetGame();
}

function restartGame() {
    gameState = 'playing';
    showScreen('playing');
    resetGame();
}

function resetGame() {
    playerCar.speed = CRUISE_SPEED;
    playerCar.targetLane = 1;
    playerCar.currentLane = 1;
    playerCar.x = lanePositions[1];
    playerCar.brake = false;
    npcs = [];
    scrollOffset = 0;
    gameStartTime = Date.now();
    vehiclesDodged = 0;
    npcsPassedSet.clear();
    lastNPCSpawn = Date.now();
}

function showScreen(screen) {
    const startScreen = document.getElementById('startScreen');
    const gameOverScreen = document.getElementById('gameOverScreen');
    
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    
    if (screen === 'start') {
        startScreen.classList.remove('hidden');
    } else if (screen === 'gameover') {
        gameOverScreen.classList.remove('hidden');
    }
}

// Game loop
function gameLoop() {
    update();
    render();
    requestAnimationFrame(gameLoop);
}

// Update game state
function update() {
    if (gameState !== 'playing') return;
    
    // Update car speed
    if (playerCar.brake) {
        playerCar.speed = Math.max(MIN_SPEED, playerCar.speed - BRAKE_DECEL);
    } else {
        if (playerCar.speed < CRUISE_SPEED) {
            playerCar.speed += 0.06;
        } else if (playerCar.speed > CRUISE_SPEED) {
            playerCar.speed -= 0.02;
        }
    }
    playerCar.speed = Math.max(MIN_SPEED, Math.min(MAX_SPEED, playerCar.speed));
    
    // Update scroll offset
    scrollOffset += playerCar.speed;
    if (scrollOffset > 10000000) {
        scrollOffset = scrollOffset % 1000;
    }
    
    // Update car lane position
    const targetX = lanePositions[playerCar.targetLane];
    const diff = targetX - playerCar.x;
    if (Math.abs(diff) > 1) {
        playerCar.x += diff * 0.15;
    } else {
        playerCar.x = targetX;
    }
    
    // Spawn NPCs
    const now = Date.now();
    if (now - lastNPCSpawn > NPC_SPAWN_INTERVAL) {
        spawnNPC();
        lastNPCSpawn = now;
    }
    
    // Update NPCs
    for (let i = npcs.length - 1; i >= 0; i--) {
        const npc = npcs[i];
        npc.y += playerCar.speed + npc.speed;
        
        // Check if NPC passed player
        const npcId = npc.id;
        if (npc.y > playerCar.y + playerCar.height / 2 + npc.height / 2) {
            if (!npcsPassedSet.has(npcId)) {
                npcsPassedSet.add(npcId);
                vehiclesDodged++;
            }
        }
        
        // Remove NPCs that are off screen
        if (npc.y > ROAD_TOP + ROAD_HEIGHT + 100) {
            npcs.splice(i, 1);
        }
    }
    
    // Check collisions
    for (const npc of npcs) {
        if (checkCollision(playerCar, npc)) {
            gameOver();
            break;
        }
    }
    
    // Update HUD
    updateHUD();
    
    // Update lane status
    const laneNames = ['2 Fingers (Left)', '3 Fingers (Middle)', '4 Fingers (Right)'];
    document.getElementById('laneStatus').textContent = `Lane: ${laneNames[playerCar.targetLane]}`;
}

// Spawn NPC vehicle
let npcIdCounter = 0;
function spawnNPC() {
    // Random lane
    const lane = Math.floor(Math.random() * LANES);
    const x = lanePositions[lane];
    
    // Check if lane is clear
    for (const npc of npcs) {
        const npcLane = Math.floor((npc.x - ROAD_LEFT) / LANE_WIDTH);
        if (npcLane === lane && npc.y < ROAD_TOP + 200) {
            return; // Don't spawn if lane occupied near top
        }
    }
    
    npcs.push({
        id: npcIdCounter++,
        x: x,
        y: ROAD_TOP - 50,
        width: 45,
        height: 70,
        speed: 0.5 + Math.random() * 1.5,
        color: NPC_COLORS[Math.floor(Math.random() * NPC_COLORS.length)]
    });
}

// Collision detection
function checkCollision(car, npc) {
    return !(car.x + car.width / 2 < npc.x - npc.width / 2 ||
             car.x - car.width / 2 > npc.x + npc.width / 2 ||
             car.y + car.height / 2 < npc.y - npc.height / 2 ||
             car.y - car.height / 2 > npc.y + npc.height / 2);
}

// Game over
function gameOver() {
    gameState = 'gameover';
    const elapsed = (Date.now() - gameStartTime) / 1000;
    const minutes = Math.floor(elapsed / 60);
    const seconds = Math.floor(elapsed % 60);
    document.getElementById('finalTime').textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    document.getElementById('finalDodged').textContent = vehiclesDodged;
    showScreen('gameover');
}

// Update HUD
function updateHUD() {
    document.getElementById('speed').textContent = playerCar.speed.toFixed(2);
    
    const elapsed = (Date.now() - gameStartTime) / 1000;
    const minutes = Math.floor(elapsed / 60);
    const seconds = Math.floor(elapsed % 60);
    document.getElementById('timer').textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    
    document.getElementById('dodged').textContent = vehiclesDodged;
}

// Render
function render() {
    // Clear canvas
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    
    // Draw road
    drawRoad();
    
    // Draw NPCs
    for (const npc of npcs) {
        drawCar(npc.x, npc.y, npc.width, npc.height, npc.color);
    }
    
    // Draw player car
    drawCar(playerCar.x, playerCar.y, playerCar.width, playerCar.height, CAR_COLOR);
    
    // Draw lane labels
    ctx.fillStyle = '#a0a0a0';
    ctx.font = '14px Arial';
    for (let i = 0; i < LANES; i++) {
        ctx.fillText(`L${i + 1}`, lanePositions[i] - 10, ROAD_TOP + 30);
        ctx.beginPath();
        ctx.arc(lanePositions[i], ROAD_TOP + 20, 4, 0, Math.PI * 2);
        ctx.fill();
    }
}

// Draw road
function drawRoad() {
    // Road surface
    ctx.fillStyle = ROAD_COLOR;
    ctx.fillRect(ROAD_LEFT, ROAD_TOP, ROAD_WIDTH, ROAD_HEIGHT);
    
    // Road edges
    ctx.strokeStyle = EDGE_COLOR;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(ROAD_LEFT, ROAD_TOP);
    ctx.lineTo(ROAD_LEFT, ROAD_TOP + ROAD_HEIGHT);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ROAD_LEFT + ROAD_WIDTH, ROAD_TOP);
    ctx.lineTo(ROAD_LEFT + ROAD_WIDTH, ROAD_TOP + ROAD_HEIGHT);
    ctx.stroke();
    
    // Lane markers
    const dashLength = 18;
    const gap = 18;
    const patternLen = dashLength + gap;
    const baseOffset = scrollOffset % patternLen;
    
    ctx.fillStyle = LANE_MARKER_COLOR;
    for (let i = 1; i < LANES; i++) {
        const x = ROAD_LEFT + LANE_WIDTH * i;
        let y = ROAD_TOP - baseOffset;
        while (y < ROAD_TOP + ROAD_HEIGHT) {
            const segH = Math.min(dashLength, ROAD_TOP + ROAD_HEIGHT - y);
            if (segH > 0) {
                ctx.fillRect(x - 2, y, 4, segH);
            }
            y += patternLen;
        }
    }
}

// Draw car
function drawCar(x, y, width, height, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x - width / 2, y - height / 2, width, height);
    
    // Add simple car details
    ctx.fillStyle = '#111';
    ctx.fillRect(x - width / 2 + 5, y - height / 2 + 10, width - 10, 15); // windshield
    ctx.fillRect(x - width / 2 + 5, y + height / 2 - 25, width - 10, 15); // rear window
}

// Start on load
window.addEventListener('load', init);
