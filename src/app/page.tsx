'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { supabase } from '../lib/supabase';
import { TrackedUser } from '../types';
import { 
  getCurrentLeetcodeDate, 
  getLeetcodeDate, 
  getPreviousDateString 
} from '../lib/dateUtils';

// Helper to determine if a Unix timestamp (seconds) was solved on a specific LeetCode date
const isSameLeetcodeDay = (timestampInSeconds: number, targetDateStr: string) => {
  return getLeetcodeDate(timestampInSeconds) === targetDateStr;
};

// Past 7 Days History Generator (based on 6 AM Rollover)
const getPast7DaysHistory = (submissions: any[], todayLeetcodeDate: string) => {
  const history = [];
  const rawList = submissions || [];
  
  let checkDateStr = todayLeetcodeDate;
  
  for (let i = 0; i < 7; i++) {
    // Filter submissions that fall into this LeetCode day
    const daySubmissions = rawList.filter(sub => isSameLeetcodeDay(Number(sub.timestamp), checkDateStr));
    const sortedDaySubmissions = daySubmissions.sort((a, b) => Number(b.timestamp) - Number(a.timestamp));
    
    let label = '';
    if (i === 0) label = 'Today';
    else if (i === 1) label = 'Yesterday';
    else {
      const [y, m, d] = checkDateStr.split('-').map(Number);
      const tempDate = new Date(y, m - 1, d);
      label = tempDate.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
    }
    
    history.push({
      dateStr: checkDateStr,
      label,
      solved: sortedDaySubmissions.length > 0,
      submissions: sortedDaySubmissions
    });
    
    checkDateStr = getPreviousDateString(checkDateStr);
  }
  
  return history;
};

// Format Unix timestamp into human-readable representation relative to 6 AM rollover
const formatSubmissionTime = (timestampInSeconds: number) => {
  if (!timestampInSeconds) return 'Never';
  const date = new Date(Number(timestampInSeconds) * 1000);
  const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  const leetcodeDate = getLeetcodeDate(timestampInSeconds);
  const todayLeetcode = getCurrentLeetcodeDate();
  
  if (leetcodeDate === todayLeetcode) {
    return `Today at ${timeStr}`;
  } else if (leetcodeDate === getPreviousDateString(todayLeetcode)) {
    return `Yesterday at ${timeStr}`;
  } else {
    const dateStr = date.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
    return `${dateStr} at ${timeStr}`;
  }
};

// SVGs
const RefreshIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
    <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
    <path d="M16 16h5v5" />
  </svg>
);

const SunIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2" />
    <path d="M12 20v2" />
    <path d="M4.93 4.93l1.41 1.41" />
    <path d="M17.66 17.66l1.41 1.41" />
    <path d="M2 12h2" />
    <path d="M20 12h2" />
    <path d="M6.34 17.66l-1.41 1.41" />
    <path d="M19.07 4.93l-1.41 1.41" />
  </svg>
);

const MoonIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
  </svg>
);

const ExternalLinkIcon = ({ className, style }: { className?: string; style?: React.CSSProperties }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
    <path d="M15 3h6v6" />
    <path d="M10 14 21 3" />
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
  </svg>
);

const ChevronIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

