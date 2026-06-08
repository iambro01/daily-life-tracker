// Global state
const currentUser = { email: "Local Tracker", id: "local-user" };
let activePeriod = 'morning'; // 'morning', 'night', 'fullday'
let selectedDate = '';
let allLogs = {}; // YYYY-MM-DD -> { morning: { catId: { rating, notes } }, night: { catId: { rating, notes } } }

// Default categories (Using Google Material Symbols Outlined Names)
const defaultCategories = [
  { id: 'sleep', name: 'Sleep', emoji: 'bedtime' },
  { id: 'food', name: 'Food', emoji: 'restaurant' },
  { id: 'hydration', name: 'Hydration', emoji: 'water_drop' },
  { id: 'exercise', name: 'Exercise', emoji: 'fitness_center' },
  { id: 'mental_health', name: 'Mental health', emoji: 'self_improvement' },
  { id: 'work', name: 'Work', emoji: 'work' },
  { id: 'learnings', name: 'Learnings', emoji: 'menu_book' },
  { id: 'earning', name: 'Earning', emoji: 'payments' },
  { id: 'personal_brand', name: 'Personal brand', emoji: 'campaign' },
  { id: 'becoming_better', name: 'Becoming better', emoji: 'trending_up' }
];
let categories = [];

// Initialize Page
window.addEventListener('DOMContentLoaded', () => {
  document.getElementById('user-email-display').innerText = currentUser.email;
  document.getElementById('welcome-name').innerText = currentUser.email;

  // Set default date to today (local timezone YYYY-MM-DD)
  const dateInput = document.getElementById('log-date');
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  dateInput.value = `${year}-${month}-${day}`;
  dateInput.max = `${year}-${month}-${day}`;
  selectedDate = dateInput.value;

  // Load categories and logs
  loadCategories();
  loadLogsData();

  // Initial render
  switchPeriod('morning');
  calculateStreak();
});

// Load standard and custom categories from LocalStorage
function loadCategories() {
  const custom = JSON.parse(localStorage.getItem('dailylife_custom_categories') || '[]');
  categories = [...defaultCategories, ...custom];
}

// Load logs mapping
function loadLogsData() {
  const logKey = `dailylife_logs_v2_${currentUser.id}`;
  allLogs = JSON.parse(localStorage.getItem(logKey) || '{}');
}

// Check if string is an emoji
function isEmoji(str) {
  if (!str) return false;
  return /[\uD800-\uDFFF\u2600-\u27BF]/.test(str) || str.length <= 2;
}

// Get HTML markup for a category icon (checks if emoji or material symbol)
function getCategoryIconHtml(emojiStr) {
  if (isEmoji(emojiStr)) {
    return `<span class="custom-emoji-icon">${emojiStr}</span>`;
  }
  return `<span class="material-symbols-outlined">${emojiStr}</span>`;
}

// Load logs and metrics for selected date
window.loadDateData = function() {
  selectedDate = document.getElementById('log-date').value;
  switchPeriod(activePeriod);
};

// Switch active period tabs
window.switchPeriod = function(period) {
  activePeriod = period;
  
  // Set tab button classes
  document.getElementById('tab-morning').classList.remove('active');
  document.getElementById('tab-night').classList.remove('active');
  document.getElementById('tab-fullday').classList.remove('active');

  const activeTabBtn = document.getElementById(`tab-${period}`);
  if (activeTabBtn) activeTabBtn.classList.add('active');

  const panelLogging = document.getElementById('panel-logging');
  const panelFullDay = document.getElementById('panel-fullday');

  if (period === 'fullday') {
    panelLogging.style.display = 'none';
    panelFullDay.style.display = 'block';
    renderFullDayView();
  } else {
    panelLogging.style.display = 'block';
    panelFullDay.style.display = 'none';
    
    // Set labels
    const labelTitle = document.getElementById('panel-title-label');
    const labelSub = document.getElementById('panel-sub-label');
    if (period === 'morning') {
      labelTitle.innerHTML = `<span class="material-symbols-outlined" style="font-size: 22px; vertical-align: middle; margin-right: 6px; color: var(--text-main);">light_mode</span>Morning Log`;
      labelSub.innerText = 'Write notes and rate categories for the first 10 hours of the day.';
    } else {
      labelTitle.innerHTML = `<span class="material-symbols-outlined" style="font-size: 22px; vertical-align: middle; margin-right: 6px; color: var(--text-muted);">dark_mode</span>Night Log`;
      labelSub.innerText = 'Write notes and rate categories for the final 10 hours of the day.';
    }

    renderCategoryGrid();
  }
};

