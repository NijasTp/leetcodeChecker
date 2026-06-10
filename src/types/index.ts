export interface TrackedUser {
  id: number;
  leetcode_username: string;
  name: string;
  current_streak: number;
  max_streak: number;
  consecutive_missed_days: number;
  total_fine: number;
  fine_cleared: boolean;
  last_solved_date: string | null;
  last_checked_date: string | null;
  created_at: string;
}
