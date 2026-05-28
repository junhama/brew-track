/**
 * Brew Track - Coffee & Tea Brewing Recipe Tracker
 * V1 Implementation
 */

// State
let state = {
  recipes: [], // array of recipe objects
  editingId: null, // id of recipe being edited, null if adding new
  timer: {
    isRunning: false,
    startTime: null,
    elapsedTime: 0, // in seconds
    intervalId: null,
    targetTime: 0 // in seconds, set from timer settings
  }
};

// DOM Elements
const elements = {
  // Tabs
  tabContainer: document.getElementById('tab-container'),
  tabButtons: document.querySelectorAll('.tab-btn'),
  tabContents: document.querySelectorAll('.tab-pane'),
  // Recipes tab
  recipeSearch: document.getElementById('recipeSearch'),
  btnClearSearch: document.getElementById('btnClearSearch'),
  recipesList: document.getElementById('recipesList'),
  // Add recipe tab
  recipeForm: document.getElementById('recipeForm'),
  recipeName: document.getElementById('recipeName'),
  brewMethod: document.getElementById('brewMethod'),
  coffeeAmount: document.getElementById('coffeeAmount'),
  waterAmount: document.getElementById('waterAmount'),
  waterTemp: document.getElementById('waterTemp'),
  grindSize: document.getElementById('grindSize'),
  brewTime: document.getElementById('brewTime'),
  notes: document.getElementById('notes'),
  isFavorite: document.getElementById('isFavorite'),
  btnCancelEdit: document.getElementById('btnCancelEdit'),
  // Timer tab
  timerDisplay: document.getElementById('timerDisplay'),
  btnStartTimer: document.getElementById('btnStartTimer'),
  btnPauseTimer: document.getElementById('btnPauseTimer'),
  btnResetTimer: document.getElementById('btnResetTimer'),
  timerMinutes: document.getElementById('timerMinutes'),
  timerSeconds: document.getElementById('timerSeconds')
};

// Initialize
function init() {
  loadRecipes();
  renderRecipes();
  setupEventListeners();
  updateTimerDisplay();
}

// Load recipes from localStorage
function loadRecipes() {
  const stored = localStorage.getItem('brew-track-recipes');
  if (stored) {
    try {
      state.recipes = JSON.parse(stored);
    } catch (e) {
      console.error('Failed to parse recipes from localStorage', e);
      state.recipes = [];
    }
  }
}

// Save recipes to localStorage
function saveRecipes() {
  localStorage.setItem('brew-track-recipes', JSON.stringify(state.recipes));
}

// Setup event listeners
function setupEventListeners() {
  // Tab switching
  elements.tabContainer.addEventListener('click', (e) => {
    if (e.target.classList.contains('tab-btn')) {
      const tabId = e.target.dataset.tab;
      switchTab(tabId);
    }
  });

  // Recipe search
  elements.recipeSearch.addEventListener('input', (e) => {
    renderRecipes(e.target.value);
  });

  elements.btnClearSearch.addEventListener('click', () => {
    elements.recipeSearch.value = '';
    renderRecipes();
  });

  // Recipe form submission
  elements.recipeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    saveRecipe();
  });

  elements.btnCancelEdit.addEventListener('click', cancelEdit);

  // Timer controls
  elements.btnStartTimer.addEventListener('click', startTimer);
  elements.btnPauseTimer.addEventListener('click', pauseTimer);
  elements.btnResetTimer.addEventListener('click', resetTimer);

  // Timer settings change (optional: update target time on change)
  elements.timerMinutes.addEventListener('change', updateTimerTarget);
  elements.timerSeconds.addEventListener('change', updateTimerTarget);
}

// Switch tab
function switchTab(tabId) {
  // Update tab buttons
  elements.tabButtons.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabId);
  });
  // Update tab contents
  elements.tabContents.forEach(content => {
    content.classList.toggle('active', content.id === `tab-${tabId}`);
  });
}