// Render category cards list for current period
function renderCategoryGrid() {
  const grid = document.getElementById('categories-grid');
  grid.innerHTML = '';

  const dayLog = allLogs[selectedDate] || { morning: {}, night: {} };
  const periodData = dayLog[activePeriod] || {};

  categories.forEach(cat => {
    const logData = periodData[cat.id] || { rating: null, notes: '' };
    
    const card = document.createElement('div');
    const isRated = logData.rating !== null;
    card.className = `card category-card ${isRated ? 'rated-active' : ''}`;
    card.id = `cat-card-${cat.id}`;

    card.innerHTML = `
      <div class="category-card-header">
        <div class="cat-info">
          <span class="cat-icon">${getCategoryIconHtml(cat.emoji)}</span>
          <span class="cat-name">${cat.name}</span>
        </div>
        <label class="rate-toggle-container">
          <span>Rate:</span>
          <input type="checkbox" id="chk-${cat.id}" ${isRated ? 'checked' : ''} onchange="toggleCategoryRating('${cat.id}')">
          <span class="rate-slider-check"></span>
        </label>
      </div>

      <div class="rating-section">
        <div class="rating-header">
          <span>Score (1-10)</span>
          <span class="rating-num"><span id="val-${cat.id}">${logData.rating || 5}</span>/10</span>
        </div>
        <input type="range" id="slider-${cat.id}" min="1" max="10" value="${logData.rating || 5}" class="slider" 
               oninput="document.getElementById('val-${cat.id}').innerText = this.value">
      </div>

      <div class="notes-section">
        <textarea id="notes-${cat.id}" placeholder="Type notes for ${cat.name} here..." rows="3">${logData.notes || ''}</textarea>
      </div>
    `;

    grid.appendChild(card);
  });
}

// Toggle whether a category is scored
window.toggleCategoryRating = function(catId) {
  const checkbox = document.getElementById(`chk-${catId}`);
  const card = document.getElementById(`cat-card-${catId}`);
  
  if (checkbox.checked) {
    card.classList.add('rated-active');
  } else {
    card.classList.remove('rated-active');
  }
};

// Add custom category
window.addCustomCategory = function() {
  const nameInput = document.getElementById('custom-cat-name');
  const emojiInput = document.getElementById('custom-cat-emoji');
  
  const name = nameInput.value.trim();
  const emoji = emojiInput.value.trim() || '✨';

  if (!name) {
    alert("Please type a category name first!");
    return;
  }

  // Generate ID
  const id = 'custom_' + name.toLowerCase().replace(/[^a-z0-9]/g, '_');
  
  // Check if exists
  if (categories.some(c => c.id === id)) {
    alert("Category already exists.");
    return;
  }

  const newCat = { id, name, emoji, isCustom: true };
  const customList = JSON.parse(localStorage.getItem('dailylife_custom_categories') || '[]');
  customList.push(newCat);
  localStorage.setItem('dailylife_custom_categories', JSON.stringify(customList));

  // Reload categories list
  loadCategories();
  
  // Reset fields
  nameInput.value = '';
  emojiInput.value = '';

  // Rerender active grid
  switchPeriod(activePeriod);
};

// Save Morning/Night period logs
window.savePeriodLogs = function() {
  if (!allLogs[selectedDate]) {
    allLogs[selectedDate] = { morning: {}, night: {} };
  }
  
  if (!allLogs[selectedDate][activePeriod]) {
    allLogs[selectedDate][activePeriod] = {};
  }

  let xpGained = 30; // base score for saving a period log
  let ratedCount = 0;
  let notesCount = 0;

  categories.forEach(cat => {
    const isChecked = document.getElementById(`chk-${cat.id}`).checked;
    const ratingVal = isChecked ? parseInt(document.getElementById(`slider-${cat.id}`).value) : null;
    const notesVal = document.getElementById(`notes-${cat.id}`).value.trim();

    allLogs[selectedDate][activePeriod][cat.id] = {
      rating: ratingVal,
      notes: notesVal
    };

    if (isChecked) {
      ratedCount++;
      xpGained += 10;
    }
    if (notesVal) {
      notesCount++;
      xpGained += 15;
    }
  });

  // Save to localStorage
  const logKey = `dailylife_logs_v2_${currentUser.id}`;
  localStorage.setItem(logKey, JSON.stringify(allLogs));

  // Award XP
  awardXP(xpGained, `Logged ${activePeriod} info for ${selectedDate}`);

  // Display status message
  const statusMsg = document.getElementById('save-status-msg');
  statusMsg.innerText = `Saved successfully! Gained +${xpGained} XP!`;
  setTimeout(() => {
    statusMsg.innerText = '';
  }, 3000);

  calculateStreak();
};

// Award gamification XP
function awardXP(xpGained, eventDesc) {
  const pointsKey = `dailylife_gamification_${currentUser.id}`;
  const gamification = JSON.parse(localStorage.getItem(pointsKey) || '{"xp":0,"level":1,"logs":[]}');

  gamification.xp += xpGained;
  
  // Store log event in points ledger
  gamification.logs.push({
    date: new Date().toISOString(),
    event: eventDesc,
    xp: xpGained
  });

  // Calculate Level Up (Simple algorithm: 300 XP per level)
  const previousLevel = gamification.level;
  gamification.level = Math.floor(gamification.xp / 300) + 1;

  if (gamification.level > previousLevel) {
    alert(`🎉 Level Up! You reached Level ${gamification.level}! Keep it up!`);
  }

  localStorage.setItem(pointsKey, JSON.stringify(gamification));
}

