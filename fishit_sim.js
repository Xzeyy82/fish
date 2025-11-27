// =================================================================
// 1. DATA GAME: IKAN, PANCING, DAN INVENTORY
// =================================================================

const FISHES = [
    { name: "Ikan Biasa", rarity: 0.6, value: 5, icon: "🐠" },
    { name: "Kakap Merah", rarity: 0.25, value: 20, icon: "🐡" },
    { name: "Kerapu Langka", rarity: 0.1, value: 75, icon: "🐟" },
    { name: "Ikan Rahasia", rarity: 0.05, value: 300, icon: "🦈" }
];

const RODS = [
    { name: "Pancing Dasar", cost: 0, power: 1.0 },
    { name: "Pancing Perunggu", cost: 500, power: 1.5 },
    { name: "Pancing Emas", cost: 2500, power: 2.0 },
    { name: "Pancing Kristal", cost: 10000, power: 3.0 }
];

let gameState = {
    coins: 100,
    inventory: [],
    currentRodIndex: 0,
    isFishing: false
};

// =================================================================
// 2. ELEMEN DOM UTAMA
// =================================================================

const coinCountEl = document.getElementById('coinCount');
const rodNameEl = document.getElementById('rodName');
const castButtonEl = document.getElementById('castButton');
const castStatusEl = document.getElementById('castStatus');
const fishingProgressContainer = document.getElementById('fishingProgress');
const fishingProgressFill = fishingProgressContainer.querySelector('.progress-fill');
const catchResultEl = document.getElementById('catchResult');
const inventoryListEl = document.getElementById('inventoryList');
const emptyInventoryEl = document.getElementById('emptyInventory');
const sellAllButtonEl = document.getElementById('sellAllButton');
const shopItemsEl = document.getElementById('shopItems');

// =================================================================
// 3. FUNGSI UTILITY & RENDER
// =================================================================

function updateUI() {
    // Update Statistik
    coinCountEl.textContent = gameState.coins.toFixed(0);
    rodNameEl.textContent = RODS[gameState.currentRodIndex].name;
    
    // Update Inventory
    if (gameState.inventory.length === 0) {
        emptyInventoryEl.style.display = 'block';
        inventoryListEl.innerHTML = '';
        sellAllButtonEl.disabled = true;
    } else {
        emptyInventoryEl.style.display = 'none';
        sellAllButtonEl.disabled = false;
        renderInventory();
    }
    
    // Update Toko
    renderShop();
}

function renderInventory() {
    inventoryListEl.innerHTML = ''; // Kosongkan dulu
    
    const fishCounts = {};
    gameState.inventory.forEach(fish => {
        fishCounts[fish.name] = (fishCounts[fish.name] || 0) + 1;
    });

    for (const fishName in fishCounts) {
        const fish = FISHES.find(f => f.name === fishName);
        const count = fishCounts[fishName];
        
        const card = document.createElement('div');
        card.className = 'fish-item-card';
        card.innerHTML = `
            ${fish.icon}
            <br>
            <strong>${fishName}</strong>
            <br>
            x${count}
        `;
        inventoryListEl.appendChild(card);
    }
}

function renderShop() {
    shopItemsEl.innerHTML = '';
    RODS.forEach((rod, index) => {
        if (index > 0) {
            const itemDiv = document.createElement('div');
            itemDiv.className = 'shop-item';
            
            itemDiv.innerHTML = `
                <span>${rod.name} (Power ${rod.power}x)</span>
                <button class="buy-button" data-index="${index}" ${gameState.currentRodIndex >= index || gameState.coins < rod.cost ? 'disabled' : ''}>
                    Beli (${rod.cost} Koin)
                </button>
            `;
            shopItemsEl.appendChild(itemDiv);
        }
    });

    // Pasang listener pada tombol beli
    shopItemsEl.querySelectorAll('.buy-button').forEach(button => {
        button.addEventListener('click', buyRod);
    });
}

// =================================================================
// 4. LOGIKA GAME INTI
// =================================================================

function getRandomFish() {
    const powerBonus = RODS[gameState.currentRodIndex].power;
    const rng = Math.random();
    let cumulativeRarity = 0;
    
    // Sesuaikan probabilitas kelangkaan dengan power pancing
    const adjustedFishes = FISHES.map(fish => ({
        ...fish,
        // Meningkatkan kelangkaan dengan power pancing
        adjustedRarity: fish.rarity * (1 + (powerBonus - 1) * 0.5) 
    }));
    
    // Normalisasi probabilitas agar totalnya tetap 1
    const totalRarity = adjustedFishes.reduce((sum, fish) => sum + fish.adjustedRarity, 0);
    const normalizedFishes = adjustedFishes.map(fish => ({
        ...fish,
        normalizedRarity: fish.adjustedRarity / totalRarity
    }));

    for (const fish of normalizedFishes.reverse()) { // Cari dari yang paling langka
        cumulativeRarity += fish.normalizedRarity;
        if (rng < cumulativeRarity) {
            return fish;
        }
    }
    // Fallback ke ikan paling dasar jika ada masalah probabilitas
    return FISHES[0]; 
}

// =================================================================
// 5. EVENT HANDLERS
// =================================================================

function startFishing() {
    if (gameState.isFishing) return;

    gameState.isFishing = true;
    castButtonEl.disabled = true;
    sellAllButtonEl.disabled = true;
    fishingProgressContainer.style.display = 'block';
    castStatusEl.textContent = 'Menunggu gigitan...';
    catchResultEl.textContent = '';
    
    let progress = 0;
    const duration = 2000; // Waktu pancing (2 detik)
    const intervalTime = 50;

    const interval = setInterval(() => {
        progress += intervalTime;
        const width = (progress / duration) * 100;
        fishingProgressFill.style.width = `${width}%`;
        
        if (progress >= duration) {
            clearInterval(interval);
            finishFishing();
        }
    }, intervalTime);
}

function finishFishing() {
    gameState.isFishing = false;
    castButtonEl.disabled = false;
    fishingProgressContainer.style.display = 'none';
    fishingProgressFill.style.width = '0%';
    
    const caughtFish = getRandomFish();
    gameState.inventory.push(caughtFish);

    castStatusEl.textContent = 'Siap memancing!';
    catchResultEl.textContent = `Anda menangkap: ${caughtFish.icon} ${caughtFish.name}!`;

    updateUI();
}

function sellAllFish() {
    if (gameState.inventory.length === 0) return;
    
    let totalEarnings = 0;
    gameState.inventory.forEach(fish => {
        totalEarnings += fish.value;
    });

    gameState.coins += totalEarnings;
    gameState.inventory = [];
    
    alert(`Semua ikan terjual! Anda mendapatkan ${totalEarnings.toFixed(0)} Koin.`);
    updateUI();
}

function buyRod(event) {
    const index = parseInt(event.currentTarget.getAttribute('data-index'));
    const rod = RODS[index];

    if (gameState.coins >= rod.cost) {
        gameState.coins -= rod.cost;
        gameState.currentRodIndex = index;
        alert(`Selamat! Anda membeli ${rod.name}. Kekuatan Pancing ditingkatkan.`);
        updateUI();
    } else {
        alert("Koin Anda tidak cukup!");
    }
}

// =================================================================
// 6. INISIALISASI
// =================================================================

function initialize() {
    // 1. Tambahkan event listener
    castButtonEl.addEventListener('click', startFishing);
    sellAllButtonEl.addEventListener('click', sellAllFish);

    // 2. Render awal UI
    updateUI();
}

initialize();
