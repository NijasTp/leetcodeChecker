import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '../../../../lib/supabase';
import { 
  getLeetcodeDate, 
  getCurrentLeetcodeDate, 
  getNextDateString, 
  getPreviousDateString 
} from '../../../../lib/dateUtils';
import { TrackedUser } from '../../../../types';

// Dynamic route setup
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    // 1. Fetch tracked users from database
    const { data: users, error: dbError } = await supabaseAdmin
      .from('tracked_users')
      .select('*');

    if (dbError) {
      throw dbError;
    }

    if (!users || users.length === 0) {
      return NextResponse.json({ success: true, message: 'No users tracked yet.', users: [] });
    }

    const todayStr = getCurrentLeetcodeDate();
    const yesterdayStr = getPreviousDateString(todayStr);
    const syncResults: Array<{ username: string; success: boolean; error?: string }> = [];

    // 2. Sync each user's progress incrementally
    await Promise.all(
      users.map(async (user: TrackedUser) => {
        try {
          // Fetch submissions from LeetCode API
          const apiRes = await fetch(
            `https://alfa-leetcode-api.onrender.com/${user.leetcode_username}/acSubmission`,
            { next: { revalidate: 0 } } // Disable caching to get fresh details
          );

          if (!apiRes.ok) {
            throw new Error(`LeetCode API status: ${apiRes.status}`);
          }

          const data = await apiRes.json();
          let submissions: any[] = [];
          if (Array.isArray(data)) {
            submissions = data;
          } else if (data && data.submission && Array.isArray(data.submission)) {
            submissions = data.submission;
          }

          // Filter for unique LeetCode dates when they had accepted solves
          const accepted = submissions.filter(sub => sub.statusDisplay === 'Accepted');
          const solvedDatesSet = new Set<string>();
          accepted.forEach(sub => {
            const dateStr = getLeetcodeDate(Number(sub.timestamp));
            solvedDatesSet.add(dateStr);
          });

          // Streaks and fine logic variables
          let currentStreak = user.current_streak;
          let maxStreak = user.max_streak;
          let consecutiveMissed = user.consecutive_missed_days;
          let totalFine = Number(user.total_fine);
          let lastSolved = user.last_solved_date;
          
          // Default lastChecked to yesterday if not stored
          let lastChecked = user.last_checked_date || getPreviousDateString(todayStr);
          let fineCleared = user.fine_cleared;

          // 1. Finalize past days (from lastChecked + 1 up to yesterday)
          let checkDateStr = getNextDateString(lastChecked);
          while (checkDateStr <= yesterdayStr) {
            const solved = solvedDatesSet.has(checkDateStr);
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
              // Missed a day! Reset streak, increment misses, and calculate fine
              currentStreak = 0;
              consecutiveMissed += 1;
              const dailyFine = 10 * Math.pow(2, consecutiveMissed - 1);
              totalFine += dailyFine;
              fineCleared = false; // Reset clear flag since a new fine was accrued
            }
            
            lastChecked = checkDateStr;
            checkDateStr = getNextDateString(checkDateStr);
          }

          // 2. Check today (if not already finalized today)
          if (lastChecked !== todayStr) {
            const solvedToday = solvedDatesSet.has(todayStr);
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
              lastChecked = todayStr; // Solved today, so today is finalized
            }
          }

          // 3. Save calculations back to database
          const { error: updateError } = await supabaseAdmin
            .from('tracked_users')
            .update({
              current_streak: currentStreak,
              max_streak: maxStreak,
              consecutive_missed_days: consecutiveMissed,
              total_fine: totalFine,
              fine_cleared: fineCleared,
              last_solved_date: lastSolved,
              last_checked_date: lastChecked
            })
            .eq('id', user.id);

          if (updateError) {
            throw updateError;
          }

          syncResults.push({ username: user.leetcode_username, success: true });
        } catch (err: any) {
          console.error(`Failed to sync user "${user.leetcode_username}":`, err);
          syncResults.push({ 
            username: user.leetcode_username, 
            success: false, 
            error: err.message || 'Sync operation failed' 
          });
        }
      })
    );

    return NextResponse.json({ 
      success: true, 
      message: 'Synchronization run completed.', 
      results: syncResults 
    });
  } catch (err: any) {
    console.error('Sync trigger error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Sync endpoint failed' },
      { status: 500 }
    );
  }
}