// Save recipe (add or update)
function saveRecipe() {
  // Gather form data
  const recipeData = {
    id: state.editingId || Date.now().toString(), // if editing, keep the id; otherwise generate new
    name: elements.recipeName.value.trim(),
    method: elements.brewMethod.value,
    coffee: parseFloat(elements.coffeeAmount.value) || 0,
    water: parseFloat(elements.waterAmount.value) || 0,
    temp: parseInt(elements.waterTemp.value) || 0,
    grind: elements.grindSize.value,
    time: parseInt(elements.brewTime.value) || 0,
    notes: elements.notes.value.trim(),
    favorite: elements.isFavorite.checked,
    createdAt: state.editingId ? 
      state.recipes.find(r => r.id === state.editingId).createdAt || Date.now() : 
      Date.now(),
    updatedAt: Date.now()
  };

  // Validate
  if (!recipeData.name) {
    showToast('レシピ名を入力してください');
    return;
  }

  if (state.editingId) {
    // Update existing recipe
    const index = state.recipes.findIndex(r => r.id === state.editingId);
    if (index !== -1) {
      state.recipes[index] = recipeData;
    }
  } else {
    // Add new recipe
    state.recipes.push(recipeData);
  }

  saveRecipes();
  renderRecipes();
  switchTab('recipes'); // Go back to recipes list
  resetForm();
}

// Cancel editing
function cancelEdit() {
  state.editingId = null;
  resetForm();
  switchTab('recipes');
}

// Reset form
function resetForm() {
  elements.recipeForm.reset();
  elements.recipeName.value = '';
  elements.brewMethod.value = 'pour_over';
  elements.coffeeAmount.value = '';
  elements.waterAmount.value = '';
  elements.waterTemp.value = '';
  elements.grindSize.value = 'medium';
  elements.brewTime.value = '';
  elements.notes.value = '';
  elements.isFavorite.checked = false;
}

// Delete recipe
function deleteRecipe(id) {
  if (confirm('このレシピを削除しますか？')) {
    state.recipes = state.recipes.filter(r => r.id !== id);
    saveRecipes();
    renderRecipes();
    showToast('レシピを削除しました');
  }
}

// Edit recipe
function editRecipe(id) {
  const recipe = state.recipes.find(r => r.id === id);
  if (recipe) {
    state.editingId = id;
    elements.recipeName.value = recipe.name;
    elements.brewMethod.value = recipe.method;
    elements.coffeeAmount.value = recipe.coffee;
    elements.waterAmount.value = recipe.water;
    elements.waterTemp.value = recipe.temp;
    elements.grindSize.value = recipe.grind;
    elements.brewTime.value = recipe.time;
    elements.notes.value = recipe.notes;
    elements.isFavorite.checked = recipe.favorite;
    switchTab('add');
  }
}

// Toggle favorite
function toggleFavorite(id) {
  const recipe = state.recipes.find(r => r.id === id);
  if (recipe) {
    recipe.favorite = !recipe.favorite;
    recipe.updatedAt = Date.now();
    saveRecipes();
    renderRecipes();
  }
}

// Render recipes list (optionally filtered by search term)
function renderRecipes(searchTerm = '') {
  const filtered = state.recipes.filter(recipe => {
    if (!searchTerm) return true;
    return recipe.name.toLowerCase().includes(searchTerm.toLowerCase());
  });

  // Sort: favorites first, then by updatedAt descending
  filtered.sort((a, b) => {
    if (a.favorite && !b.favorite) return -1;
    if (!a.favorite && b.favorite) return 1;
    return b.updatedAt - a.updatedAt;
  });

  if (filtered.length === 0) {
    elements.recipesList.innerHTML = `
      <p class="empty-state">レシピがありません。"レシピ追加"タブから最初のレシピを作成してください。</p>
    `;
    return;
  }

  elements.recipesList.innerHTML = '';
  filtered.forEach(recipe => {
    const card = document.createElement('div');
    card.className = 'recipe-card';
    card.innerHTML = `
      <div class="recipe-card-header">
        <h3>${recipe.name}</h3>
        <span class="favorite ${recipe.favorite ? 'active' : ''}" onclick="event.stopPropagation(); toggleFavorite('${recipe.id}')">⭐</span>
      </div>
      <div class="recipe-card-body">
        <div><span>方法:</span><span>${getMethodLabel(recipe.method)}</span></div>
        <div><span>コーヒー:</span><span>${recipe.coffee}g</span></div>
        <div><span>水:</span><span>${recipe.water}ml</span></div>
        <div><span>水温:</span><span>${recipe.temp}°C</span></div>
        <div><span>挽き目:</span><span>${recipe.grind}</span></div>
        <div><span>時間:</span><span>${recipe.time}秒</span></div>
        <div><span>メモ:</span><span>${recipe.notes || '-'}</span></div>
      </div>
    `;
    // Make the whole card clickable to edit (except the favorite button)
    card.addEventListener('click', (e) => {
      if (!e.target.classList.contains('favorite')) {
        editRecipe(recipe.id);
      }
    });
    elements.recipesList.appendChild(card);
  });
}

