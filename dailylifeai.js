// Global state
const currentUser = { email: "Local Tracker", id: "local-user" };
let allLogs = {};
let categories = [];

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

window.addEventListener('DOMContentLoaded', () => {
  document.getElementById('user-email-display').innerText = currentUser.email;

  // Set picker default to today
  const picker = document.getElementById('ai-date-picker');
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  picker.value = `${year}-${month}-${day}`;
  picker.max = `${year}-${month}-${day}`;

  // Load datasets
  const custom = JSON.parse(localStorage.getItem('dailylife_custom_categories') || '[]');
  categories = [...defaultCategories, ...custom];

  const logKey = `dailylife_logs_v2_${currentUser.id}`;
  allLogs = JSON.parse(localStorage.getItem(logKey) || '{}');
});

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

// Reset display panel on date change
window.resetAIDisplay = function() {
  document.getElementById('insights-dashboard').style.display = 'none';
  document.getElementById('empty-state-panel').style.display = 'block';
};

// Generate AI summaries
window.generateAIAnalysis = function() {
  const dateVal = document.getElementById('ai-date-picker').value;
  const dayLog = allLogs[dateVal];

  if (!dayLog || (!dayLog.morning && !dayLog.night)) {
    alert("No logged entries found for the selected date. Go to the Home screen and save ratings or notes first!");
    return;
  }

  // Hide dashboard and empty state, show spinner
  document.getElementById('empty-state-panel').style.display = 'none';
  document.getElementById('insights-dashboard').style.display = 'none';
  document.getElementById('ai-loading').style.display = 'block';

  setTimeout(() => {
    document.getElementById('ai-loading').style.display = 'none';
    buildAISummaries(dayLog);
    document.getElementById('insights-dashboard').style.display = 'block';
  }, 1200);
};

// Run the analytical engine and populate summaries
function buildAISummaries(dayLog) {
  const morningData = dayLog.morning || {};
  const nightData = dayLog.night || {};

  // 1. Generate category specific summaries
  const catGrid = document.getElementById('categories-insights-grid');
  catGrid.innerHTML = '';
  let categoryNotesCount = 0;

  categories.forEach(cat => {
    const mLog = morningData[cat.id] || { rating: null, notes: '' };
    const nLog = nightData[cat.id] || { rating: null, notes: '' };

    if (mLog.notes || nLog.notes || mLog.rating !== null || nLog.rating !== null) {
      categoryNotesCount++;

      // Compute mock AI summary per category based on notes
      const notesCombined = `${mLog.notes} ${nLog.notes}`.trim();
      const ratingAvg = (mLog.rating !== null && nLog.rating !== null) 
        ? ((mLog.rating + nLog.rating) / 2) 
        : (mLog.rating !== null ? mLog.rating : nLog.rating);

      let insightText = '';
      if (notesCombined) {
        insightText = generateMockCategorySummary(cat.name, notesCombined, ratingAvg);
      } else {
        insightText = `No text reflection logged. The category score is registered at <strong>${ratingAvg}/10</strong>. Consider adding reflections to unlock diagnostic details.`;
      }

      const card = document.createElement('div');
      card.className = 'card category-insight-card';
      card.innerHTML = `
        <div class="category-insight-card-header">
          <span>${getCategoryIconHtml(cat.emoji)}</span>
          <span style="margin-left: 6px;">${cat.name} Insights</span>
        </div>
        <p class="cat-insight-text">${insightText}</p>
      `;
      catGrid.appendChild(card);
    }
  });

  if (categoryNotesCount === 0) {
    catGrid.innerHTML = `<p class="empty-state-panel" style="width: 100%;">No details logged for individual categories. Score categories or write notes to unlock insights!</p>`;
  }

  // 2. Generate period summaries
  const mSummaryEl = document.getElementById('ai-morning-summary');
  mSummaryEl.innerHTML = generateMockPeriodSummary('morning', morningData);

  const nSummaryEl = document.getElementById('ai-night-summary');
  nSummaryEl.innerHTML = generateMockPeriodSummary('night', nightData);

  const fSummaryEl = document.getElementById('ai-fullday-summary');
  fSummaryEl.innerHTML = generateMockConsolidatedSummary(morningData, nightData);
}

// Generate category-specific insights
function generateMockCategorySummary(name, notes, rating) {
  const notesLower = notes.toLowerCase();
  let advice = '';

  if (name.toLowerCase() === 'sleep') {
    if (rating >= 8) advice = "Excellent sleep quality detected. Maintaining consistent bedtimes seems to reinforce this pattern.";
    else advice = "Suboptimal sleep score logged. Consider reducing light pollution and limiting screens 60 minutes before bedtime.";
  } else if (name.toLowerCase() === 'work') {
    if (notesLower.includes('focus') || notesLower.includes('productive') || notesLower.includes('finish')) {
      advice = "High-concentration peak recorded. Your notes indicate progress on key items. Keep doing deep-work intervals.";
    } else {
      advice = "Work distraction details found. Try time-blocking tasks and removing notifications during core work periods.";
    }
  } else if (name.toLowerCase() === 'mental health') {
    if (notesLower.includes('calm') || notesLower.includes('peace') || notesLower.includes('relax')) {
      advice = "Healthy emotional balance checked. Mindful intervals are successfully combating anxiety.";
    } else {
      advice = "Stress traces found. Setting aside 5 minutes for deep breathing in the morning is recommended.";
    }
  } else {
    if (notesLower.includes('hard') || notesLower.includes('difficult') || notesLower.includes('fail')) {
      advice = "You logged challenges here. Breaking this goal down into micro-steps will bypass friction.";
    } else if (notesLower.includes('good') || notesLower.includes('great') || notesLower.includes('success')) {
      advice = "Positive momentum! Celebrating these marginal improvements maintains habits over time.";
    } else {
      advice = "Consistency is building. Continued notes recording will highlight correlations with other categories.";
    }
  }

  return `Category rating: <strong>${rating !== null ? rating + '/10' : 'N/A'}</strong>. ${advice} <br><br><em>"Notes synthesis: ${notes.length > 50 ? notes.substring(0, 50) + '...' : notes}"</em>`;
}

