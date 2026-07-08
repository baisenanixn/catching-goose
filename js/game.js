(function() {
  'use strict';

  let currentLevel = 1;
  let score = 0;
  let items = [];
  let slots = [];
  let maxSlots = 7;
  let gameActive = false;
  let startTime = 0;
  let undoStack = [];
  let tools = { undo: 3, shuffle: 3, hint: 3 };
  let isShaking = false;
  let shakeIntensity = 0;

  const playground = document.getElementById('playground');
  const slotBar = document.getElementById('slotBar');
  const progressFill = document.getElementById('progressFill');
  const itemsLeftEl = document.getElementById('itemsLeft');
  const itemsTotalEl = document.getElementById('itemsTotal');
  const scoreEl = document.getElementById('score');
  const currentLevelEl = document.getElementById('currentLevel');
  const slotUsedEl = document.getElementById('slotUsed');
  const startScreen = document.getElementById('startScreen');
  const levelCompleteModal = document.getElementById('levelCompleteModal');
  const gameOverModal = document.getElementById('gameOverModal');
  const shakeModal = document.getElementById('shakeModal');
  const shakeHint = document.getElementById('shakeHint');

  function init() {
    bindEvents();
    loadProgress();
  }

  function bindEvents() {
    document.getElementById('btnStart').addEventListener('click', startGame);
    document.getElementById('btnNextLevel').addEventListener('click', nextLevel);
    document.getElementById('btnRetry').addEventListener('click', retryLevel);
    document.getElementById('btnUndo').addEventListener('click', useUndo);
    document.getElementById('btnShuffle').addEventListener('click', useShuffle);
    document.getElementById('btnHint').addEventListener('click', useHint);
    document.getElementById('btnCancelShake').addEventListener('click', cancelShake);

    if (window.DeviceMotionEvent) {
      window.addEventListener('devicemotion', handleShake);
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'u' || e.key === 'U') useUndo();
      if (e.key === 's' || e.key === 'S') useShuffle();
      if (e.key === 'h' || e.key === 'H') useHint();
    });
  }

  function loadProgress() {
    try {
      const saved = localStorage.getItem('catchingGooseProgress');
      if (saved) {
        const data = JSON.parse(saved);
        currentLevel = data.level || 1;
        score = data.score || 0;
        tools = data.tools || { undo: 3, shuffle: 3, hint: 3 };
      }
    } catch (e) {}
    updateToolDisplay();
  }

  function saveProgress() {
    try {
      localStorage.setItem('catchingGooseProgress', JSON.stringify({ level: currentLevel, score: score, tools: tools }));
    } catch (e) {}
  }

  function startGame() {
    startScreen.classList.add('hidden');
    gameActive = true;
    startTime = Date.now();
    loadLevel(currentLevel);
  }

  function loadLevel(levelId) {
    const level = generateLevel(levelId);
    items = level.items.map(item => ({ ...item, el: null, inSlot: false, eliminated: false }));
    slots = [];
    undoStack = [];
    gameActive = true;

    currentLevelEl.textContent = levelId;
    scoreEl.textContent = score;
    itemsTotalEl.textContent = items.length;
    updateItemsLeft();
    updateProgress();
    updateSlotDisplay();
    updateToolDisplay();

    renderPlayground();
    updateClickableItems();
  }

  function renderPlayground() {
    playground.innerHTML = '';
    items.forEach(item => {
      if (item.eliminated) return;
      const el = document.createElement('div');
      el.className = 'game-item';
      el.dataset.id = item.id;
      el.textContent = item.emoji;
      el.style.left = item.x + '%';
      el.style.top = item.y + '%';
      el.style.zIndex = item.layer * 10 + Math.floor(item.x);
      el.addEventListener('click', () => onItemClick(item));
      playground.appendChild(el);
      item.el = el;
    });
  }

  function updateClickableItems() {
    items.forEach(item => {
      if (item.eliminated || item.inSlot) return;
      const el = item.el;
      if (!el) return;
      const isCovered = items.some(other => {
        if (other.id === item.id || other.eliminated || other.inSlot) return false;
        if (other.layer <= item.layer) return false;
        const dx = Math.abs(other.x - item.x);
        const dy = Math.abs(other.y - item.y);
        return dx < 14 && dy < 14;
      });
      if (isCovered) {
        el.classList.add('covered');
        el.classList.remove('clickable');
      } else {
        el.classList.remove('covered');
        el.classList.add('clickable');
      }
    });
  }

  function onItemClick(item) {
    if (!gameActive || item.eliminated || item.inSlot) return;
    const el = item.el;
    if (!el || el.classList.contains('covered')) return;
    if (slots.length >= maxSlots) {
      checkGameOver();
      return;
    }

    undoStack.push({ itemId: item.id, slots: [...slots] });
    item.inSlot = true;
    slots.push(item);
    animateToSlot(item, slots.length - 1);
    updateSlotDisplay();
    updateItemsLeft();
    updateProgress();
    updateClickableItems();
    checkMatch();

    setTimeout(() => {
      if (items.every(i => i.eliminated)) {
        levelComplete();
      } else if (slots.length >= maxSlots) {
        checkGameOver();
      }
    }, 350);
  }

  function animateToSlot(item, slotIndex) {
    const el = item.el;
    if (!el) return;
    const slotEls = slotBar.querySelectorAll('.slot');
    const targetSlot = slotEls[slotIndex];
    if (!targetSlot) return;
    const startRect = el.getBoundingClientRect();
    const targetRect = targetSlot.getBoundingClientRect();
    el.classList.add('moving');
    el.style.position = 'fixed';
    el.style.left = startRect.left + 'px';
    el.style.top = startRect.top + 'px';
    el.style.width = startRect.width + 'px';
    el.style.height = startRect.height + 'px';
    el.style.zIndex = 9999;
    requestAnimationFrame(() => {
      el.style.left = targetRect.left + 'px';
      el.style.top = targetRect.top + 'px';
      el.style.width = targetRect.width + 'px';
      el.style.height = targetRect.height + 'px';
    });
    setTimeout(() => {
      el.remove();
      item.el = null;
      renderSlotItems();
    }, 300);
  }

  function renderSlotItems() {
    const slotEls = slotBar.querySelectorAll('.slot');
    slotEls.forEach((slotEl, index) => {
      slotEl.innerHTML = '';
      slotEl.className = 'slot';
      if (slots[index]) {
        slotEl.textContent = slots[index].emoji;
        slotEl.classList.add('has-item');
      }
    });
  }

  function updateSlotDisplay() {
    renderSlotItems();
    slotUsedEl.textContent = slots.length;
    const typeCounts = {};
    slots.forEach(item => {
      typeCounts[item.typeId] = (typeCounts[item.typeId] || 0) + 1;
    });
    const slotEls = slotBar.querySelectorAll('.slot');
    slots.forEach((item, index) => {
      if (typeCounts[item.typeId] >= 3) {
        slotEls[index].classList.add('matching');
      }
    });
  }

  function checkMatch() {
    const typeCounts = {};
    slots.forEach((item, index) => {
      if (!typeCounts[item.typeId]) typeCounts[item.typeId] = [];
      typeCounts[item.typeId].push(index);
    });
    for (const typeId in typeCounts) {
      if (typeCounts[typeId].length >= 3) {
        const indices = typeCounts[typeId].slice(0, 3);
        eliminateItems(indices);
        return;
      }
    }
  }

  function eliminateItems(indices) {
    const eliminated = [];
    indices.sort((a, b) => b - a).forEach(index => {
      const item = slots[index];
      item.eliminated = true;
      eliminated.push(item);
      slots.splice(index, 1);
    });
    score += 100 * currentLevel;
    scoreEl.textContent = score;
    const slotEls = slotBar.querySelectorAll('.slot');
    indices.forEach(index => {
      const slotEl = slotEls[index];
      if (slotEl) {
        const burst = document.createElement('div');
        burst.className = 'eliminate-burst';
        burst.style.left = slotEl.offsetLeft + slotEl.offsetWidth / 2 + 'px';
        burst.style.top = slotEl.offsetTop + slotEl.offsetHeight / 2 + 'px';
        slotBar.appendChild(burst);
        setTimeout(() => burst.remove(), 600);
      }
    });
    setTimeout(() => {
      updateSlotDisplay();
      updateItemsLeft();
      updateProgress();
      saveProgress();
    }, 200);
  }

  function useUndo() {
    if (!gameActive || tools.undo <= 0 || undoStack.length === 0) return;
    const lastMove = undoStack.pop();
    const item = items.find(i => i.id === lastMove.itemId);
    if (!item || item.eliminated) return;
    item.inSlot = false;
    slots = lastMove.slots;
    tools.undo--;
    updateToolDisplay();
    renderPlayground();
    updateSlotDisplay();
    updateClickableItems();
    updateItemsLeft();
    updateProgress();
  }

  function useShuffle() {
    if (!gameActive || tools.shuffle <= 0) return;
    const remaining = items.filter(i => !i.eliminated && !i.inSlot);
    if (remaining.length < 2) return;
    const positions = remaining.map(item => ({ x: item.x, y: item.y }));
    positions.sort(() => Math.random() - 0.5);
    remaining.forEach((item, index) => {
      item.x = positions[index].x;
      item.y = positions[index].y;
    });
    tools.shuffle--;
    updateToolDisplay();
    renderPlayground();
    updateClickableItems();
  }

  function useHint() {
    if (!gameActive || tools.hint <= 0) return;
    const clickable = items.filter(i => !i.eliminated && !i.inSlot);
    const slotTypeCounts = {};
    slots.forEach(item => {
      slotTypeCounts[item.typeId] = (slotTypeCounts[item.typeId] || 0) + 1;
    });
    let targetItem = null;
    for (const item of clickable) {
      const typeCount = clickable.filter(i => i.typeId === item.typeId).length;
      const slotCount = slotTypeCounts[item.typeId] || 0;
      if (typeCount + slotCount >= 3) {
        targetItem = item;
        break;
      }
    }
    if (!targetItem) {
      targetItem = clickable.find(i => {
        const count = clickable.filter(x => x.typeId === i.typeId).length;
        return count >= 3;
      });
    }
    if (targetItem && targetItem.el) {
      targetItem.el.classList.add('highlight');
      tools.hint--;
      updateToolDisplay();
      setTimeout(() => {
        if (targetItem.el) targetItem.el.classList.remove('highlight');
      }, 2000);
    }
  }

  function handleShake(event) {
    if (!gameActive || isShaking) return;
    const acceleration = event.accelerationIncludingGravity;
    if (!acceleration) return;
    const magnitude = Math.sqrt(acceleration.x * acceleration.x + acceleration.y * acceleration.y + acceleration.z * acceleration.z);
    if (magnitude > 25) {
      shakeIntensity += magnitude;
      if (shakeIntensity > 100 && !isShaking) {
        triggerShake();
      }
    }
  }

  function triggerShake() {
    if (slots.length < 3) {
      shakeIntensity = 0;
      return;
    }
    isShaking = true;
    shakeModal.classList.remove('hidden');
    shakeIntensity = 0;
    const shakeBar = document.querySelector('.shake-bar');
    shakeBar.style.width = '0%';
    let progress = 0;
    const interval = setInterval(() => {
      progress += 5;
      shakeBar.style.width = progress + '%';
      if (progress >= 100) {
        clearInterval(interval);
        performShakeEliminate();
      }
    }, 50);
    shakeModal.dataset.interval = interval;
  }

  function performShakeEliminate() {
    if (slots.length >= 3) {
      const indices = [0, 1, 2];
      eliminateItems(indices);
    }
    setTimeout(() => {
      shakeModal.classList.add('hidden');
      isShaking = false;
    }, 500);
  }

  function cancelShake() {
    const interval = shakeModal.dataset.interval;
    if (interval) clearInterval(interval);
    shakeModal.classList.add('hidden');
    isShaking = false;
    shakeIntensity = 0;
  }

  function checkGameOver() {
    if (!gameActive) return;
    const clickable = items.filter(i => !i.eliminated && !i.inSlot);
    const slotTypeCounts = {};
    slots.forEach(item => {
      slotTypeCounts[item.typeId] = (slotTypeCounts[item.typeId] || 0) + 1;
    });
    const hasPossibleMove = clickable.some(item => {
      const sameTypeInSlots = slotTypeCounts[item.typeId] || 0;
      const sameTypeClickable = clickable.filter(i => i.typeId === item.typeId).length;
      return sameTypeInSlots + sameTypeClickable >= 3;
    });
    if (!hasPossibleMove && slots.length >= maxSlots) {
      gameActive = false;
      document.getElementById('failScore').textContent = score;
      gameOverModal.classList.remove('hidden');
    }
  }

  function levelComplete() {
    gameActive = false;
    const timeUsed = Math.floor((Date.now() - startTime) / 1000);
    const toolBonus = (tools.undo + tools.shuffle + tools.hint) * 50;
    score += toolBonus;
    const timeBonus = Math.max(0, 300 - timeUsed) * 2;
    score += timeBonus;
    scoreEl.textContent = score;
    document.getElementById('resultScore').textContent = score;
    document.getElementById('resultTime').textContent = timeUsed + 's';
    levelCompleteModal.classList.remove('hidden');
    tools.undo = Math.min(tools.undo + 1, 5);
    tools.shuffle = Math.min(tools.shuffle + 1, 5);
    tools.hint = Math.min(tools.hint + 1, 5);
    saveProgress();
  }

  function nextLevel() {
    levelCompleteModal.classList.add('hidden');
    currentLevel++;
    saveProgress();
    loadLevel(currentLevel);
  }

  function retryLevel() {
    gameOverModal.classList.add('hidden');
    tools.undo = Math.max(tools.undo, 2);
    tools.shuffle = Math.max(tools.shuffle, 2);
    tools.hint = Math.max(tools.hint, 2);
    loadLevel(currentLevel);
  }

  function updateItemsLeft() {
    const left = items.filter(i => !i.eliminated).length;
    itemsLeftEl.textContent = left;
  }

  function updateProgress() {
    const total = items.length;
    const eliminated = items.filter(i => i.eliminated).length;
    const percent = total > 0 ? (eliminated / total) * 100 : 0;
    progressFill.style.width = percent + '%';
  }

  function updateToolDisplay() {
    document.getElementById('undoCount').textContent = tools.undo;
    document.getElementById('shuffleCount').textContent = tools.shuffle;
    document.getElementById('hintCount').textContent = tools.hint;
    document.getElementById('btnUndo').disabled = tools.undo <= 0;
    document.getElementById('btnShuffle').disabled = tools.shuffle <= 0;
    document.getElementById('btnHint').disabled = tools.hint <= 0;
  }

  init();
})();