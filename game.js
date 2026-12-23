    // =========================================================================
    // 1. TILE DEFINITIONS & COLORS
    // =========================================================================
    const CHUNK_SIZE = 32;
    const TILE = {
      EMPTY: 0,
      GRASS: 1,
      ROAD: 2,
      WATER: 3,
      PARK: 4,
      TREE: 5,
      FLOOR_INDOOR: 6,
      WALL: 7,
      WINDOW: 8,
      DOOR: 9,
      RUBBLE: 10,
      STAIR: 11,
      CHEST: 12,
      CABINET: 13,
      COUCH: 14,
      BED: 15,
      STOVE: 16,
      COUNTER: 17,
      RUG: 18,
      CRYSTAL: 19,
      ROCK: 20,
      DRAIN: 21,
      DUNGEON_FLOOR: 22,
      ORE: 23,
      STORAGE_CHEST: 24
    };

    const TILE_COLORS = {
      [TILE.EMPTY]: null,
      [TILE.GRASS]: "#2b4228",
      [TILE.ROAD]: "#75614b",
      [TILE.WATER]: "#2563eb",
      [TILE.PARK]: "#355e32",
      [TILE.TREE]: "#1e3a1e",
      [TILE.FLOOR_INDOOR]: "#5c4d3e",
      [TILE.WALL]: "#8a7564",
      [TILE.WINDOW]: "#7dd3fc",
      [TILE.DOOR]: "#92400e",
      [TILE.RUBBLE]: "#64748b",
      [TILE.STAIR]: "#f59e0b",
      [TILE.CHEST]: "#d97706",
      [TILE.CABINET]: "#78350f",
      [TILE.COUCH]: "#9f1239",
      [TILE.BED]: "#4338ca",
      [TILE.STOVE]: "#334155",
      [TILE.COUNTER]: "#a8a29e",
      [TILE.RUG]: "#7c2d12",
      [TILE.CRYSTAL]: "#c084fc",
      [TILE.ROCK]: "#475569",
      [TILE.DRAIN]: "#1e293b",
      [TILE.DUNGEON_FLOOR]: "#2e2926",
      [TILE.ORE]: "#f59e0b",
      [TILE.STORAGE_CHEST]: "#b45309"
    };

    const GRASS_ASSET_PATH = "DungeonAssets/GRASS/";
    const GRASS_ALTERNATE_FILES = [
      "pixel-tileset.png",
      "pixel-tileset(1).png",
      "pixel-tileset(3).png",
      "pixel-tileset(4).png",
      "pixel-tileset(5).png",
      "pixel-tileset(6).png",
      "pixel-tileset(7).png",
      "pixel-tileset(8).png"
    ];

    function loadGrassImage(fileName) {
      const image = new Image();
      image.addEventListener("error", () => {
        console.error(`Failed to load grass tile asset: ${GRASS_ASSET_PATH}${fileName}`);
      });
      image.src = `${GRASS_ASSET_PATH}${fileName}`;
      return image;
    }

    const grassDefaultImage = loadGrassImage("GRASS_DEFAULT.png");
    const grassAlternateImages = GRASS_ALTERNATE_FILES.map(loadGrassImage);

    class SimplexNoise {
      constructor(seed = 0x2f6e2b1) {
        const permutation = Array.from({ length: 256 }, (_, index) => index);
        let state = seed >>> 0;
        const random = () => {
          state += 0x6d2b79f5;
          let value = state;
          value = Math.imul(value ^ (value >>> 15), value | 1);
          value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
          return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
        };

        for (let i = 255; i > 0; i--) {
          const j = Math.floor(random() * (i + 1));
          [permutation[i], permutation[j]] = [permutation[j], permutation[i]];
        }

        this.permutation = new Uint8Array(512);
        for (let i = 0; i < 512; i++) this.permutation[i] = permutation[i & 255];
      }

      noise2D(x, y) {
        const F2 = 0.5 * (Math.sqrt(3) - 1);
        const G2 = (3 - Math.sqrt(3)) / 6;
        const s = (x + y) * F2;
        const i = Math.floor(x + s);
        const j = Math.floor(y + s);
        const t = (i + j) * G2;
        const x0 = x - (i - t);
        const y0 = y - (j - t);
        const i1 = x0 > y0 ? 1 : 0;
        const j1 = x0 > y0 ? 0 : 1;
        const x1 = x0 - i1 + G2;
        const y1 = y0 - j1 + G2;
        const x2 = x0 - 1 + 2 * G2;
        const y2 = y0 - 1 + 2 * G2;
        const ii = i & 255;
        const jj = j & 255;
        const gi0 = this.permutation[ii + this.permutation[jj]] % 12;
        const gi1 = this.permutation[ii + i1 + this.permutation[jj + j1]] % 12;
        const gi2 = this.permutation[ii + 1 + this.permutation[jj + 1]] % 12;
        const gradients = [
          [1, 1], [-1, 1], [1, -1], [-1, -1],
          [1, 0], [-1, 0], [1, 0], [-1, 0],
          [0, 1], [0, -1], [0, 1], [0, -1]
        ];

        const gradient = (index, px, py) =>
          gradients[index][0] * px + gradients[index][1] * py;
        const contribution = (t0, px, py, index) =>
          t0 < 0 ? 0 : t0 * t0 * t0 * t0 * gradient(index, px, py);

        const t0 = 0.5 - x0 * x0 - y0 * y0;
        const t1 = 0.5 - x1 * x1 - y1 * y1;
        const t2 = 0.5 - x2 * x2 - y2 * y2;
        return 70 * (
          contribution(t0, x0, y0, gi0) +
          contribution(t1, x1, y1, gi1) +
          contribution(t2, x2, y2, gi2)
        );
      }
    }

    const roadNoise = new SimplexNoise(0x3c424d);
    const ROAD_TILE_CACHE_LIMIT = 512;
    const roadTileCache = new Map();

    function hashTileCoordinates(tx, ty) {
      let hash = Math.imul(tx, 374761393) ^ Math.imul(ty, 668265263);
      hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
      return (hash ^ (hash >>> 16)) >>> 0;
    }

    function getGrassTileImage(tx, ty) {
      const hash = hashTileCoordinates(tx, ty);
      if ((hash & 7) !== 0) return grassDefaultImage;
      return grassAlternateImages[(hash >>> 3) % grassAlternateImages.length];
    }

    function drawGrassTile(sx, sy, ts, tx, ty) {
      const image = getGrassTileImage(tx, ty);
      if (!image.complete || image.naturalWidth === 0) return false;

      const smoothingEnabled = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(image, sx, sy, ts + 0.5, ts + 0.5);
      ctx.imageSmoothingEnabled = smoothingEnabled;
      return true;
    }

    function getRoadTileMask(layer, tx, ty) {
      let mask = 0;
      if (getTile(layer, tx, ty - 1) === TILE.ROAD) mask |= 1;
      if (getTile(layer, tx + 1, ty) === TILE.ROAD) mask |= 2;
      if (getTile(layer, tx, ty + 1) === TILE.ROAD) mask |= 4;
      if (getTile(layer, tx - 1, ty) === TILE.ROAD) mask |= 8;
      return mask;
    }

    function getRoadShapeDistance(px, py, mask) {
      const dx = px - 0.5;
      const dy = py - 0.5;
      const halfWidth = 0.3125;
      let distance = Math.hypot(dx, dy) - halfWidth;

      if ((mask & 1) && dy <= 0) distance = Math.min(distance, Math.abs(dx) - halfWidth);
      if ((mask & 2) && dx >= 0) distance = Math.min(distance, Math.abs(dy) - halfWidth);
      if ((mask & 4) && dy >= 0) distance = Math.min(distance, Math.abs(dx) - halfWidth);
      if ((mask & 8) && dx <= 0) distance = Math.min(distance, Math.abs(dy) - halfWidth);
      return distance;
    }

    function getRoadEdgeNoise(x, y) {
      return roadNoise.noise2D(x, y) * 0.7 +
             roadNoise.noise2D(x * 2.17 + 19.3, y * 2.17 - 11.7) * 0.3;
    }

    function parseHexColor(hex) {
      const value = Number.parseInt(hex.slice(1), 16);
      return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
    }

    function createRoadTileCanvas(mask, tx, ty, grassImage) {
      const size = 64;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const tileCtx = canvas.getContext("2d");
      tileCtx.imageSmoothingEnabled = false;
      tileCtx.drawImage(grassImage, 0, 0, size, size);

      const roadData = tileCtx.createImageData(size, size);
      const tuftData = tileCtx.createImageData(size, size);
      const roadColor = parseHexColor(TILE_COLORS[TILE.ROAD]);
      const roadMask = new Uint8Array(size * size);

      for (let py = 0; py < size; py++) {
        for (let px = 0; px < size; px++) {
          const localX = (px + 0.5) / size;
          const localY = (py + 0.5) / size;
          const worldX = tx + localX;
          const worldY = ty + localY;
          const shapeDistance = getRoadShapeDistance(localX, localY, mask);
          const edgeOffset = getRoadEdgeNoise(worldX * 0.12, worldY * 0.12) * 0.035;
          const edgeDistance = shapeDistance - edgeOffset;
          const isRoad = mask === 15 || edgeDistance <= 0;
          const index = (py * size + px) * 4;

          if (isRoad) {
            roadMask[py * size + px] = 1;
            roadData.data[index] = roadColor[0];
            roadData.data[index + 1] = roadColor[1];
            roadData.data[index + 2] = roadColor[2];
            roadData.data[index + 3] = 255;
          }
        }
      }

      if (mask !== 15) {
        for (let py = 0; py < size; py++) {
          for (let px = 0; px < size; px++) {
            const index = py * size + px;
            if (!roadMask[index]) continue;

            const touchesGrass =
              (px > 0 && !roadMask[index - 1]) ||
              (px + 1 < size && !roadMask[index + 1]) ||
              (py > 0 && !roadMask[index - size]) ||
              (py + 1 < size && !roadMask[index + size]) ||
              (px === 0 && !(mask & 8)) ||
              (px === size - 1 && !(mask & 2)) ||
              (py === 0 && !(mask & 1)) ||
              (py === size - 1 && !(mask & 4));

            if (touchesGrass) {
              tuftData.data[index * 4 + 3] = 255;
            }
          }
        }
      }

      const roadCanvas = document.createElement("canvas");
      roadCanvas.width = size;
      roadCanvas.height = size;
      roadCanvas.getContext("2d").putImageData(roadData, 0, 0);
      tileCtx.drawImage(roadCanvas, 0, 0);

      const tuftMaskCanvas = document.createElement("canvas");
      tuftMaskCanvas.width = size;
      tuftMaskCanvas.height = size;
      tuftMaskCanvas.getContext("2d").putImageData(tuftData, 0, 0);

      const tuftCanvas = document.createElement("canvas");
      tuftCanvas.width = size;
      tuftCanvas.height = size;
      const tuftCtx = tuftCanvas.getContext("2d");
      tuftCtx.drawImage(grassImage, 0, 0, size, size);
      tuftCtx.globalCompositeOperation = "destination-in";
      tuftCtx.drawImage(tuftMaskCanvas, 0, 0);
      tileCtx.drawImage(tuftCanvas, 0, 0);

      return canvas;
    }

    function getRoadTileCanvas(mask, tx, ty, grassImage) {
      const key = `${mask}:${tx},${ty}:${grassImage.src}`;
      let canvas = roadTileCache.get(key);
      if (canvas) return canvas;

      canvas = createRoadTileCanvas(mask, tx, ty, grassImage);
      if (roadTileCache.size >= ROAD_TILE_CACHE_LIMIT) {
        roadTileCache.delete(roadTileCache.keys().next().value);
      }
      roadTileCache.set(key, canvas);
      return canvas;
    }

    function drawRoadTile(sx, sy, ts, tx, ty, layer) {
      const mask = getRoadTileMask(layer, tx, ty);
      const grassImage = getGrassTileImage(tx, ty);
      if (!grassImage.complete || grassImage.naturalWidth === 0) {
        const roadWidth = ts * 0.625;
        const halfWidth = roadWidth / 2;
        const centerX = sx + ts / 2;
        const centerY = sy + ts / 2;
        ctx.fillStyle = TILE_COLORS[TILE.GRASS];
        ctx.fillRect(sx, sy, ts + 0.5, ts + 0.5);
        ctx.fillStyle = TILE_COLORS[TILE.ROAD];
        ctx.beginPath();
        ctx.arc(centerX, centerY, halfWidth, 0, Math.PI * 2);
        ctx.fill();
        if (mask & 1) ctx.fillRect(centerX - halfWidth, sy, roadWidth, ts / 2);
        if (mask & 2) ctx.fillRect(centerX, centerY - halfWidth, ts / 2, roadWidth);
        if (mask & 4) ctx.fillRect(centerX - halfWidth, centerY, roadWidth, ts / 2);
        if (mask & 8) ctx.fillRect(sx, centerY - halfWidth, ts / 2, roadWidth);
        return false;
      }

      const smoothingEnabled = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(getRoadTileCanvas(mask, tx, ty, grassImage),
                    sx, sy, ts + 0.5, ts + 0.5);
      ctx.imageSmoothingEnabled = smoothingEnabled;
      return true;
    }

    function isSolidTile(id) {
      return id === TILE.WALL || id === TILE.WINDOW || id === TILE.WATER ||
             id === TILE.TREE || id === TILE.CHEST || id === TILE.CABINET ||
             id === TILE.COUCH || id === TILE.BED || id === TILE.STOVE ||
             id === TILE.COUNTER || id === TILE.ROCK || id === TILE.ORE ||
             id === TILE.RUBBLE || id === TILE.STORAGE_CHEST;
    }

    // =========================================================================
    // 2. ITEMS, INVENTORY, EQUIPMENT & BREAKING STATE
    // =========================================================================
    const ITEM_DEFS = {
      SWORD:         { name: "Iron Sword",     icon: "⚔", color: "#cbd5e1", slot: "mainhand", stats: "+2 DMG (Weapon Quality)", desc: "Mainhand weapon. Click or drag to equip." },
      HELM:          { name: "Iron Helm",      icon: "⛑", color: "#94a3b8", slot: "helm",     stats: "+2 Max HP • +1 Armor", desc: "Head armor. Protects your skull in dungeons." },
      CHESTPLATE:    { name: "Chestplate",     icon: "👕", color: "#64748b", slot: "chest",    stats: "+4 Max HP • +2 Armor", desc: "Sturdy iron torso plating." },
      PANTS:         { name: "Iron Pants",     icon: "👖", color: "#475569", slot: "legs",     stats: "+3 Max HP • +1 Armor", desc: "Heavy leg armor. Better than nothing." },
      SHIELD:        { name: "Wooden Shield",  icon: "⛨", color: "#b45309", slot: "offhand",  stats: "+2 Max HP • +1 Block", desc: "Offhand shield. Absorbs light hits." },
      NECKLACE:      { name: "Mana Necklace",  icon: "📿", color: "#38bdf8", slot: "necklace", stats: "Random +0–4 HP • +0–1 DMG", desc: "Rolls low bonus stats when equipped." },
      RING_GOLD:     { name: "Gold Ring",      icon: "💍", color: "#fbbf24", slot: "ring",     stats: "Random +0–3 HP • +0–1 DMG", desc: "Fits Ring 1 or Ring 2." },
      RING_SAPPHIRE: { name: "Sapphire Ring",  icon: "💎", color: "#60a5fa", slot: "ring",     stats: "Random +0–3 HP • +0–1 DMG", desc: "Fits Ring 1 or Ring 2." },
      CRYSTAL:       { name: "Mana Crystal",   icon: "🔮", color: "#c084fc", slot: null,       stats: "Adornment (Unequipable)", desc: "Rare magical shard. Could be socketed later." },
      BLOCK_WALL:    { name: "Wall Block",     icon: "🧱", color: "#8a7564", slot: null,       stats: "Placeable Block", desc: "Salvaged wall material. Place with P or Right-Click." },
      BLOCK_WOOD:    { name: "Wood Scrap",     icon: "🪵", color: "#92400e", slot: null,       stats: "Crafting Material", desc: "Could be made into something more with a workstation." },
      BLOCK_RUBBLE:  { name: "Rubble",         icon: "🪨", color: "#64748b", slot: null,       stats: "Placeable Block", desc: "Crushed stone debris. Good for fortifying." },
      CHEST_ITEM:    { name: "Storage Chest",  icon: "📦", color: "#d97706", slot: null,       stats: "Placeable Storage", desc: "A movable chest! Place with P or Right-Click." },
      ORE_IRON:      { name: "Iron Ore",       icon: "⛏", color: "#fbbf24", slot: null,       stats: "Raw Resource", desc: "Could be smelted into ingots at a furnace." },
      BONE:          { name: "Bone",           icon: "🦴", color: "#e2e8f0", slot: null,       stats: "Monster Drop", desc: "Dropped by a Sword Skeleton." },
      MOLDY_MEAT:    { name: "Moldy Meat",     icon: "🥩", color: "#84cc16", slot: null,       stats: "Monster Drop", desc: "Dropped by a Zombie. Probably shouldn't eat this." },
      TOOTH:         { name: "Goblin Tooth",   icon: "🦷", color: "#fef08a", slot: null,       stats: "Monster Drop", desc: "Dropped by a Goblin." }
    };
    const monsters = []; // Active one-time dungeon monsters { id, type, level, layer, x, y, hp, maxHp, speed, color, icon, drop }
    const spawnedDungeonKeys = new Set();
    const dungeonOrigins = []; // Track {x, y} so underground dungeons don't collide
    const dungeonMeta = new Map(); // Key "x,y" -> { level }
    let activeCombat = null; // { enemy, playerHp, playerMaxHp, enemyHp, turn, busy }
    const equipBonuses = { necklace: { hp: 0, dmg: 0 }, ring1: { hp: 0, dmg: 0 }, ring2: { hp: 0, dmg: 0 } };
    function getPlayerMaxHp() {
      let bonus = 0;
      if (equipment.necklace) bonus += equipBonuses.necklace.hp;
      if (equipment.ring1) bonus += equipBonuses.ring1.hp;
      if (equipment.ring2) bonus += equipBonuses.ring2.hp;
      return 20 + bonus;
    }
    function getPlayerDmgBonus() {
      let bonus = equipment.mainhand === "SWORD" ? 2 : 0; // Weapon quality
      if (equipment.necklace) bonus += equipBonuses.necklace.dmg;
      if (equipment.ring1) bonus += equipBonuses.ring1.dmg;
      if (equipment.ring2) bonus += equipBonuses.ring2.dmg;
      return bonus;
    }
    // Minecraft-style Inventory: 36 slots (0..8 = hotbar, 9..35 = main backpack)
    const INV_SIZE = 36;
    const inventory = new Array(INV_SIZE).fill(null);
    // Core Keeper-style Equipment Panel slots
    const equipment = { helm: null, chest: null, legs: null, necklace: null, ring1: null, ring2: null, mainhand: null, offhand: null };
    // Countertop 1-item display storage: key "layer:x,y" -> itemId
    const counterItems = new Map();
    // Persistent storage chest inventories: key "layer:x,y" -> Array(27)
    const storageChests = new Map();
    let activeChestKey = null;
    let chestOpen = false;
    let selectedHotbar = 0;
    let invOpen = false;
    // Track looted container coordinates so chests/cabinets/crystals can only be looted once
    const lootedKeys = new Set();
    // Block Breaking State (Hold B)
    let breaking = { active: false, tx: 0, ty: 0, progress: 0, duration: 0.9 };
    let dragSource = null; // { kind: "inv", index } or { kind: "equip", key }
    let pendingDestroy = null; // { kind, index, key, name }
    // =========================================================================
    // 3. WORLD CHUNKS, VECTOR CACHE & PLAYER STATE
    // =========================================================================
    // chunks: Map key "layer:cx,cy" -> Uint8Array(CHUNK_SIZE * CHUNK_SIZE)
    const chunks = new Map();
    let rawVectors = { roads: [], buildings: [], waters: [], parks: [] };
    let osmAbortController = null;
    let osmRequestId = 0;
    let viewMode = "tiled";
    let ruinedMode = false;

    const player = { x: 0, y: 0, layer: 0, speed: 9.5, facingX: 0, facingY: 1 };
    const camera = { x: 0, y: 0, zoom: 28 };
    const keys = new Set();
    let lastStairTap = 0;
    let stairTimer = null;

    function chunkKey(layer, cx, cy) { return `${layer}:${cx},${cy}`; }

    function getOrCreateChunk(layer, cx, cy) {
      const k = chunkKey(layer, cx, cy);
      let c = chunks.get(k);
      if (!c) {
        c = new Uint8Array(CHUNK_SIZE * CHUNK_SIZE);
        if (layer === 0) c.fill(TILE.GRASS);
        else if (layer <= -1) c.fill(TILE.ROCK);
        else c.fill(TILE.EMPTY);
        chunks.set(k, c);
      }
      return c;
    }

    function getTile(layer, tx, ty) {
      const cx = Math.floor(tx / CHUNK_SIZE);
      const cy = Math.floor(ty / CHUNK_SIZE);
      const lx = ((tx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
      const ly = ((ty % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
      const c = chunks.get(chunkKey(layer, cx, cy));
      if (!c) return layer === 0 ? TILE.GRASS : (layer <= -1 ? TILE.ROCK : TILE.EMPTY);
      return c[ly * CHUNK_SIZE + lx];
    }

    function setTile(layer, tx, ty, val) {
      const cx = Math.floor(tx / CHUNK_SIZE);
      const cy = Math.floor(ty / CHUNK_SIZE);
      const lx = ((tx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
      const ly = ((ty % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
      const c = getOrCreateChunk(layer, cx, cy);
      c[ly * CHUNK_SIZE + lx] = val;
    }

    // =========================================================================
    // 4. TOAST & UI HELPERS
    // =========================================================================
    let toastTimeout = null;
    function showToast(msg) {
      const t = document.getElementById("toast");
      t.textContent = msg;
      t.classList.remove("hidden");
      clearTimeout(toastTimeout);
      toastTimeout = setTimeout(() => t.classList.add("hidden"), 2400);
    }

    const tooltipEl = document.getElementById("itemTooltip");
    function showTooltip(e, itemId, equipKey = null) {
      const def = ITEM_DEFS[itemId];
      if (!def) return;
      document.getElementById("ttName").textContent = def.name;
      const statsEl = document.getElementById("ttStats");
      let statsText = def.stats || "";
      if (equipKey && equipBonuses[equipKey]) {
        const b = equipBonuses[equipKey];
        statsText = `Rolled: +${b.hp} Max HP • +${b.dmg} DMG`;
      }
      if (statsText) {
        statsEl.textContent = statsText;
        statsEl.classList.remove("hidden");
      } else {
        statsEl.classList.add("hidden");
      }
      document.getElementById("ttDesc").textContent = def.desc || "";
      tooltipEl.classList.remove("hidden");
      moveTooltip(e);
    }
    function moveTooltip(e) {
      tooltipEl.style.left = (e.clientX + 14) + "px";
      tooltipEl.style.top = (e.clientY + 14) + "px";
    }
    function hideTooltip() {
      tooltipEl.classList.add("hidden");
    }

    function openDestroyConfirm(source) {
      let itemId = null;
      if (source.kind === "inv" && inventory[source.index]) itemId = inventory[source.index].id;
      if (source.kind === "equip" && equipment[source.key]) itemId = equipment[source.key];
      if (!itemId || !ITEM_DEFS[itemId]) return;
      pendingDestroy = { ...source, name: ITEM_DEFS[itemId].name };
      document.getElementById("destroyItemName").textContent = `Destroy ${pendingDestroy.name}? It will be lost forever!`;
      document.getElementById("destroyModal").classList.remove("hidden");
    }

    function addItemToInventory(itemId, count = 1) {
      // Stack into existing slot first
      for (let i = 0; i < INV_SIZE; i++) {
        if (inventory[i] && inventory[i].id === itemId && !ITEM_DEFS[itemId].slot) {
          inventory[i].count += count;
          renderInventoryUI();
          return true;
        }
      }
      // Otherwise find first empty slot
      for (let i = 0; i < INV_SIZE; i++) {
        if (!inventory[i]) {
          inventory[i] = { id: itemId, count };
          renderInventoryUI();
          return true;
        }
      }
      showToast("Inventory full!");
      return false;
    }

    function makeSlotEl(idx, isHotbarHighlight) {
      const slot = inventory[idx];
      const el = document.createElement("button");
      const active = isHotbarHighlight && idx === selectedHotbar;
      el.className = `h-11 w-11 rounded-lg border ${active ? "border-amber-400 bg-amber-500/20" : "border-slate-700 bg-slate-900/90"} flex items-center justify-center relative hover:border-sky-400 transition`;
      if (slot && ITEM_DEFS[slot.id]) {
        const def = ITEM_DEFS[slot.id];
        el.draggable = true;
        el.innerHTML = `<span class="text-lg pointer-events-none" style="color:${def.color}">${def.icon}</span>` +
                       (slot.count > 1 ? `<span class="absolute bottom-0.5 right-1 font-mono-tech text-[9px] font-bold text-white pointer-events-none">${slot.count}</span>` : "");
        el.addEventListener("mouseenter", (e) => showTooltip(e, slot.id));
        el.addEventListener("mousemove", moveTooltip);
        el.addEventListener("mouseleave", hideTooltip);
        el.addEventListener("dragstart", (e) => {
          hideTooltip();
          dragSource = { kind: "inv", index: idx };
          e.dataTransfer.effectAllowed = "move";
        });
      }
      el.addEventListener("dragover", (e) => { e.preventDefault(); });
      el.addEventListener("drop", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!dragSource) return;
        if (dragSource.kind === "inv" && dragSource.index !== idx) {
          const temp = inventory[idx];
          inventory[idx] = inventory[dragSource.index];
          inventory[dragSource.index] = temp;
        } else if (dragSource.kind === "equip") {
          const eqId = equipment[dragSource.key];
          if (eqId && !inventory[idx]) {
            inventory[idx] = { id: eqId, count: 1 };
            equipment[dragSource.key] = null;
          }
        }
        dragSource = null;
        renderInventoryUI();
      });
      el.addEventListener("click", () => {
        if (invOpen && slot) {
          const def = ITEM_DEFS[slot.id];
          if (def.slot) {
            if (def.slot === "ring") {
              const targetKey = !equipment.ring1 ? "ring1" : (!equipment.ring2 ? "ring2" : "ring1");
              const prev = equipment[targetKey];
              equipment[targetKey] = slot.id;
              equipBonuses[targetKey] = { hp: Math.floor(Math.random() * 4), dmg: Math.floor(Math.random() * 2) };
              slot.count -= 1;
              if (slot.count <= 0) inventory[idx] = null;
              if (prev) addItemToInventory(prev, 1);
              showToast(`Equipped ${def.name} in ${targetKey === "ring1" ? "Ring 1" : "Ring 2"}! (+${equipBonuses[targetKey].hp} HP, +${equipBonuses[targetKey].dmg} DMG)`);
            } else {
              const prev = equipment[def.slot];
              equipment[def.slot] = slot.id;
              if (def.slot === "necklace") {
                equipBonuses.necklace = { hp: Math.floor(Math.random() * 5), dmg: Math.floor(Math.random() * 2) };
              }
              slot.count -= 1;
              if (slot.count <= 0) inventory[idx] = null;
              if (prev) addItemToInventory(prev, 1);
              showToast(`Equipped ${def.name}!`);
            }
          } else {
            showToast(`${def.name} is not equipable.`);
          }
        } else if (idx < 9) {
          selectedHotbar = idx;
        }
        renderInventoryUI();
      });
      return el;
    }

    function makeEquipSlot(key, placeholderIcon, label) {
      const id = equipment[key];
      const el = document.createElement("button");
      el.className = "h-11 w-11 rounded-lg border border-slate-700 bg-slate-900/90 flex items-center justify-center text-lg hover:border-amber-400 transition relative";
      if (id && ITEM_DEFS[id]) {
        const def = ITEM_DEFS[id];
        el.draggable = true;
        el.innerHTML = `<span class="pointer-events-none" style="color:${def.color}">${def.icon}</span>`;
        el.addEventListener("mouseenter", (e) => showTooltip(e, id, key));
        el.addEventListener("mousemove", moveTooltip);
        el.addEventListener("mouseleave", hideTooltip);
        el.addEventListener("dragstart", (e) => {
          hideTooltip();
          dragSource = { kind: "equip", key };
          e.dataTransfer.effectAllowed = "move";
        });
        el.addEventListener("click", () => {
          if (addItemToInventory(id, 1)) {
            equipment[key] = null;
            hideTooltip();
            showToast(`Unequipped ${def.name}.`);
            renderInventoryUI();
          }
        });
      } else {
        el.innerHTML = `<span class="text-slate-600 text-sm pointer-events-none">${placeholderIcon}</span>`;
        el.title = label;
      }
      el.addEventListener("dragover", (e) => e.preventDefault());
      el.addEventListener("drop", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (dragSource && dragSource.kind === "inv") {
          const slot = inventory[dragSource.index];
          if (slot && ITEM_DEFS[slot.id]) {
            const def = ITEM_DEFS[slot.id];
            const matches = def.slot === key || (def.slot === "ring" && (key === "ring1" || key === "ring2"));
            if (matches) {
              const prev = equipment[key];
              equipment[key] = slot.id;
              if (def.slot === "ring") equipBonuses[key] = { hp: Math.floor(Math.random() * 4), dmg: Math.floor(Math.random() * 2) };
              if (def.slot === "necklace") equipBonuses.necklace = { hp: Math.floor(Math.random() * 5), dmg: Math.floor(Math.random() * 2) };
              // Swap directly with the source slot if an item was already equipped
              if (prev && slot.count === 1) {
                inventory[dragSource.index] = { id: prev, count: 1 };
              } else {
                slot.count -= 1;
                if (slot.count <= 0) inventory[dragSource.index] = null;
                if (prev) addItemToInventory(prev, 1);
              }
              showToast(`Equipped ${def.name}!`);
            } else {
              showToast(`${def.name} doesn't fit in ${label}.`);
            }
          }
        }
        dragSource = null;
        renderInventoryUI();
      });
      return el;
    }

    function getOrCreateChestData(key) {
      if (!storageChests.has(key)) {
        storageChests.set(key, new Array(27).fill(null));
      }
      return storageChests.get(key);
    }

    function makeChestSlotEl(arr, idx, isChestSide) {
      const slot = arr[idx];
      const el = document.createElement("button");
      el.className = "h-11 w-11 rounded-lg border border-slate-700 bg-slate-900/90 flex items-center justify-center relative hover:border-amber-400 transition";
      if (slot && ITEM_DEFS[slot.id]) {
        const def = ITEM_DEFS[slot.id];
        el.draggable = true;
        el.innerHTML = `<span class="text-lg pointer-events-none" style="color:${def.color}">${def.icon}</span>` +
                       (slot.count > 1 ? `<span class="absolute bottom-0.5 right-1 font-mono-tech text-[9px] font-bold text-white pointer-events-none">${slot.count}</span>` : "");
        el.addEventListener("mouseenter", (e) => showTooltip(e, slot.id));
        el.addEventListener("mousemove", moveTooltip);
        el.addEventListener("mouseleave", hideTooltip);
        el.addEventListener("dragstart", (e) => {
          hideTooltip();
          dragSource = { kind: isChestSide ? "chest" : "inv", index: idx };
          e.dataTransfer.effectAllowed = "move";
        });
      }
      el.addEventListener("dragover", (e) => e.preventDefault());
      el.addEventListener("drop", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!dragSource || !activeChestKey) return;
        const chestArr = getOrCreateChestData(activeChestKey);
        const srcArr = dragSource.kind === "chest" ? chestArr : inventory;
        const dstArr = isChestSide ? chestArr : inventory;
        if (srcArr === dstArr && dragSource.index === idx) { dragSource = null; return; }
        const tmp = dstArr[idx];
        dstArr[idx] = srcArr[dragSource.index];
        srcArr[dragSource.index] = tmp;
        dragSource = null;
        renderChestUI();
        renderInventoryUI();
      });
      // Quick-click transfer between chest and player inventory
      el.addEventListener("click", () => {
        if (!slot || !activeChestKey) return;
        const chestArr = getOrCreateChestData(activeChestKey);
        const dstArr = isChestSide ? inventory : chestArr;
        const start = isChestSide ? 0 : 0;
        for (let i = start; i < dstArr.length; i++) {
          if (dstArr[i] && dstArr[i].id === slot.id && !ITEM_DEFS[slot.id].slot) {
            dstArr[i].count += slot.count;
            arr[idx] = null;
            renderChestUI();
            renderInventoryUI();
            return;
          }
        }
        for (let i = start; i < dstArr.length; i++) {
          if (!dstArr[i]) {
            dstArr[i] = { ...slot };
            arr[idx] = null;
            renderChestUI();
            renderInventoryUI();
            return;
          }
        }
        showToast(isChestSide ? "Inventory full!" : "Chest is full!");
      });
      return el;
    }

    function renderChestUI() {
      if (!activeChestKey) return;
      const chestArr = getOrCreateChestData(activeChestKey);
      const cg = document.getElementById("chestGrid");
      const pg = document.getElementById("chestPlayerGrid");
      const ph = document.getElementById("chestPlayerHotbar");
      if (!cg || !pg || !ph) return;
      cg.innerHTML = "";
      for (let i = 0; i < 27; i++) cg.appendChild(makeChestSlotEl(chestArr, i, true));
      pg.innerHTML = "";
      for (let i = 9; i < INV_SIZE; i++) pg.appendChild(makeChestSlotEl(inventory, i, false));
      ph.innerHTML = "";
      for (let i = 0; i < 9; i++) ph.appendChild(makeChestSlotEl(inventory, i, false));
    }

    function renderInventoryUI() {
      const hotbar = document.getElementById("hotbar");
      const invGrid = document.getElementById("inventoryGrid");
      const invHotbar = document.getElementById("inventoryHotbar");
      const eqBox = document.getElementById("equipmentSlots");
      if (!hotbar || !invGrid || !invHotbar) return;

      if (eqBox) {
        eqBox.innerHTML = "";
        const wrap = document.createElement("div");
        wrap.className = "grid grid-cols-3 gap-2 items-center justify-items-center";

        // Column 1: Helm, Chest, Legs
        const colLeft = document.createElement("div");
        colLeft.className = "flex flex-col gap-1.5";
        colLeft.appendChild(makeEquipSlot("helm", "⛑", "Helm"));
        colLeft.appendChild(makeEquipSlot("chest", "👕", "Chestplate"));
        colLeft.appendChild(makeEquipSlot("legs", "👖", "Pants"));

        // Column 2: Stats Button + Player Preview
        const colMid = document.createElement("div");
        colMid.className = "flex flex-col items-center gap-1.5";
        const statsBtn = document.createElement("button");
        statsBtn.className = "w-20 rounded-md border border-amber-500/40 bg-amber-950/60 px-2 py-1 font-mono-tech text-[10px] font-bold text-amber-200 hover:bg-amber-900/70 transition";
        statsBtn.textContent = "📊 STATS";
        statsBtn.title = "Stats page (coming soon)";
        statsBtn.addEventListener("click", () => showToast("Stats page coming soon!"));

        const preview = document.createElement("div");
        preview.className = "h-24 w-20 rounded-lg border border-slate-700 bg-slate-800/80 flex flex-col items-center justify-center";
        preview.innerHTML = `<div class="h-10 w-10 rounded-full bg-sky-400 border-2 border-sky-100 shadow-lg flex items-center justify-center text-sm">${equipment.mainhand ? ITEM_DEFS[equipment.mainhand].icon : ""}</div><span class="mt-2 font-mono-tech text-[9px] text-slate-400">PLAYER</span>`;

        colMid.appendChild(statsBtn);
        colMid.appendChild(preview);

        // Column 3: Necklace, Ring 1, Ring 2
        const colRight = document.createElement("div");
        colRight.className = "flex flex-col gap-1.5";
        colRight.appendChild(makeEquipSlot("necklace", "📿", "Necklace"));
        colRight.appendChild(makeEquipSlot("ring1", "○", "Ring 1"));
        colRight.appendChild(makeEquipSlot("ring2", "○", "Ring 2"));

        wrap.appendChild(colLeft);
        wrap.appendChild(colMid);
        wrap.appendChild(colRight);
        eqBox.appendChild(wrap);

        // Bottom Row: Mainhand & Offhand
        const handsRow = document.createElement("div");
        handsRow.className = "mt-2 flex items-center justify-center gap-2";
        handsRow.appendChild(makeEquipSlot("mainhand", "✋", "Mainhand (Weapon)"));
        handsRow.appendChild(makeEquipSlot("offhand", "⛨", "Offhand"));
        eqBox.appendChild(handsRow);
      }

      hotbar.innerHTML = "";
      for (let i = 0; i < 9; i++) hotbar.appendChild(makeSlotEl(i, true));
      invGrid.innerHTML = "";
      for (let i = 9; i < INV_SIZE; i++) invGrid.appendChild(makeSlotEl(i, false));
      invHotbar.innerHTML = "";
      for (let i = 0; i < 9; i++) invHotbar.appendChild(makeSlotEl(i, true));
    }

    // =========================================================================
    // 5. LOOTING, COUNTERTOPS & BLOCK BREAKING
    // =========================================================================
    function findNearbyLootTile(tx, ty, layer) {
      const dirs = [[0,0],[1,0],[-1,0],[0,1],[0,-1]];
      for (const [dx, dy] of dirs) {
        const x = tx + dx, y = ty + dy;
        const id = getTile(layer, x, y);
        if (id === TILE.CHEST || id === TILE.STORAGE_CHEST || id === TILE.CABINET || id === TILE.CRYSTAL || id === TILE.COUNTER) {
          return { x, y, id };
        }
      }
      return null;
    }

    function interactLoot() {
      const tx = Math.floor(player.x), ty = Math.floor(player.y);
      const target = findNearbyLootTile(tx, ty, player.layer);
      if (!target) return;
      const key = `${player.layer}:${target.x},${target.y}`;

      if (target.id === TILE.STORAGE_CHEST) {
        activeChestKey = key;
        chestOpen = true;
        renderChestUI();
        document.getElementById("chestModal").classList.remove("hidden");
        return;
      }

      if (target.id === TILE.COUNTER) {
        const currentOnCounter = counterItems.get(key);
        const held = inventory[selectedHotbar];
        if (!currentOnCounter && held) {
          counterItems.set(key, held.id);
          held.count -= 1;
          if (held.count <= 0) inventory[selectedHotbar] = null;
          showToast(`Placed ${ITEM_DEFS[counterItems.get(key)].name} on countertop.`);
        } else if (currentOnCounter) {
          if (addItemToInventory(currentOnCounter, 1)) {
            counterItems.delete(key);
            showToast(`Picked up ${ITEM_DEFS[currentOnCounter].name} from countertop.`);
          }
        }
        renderInventoryUI();
        return;
      }

      if (target.id === TILE.CRYSTAL) {
        setTile(player.layer, target.x, target.y, TILE.FLOOR_INDOOR);
        addItemToInventory("CRYSTAL", 1);
        showToast("Harvested rare Mana Crystal (Adornment)!");
        return;
      }

      if (lootedKeys.has(key)) {
        showToast("Already looted.");
        return;
      }
      lootedKeys.add(key);

      const pool = ["SWORD", "HELM", "CHESTPLATE", "PANTS", "SHIELD", "NECKLACE", "RING_GOLD", "RING_SAPPHIRE"];
      const pick = pool[Math.floor(Math.random() * pool.length)];
      addItemToInventory(pick, 1);
      if (target.id === TILE.CHEST) showToast(`Looted Chest: found ${ITEM_DEFS[pick].name}!`);
      else showToast(`Searched Cabinet: found ${ITEM_DEFS[pick].name}!`);
    }

    function isBreakableTile(tileId) {
      return tileId === TILE.WALL || tileId === TILE.WINDOW || tileId === TILE.DOOR ||
             tileId === TILE.RUBBLE || tileId === TILE.CHEST || tileId === TILE.STORAGE_CHEST ||
             tileId === TILE.CABINET || tileId === TILE.COUCH || tileId === TILE.BED ||
             tileId === TILE.STOVE || tileId === TILE.COUNTER || tileId === TILE.CRYSTAL ||
             tileId === TILE.TREE || tileId === TILE.ROCK || tileId === TILE.ORE;
    }

    function getBreakDrop(tileId) {
      if (tileId === TILE.WINDOW) return null; // Windows do NOT drop anything
      if (tileId === TILE.CHEST || tileId === TILE.STORAGE_CHEST) return "CHEST_ITEM"; // Chests are movable!
      if (tileId === TILE.WALL) return "BLOCK_WALL";
      if (tileId === TILE.ORE) return "ORE_IRON";
      if (tileId === TILE.RUBBLE || tileId === TILE.ROCK) return "BLOCK_RUBBLE";
      if (tileId === TILE.CRYSTAL) return "CRYSTAL";
      if (tileId === TILE.DOOR || tileId === TILE.CABINET ||
          tileId === TILE.COUCH || tileId === TILE.BED || tileId === TILE.TREE) return "BLOCK_WOOD";
      return "BLOCK_RUBBLE";
    }

    const PLACEABLE_TILE_MAP = {
      BLOCK_WALL: TILE.WALL,
      BLOCK_WOOD: TILE.DOOR,
      BLOCK_RUBBLE: TILE.RUBBLE,
      CHEST_ITEM: TILE.STORAGE_CHEST
    };

    function placeSelectedBlock() {
      if (viewMode !== "tiled" || invOpen) return;
      const held = inventory[selectedHotbar];
      if (!held || !PLACEABLE_TILE_MAP[held.id]) return;

      const ptx = Math.floor(player.x), pty = Math.floor(player.y);
      const targetX = Math.floor(player.x + Math.round(player.facingX));
      const targetY = Math.floor(player.y + Math.round(player.facingY));
      if (targetX === ptx && targetY === pty) {
        showToast("Can't place block inside yourself!");
        return;
      }
      const current = getTile(player.layer, targetX, targetY);

      if (current === TILE.EMPTY || current === TILE.GRASS || current === TILE.FLOOR_INDOOR || current === TILE.ROAD || current === TILE.PARK || current === TILE.DUNGEON_FLOOR) {
        const tileToPlace = PLACEABLE_TILE_MAP[held.id];
        setTile(player.layer, targetX, targetY, tileToPlace);
        held.count -= 1;
        if (held.count <= 0) inventory[selectedHotbar] = null;
        renderInventoryUI();
        showToast(`Placed ${ITEM_DEFS[held.id].name}`);
      } else {
        showToast("Space is occupied!");
      }
    }

    function generateDungeon(originX, originY) {
      const dKey = `${originX},${originY}`;
      if (spawnedDungeonKeys.has(dKey)) return false;

      // Prevent dungeons under nearby buildings from colliding underground
      for (const o of dungeonOrigins) {
        if (Math.hypot(originX - o.x, originY - o.y) < 28) return false;
      }
      spawnedDungeonKeys.add(dKey);
      dungeonOrigins.push({ x: originX, y: originY });

      // Random Dungeon Level (1..5) shown at entrance and scaling monsters/ore/loot
      const dungeonLevel = 1 + Math.floor(Math.random() * 5);
      dungeonMeta.set(dKey, { level: dungeonLevel });

      // Variable depth: 2, 3, or 4 floors deep
      const maxDepth = 2 + Math.floor(Math.random() * 3);
      let entryX = originX;
      let entryY = originY;

      for (let d = -1; d >= -maxDepth; d--) {
        const isBottom = (d === -maxDepth);
        const rooms = [];

        // Entry room centered on entryX, entryY
        const entry = { x: entryX - 3, y: entryY - 3, w: 6, h: 6, type: "entry" };
        rooms.push(entry);

        // Add 3 extra connected rooms per floor
        for (let r = 0; r < 3; r++) {
          const rw = 5 + Math.floor(Math.random() * 4);
          const rh = 5 + Math.floor(Math.random() * 4);
          const prev = rooms[rooms.length - 1];
          const dir = r % 2 === 0 ? 1 : 0;
          const rx = dir === 1 ? prev.x + prev.w + 2 : prev.x + Math.floor((Math.random() - 0.5) * 4);
          const ry = dir === 0 ? prev.y + prev.h + 2 : prev.y + Math.floor((Math.random() - 0.5) * 4);
          const type = (isBottom && r === 2) ? "ore" : (Math.random() < 0.35 ? "loot" : "monster");
          rooms.push({ x: rx, y: ry, w: rw, h: rh, type });
        }

        // PASS 1: Carve all rooms and corridors first
        for (let i = 0; i < rooms.length; i++) {
          const rm = rooms[i];
          for (let y = rm.y; y < rm.y + rm.h; y++) {
            for (let x = rm.x; x < rm.x + rm.w; x++) {
              setTile(d, x, y, TILE.DUNGEON_FLOOR);
            }
          }
          if (i > 0) {
            const p = rooms[i - 1];
            const cx0 = Math.floor(p.x + p.w / 2), cy0 = Math.floor(p.y + p.h / 2);
            const cx1 = Math.floor(rm.x + rm.w / 2), cy1 = Math.floor(rm.y + rm.h / 2);
            drawLineTiles(cx0, cy0, cx1, cy0, d, TILE.DUNGEON_FLOOR, 0);
            drawLineTiles(cx1, cy0, cx1, cy1, d, TILE.DUNGEON_FLOOR, 0);
          }
        }

        // PASS 2: Populate loot, ore, and monsters
        for (const rm of rooms) {
          const midX = Math.floor(rm.x + rm.w / 2);
          const midY = Math.floor(rm.y + rm.h / 2);
          if (rm.type === "loot") {
            setTile(d, midX, midY, TILE.CHEST);
          } else if (rm.type === "ore") {
            for (let oy = rm.y + 1; oy < rm.y + rm.h - 1; oy++) {
              for (let ox = rm.x + 1; ox < rm.x + rm.w - 1; ox++) {
                if (Math.random() < 0.72) setTile(d, ox, oy, TILE.ORE);
              }
            }
          } else if (rm.type === "monster") {
            const count = 1 + (d <= -2 ? 1 : 0);
            for (let m = 0; m < count; m++) {
              const mx = midX + (m === 0 ? 0 : 1);
              const my = midY;
              const roll = Math.random();
              if (roll < 0.4) {
                const hp = 8 + dungeonLevel * 2;
                monsters.push({ type: "Zombie", level: dungeonLevel, layer: d, x: mx + 0.5, y: my + 0.5, hp, maxHp: hp, speed: 2.2, color: "#84cc16", icon: "🧟", drop: "MOLDY_MEAT", attackCd: 0 });
              } else if (roll < 0.8) {
                const hp = 6 + dungeonLevel;
                monsters.push({ type: "Goblin", level: dungeonLevel, layer: d, x: mx + 0.5, y: my + 0.5, hp, maxHp: hp, speed: 3.1, color: "#22c55e", icon: "👺", drop: "TOOTH", attackCd: 0 });
              } else {
                const hp = 10 + dungeonLevel * 2;
                monsters.push({ type: "Skeleton", level: dungeonLevel, layer: d, x: mx + 0.5, y: my + 0.5, hp, maxHp: hp, speed: 2.6, color: "#e2e8f0", icon: "💀", drop: "BONE", attackCd: 0 });
              }
            }
          }
        }

        // PASS 3: ALWAYS stamp stairs LAST so nothing can overwrite them
        setTile(d, entryX, entryY, TILE.STAIR); // Stair back UP to previous floor (only goes UP 1 Y)

        if (!isBottom) {
          const lastRoom = rooms[rooms.length - 1];
          const downX = Math.floor(lastRoom.x + lastRoom.w / 2);
          const downY = Math.floor(lastRoom.y + lastRoom.h / 2);
          setTile(d, downX, downY, TILE.DRAIN); // Dungeon descent tile DOWN to next floor
          entryX = downX;
          entryY = downY;
        }
      }
      return true;
    }

    function startCombat(enemy) {
      if (activeCombat) return;
      const pMax = getPlayerMaxHp();
      activeCombat = { enemy, playerHp: pMax, playerMaxHp: pMax, enemyHp: enemy.hp, turn: "player", busy: false };
      document.getElementById("combatModal").classList.remove("hidden");
      document.getElementById("combatLog").innerHTML = `<div class="text-amber-300">Engaged Lv.${enemy.level} ${enemy.type}!</div>`;
      updateCombatUI();
    }

    function appendCombatLog(text, cls = "text-slate-300") {
      const log = document.getElementById("combatLog");
      const line = document.createElement("div");
      line.className = cls;
      line.textContent = text;
      log.appendChild(line);
      log.scrollTop = log.scrollHeight;
    }

    function updateCombatUI() {
      if (!activeCombat) return;
      const e = activeCombat.enemy;
      document.getElementById("combatTitle").textContent = `LV.${e.level} ${e.type.toUpperCase()}`;
      document.getElementById("combatEnemyIcon").textContent = e.icon;
      document.getElementById("combatEnemyName").textContent = `LV.${e.level} ${e.type.toUpperCase()}`;
      document.getElementById("combatEnemyHp").textContent = `HP: ${Math.max(0, activeCombat.enemyHp)}/${e.maxHp}`;
      document.getElementById("combatEnemyRollDesc").textContent =
        e.type === "Zombie" ? `Roll: d6 + ${e.level}` : (e.type === "Skeleton" ? "Roll: d10" : "Roll: Coin Flip (6 or 1)");
      document.getElementById("combatPlayerHp").textContent = `HP: ${Math.max(0, activeCombat.playerHp)}/${activeCombat.playerMaxHp}`;
      document.getElementById("combatPlayerStats").textContent = `Roll: d10 + ${getPlayerDmgBonus()}`;
      document.getElementById("combatTurnBadge").textContent = activeCombat.turn === "player" ? "YOUR TURN" : "ENEMY TURN";
      document.getElementById("combatRollBtn").disabled = activeCombat.busy || activeCombat.turn !== "player";
    }

    function endCombat(win) {
      if (!activeCombat) return;
      const e = activeCombat.enemy;
      if (win) {
        addItemToInventory(e.drop, 1);
        showToast(`Defeated Lv.${e.level} ${e.type}! +1 ${ITEM_DEFS[e.drop].name}`);
        const idx = monsters.indexOf(e);
        if (idx !== -1) monsters.splice(idx, 1);
      } else {
        showToast("Defeated! Returned to surface.");
        player.layer = 0; player.x = -1; player.y = -1;
      }
      activeCombat = null;
      document.getElementById("combatModal").classList.add("hidden");
    }

    function playerCombatRoll() {
      if (!activeCombat || activeCombat.busy || activeCombat.turn !== "player") return;
      activeCombat.busy = true;
      const roll = 1 + Math.floor(Math.random() * 10);
      const bonus = getPlayerDmgBonus();
      const total = roll + bonus;
      activeCombat.enemyHp -= total;
      appendCombatLog(`You rolled d10 (${roll}) + ${bonus} = ${total} dmg!`, "text-sky-300");
      updateCombatUI();
      if (activeCombat.enemyHp <= 0) {
        setTimeout(() => endCombat(true), 450);
        return;
      }
      activeCombat.turn = "enemy";
      updateCombatUI();
      setTimeout(() => {
        if (!activeCombat) return;
        const e = activeCombat.enemy;
        let eDmg = 0;
        if (e.type === "Zombie") {
          const r = 1 + Math.floor(Math.random() * 6);
          eDmg = r + e.level;
          appendCombatLog(`${e.type} rolled d6 (${r}) + ${e.level} = ${eDmg} dmg!`, "text-rose-300");
        } else if (e.type === "Skeleton") {
          const r = 1 + Math.floor(Math.random() * 10);
          eDmg = r;
          appendCombatLog(`${e.type} rolled d10 (${r}) = ${eDmg} dmg!`, "text-rose-300");
        } else {
          const heads = Math.random() < 0.5;
          eDmg = heads ? 6 : 1;
          appendCombatLog(`${e.type} flipped a coin (${heads ? "HEADS" : "TAILS"}) = ${eDmg} dmg!`, "text-rose-300");
        }
        activeCombat.playerHp -= eDmg;
        if (activeCombat.playerHp <= 0) {
          updateCombatUI();
          setTimeout(() => endCombat(false), 450);
          return;
        }
        activeCombat.turn = "player";
        activeCombat.busy = false;
        updateCombatUI();
      }, 650);
    }

    function attackNearbyMonster() {
      for (const m of monsters) {
        if (m.layer !== player.layer) continue;
        if (Math.hypot(m.x - player.x, m.y - player.y) < 1.8) {
          startCombat(m);
          return true;
        }
      }
      return false;
    }

    // =========================================================================
    // 6. RASTERIZATION & WORLD GENERATION
    // =========================================================================
    function pointInPolygon(x, y, poly) {
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i][0], yi = poly[i][1];
        const xj = poly[j][0], yj = poly[j][1];
        const intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi + 1e-9) + xi);
        if (intersect) inside = !inside;
      }
      return inside;
    }

    function drawLineTiles(x0, y0, x1, y1, layer, tileVal, width = 1) {
      const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
      const steps = Math.max(dx, dy, 1);
      for (let i = 0; i <= steps; i++) {
        const x = Math.round(x0 + (x1 - x0) * (i / steps));
        const y = Math.round(y0 + (y1 - y0) * (i / steps));
        for (let ox = -width; ox <= width; ox++) {
          for (let oy = -width; oy <= width; oy++) {
            setTile(layer, x + ox, y + oy, tileVal);
          }
        }
      }
    }

    function rebuildTilesFromVectors() {
      chunks.clear();
      lootedKeys.clear();
      counterItems.clear();
      monsters.length = 0;
      spawnedDungeonKeys.clear();
      dungeonOrigins.length = 0;
      dungeonMeta.clear();
      storageChests.clear();
      activeChestKey = null;
      chestOpen = false;
      document.getElementById("chestModal").classList.add("hidden");
      for (const poly of rawVectors.parks) {
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const [x, y] of poly) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
        for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
          for (let x = Math.floor(minX); x <= Math.ceil(maxX); x++) {
            if (pointInPolygon(x, y, poly)) {
              setTile(0, x, y, Math.random() < 0.08 ? TILE.TREE : TILE.PARK);
            }
          }
        }
      }

      // Water
      for (const poly of rawVectors.waters) {
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const [x, y] of poly) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
        for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
          for (let x = Math.floor(minX); x <= Math.ceil(maxX); x++) {
            if (pointInPolygon(x, y, poly)) setTile(0, x, y, TILE.WATER);
          }
        }
      }

      // Roads
      for (const line of rawVectors.roads) {
        for (let i = 0; i < line.length - 1; i++) {
          drawLineTiles(line[i][0], line[i][1], line[i + 1][0], line[i + 1][1], 0, TILE.ROAD, 1);
        }
      }

      // Buildings
      for (const poly of rawVectors.buildings) {
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const [x, y] of poly) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
        minX = Math.floor(minX); maxX = Math.ceil(maxX);
        minY = Math.floor(minY); maxY = Math.ceil(maxY);

        const interior = [];
        for (let y = minY; y <= maxY; y++) {
          for (let x = minX; x <= maxX; x++) {
            if (pointInPolygon(x, y, poly)) {
              setTile(0, x, y, TILE.FLOOR_INDOOR);
              interior.push([x, y]);
            }
          }
        }

        // Walls / Doors / Windows
        const wallTiles = [];
        for (const [x, y] of interior) {
          const edge = !pointInPolygon(x + 1, y, poly) || !pointInPolygon(x - 1, y, poly) ||
                       !pointInPolygon(x, y + 1, poly) || !pointInPolygon(x, y - 1, poly);
          if (edge) {
            if (ruinedMode && Math.random() < 0.22) {
              setTile(0, x, y, Math.random() < 0.5 ? TILE.RUBBLE : TILE.FLOOR_INDOOR);
            } else {
              setTile(0, x, y, TILE.WALL);
              wallTiles.push([x, y]);
            }
          }
        }

        // Ensure at least 1 Door and occasional Windows
        if (wallTiles.length > 0) {
          const [dx, dy] = wallTiles[Math.floor(wallTiles.length / 2)];
          setTile(0, dx, dy, TILE.DOOR);
          for (let i = 0; i < wallTiles.length; i++) {
            if (i % 6 === 2 && (wallTiles[i][0] !== dx || wallTiles[i][1] !== dy)) {
              setTile(0, wallTiles[i][0], wallTiles[i][1], TILE.WINDOW);
            }
          }
        }

        // Structural Interiors (wall-aligned furniture, rare chests/crystals)
        const w = maxX - minX, h = maxY - minY;
        if (w >= 4 && h >= 4) {
          for (const [x, y] of interior) {
            if (getTile(0, x, y) !== TILE.FLOOR_INDOOR) continue;
            const adjWall = getTile(0, x + 1, y) === TILE.WALL || getTile(0, x - 1, y) === TILE.WALL ||
                            getTile(0, x, y + 1) === TILE.WALL || getTile(0, x, y - 1) === TILE.WALL;
            if (adjWall && Math.random() < 0.14) {
              const r = Math.random();
              if (r < 0.22) setTile(0, x, y, TILE.COUNTER);
              else if (r < 0.36) setTile(0, x, y, TILE.STOVE);
              else if (r < 0.54) setTile(0, x, y, TILE.CABINET);
              else if (r < 0.72) setTile(0, x, y, TILE.COUCH);
              else if (r < 0.90) setTile(0, x, y, TILE.BED);
              else setTile(0, x, y, TILE.CHEST);
            } else if (!adjWall) {
              const r = Math.random();
              if (r < 0.008) setTile(0, x, y, TILE.CHEST);
              else if (r < 0.012) setTile(0, x, y, TILE.CRYSTAL);
              else if (r < 0.06) setTile(0, x, y, TILE.RUG);
            }
          }
        }

        // Upper floor roof/balcony on Y:+1 OR rare Drain dungeon entrance
        const sx = Math.floor((minX + maxX) / 2);
        const sy = Math.floor((minY + maxY) / 2);
        if (getTile(0, sx, sy) === TILE.FLOOR_INDOOR) {
          if (Math.random() < 0.25 && generateDungeon(sx, sy)) {
            setTile(0, sx, sy, TILE.DRAIN);
          } else {
            setTile(0, sx, sy, TILE.STAIR);
            setTile(1, sx, sy, TILE.STAIR);
            for (let y = minY; y <= maxY; y++) {
              for (let x = minX; x <= maxX; x++) {
                if (pointInPolygon(x, y, poly) && getTile(1, x, y) === TILE.EMPTY) {
                  setTile(1, x, y, TILE.FLOOR_INDOOR);
                }
              }
            }
          }
        }
      }
    }

    function loadDemoNWAPatch() {
      rawVectors = {
        roads: [
          [[-30, 0], [30, 0]],
          [[0, -30], [0, 30]]
        ],
        parks: [
          [[8, 8], [24, 8], [24, 24], [8, 24]]
        ],
        waters: [
          [[-26, 12], [-10, 12], [-10, 22], [-26, 22]]
        ],
        buildings: [
          // Residential House (Starter Home)
          [[-14, -14], [-4, -14], [-4, -4], [-14, -4]],
          // Walmart-style Fortress Shell
          [[6, -22], [26, -22], [26, -4], [6, -4]],
          // Corner Shop
          [[-26, -22], [-18, -22], [-18, -8], [-26, -8]]
        ]
      };
      rebuildTilesFromVectors();
      player.x = -1; player.y = -1; player.layer = 0;
      camera.x = player.x; camera.y = player.y;
      document.getElementById("dataBadge").textContent = "DEMO PATCH";
      document.getElementById("statusMsg").textContent = "Ready (Demo NWA Patch)";
    }

    async function fetchLiveOSM(lat, lon) {
      if (!Number.isFinite(lat) || !Number.isFinite(lon) ||
          lat < -90 || lat > 90 || lon < -180 || lon > 180) {
        showToast("Enter valid latitude and longitude values.");
        return;
      }

      if (osmAbortController) osmAbortController.abort();
      osmAbortController = new AbortController();
      const requestId = ++osmRequestId;
      document.getElementById("statusMsg").textContent = "Fetching OpenStreetMap...";
      const delta = 0.0045;
      const bbox = `${lat - delta},${lon - delta},${lat + delta},${lon + delta}`;
      const query = `[out:json][timeout:25];(way["highway"](${bbox});way["building"](${bbox});way["natural"="water"](${bbox});way["leisure"="park"](${bbox}););out body;>;out skel qt;`;
      try {
        const res = await fetch("https://overpass-api.de/api/interpreter", {
          method: "POST",
          body: query,
          signal: osmAbortController.signal
        });
        if (requestId !== osmRequestId) return;
        if (!res.ok) throw new Error("Overpass HTTP " + res.status);
        const data = await res.json();
        if (requestId !== osmRequestId) return;
        const nodes = new Map();
        for (const el of data.elements) {
          if (el.type === "node") nodes.set(el.id, [el.lat, el.lon]);
        }
        const scaleLat = 111320 / 3.75;
        const scaleLon = (111320 * Math.cos((lat * Math.PI) / 180)) / 3.75;
        const toTile = (la, lo) => [(lo - lon) * scaleLon, -(la - lat) * scaleLat];

        const roads = [], buildings = [], waters = [], parks = [];
        for (const el of data.elements) {
          if (el.type !== "way" || !el.nodes || !el.tags) continue;
          const pts = el.nodes.map(id => nodes.get(id)).filter(Boolean).map(([la, lo]) => toTile(la, lo));
          if (pts.length < 2) continue;
          if (el.tags.highway) roads.push(pts);
          else if (el.tags.building && pts.length >= 3) buildings.push(pts);
          else if (el.tags.natural === "water" && pts.length >= 3) waters.push(pts);
          else if (el.tags.leisure === "park" && pts.length >= 3) parks.push(pts);
        }
        rawVectors = { roads, buildings, waters, parks };
        rebuildTilesFromVectors();
        player.x = 0; player.y = 0; player.layer = 0;
        const badge = document.getElementById("dataBadge");
        badge.textContent = "LIVE OSM";
        badge.className = "font-mono-tech text-[10px] font-bold px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/40";
        document.getElementById("statusMsg").textContent = `Loaded ${buildings.length} buildings, ${roads.length} roads`;
      } catch (err) {
        if (requestId !== osmRequestId) return;
        document.getElementById("statusMsg").textContent = "OSM Error";
        showToast("OSM fetch failed: " + err.message);
      }
    }

    function exportChunkJSON() {
      const out = {};
      for (const [k, arr] of chunks.entries()) out[k] = Array.from(arr);
      const blob = new Blob([JSON.stringify(out)], { type: "application/json" });
      const a = document.createElement("a");
      const url = URL.createObjectURL(blob);
      a.href = url;
      a.download = "nwa_chunks.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 0);
      showToast("Exported nwa_chunks.json");
    }

    // =========================================================================
    // 7. INPUT & STAIR LOGIC
    // =========================================================================
    function handleStairAction() {
      const tx = Math.floor(player.x), ty = Math.floor(player.y);
      const nearTile = (target) =>
        getTile(player.layer, tx, ty) === target ||
        getTile(player.layer, tx + 1, ty) === target ||
        getTile(player.layer, tx - 1, ty) === target ||
        getTile(player.layer, tx, ty + 1) === target ||
        getTile(player.layer, tx, ty - 1) === target;

      const onDrain = nearTile(TILE.DRAIN);
      const onStair = nearTile(TILE.STAIR);
      if (!onStair && !onDrain) return;

      // DRAIN always descends 1 Y layer (surface entrance or deeper dungeon floor)
      if (onDrain) {
        if (player.layer > -4) {
          player.layer -= 1;
          showToast(`Descended to Layer Y: ${player.layer}`);
        }
        return;
      }

      // Inside dungeons, STAIR ONLY goes UP 1 Y layer (back to the DRAIN above)
      if (player.layer <= -1 && onStair) {
        player.layer += 1;
        showToast(player.layer === 0 ? "Returned to Surface (Y: 0)" : `Ascended to Layer Y: ${player.layer}`);
        return;
      }

      // Surface/Rooftop STAIR: single tap UP; double tap DOWN only if a basement/dungeon exists below
      const now = performance.now();
      if (now - lastStairTap < 300) {
        clearTimeout(stairTimer);
        lastStairTap = 0;
        const belowTile = getTile(player.layer - 1, tx, ty);
        if (player.layer > 0 || belowTile === TILE.DUNGEON_FLOOR || belowTile === TILE.STAIR || belowTile === TILE.DRAIN) {
          player.layer -= 1;
          showToast(`Descended to Layer Y: ${player.layer}`);
        } else {
          showToast("No basement or dungeon below these stairs.");
        }
      } else {
        lastStairTap = now;
        stairTimer = setTimeout(() => {
          if (player.layer < 1) {
            player.layer += 1;
            showToast(player.layer === 0 ? "Returned to Surface (Y: 0)" : `Ascended to Layer Y: ${player.layer}`);
          }
          lastStairTap = 0;
        }, 300);
      }
    }

    window.addEventListener("keydown", (e) => {
      keys.add(e.code);
      if (e.code === "KeyI" || e.code === "Tab") {
        e.preventDefault();
        invOpen = !invOpen;
        hideTooltip();
        document.getElementById("invModal").classList.toggle("hidden", !invOpen);
        renderInventoryUI();
      } else if (e.code === "Escape" && chestOpen) {
        chestOpen = false;
        activeChestKey = null;
        hideTooltip();
        document.getElementById("chestModal").classList.add("hidden");
      } else if (e.code === "Escape" && invOpen) {
        invOpen = false;
        document.getElementById("invModal").classList.add("hidden");
      } else if (e.code === "KeyE" || e.code === "Space") {
        e.preventDefault();
        if (!attackNearbyMonster()) handleStairAction();
      } else if (e.code === "KeyF") {
        if (chestOpen) {
          chestOpen = false;
          activeChestKey = null;
          hideTooltip();
          document.getElementById("chestModal").classList.add("hidden");
        } else if (!attackNearbyMonster()) {
          interactLoot();
        }
      } else if (e.code === "KeyP") {
        placeSelectedBlock();
      } else if (e.code.startsWith("Digit")) {
        const num = parseInt(e.code.replace("Digit", ""), 10);
        if (num >= 1 && num <= 9) {
          selectedHotbar = num - 1;
          renderInventoryUI();
        }
      }
    });
    window.addEventListener("keyup", (e) => keys.delete(e.code));

    const canvas = document.getElementById("gameCanvas");
    const ctx = canvas.getContext("2d");

    canvas.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      placeSelectedBlock();
    });

    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      camera.zoom = Math.max(8, Math.min(56, camera.zoom - Math.sign(e.deltaY) * 3));
    }, { passive: false });

    document.getElementById("closeInvBtn").addEventListener("click", () => {
      invOpen = false;
      hideTooltip();
      document.getElementById("invModal").classList.add("hidden");
    });

    document.getElementById("closeChestBtn").addEventListener("click", () => {
      chestOpen = false;
      activeChestKey = null;
      hideTooltip();
      document.getElementById("chestModal").classList.add("hidden");
    });

    // Prevent dropping onto the inner inventory/equipment panel from triggering Destroy
    const invInnerPanel = document.querySelector("#invModal > .glass-panel");
    invInnerPanel.addEventListener("dragover", (e) => e.preventDefault());
    invInnerPanel.addEventListener("drop", (e) => {
      e.preventDefault();
      e.stopPropagation();
      dragSource = null;
    });

    // Drop item outside inventory/equipment modal to ask to destroy
    const invModalEl = document.getElementById("invModal");
    invModalEl.addEventListener("dragover", (e) => e.preventDefault());
    invModalEl.addEventListener("drop", (e) => {
      e.preventDefault();
      if (dragSource) {
        openDestroyConfirm(dragSource);
        dragSource = null;
      }
    });
    document.getElementById("confirmDestroyBtn").addEventListener("click", () => {
      if (pendingDestroy) {
        if (pendingDestroy.kind === "inv") inventory[pendingDestroy.index] = null;
        if (pendingDestroy.kind === "equip") equipment[pendingDestroy.key] = null;
        showToast(`Destroyed ${pendingDestroy.name}.`);
        pendingDestroy = null;
        renderInventoryUI();
      }
      document.getElementById("destroyModal").classList.add("hidden");
    });
    document.getElementById("cancelDestroyBtn").addEventListener("click", () => {
      pendingDestroy = null;
      document.getElementById("destroyModal").classList.add("hidden");
    });
    document.getElementById("fetchOsmBtn").addEventListener("click", () => {
      const latText = document.getElementById("latInput").value.trim();
      const lonText = document.getElementById("lonInput").value.trim();
      if (!latText || !lonText) {
        showToast("Enter valid latitude and longitude values.");
        return;
      }
      fetchLiveOSM(Number(latText), Number(lonText));
    });
    document.getElementById("ruinedToggle").addEventListener("change", (e) => {
      ruinedMode = e.target.checked;
      rebuildTilesFromVectors();
      showToast(ruinedMode ? "Ruined buildings enabled" : "Intact buildings enabled");
    });
    document.getElementById("exportJsonBtn").addEventListener("click", exportChunkJSON);
    document.querySelectorAll(".preset-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.getElementById("latInput").value = btn.dataset.lat;
        document.getElementById("lonInput").value = btn.dataset.lon;
        fetchLiveOSM(parseFloat(btn.dataset.lat), parseFloat(btn.dataset.lon));
      });
    });

    function setViewMode(mode) {
      viewMode = mode;
      const tBtn = document.getElementById("tiledModeBtn");
      const bBtn = document.getElementById("baseMapModeBtn");
      if (mode === "tiled") {
        tBtn.className = "rounded bg-amber-500/20 border border-amber-400/60 py-1 font-mono-tech text-[10px] font-bold text-amber-200";
        bBtn.className = "rounded bg-slate-800 border border-slate-700 py-1 font-mono-tech text-[10px] text-slate-300 hover:bg-slate-700";
      } else {
        bBtn.className = "rounded bg-amber-500/20 border border-amber-400/60 py-1 font-mono-tech text-[10px] font-bold text-amber-200";
        tBtn.className = "rounded bg-slate-800 border border-slate-700 py-1 font-mono-tech text-[10px] text-slate-300 hover:bg-slate-700";
      }
    }
    document.getElementById("tiledModeBtn").addEventListener("click", () => setViewMode("tiled"));
    document.getElementById("baseMapModeBtn").addEventListener("click", () => setViewMode("base"));
    document.getElementById("combatRollBtn").addEventListener("click", playerCombatRoll);
    document.getElementById("combatFleeBtn").addEventListener("click", () => {
      if (!activeCombat) return;
      showToast("Fled from combat!");
      activeCombat = null;
      document.getElementById("combatModal").classList.add("hidden");
    });

    // =========================================================================
    // 8. UPDATE & RENDER LOOP
    // =========================================================================
    function update(dt) {
      if (!invOpen && !chestOpen && !activeCombat) {
        let dx = 0, dy = 0;
        if (keys.has("KeyW") || keys.has("ArrowUp")) dy -= 1;
        if (keys.has("KeyS") || keys.has("ArrowDown")) dy += 1;
        if (keys.has("KeyA") || keys.has("ArrowLeft")) dx -= 1;
        if (keys.has("KeyD") || keys.has("ArrowRight")) dx += 1;

        if (dx !== 0 || dy !== 0) {
          const len = Math.hypot(dx, dy);
          dx /= len; dy /= len;
          player.facingX = dx; player.facingY = dy;
          const nx = player.x + dx * player.speed * dt;
          const ny = player.y + dy * player.speed * dt;
          if (viewMode === "base" || !isSolidTile(getTile(player.layer, Math.floor(nx), Math.floor(player.y)))) player.x = nx;
          if (viewMode === "base" || !isSolidTile(getTile(player.layer, Math.floor(player.x), Math.floor(ny)))) player.y = ny;
        }

        // Fall down if walking off a floor onto an EMPTY tile
        if (viewMode === "tiled" && player.layer > -4) {
          const curTile = getTile(player.layer, Math.floor(player.x), Math.floor(player.y));
          if (curTile === TILE.EMPTY) {
            let newLayer = player.layer;
            while (newLayer > -4 && getTile(newLayer, Math.floor(player.x), Math.floor(player.y)) === TILE.EMPTY) {
              newLayer -= 1;
            }
            if (newLayer !== player.layer) {
              player.layer = newLayer;
              showToast(`Fell to Layer Y: ${player.layer}`);
            }
          }
        }

        // Update one-time dungeon monsters on current layer (1 engages at a time)
        for (const m of monsters) {
          if (m.layer !== player.layer) continue;
          const d = Math.hypot(player.x - m.x, player.y - m.y);
          if (d < 1.0 && !activeCombat) {
            startCombat(m);
            break;
          } else if (d < 8 && d > 0.85) {
            const vx = (player.x - m.x) / d;
            const vy = (player.y - m.y) / d;
            const nx = m.x + vx * m.speed * dt;
            const ny = m.y + vy * m.speed * dt;
            if (!isSolidTile(getTile(m.layer, Math.floor(nx), Math.floor(m.y)))) m.x = nx;
            if (!isSolidTile(getTile(m.layer, Math.floor(m.x), Math.floor(ny)))) m.y = ny;
          }
        }

        // Hold B to break the block in front of you
        if (viewMode === "tiled" && keys.has("KeyB")) {
          const btx = Math.floor(player.x + Math.round(player.facingX));
          const bty = Math.floor(player.y + Math.round(player.facingY));
          const bid = getTile(player.layer, btx, bty);
          if (isBreakableTile(bid)) {
            if (!breaking.active || breaking.tx !== btx || breaking.ty !== bty) {
              breaking = { active: true, tx: btx, ty: bty, progress: 0, duration: 0.9 };
            }
            breaking.progress += dt;
            if (breaking.progress >= breaking.duration) {
              const drop = getBreakDrop(bid);
              // Underground tunneling turns broken rock/ore into floor so you don't fall through
              setTile(player.layer, btx, bty, player.layer <= -1 ? TILE.DUNGEON_FLOOR : (player.layer === 0 ? TILE.FLOOR_INDOOR : TILE.EMPTY));
              if (drop) {
                addItemToInventory(drop, 1);
                showToast(`Broke block → +1 ${ITEM_DEFS[drop].name}`);
              } else {
                showToast("Window shattered!");
              }
              breaking.active = false;
            }
          } else {
            breaking.active = false;
          }
        } else {
          breaking.active = false;
        }
      }

      // Smooth camera follow
      camera.x += (player.x - camera.x) * Math.min(1, dt * 8);
      camera.y += (player.y - camera.y) * Math.min(1, dt * 8);

      const tx = Math.floor(player.x), ty = Math.floor(player.y);
      const cx = Math.floor(tx / CHUNK_SIZE), cy = Math.floor(ty / CHUNK_SIZE);
      document.getElementById("layerReadout").textContent = player.layer;
      document.getElementById("tileReadout").textContent = `${tx}, ${ty}`;
      document.getElementById("chunkReadout").textContent = `${cx}, ${cy}`;

      const nearCheck = (target) =>
        getTile(player.layer, tx, ty) === target ||
        getTile(player.layer, tx + 1, ty) === target ||
        getTile(player.layer, tx - 1, ty) === target ||
        getTile(player.layer, tx, ty + 1) === target ||
        getTile(player.layer, tx, ty - 1) === target;
      const onDrainPrompt = nearCheck(TILE.DRAIN);
      const onStairPrompt = nearCheck(TILE.STAIR);
      const stairPromptEl = document.getElementById("stairPrompt");
      if (onDrainPrompt) {
        let lvlText = "";
        for (const [ox, oy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]) {
          const meta = dungeonMeta.get(`${tx+ox},${ty+oy}`);
          if (meta) { lvlText = ` LVL ${meta.level}`; break; }
        }
        stairPromptEl.innerHTML = `DUNGEON${lvlText}: Press <span class="font-bold">E / Space</span> to descend`;
        stairPromptEl.classList.remove("hidden");
      } else if (onStairPrompt && player.layer <= -1) {
        stairPromptEl.innerHTML = `STAIR: Press <span class="font-bold">E / Space</span> to go UP`;
        stairPromptEl.classList.remove("hidden");
      } else if (onStairPrompt) {
        stairPromptEl.innerHTML = `STAIR: <span class="font-bold">Tap E/Space</span> = UP • <span class="font-bold">Double-Tap</span> = DOWN`;
        stairPromptEl.classList.remove("hidden");
      } else {
        stairPromptEl.classList.add("hidden");
      }
      document.getElementById("lootPrompt").classList.toggle("hidden", !findNearbyLootTile(tx, ty, player.layer));
    }

    function renderBaseMap(w, h, ts) {
      ctx.fillStyle = "#111827";
      ctx.fillRect(0, 0, w, h);
      const toScreen = (x, y) => [(x - camera.x) * ts + w / 2, (y - camera.y) * ts + h / 2];

      const drawPoly = (poly, fill) => {
        if (poly.length < 3) return;
        ctx.beginPath();
        poly.forEach(([x, y], i) => {
          const [sx, sy] = toScreen(x, y);
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        });
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
      };

      for (const poly of rawVectors.parks) drawPoly(poly, "#1f4d2b");
      for (const poly of rawVectors.waters) drawPoly(poly, "#1d4ed8");
      for (const poly of rawVectors.buildings) drawPoly(poly, "#64748b");

      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = Math.max(2, ts * 0.45);
      for (const line of rawVectors.roads) {
        ctx.beginPath();
        line.forEach(([x, y], i) => {
          const [sx, sy] = toScreen(x, y);
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        });
        ctx.stroke();
      }
    }

    function render() {
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const ts = camera.zoom;
      if (viewMode === "base") {
        renderBaseMap(w, h, ts);
      } else {
        ctx.fillStyle = "#0b0f17";
        ctx.fillRect(0, 0, w, h);

        const minX = Math.floor(camera.x - w / (2 * ts)) - 1;
        const maxX = Math.ceil(camera.x + w / (2 * ts)) + 1;
        const minY = Math.floor(camera.y - h / (2 * ts)) - 1;
        const maxY = Math.ceil(camera.y + h / (2 * ts)) + 1;

        for (let ty = minY; ty <= maxY; ty++) {
          for (let tx = minX; tx <= maxX; tx++) {
            const sx = (tx - camera.x) * ts + w / 2;
            const sy = (ty - camera.y) * ts + h / 2;
            const id = getTile(player.layer, tx, ty);

            if (id === TILE.EMPTY) {
              if (player.layer > -1) {
                const below = getTile(player.layer - 1, tx, ty);
                if (below !== TILE.EMPTY && TILE_COLORS[below]) {
                  ctx.fillStyle = TILE_COLORS[below];
                  ctx.fillRect(sx, sy, ts + 0.5, ts + 0.5);
                  ctx.fillStyle = "rgba(0,0,0,0.45)";
                  ctx.fillRect(sx, sy, ts + 0.5, ts + 0.5);
                }
              }
              continue;
            }

            if (id === TILE.GRASS) {
              ctx.fillStyle = TILE_COLORS[id];
              ctx.fillRect(sx, sy, ts + 0.5, ts + 0.5);
              drawGrassTile(sx, sy, ts, tx, ty);
            } else if (id === TILE.ROAD) {
              drawRoadTile(sx, sy, ts, tx, ty, player.layer);
            } else if (TILE_COLORS[id]) {
              ctx.fillStyle = TILE_COLORS[id];
              ctx.fillRect(sx, sy, ts + 0.5, ts + 0.5);
            }

            if (id === TILE.DRAIN) {
              ctx.strokeStyle = "#475569";
              ctx.lineWidth = 2;
              ctx.strokeRect(sx + 3, sy + 3, ts - 6, ts - 6);
              ctx.fillStyle = "#090d16";
              ctx.fillRect(sx + ts * 0.25, sy + ts * 0.25, ts * 0.5, ts * 0.5);
            } else if (id === TILE.STORAGE_CHEST) {
              ctx.strokeStyle = "#fbbf24";
              ctx.lineWidth = 2;
              ctx.strokeRect(sx + 2, sy + 2, ts - 4, ts - 4);
              ctx.fillStyle = "#fef08a";
              ctx.fillRect(sx + ts * 0.42, sy + ts * 0.42, ts * 0.16, ts * 0.22);
            } else if (id === TILE.ORE) {
              ctx.fillStyle = "#fef08a";
              ctx.fillRect(sx + ts * 0.2, sy + ts * 0.2, ts * 0.22, ts * 0.22);
              ctx.fillRect(sx + ts * 0.58, sy + ts * 0.55, ts * 0.22, ts * 0.22);
            }

            // Countertop displayed item
            if (id === TILE.COUNTER) {
              const cItem = counterItems.get(`${player.layer}:${tx},${ty}`);
              if (cItem && ITEM_DEFS[cItem]) {
                ctx.font = `${Math.max(10, ts * 0.55)}px sans-serif`;
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(ITEM_DEFS[cItem].icon, sx + ts / 2, sy + ts / 2);
              }
            }

            // Dim tiles that have a floor/roof directly above them
            if (player.layer < 1 && getTile(player.layer + 1, tx, ty) !== TILE.EMPTY) {
              ctx.fillStyle = "rgba(0,0,0,0.28)";
              ctx.fillRect(sx, sy, ts + 0.5, ts + 0.5);
            }
          }
        }

        // Breaking progress bar
        if (breaking.active) {
          const sx = (breaking.tx - camera.x) * ts + w / 2;
          const sy = (breaking.ty - camera.y) * ts + h / 2;
          ctx.strokeStyle = "#fbbf24";
          ctx.lineWidth = 2;
          ctx.strokeRect(sx + 1, sy + 1, ts - 2, ts - 2);
          ctx.fillStyle = "#fbbf24";
          ctx.fillRect(sx, sy - 6, ts * (breaking.progress / breaking.duration), 4);
        }

        // Draw dungeon monsters on current layer
        for (const m of monsters) {
          if (m.layer !== player.layer) continue;
          const mx = (m.x - camera.x) * ts + w / 2;
          const my = (m.y - camera.y) * ts + h / 2;
          ctx.font = `${Math.max(12, ts * 0.72)}px sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(m.icon, mx, my);
          // HP Bar
          ctx.fillStyle = "#0f172a";
          ctx.fillRect(mx - ts * 0.35, my - ts * 0.55, ts * 0.7, 4);
          ctx.fillStyle = "#ef4444";
          ctx.fillRect(mx - ts * 0.35, my - ts * 0.55, ts * 0.7 * (m.hp / m.maxHp), 4);
        }
      }

      // Draw Player
      const ppx = (player.x - camera.x) * ts + w / 2;
      const ppy = (player.y - camera.y) * ts + h / 2;
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(ppx, ppy, Math.max(5, ts * 0.36), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    let lastTime = performance.now();
    function loop(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      update(dt);
      render();
      requestAnimationFrame(loop);
    }

    // Boot
    loadDemoNWAPatch();
    renderInventoryUI();
    requestAnimationFrame(loop);