// Calculate active streak
function calculateStreak() {
  const dates = Object.keys(allLogs).filter(dateStr => {
    const day = allLogs[dateStr];
    if (!day) return false;
    
    let hasLog = false;
    ['morning', 'night'].forEach(period => {
      if (day[period]) {
        Object.keys(day[period]).forEach(catId => {
          if (day[period][catId] && (day[period][catId].rating !== null || day[period][catId].notes)) {
            hasLog = true;
          }
        });
      }
    });
    return hasLog;
  }).sort((a, b) => new Date(b) - new Date(a));

  if (dates.length === 0) {
    document.getElementById('streak-count').innerText = '0';
    return;
  }

  const today = new Date();
  const format = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const todayStr = format(today);

  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const yesterdayStr = format(yesterday);

  if (dates[0] !== todayStr && dates[0] !== yesterdayStr) {
    document.getElementById('streak-count').innerText = '0';
    return;
  }

  let streak = 0;
  let expectedDate = new Date(dates[0]);

  for (let i = 0; i < dates.length; i++) {
    const logDate = new Date(dates[i]);
    const diffTime = Math.abs(expectedDate - logDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays <= 1) {
      streak++;
      expectedDate = logDate;
    } else {
      break;
    }
  }

  document.getElementById('streak-count').innerText = streak;
}

// Render the Full Day view
function renderFullDayView() {
  const dayLog = allLogs[selectedDate] || { morning: {}, night: {} };
  const morningData = dayLog.morning || {};
  const nightData = dayLog.night || {};

  let totalScoreSum = 0;
  let totalScoreCount = 0;
  
  let morningRated = 0;
  let nightRated = 0;

  // 1. Render comparison table
  const tbody = document.getElementById('comparison-table-body');
  tbody.innerHTML = '';

  const notesList = [];

  categories.forEach(cat => {
    const mLog = morningData[cat.id] || { rating: null, notes: '' };
    const nLog = nightData[cat.id] || { rating: null, notes: '' };

    const mRatingHtml = mLog.rating !== null ? `<span class="comp-rating ${getRatingClass(mLog.rating)}">${mLog.rating}/10</span>` : '<span class="comp-rating" style="color: var(--text-muted);">-</span>';
    const nRatingHtml = nLog.rating !== null ? `<span class="comp-rating ${getRatingClass(nLog.rating)}">${nLog.rating}/10</span>` : '<span class="comp-rating" style="color: var(--text-muted);">-</span>';

    if (mLog.rating !== null) {
      totalScoreSum += mLog.rating;
      totalScoreCount++;
      morningRated++;
    }
    if (nLog.rating !== null) {
      totalScoreSum += nLog.rating;
      totalScoreCount++;
      nightRated++;
    }

    if (mLog.notes) {
      notesList.push({ cat, period: 'morning', notes: mLog.notes });
    }
    if (nLog.notes) {
      notesList.push({ cat, period: 'night', notes: nLog.notes });
    }

    const row = document.createElement('tr');
    row.innerHTML = `
      <td class="cat-cell-title">${getCategoryIconHtml(cat.emoji)} ${cat.name}</td>
      <td>${mRatingHtml}</td>
      <td>${nRatingHtml}</td>
    `;
    tbody.appendChild(row);
  });

  // 2. Set Overall Day Score
  const avg = totalScoreCount > 0 ? (totalScoreSum / totalScoreCount) : 0;
  document.getElementById('overall-score-display').innerText = avg > 0 ? avg.toFixed(1) : '0.0';
  document.getElementById('morning-rated-count').innerText = morningRated;
  document.getElementById('night-rated-count').innerText = nightRated;

  // 3. Render reflections ledger list
  const reflectionsContainer = document.getElementById('reflections-ledger-list');
  if (notesList.length === 0) {
    reflectionsContainer.innerHTML = `<p class="empty-reflections">No notes logged for this day yet.</p>`;
    return;
  }

  reflectionsContainer.innerHTML = '';
  notesList.forEach(item => {
    const div = document.createElement('div');
    div.className = 'ledger-note-item';
    div.innerHTML = `
      <div class="ledger-note-header">
        <span class="ledger-note-cat">${getCategoryIconHtml(item.cat.emoji)} ${item.cat.name}</span>
        <span class="ledger-note-period">${item.period}</span>
      </div>
      <p class="ledger-note-text">${escapeHtml(item.notes)}</p>
    `;
    reflectionsContainer.appendChild(div);
  });
}

function getRatingClass(rating) {
  if (rating >= 8) return 'rating-score-good';
  if (rating >= 5) return 'rating-score-okay';
  return 'rating-score-bad';
}

function escapeHtml(text) {
  if (!text) return '';
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Reset Data Action
window.resetAllData = function() {
  if (!confirm("Are you sure you want to reset all of your daily logs, custom categories, streaks, levels, and achievements? This cannot be undone.")) return;
  localStorage.removeItem(`dailylife_logs_v2_${currentUser.id}`);
  localStorage.removeItem(`dailylife_gamification_${currentUser.id}`);
  localStorage.removeItem('dailylife_custom_categories');
  window.location.reload();
};