// Generate period-specific summaries (Morning or Night)
function generateMockPeriodSummary(period, data) {
  let ratedCount = 0;
  let scoreSum = 0;
  let notesCount = 0;
  let activeCats = [];

  categories.forEach(cat => {
    const log = data[cat.id];
    if (log) {
      if (log.rating !== null) {
        ratedCount++;
        scoreSum += log.rating;
        activeCats.push(cat.name);
      }
      if (log.notes) {
        notesCount++;
      }
    }
  });

  if (ratedCount === 0 && notesCount === 0) {
    return `<p>No category logs recorded for the ${period} period. Rate categories or add notes on the Home screen to view reports.</p>`;
  }

  const avg = ratedCount > 0 ? (scoreSum / ratedCount).toFixed(1) : '0.0';
  let summary = `<p>During the <strong>${period}</strong> (10h cycle), you tracked <strong>${ratedCount}</strong> category/categories with an average score of <strong>${avg}/10</strong>. You added text reflections in <strong>${notesCount}</strong> area(s).</p>`;
  
  if (period === 'morning') {
    summary += `<p>Key behaviors: your focus was on <em>${activeCats.slice(0, 3).join(', ') || 'planning'}</em>. The morning routine was executed successfully. Sticking to morning hydration can help optimize physical scores.</p>`;
  } else {
    summary += `<p>Key behaviors: night wind-down highlighted <em>${activeCats.slice(0, 3).join(', ') || 'relaxing'}</em>. Unwinding correctly during the night period is historically a strong lever for the next day's sleep scores.</p>`;
  }

  return summary;
}

// Generate consolidated day summaries
function generateMockConsolidatedSummary(morning, night) {
  let morningSum = 0;
  let morningCount = 0;
  let nightSum = 0;
  let nightCount = 0;

  categories.forEach(cat => {
    if (morning[cat.id] && morning[cat.id].rating !== null) {
      morningSum += morning[cat.id].rating;
      morningCount++;
    }
    if (night[cat.id] && night[cat.id].rating !== null) {
      nightSum += night[cat.id].rating;
      nightCount++;
    }
  });

  const totalCount = morningCount + nightCount;
  if (totalCount === 0) {
    return `<p>No ratings logged across the day. Score categories on the Home screen to compile a Consolidated Day Report.</p>`;
  }

  const mAvg = morningCount > 0 ? morningSum / morningCount : null;
  const nAvg = nightCount > 0 ? nightSum / nightCount : null;
  const overallAvg = (morningSum + nightSum) / totalCount;

  let report = `<p>Your consolidated day rating is <strong>${overallAvg.toFixed(1)}/10</strong> across <strong>${totalCount} total checks</strong>.</p>`;
  
  if (mAvg !== null && nAvg !== null) {
    if (mAvg > nAvg) {
      report += `<p><strong>Diurnal Trend:</strong> Your morning rating (<strong>${mAvg.toFixed(1)}</strong>) exceeded your night rating (<strong>${nAvg.toFixed(1)}</strong>) by <strong>${(mAvg - nAvg).toFixed(1)} points</strong>. You started today with high motivation, but energy/mood levels dropped towards the evening. Try scheduling light activities or personal hobbies at night to smooth this gradient.</p>`;
    } else if (nAvg > mAvg) {
      report += `<p><strong>Diurnal Trend:</strong> Your night rating (<strong>${nAvg.toFixed(1)}</strong>) exceeded your morning rating (<strong>${mAvg.toFixed(1)}</strong>) by <strong>${(nAvg - mAvg).toFixed(1)} points</strong>. You experienced a wind-down lift or evening focus peak. Stabilizing your morning routine (specifically Sleep and Hydration) will help replicate this focus earlier in the day.</p>`;
    } else {
      report += `<p><strong>Diurnal Trend:</strong> Your morning and night cycles were balanced at a steady <strong>${mAvg.toFixed(1)}/10</strong>. This is an indicator of emotional stability and balanced energy levels.</p>`;
    }
  } else {
    report += `<p>Add ratings to both morning and night periods to compile a comprehensive diurnal comparison analysis.</p>`;
  }

  report += `<p><strong>Actionable Goal:</strong> Maintain consistency by checking in at least once during both the morning and night intervals tomorrow. Recording daily logs reinforces habit building.</p>`;

  return report;
}

// Reset Data Action
window.resetAllData = function() {
  if (!confirm("Are you sure you want to reset all of your daily logs, custom categories, streaks, levels, and achievements? This cannot be undone.")) return;
  localStorage.removeItem(`dailylife_logs_v2_${currentUser.id}`);
  localStorage.removeItem(`dailylife_gamification_${currentUser.id}`);
  localStorage.removeItem('dailylife_custom_categories');
  window.location.reload();
};
