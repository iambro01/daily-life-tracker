// Global state variables
const currentUser = { email: "Local Tracker", id: "local-user" };
let allLogs = {};
let gamificationData = { xp: 0, level: 1, logs: [] };

window.addEventListener('DOMContentLoaded', () => {
  document.getElementById('user-email-display').innerText = currentUser.email;

  // Load datasets
  const logKey = `dailylife_logs_v2_${currentUser.id}`;
  allLogs = JSON.parse(localStorage.getItem(logKey) || '{}');

  const pointsKey = `dailylife_gamification_${currentUser.id}`;
  gamificationData = JSON.parse(localStorage.getItem(pointsKey) || '{"xp":0,"level":1,"logs":[]}');

  // Sync and update page UI
  updateXPProfile();
  evaluateTodayQuests();
  evaluateAchievements();
  renderLedger();
});

// Update level progress bar and level text
function updateXPProfile() {
  const xp = gamificationData.xp;
  
  // 300 XP per Level
  const level = Math.floor(xp / 300) + 1;
  const xpInLevel = xp % 300;
  const percentage = (xpInLevel / 300) * 100;

  // Level titles mapping
  let levelTitle = "Novice Tracker";
  if (level === 2) levelTitle = "Habit Apprentice";
  else if (level === 3) levelTitle = "Mindfulness Adept";
  else if (level === 4) levelTitle = "Self-Discipline Warrior";
  else if (level >= 5) levelTitle = "Daily Life Guru 👑";

  // Update DOM
  document.getElementById('level-badge-number').innerText = level;
  document.getElementById('level-title-name').innerText = levelTitle;
  document.getElementById('xp-text-detail').innerText = `${xpInLevel} / 300 XP (Total: ${xp} XP)`;
  document.getElementById('xp-percent-detail').innerText = `${Math.round(percentage)}% Completed`;
  
  setTimeout(() => {
    document.getElementById('xp-bar-fill').style.width = `${percentage}%`;
  }, 200);

  // Sync back calculated level if it mismatched
  if (gamificationData.level !== level) {
    gamificationData.level = level;
    localStorage.setItem(`dailylife_gamification_${currentUser.id}`, JSON.stringify(gamificationData));
  }
}

// Evaluate status of today's daily quests
function evaluateTodayQuests() {
  const todayStr = getTodayDateString();
  const dayLog = allLogs[todayStr];

  const questMorning = document.getElementById('quest-morning-check');
  const questNight = document.getElementById('quest-night-check');
  const questNotes = document.getElementById('quest-notes-count');
  const questBoth = document.getElementById('quest-both-check');

  // Reset quests to uncompleted by default
  resetQuestEl(questMorning);
  resetQuestEl(questNight);
  resetQuestEl(questNotes);
  resetQuestEl(questBoth);

  if (dayLog) {
    let morningLogged = false;
    let nightLogged = false;
    let uniqueNotesCategories = new Set();

    // Check morning
    if (dayLog.morning) {
      Object.keys(dayLog.morning).forEach(catId => {
        const item = dayLog.morning[catId];
        if (item && (item.rating !== null || item.notes)) {
          morningLogged = true;
        }
        if (item && item.notes) {
          uniqueNotesCategories.add(catId);
        }
      });
    }

    // Check night
    if (dayLog.night) {
      Object.keys(dayLog.night).forEach(catId => {
        const item = dayLog.night[catId];
        if (item && (item.rating !== null || item.notes)) {
          nightLogged = true;
        }
        if (item && item.notes) {
          uniqueNotesCategories.add(catId);
        }
      });
    }

    // Quest 1: Morning Check-in
    if (morningLogged) completeQuestEl(questMorning);

    // Quest 2: Night Check-in
    if (nightLogged) completeQuestEl(questNight);

    // Quest 3: Reflective
    if (uniqueNotesCategories.size >= 3) completeQuestEl(questNotes);

    // Quest 4: Both Completed
    if (morningLogged && nightLogged) completeQuestEl(questBoth);
  }
}

function resetQuestEl(el) {
  el.className = 'quest-item';
  el.querySelector('.quest-status-icon').innerText = 'circle';
}

function completeQuestEl(el) {
  el.className = 'quest-item completed';
  el.querySelector('.quest-status-icon').innerText = 'check_circle';
}

// Retrieve current YYYY-MM-DD in local time
function getTodayDateString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Unlock achievements depending on log requirements
function evaluateAchievements() {
  // Achievement 1: First Log
  const badgeFirst = document.getElementById('badge-first-check');
  let hasAnyRating = false;
  
  Object.keys(allLogs).forEach(dateStr => {
    const day = allLogs[dateStr];
    ['morning', 'night'].forEach(period => {
      if (day[period]) {
        Object.keys(day[period]).forEach(catId => {
          if (day[period][catId] && day[period][catId].rating !== null) {
            hasAnyRating = true;
          }
        });
      }
    });
  });

  if (hasAnyRating) {
    unlockBadge(badgeFirst);
  }

  // Achievement 2: Streaker (3-day streak)
  const badgeStreak = document.getElementById('badge-consistent');
  const streak = calculateCurrentStreak();
  if (streak >= 3) {
    unlockBadge(badgeStreak);
  }

  // Achievement 3: Deep Work (Work rating >= 8)
  const badgeWork = document.getElementById('badge-work-peak');
  let hasWorkPeak = false;

  Object.keys(allLogs).forEach(dateStr => {
    const day = allLogs[dateStr];
    ['morning', 'night'].forEach(period => {
      if (day[period] && day[period]['work'] && day[period]['work'].rating >= 8) {
        hasWorkPeak = true;
      }
    });
  });

  if (hasWorkPeak) {
    unlockBadge(badgeWork);
  }

  // Achievement 4: Inner Calm (Mental Health rating >= 8)
  const badgeMind = document.getElementById('badge-mindful-peak');
  let hasMindPeak = false;

  Object.keys(allLogs).forEach(dateStr => {
    const day = allLogs[dateStr];
    ['morning', 'night'].forEach(period => {
      if (day[period] && day[period]['mental_health'] && day[period]['mental_health'].rating >= 8) {
        hasMindPeak = true;
      }
    });
  });

  if (hasMindPeak) {
    unlockBadge(badgeMind);
  }
}

function unlockBadge(el) {
  el.classList.remove('locked');
  el.classList.add('unlocked');
}

// Calculate streak value locally
function calculateCurrentStreak() {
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

  if (dates.length === 0) return 0;

  const todayStr = getTodayDateString();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

  if (dates[0] !== todayStr && dates[0] !== yesterdayStr) {
    return 0;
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

  return streak;
}

// Render ledger history table
function renderLedger() {
  const tbody = document.getElementById('ledger-body');
  const items = gamificationData.logs || [];

  if (items.length === 0) {
    tbody.innerHTML = `<tr><td colspan="3" style="text-align: center; color: var(--text-muted);">No points earned yet. Log daily category ratings to earn points!</td></tr>`;
    return;
  }

  // Sort logs by timestamp descending
  const sortedItems = [...items].sort((a, b) => new Date(b.date) - new Date(a.date));

  tbody.innerHTML = '';
  sortedItems.forEach(item => {
    const dateFormatted = new Date(item.date).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${dateFormatted}</td>
      <td>${escapeHtml(item.event)}</td>
      <td class="ledger-xp">+${item.xp} XP</td>
    `;
    tbody.appendChild(row);
  });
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
