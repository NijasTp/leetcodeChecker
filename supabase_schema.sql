-- Next.js LeetCode Tracker - Revised Schema Migration
-- Run these SQL statements in your Supabase project SQL Editor

-- 1. Alter tracked_users to rename username and add tracking columns
ALTER TABLE tracked_users RENAME COLUMN username TO leetcode_username;

ALTER TABLE tracked_users 
ADD COLUMN IF NOT EXISTS name TEXT,
ADD COLUMN IF NOT EXISTS current_streak INTEGER DEFAULT 0 NOT NULL,
ADD COLUMN IF NOT EXISTS max_streak INTEGER DEFAULT 0 NOT NULL,
ADD COLUMN IF NOT EXISTS consecutive_missed_days INTEGER DEFAULT 0 NOT NULL,
ADD COLUMN IF NOT EXISTS total_fine NUMERIC(10,2) DEFAULT 0.00 NOT NULL,
ADD COLUMN IF NOT EXISTS fine_cleared BOOLEAN DEFAULT FALSE NOT NULL,
ADD COLUMN IF NOT EXISTS last_solved_date DATE,
ADD COLUMN IF NOT EXISTS last_checked_date DATE;

-- Populate default display names for existing tracked developers
UPDATE tracked_users SET name = leetcode_username WHERE name IS NULL;
ALTER TABLE tracked_users ALTER COLUMN name SET NOT NULL;

-- Initialize last_checked_date to yesterday for existing records so sync picks up today
UPDATE tracked_users SET last_checked_date = (CURRENT_DATE - INTERVAL '1 day')::DATE WHERE last_checked_date IS NULL;