// Get label for brew method
function getMethodLabel(method) {
  const labels = {
    pour_over: 'ペーパードリップ',
    french_press: 'フレンチプレス',
    espresso: 'エスプレッソ',
    aeropress: 'エアロプレス',
    cold_brew: 'コールドブリュー',
    tea: 'ティー',
    other: 'その他'
  };
  return labels[method] || method;
}

// Timer functions
function updateTimerTarget() {
  const minutes = parseInt(elements.timerMinutes.value) || 0;
  const seconds = parseInt(elements.timerSeconds.value) || 0;
  state.timer.targetTime = minutes * 60 + seconds;
  // If timer is running and we change the target, we could reset or keep going? We'll reset for simplicity.
  if (state.timer.isRunning) {
    resetTimer();
  }
}

function updateTimerDisplay() {
  const totalSeconds = state.timer.isRunning ? state.timer.elapsedTime : state.timer.targetTime;
  const displaySeconds = state.timer.isRunning ? state.timer.elapsedTime : state.timer.targetTime;
  const mins = Math.floor(displaySeconds / 60);
  const secs = displaySeconds % 60;
  elements.timerDisplay.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function startTimer() {
  if (state.timer.isRunning) return;
  state.timer.isRunning = true;
  state.timer.startTime = Date.now() - (state.timer.elapsedTime * 1000);
  state.timer.intervalId = setInterval(() => {
    state.timer.elapsedTime = Math.floor((Date.now() - state.timer.startTime) / 1000);
    if (state.timer.elapsedTime >= state.timer.targetTime) {
      // Timer done
      pauseTimer();
      showTimerComplete();
    }
    updateTimerDisplay();
  }, 1000);
  updateTimerButtonStates();
}

function pauseTimer() {
  if (!state.timer.isRunning) return;
  state.timer.isRunning = false;
  clearInterval(state.timer.intervalId);
  state.timer.intervalId = null;
  updateTimerButtonStates();
}

function resetTimer() {
  pauseTimer();
  state.timer.elapsedTime = 0;
  updateTimerDisplay();
  updateTimerButtonStates();
}

function updateTimerButtonStates() {
  elements.btnStartTimer.disabled = state.timer.isRunning;
  elements.btnPauseTimer.disabled = !state.timer.isRunning;
  elements.btnResetTimer.disabled = !state.timer.isRunning && state.timer.elapsedTime === 0;
}

function showTimerComplete() {
  showToast('抽出時間が終了しました！');
  // Request permission for notifications if not granted
  if (Notification.permission === 'default') {
    Notification.requestPermission().then(permission => {
      if (permission === 'granted') {
        new Notification('Brew Track', { 
          body: '抽出時間が終了しました！', 
          icon: '/icon-192.svg' 
        });
      }
    });
  } else if (Notification.permission === 'granted') {
    new Notification('Brew Track', { 
      body: '抽出時間が終了しました！', 
      icon: '/icon-192.svg' 
    });
  }
}

// Show toast message
function showToast(message) {
  // Remove existing toast
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  toast.style.position = 'fixed';
  toast.style.bottom = '20px';
  toast.style.left = '50%';
  toast.style.transform = 'translateX(-50%)';
  toast.style.background = 'rgba(0,0,0,0.7)';
  toast.style.color = '#fff';
  toast.style.padding = '10px 20px';
  toast.style.borderRadius = '4px';
  toast.style.zIndex = '1000';
  toast.style.fontSize = '0.9rem';

  document.body.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3000);
}

// Register Service Worker for PWA
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('service-worker.js')
    .then(() => console.log('SW registered'))
    .catch(err => console.error('SW registration failed:', err));
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', init);