import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

// Date Utility definitions
const formatISTDate = (date) => {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const parts = formatter.formatToParts(date);
  const month = parts.find(p => p.type === 'month')?.value || '';
  const day = parts.find(p => p.type === 'day')?.value || '';
  const year = parts.find(p => p.type === 'year')?.value || '';
  return `${year}-${month}-${day}`;
};

const getLeetcodeDate = (timestampInSeconds) => {
  const date = new Date(timestampInSeconds * 1000);
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    hour12: false,
  });
  const hourStr = formatter.format(date);
  const hour = parseInt(hourStr, 10);
  const checkDate = new Date(date);
  if (hour < 6) {
    checkDate.setDate(checkDate.getDate() - 1);
  }
  return formatISTDate(checkDate);
};

const getCurrentLeetcodeDate = () => {
  return getLeetcodeDate(Math.floor(Date.now() / 1000));
};

const getNextDateString = (dateStr) => {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + 1);
  return formatISTDate(date);
};

const getPreviousDateString = (dateStr) => {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() - 1);
  return formatISTDate(date);
};

async function testSync() {
  const username = 'shamveelp';
  const user = {
    leetcode_username: username,
    current_streak: 0,
    max_streak: 0,
    consecutive_missed_days: 0,
    total_fine: 0,
    last_solved_date: null,
    last_checked_date: "2026-06-05",
    fine_cleared: false
  };

  const todayStr = getCurrentLeetcodeDate();
  const yesterdayStr = getPreviousDateString(todayStr);

  console.log('--- SYNC DRY-RUN FOR', username, '---');
  console.log('System current time:', new Date().toString());
  console.log('todayStr:', todayStr);
  console.log('yesterdayStr:', yesterdayStr);
  console.log('user.last_checked_date:', user.last_checked_date);

  const url = `https://alfa-leetcode-api.onrender.com/${username}/acSubmission`;
  console.log('Fetching:', url);
  
  try {
    const res = await fetch(url);
    if (!res.ok) {
      console.log('LeetCode API failed status:', res.status);
      return;
    }
    const data = await res.json();
    let submissions = [];
    if (Array.isArray(data)) {
      submissions = data;
    } else if (data && data.submission && Array.isArray(data.submission)) {
      submissions = data.submission;
    }

    console.log(`Fetched ${submissions.length} submissions.`);
    
    // Filter for unique LeetCode dates when they had accepted solves
    const accepted = submissions.filter(sub => sub.statusDisplay === 'Accepted');
    const solvedDatesSet = new Set();
    accepted.forEach(sub => {
      const dateStr = getLeetcodeDate(Number(sub.timestamp));
      solvedDatesSet.add(dateStr);
    });

    console.log('Solved dates in LeetCode time:', Array.from(solvedDatesSet));

    let currentStreak = user.current_streak;
    let maxStreak = user.max_streak;
    let consecutiveMissed = user.consecutive_missed_days;
    let totalFine = user.total_fine;
    let lastSolved = user.last_solved_date;
    let lastChecked = user.last_checked_date || getPreviousDateString(todayStr);
    let fineCleared = user.fine_cleared;

    // 1. Finalize past days (from lastChecked + 1 up to yesterday)
    let checkDateStr = getNextDateString(lastChecked);
    console.log('Iterating checkDateStr starting at:', checkDateStr, 'up to yesterdayStr:', yesterdayStr);
    
    while (checkDateStr <= yesterdayStr) {
      const solved = solvedDatesSet.has(checkDateStr);
      console.log(`Checking date ${checkDateStr}: solved = ${solved}`);
      if (solved) {
        if (lastSolved) {
          const prevDay = getPreviousDateString(checkDateStr);
          if (lastSolved === prevDay) {
            currentStreak += 1;
          } else {
            currentStreak = 1;
          }
        } else {
          currentStreak = 1;
        }
        maxStreak = Math.max(maxStreak, currentStreak);
        consecutiveMissed = 0;
        lastSolved = checkDateStr;
      } else {
        // Missed a day!
        currentStreak = 0;
        consecutiveMissed += 1;
        const dailyFine = 10 * Math.pow(2, consecutiveMissed - 1);
        totalFine += dailyFine;
        fineCleared = false;
        console.log(`Missed! consecutiveMissed = ${consecutiveMissed}, dailyFine = ${dailyFine}, totalFine = ${totalFine}`);
      }
      lastChecked = checkDateStr;
      checkDateStr = getNextDateString(checkDateStr);
    }

    // 2. Check today
    if (lastChecked !== todayStr) {
      const solvedToday = solvedDatesSet.has(todayStr);
      console.log(`Checking today (${todayStr}): solvedToday = ${solvedToday}`);
      if (solvedToday) {
        if (lastSolved) {
          const prevDay = getPreviousDateString(todayStr);
          if (lastSolved === prevDay) {
            currentStreak += 1;
          } else {
            currentStreak = 1;
          }
        } else {
          currentStreak = 1;
        }
        maxStreak = Math.max(maxStreak, currentStreak);
        consecutiveMissed = 0;
        lastSolved = todayStr;
        lastChecked = todayStr;
        console.log(`Solved today! new lastChecked = ${lastChecked}, currentStreak = ${currentStreak}`);
      }
    }

    console.log('Final Calculated State:');
    console.log({
      currentStreak,
      maxStreak,
      consecutiveMissed,
      totalFine,
      lastSolved,
      lastChecked,
      fineCleared
    });

  } catch (err) {
    console.error('Error during dry-run:', err);
  }
}

testSync();
