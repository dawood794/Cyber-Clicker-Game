const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, 'gameState.json');

app.use(express.json());
app.use(express.static(__dirname));

// Helper: Load game data
function loadGameState() {
    if (!fs.existsSync(DATA_FILE)) {
        return { totalBytes: 0, highestScore: 0, clickPower: 1, clickUpgrades: 0, autoUpgrades: 0 };
    }
    const raw = fs.readFileSync(DATA_FILE);
    return JSON.parse(raw);
}

// Helper: Save game data
function saveGameState(state) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2));
}

// GET Route: Fetch game state
app.get('/api/game/state', (req, res) => {
    res.json(loadGameState());
});

// POST Route: Handle manual click pad hit
app.post('/api/game/click', (req, res) => {
    let state = loadGameState();
    
    // Add points based on active click power tracking variables
    state.totalBytes += state.clickPower;
    
    if (state.totalBytes > state.highestScore) {
        state.highestScore = state.totalBytes;
    }
    
    saveGameState(state);
    res.json({ success: true, state });
});

// POST Route: Buy Click Multiplier Upgrade
app.post('/api/game/upgrade/click', (req, res) => {
    let state = loadGameState();
    // Scaling cost equation: base cost 25 scaling up by 1.6x per level
    const upgradeCost = Math.floor(25 * Math.pow(1.6, state.clickUpgrades || 0));
    
    if (state.totalBytes >= upgradeCost) {
        state.totalBytes -= upgradeCost;
        state.clickUpgrades = (state.clickUpgrades || 0) + 1;
        // Every upgrade doubles or stacks click performance
        state.clickPower = 1 + state.clickUpgrades; 
        
        saveGameState(state);
        res.json({ success: true, state });
    } else {
        res.status(400).json({ success: false, error: "Insufficient Bytes" });
    }
});

// POST Route: Buy Auto-Generator Upgrade
app.post('/api/game/upgrade/auto', (req, res) => {
    let state = loadGameState();
    const upgradeCost = Math.floor(50 * Math.pow(1.5, state.autoUpgrades));
    
    if (state.totalBytes >= upgradeCost) {
        state.totalBytes -= upgradeCost;
        state.autoUpgrades += 1;
        saveGameState(state);
        res.json({ success: true, state });
    } else {
        res.status(400).json({ success: false, error: "Not enough Bytes!" });
    }
});

// POST Route: Reset Game Stats
app.post('/api/game/reset', (req, res) => {
    const freshState = { totalBytes: 0, highestScore: 0, clickPower: 1, clickUpgrades: 0, autoUpgrades: 0 };
    saveGameState(freshState);
    res.json({ success: true, state: freshState });
});

app.listen(PORT, () => {
    console.log(`Arcade server active at http://localhost:${PORT}`);
});