export default function Dashboard() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [isMounted, setIsMounted] = useState(false);
  const [users, setUsers] = useState<TrackedUser[]>([]);
  const [expandedUsers, setExpandedUsers] = useState<Record<string, boolean>>({});
  const [userSubmissions, setUserSubmissions] = useState<Record<string, { list: any[]; loading: boolean; error: string | null }>>({});
  const [loading, setLoading] = useState(true);
  const [isSpinning, setIsSpinning] = useState(false);
  const [relativeTime, setRelativeTime] = useState('Just updated');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // Initialize theme on mount
  useEffect(() => {
    setIsMounted(true);
    const saved = localStorage.getItem('theme') as 'light' | 'dark' | null;
    if (saved) {
      setTheme(saved);
    } else if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      setTheme('dark');
    }
  }, []);

  // Apply theme to document
  useEffect(() => {
    if (isMounted) {
      document.documentElement.setAttribute('data-theme', theme);
      localStorage.setItem('theme', theme);
    }
  }, [theme, isMounted]);

  // Load users from our DB api
  const fetchUsersFromDB = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setLoading(true);
      setIsSpinning(true);
    }
    try {
      if (isRefresh) {
        // Trigger sync endpoint first to fetch fresh results
        await fetch('/api/users/sync', { method: 'POST' });
      }

      const res = await fetch('/api/users');
      const data = await res.json();
      if (data.success) {
        setUsers(data.users);
        setLastUpdated(new Date());
      }
    } catch (err) {
      console.error('Failed to fetch tracked developers:', err);
    } finally {
      setLoading(false);
      setTimeout(() => setIsSpinning(false), 400);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchUsersFromDB();
  }, [fetchUsersFromDB]);

  // Relative timer tick
  useEffect(() => {
    if (!lastUpdated) return;
    const updateRelative = () => {
      const diff = Math.floor((new Date().getTime() - lastUpdated.getTime()) / 1000);
      if (diff < 60) setRelativeTime('Just now');
      else if (diff < 3600) setRelativeTime(`${Math.floor(diff / 60)}m ago`);
      else setRelativeTime(`${Math.floor(diff / 3600)}h ago`);
    };
    updateRelative();
    const interval = setInterval(updateRelative, 30000);
    return () => clearInterval(interval);
  }, [lastUpdated]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  // Fetch submissions for a specific user client-side on expand
  const fetchSubmissionsForUser = async (username: string) => {
    if (userSubmissions[username]?.list.length > 0 || userSubmissions[username]?.loading) {
      return;
    }

    setUserSubmissions(prev => ({
      ...prev,
      [username]: { list: [], loading: true, error: null }
    }));

    try {
      const res = await fetch(`https://alfa-leetcode-api.onrender.com/${username}/acSubmission`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      
      let list: any[] = [];
      if (Array.isArray(data)) {
        list = data;
      } else if (data && data.submission && Array.isArray(data.submission)) {
        list = data.submission;
      }

      setUserSubmissions(prev => ({
        ...prev,
        [username]: { list, loading: false, error: null }
      }));
    } catch (err: any) {
      setUserSubmissions(prev => ({
        ...prev,
        [username]: { list: [], loading: false, error: err.message || 'Failed to load' }
      }));
    }
  };

  const handleCardClick = (username: string) => {
    const isExpanding = !expandedUsers[username];
    setExpandedUsers(prev => ({ ...prev, [username]: isExpanding }));
    if (isExpanding) {
      fetchSubmissionsForUser(username);
    }
  };

  const todayLeetcode = getCurrentLeetcodeDate();

  return (
    <div className="dashboard-container">
      {/* Vercel Header */}
      <header className="dashboard-header">
        <div className="header-left">
          <div className="header-title-row">
            <h1 className="header-title">LeetCode Daily</h1>
            <span className="pulse-indicator" title="Monitoring active" />
          </div>
          <p className="header-subtitle">
            Tracking streaks and outstanding fines with a 6:00 AM next-day rollover.
          </p>
        </div>

        <div className="header-right">
          {lastUpdated && (
            <span 
              className="last-updated-text"
              style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginRight: '0.25rem' }}
              title={`Last synced at: ${lastUpdated.toLocaleTimeString()}`}
            >
              {relativeTime}
            </span>
          )}

          <button 
            onClick={() => fetchUsersFromDB(true)} 
            disabled={loading}
            className="btn-control"
            title="Force refresh statistics"
          >
            <RefreshIcon className={isSpinning ? 'animate-spin-once' : ''} />
            <span className="btn-label">Refresh</span>
          </button>

          <button 
            onClick={toggleTheme} 
            className="btn-control" 
            style={{ padding: '0.375rem' }}
            title={isMounted ? `Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode` : 'Switch theme'}
          >
            {!isMounted ? <MoonIcon /> : (theme === 'light' ? <MoonIcon /> : <SunIcon />)}
          </button>
        </div>
      </header>

      {/* Main Developer Grid */}
      <main className="user-grid">
        {loading && users.length === 0 ? (
          Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="user-card shimmer">
              <div className="card-header">
                <div className="user-profile-info">
                  <div className="skeleton-avatar" />
                  <div className="username-container" style={{ gap: '0.25rem' }}>
                    <div className="skeleton-badge" />
                    <div className="skeleton-badge" style={{ width: '40px' }} />
                  </div>
                </div>
              </div>
              <div className="metrics-row">
                <div className="skeleton-line" />
                <div className="skeleton-line" />
                <div className="skeleton-line" />
              </div>
              <div className="card-details" style={{ gap: '0.5rem' }}>
                <div className="skeleton-line" />
                <div className="skeleton-line-half" />
              </div>
            </div>
          ))
        ) : users.length === 0 ? (
          <div 
            style={{ 
              gridColumn: '1 / -1', 
              textAlign: 'center', 
              padding: '4rem 1.5rem', 
              backgroundColor: 'var(--bg-card)', 
              border: '1px solid var(--border-color)',
              borderRadius: '6px',
              color: 'var(--text-tertiary)',
              fontSize: '0.8125rem'
            }}
          >
            No developers are currently tracked.
          </div>
        ) : (
          users.map((user) => {
            const username = user.leetcode_username;
            const isExpanded = !!expandedUsers[username];
            const isSolved = user.last_solved_date === todayLeetcode;
            const hasFine = user.total_fine > 0 && !user.fine_cleared;
            
            const submissionsData = userSubmissions[username] || { list: [], loading: false, error: null };
            const pastHistory = getPast7DaysHistory(submissionsData.list, todayLeetcode);
            const latestSub = submissionsData.list.find(sub => sub.statusDisplay === 'Accepted') || null;

            return (
              <div 
                key={user.id} 
                className={`user-card ${isExpanded ? 'is-expanded' : ''}`}
                onClick={() => handleCardClick(username)}
              >
                {/* Profile row */}
                <div className="card-header">
                  <div className="user-profile-info">
                    <div className="user-avatar">
                      {(user.name || user.leetcode_username || 'U').slice(0, 2)}
                    </div>
                    <div className="username-container">
                      <a 
                        href={`https://leetcode.com/u/${username}/`} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="username-link"
                        onClick={(e) => e.stopPropagation()}
                        title="Open LeetCode profile"
                      >
                        <span>{user.name || user.leetcode_username}</span>
                        <ExternalLinkIcon className="icon-ext-link" />
                      </a>
                      <span className="user-subtext">@{username}</span>
                    </div>
                  </div>

                  <div className="status-indicator-row">
                    <span className={`status-dot ${isSolved ? 'solved' : 'unsolved'}`} />
                    <span className={`status-text-label ${isSolved ? 'solved' : 'unsolved'}`}>
                      {isSolved ? 'Solved' : 'Pending'}
                    </span>
                  </div>
                </div>

                {/* SaaS Metrics block */}
                <div className="metrics-row">
                  <div className="metric-box">
                    <span className="metric-label">Streak</span>
                    <span className="metric-value streak-count">{user.current_streak}d</span>
                  </div>
                  <div className="metric-box">
                    <span className="metric-label">Max Streak</span>
                    <span className="metric-value streak-count">{user.max_streak}d</span>
                  </div>
                  <div className="metric-box">
                    <span className="metric-label">Outstanding Fine</span>
                    <span className={`metric-value fine-count ${hasFine ? 'fine-red' : 'fine-cleared'}`}>
                      ₹{hasFine ? Math.round(user.total_fine) : 0}
                    </span>
                  </div>
                </div>

                {/* Latest Submission summary */}
                <div className="card-details">
                  <div className="detail-row">
                    <span className="detail-label">Last Accepted Problem</span>
                    {user.last_solved_date ? (
                      <span className="detail-value">
                        {isExpanded ? (
                          submissionsData.loading ? (
                            <span className="empty-value">Loading...</span>
                          ) : latestSub ? (
                            <a 
                              href={`https://leetcode.com/problems/${latestSub.titleSlug}/`} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="detail-value problem-link"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <span>{latestSub.title}</span>
                              <ExternalLinkIcon className="icon-ext-link" style={{ marginLeft: '2px' }} />
                            </a>
                          ) : (
                            <span>Solved on {user.last_solved_date}</span>
                          )
                        ) : (
                          <span>Solved on {user.last_solved_date}</span>
                        )}
                      </span>
                    ) : (
                      <span className="detail-value empty-value">No solves tracked yet</span>
                    )}
                  </div>

                  <div className="detail-row">
                    <span className="detail-label">Rollover State</span>
                    <span className="detail-value time">
                      {isSolved 
                        ? 'Completed for today\'s session' 
                        : `Next deadline: Tomorrow 6:00 AM`
                      }
                    </span>
                  </div>
                </div>

                {/* Expandable historical grid */}
                <div className="history-section" onClick={(e) => e.stopPropagation()}>
                  <h3 className="history-title">7-Day History</h3>
                  {submissionsData.loading ? (
                    <div style={{ textAlign: 'center', padding: '1rem 0', color: 'var(--text-tertiary)', fontSize: '0.71875rem' }}>
                      Fetching activity history...
                    </div>
                  ) : submissionsData.error ? (
                    <div style={{ padding: '0.5rem 0', color: 'var(--status-error)', fontSize: '0.6875rem' }}>
                      Failed to fetch submissions.
                    </div>
                  ) : (
                    <div className="history-list">
                      {pastHistory.map((day) => (
                        <div key={day.dateStr} className="history-row">
                          <span className="history-day-cell">{day.label}</span>
                          <div className="history-activity-cell">
                            {day.solved ? (
                              <div className="history-problem-wrapper">
                                {day.submissions.map((sub, sIdx) => (
                                  <div key={sIdx} className="history-problem-row">
                                    <span className="history-check-mark">✓</span>
                                    <a 
                                      href={`https://leetcode.com/problems/${sub.titleSlug}/`} 
                                      target="_blank" 
                                      rel="noopener noreferrer"
                                      className="history-problem-link"
                                      title={sub.title}
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <span>{sub.title}</span>
                                    </a>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <span className="empty-value" style={{ fontStyle: 'normal' }}>—</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Expand panel toggle trigger */}
                <div className="expand-indicator-row">
                  <span>{isExpanded ? 'Click to collapse activity' : 'Click to expand 7-day history'}</span>
                  <ChevronIcon className="expand-chevron" />
                </div>
              </div>
            );
          })
        )}
      </main>

      {/* Footer */}
      <footer className="dashboard-footer">
        <div className="footer-links">
          <a href="https://leetcode.com" target="_blank" rel="noopener noreferrer" className="footer-link">LeetCode</a>
          <span style={{ color: 'var(--border-color)' }}>•</span>
          <Link href="/admin" className="footer-link">Admin Console</Link>
        </div>
        <div>
          LeetCode Daily Tracker • Designed as a premium macOS internal tool.
        </div>
      </footer>
    </div>
  );
}
