'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import { TrackedUser } from '../../types';
import { 
  getCurrentLeetcodeDate, 
  getLeetcodeDate, 
  getPreviousDateString 
} from '../../lib/dateUtils';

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

// Icons
const RefreshIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
  </svg>
);

const PlusIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
  </svg>
);

const LogoutIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
  </svg>
);

const SunIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="4" />
    <path strokeLinecap="round" d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
  </svg>
);

const MoonIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
  </svg>
);

const ExternalLinkIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
  </svg>
);

const TrashIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
    <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
  </svg>
);

const ChevronIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
  </svg>
);

const CheckIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
  </svg>
);

export default function AdminPage() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [isMounted, setIsMounted] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Users dashboard state
  const [users, setUsers] = useState<TrackedUser[]>([]);
  const [expandedUsers, setExpandedUsers] = useState<Record<string, boolean>>({});
  const [userSubmissions, setUserSubmissions] = useState<Record<string, { list: any[]; loading: boolean; error: string | null }>>({});
  const [loading, setLoading] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [relativeTime, setRelativeTime] = useState('Just updated');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // Input states for adding new user
  const [showAddForm, setShowAddForm] = useState(false);
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [userInput, setUserInput] = useState('');
  const [adding, setAdding] = useState(false);
  const [addMessage, setAddMessage] = useState('');
  const [addStatus, setAddStatus] = useState<'success' | 'error' | ''>('');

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

  const toggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  // Sync / Refresh users from database
  const refreshData = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setLoading(true);
      setIsSpinning(true);
    }
    try {
      if (isRefresh) {
        await fetch('/api/users/sync', { method: 'POST' });
      }
      const res = await fetch('/api/users');
      const data = await res.json();
      if (data.success) {
        setUsers(data.users);
        setLastUpdated(new Date());
      }
    } catch (err) {
      console.error('Refresh failed:', err);
    } finally {
      setLoading(false);
      setTimeout(() => setIsSpinning(false), 400);
    }
  }, []);

  // Verify auth session on mount
  useEffect(() => {
    const checkSession = async () => {
      try {
        const res = await fetch('/api/admin/auth', { credentials: 'same-origin' });
        const data = await res.json();
        if (data.success && data.authenticated) {
          setIsLoggedIn(true);
          refreshData();
        }
      } catch (err) {
        console.error('Session verify failed:', err);
      } finally {
        setCheckingAuth(false);
      }
    };
    checkSession();
  }, [refreshData]);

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

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;

    setLoggingIn(true);
    setLoginError('');

    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();

      if (data.success) {
        setIsLoggedIn(true);
        refreshData();
      } else {
        setLoginError(data.error || 'Authentication failed. Please verify credentials.');
      }
    } catch (err) {
      console.error('Login failed:', err);
      setLoginError('A network error occurred. Please try again.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/auth', { method: 'DELETE', credentials: 'same-origin' });
      setIsLoggedIn(false);
      setUsers([]);
      setEmail('');
      setPassword('');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const handleAddUser = async () => {
    if (!displayNameInput.trim() || !userInput.trim()) return;
    setAdding(true);
    setAddMessage('');
    setAddStatus('');

    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: displayNameInput, input: userInput }),
      });
      const data = await res.json();

      if (data.success) {
        setAddStatus('success');
        setAddMessage(`"${data.username}" has been successfully added to tracking.`);
        setDisplayNameInput('');
        setUserInput('');
        setTimeout(() => {
          setShowAddForm(false);
          setAddMessage('');
          setAddStatus('');
        }, 1500);
        refreshData();
      } else {
        setAddStatus('error');
        setAddMessage(data.error || 'Failed to add user. Verify the profile username.');
      }
    } catch (err) {
      console.error('Error adding user:', err);
      setAddStatus('error');
      setAddMessage('A network error occurred. Please try again.');
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteUser = async (username: string) => {
    const confirmed = window.confirm(`Are you sure you want to stop tracking "${username}"?`);
    if (!confirmed) return;

    try {
      const res = await fetch('/api/users', {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username })
      });
      const data = await res.json();

      if (data.success) {
        setUsers(prev => prev.filter(u => u.leetcode_username !== username));
      } else {
        alert(data.error || 'Failed to delete user.');
      }
    } catch (err) {
      console.error('Delete request failed:', err);
      alert('A network error occurred while deleting the user.');
    }
  };

  const handleClearFine = async (user: TrackedUser) => {
    const hasFine = user.total_fine > 0 && !user.fine_cleared;
    if (!hasFine) return;

    const displayName = user.name || user.leetcode_username;
    const confirmed = window.confirm(
      `Are you sure you want to mark ${displayName}'s fine (₹${Math.round(user.total_fine)}) as paid?\nThis will clear their outstanding balance on both user and admin side.`
    );
    if (!confirmed) return;

    try {
      const res = await fetch('/api/users/clear-fine', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: user.leetcode_username })
      });
      const data = await res.json();

      if (data.success) {
        setUsers(prev => prev.map(u => {
          if (u.leetcode_username === user.leetcode_username) {
            return {
              ...u,
              total_fine: 0,
              consecutive_missed_days: 0,
              fine_cleared: true
            };
          }
          return u;
        }));
      } else {
        alert(data.error || 'Failed to clear fine.');
      }
    } catch (err) {
      console.error('Clear fine request failed:', err);
      alert('A network error occurred while clearing the fine.');
    }
  };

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

  const handleCardClick = (username: string, e: React.MouseEvent) => {
    // Prevent accordion toggle when clicking checkbox or delete button
    if ((e.target as HTMLElement).closest('.checkbox-container') || (e.target as HTMLElement).closest('.btn-delete-card') || (e.target as HTMLElement).closest('a')) {
      return;
    }
    const isExpanding = !expandedUsers[username];
    setExpandedUsers(prev => ({ ...prev, [username]: isExpanding }));
    if (isExpanding) {
      fetchSubmissionsForUser(username);
    }
  };

  if (checkingAuth) {
    return (
      <div className="dashboard-container" style={{ justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
        <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
          Verifying credentials...
        </span>
      </div>
    );
  }

  // Admin login layout
  if (!isLoggedIn) {
    return (
      <div className="dashboard-container">
        <header className="dashboard-header">
          <div className="header-left">
            <h1 className="header-title">Admin Console</h1>
            <p className="header-subtitle">System management access.</p>
          </div>
          <div className="header-right">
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

        <main className="admin-login-container">
          <div className="admin-login-card">
            <h2 className="admin-login-title">Administrator Sign In</h2>
            <form onSubmit={handleLoginSubmit} className="admin-login-form">
              <div className="form-group">
                <label className="form-label">Email</label>
                <input 
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="form-input"
                  placeholder="admin@gmail.com"
                  required
                  disabled={loggingIn}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input 
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="form-input"
                  placeholder="••••••••"
                  required
                  disabled={loggingIn}
                />
              </div>

              {loginError && (
                <div style={{ color: 'var(--status-error)', fontSize: '0.75rem', marginTop: '0.25rem', textAlign: 'center' }}>
                  {loginError}
                </div>
              )}

              <button 
                type="submit" 
                className="btn-login"
                disabled={loggingIn}
              >
                {loggingIn ? 'Authenticating...' : 'Sign In'}
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  const todayLeetcode = getCurrentLeetcodeDate();

  return (
    <div className="dashboard-container">
      {/* Vercel Header */}
      <header className="dashboard-header">
        <div className="header-left">
          <div className="header-title-row">
            <h1 className="header-title">LeetCode Daily <span style={{ color: 'var(--text-tertiary)', fontSize: '0.8rem', fontWeight: '400' }}>[ADMIN]</span></h1>
            <span className="pulse-indicator" style={{ backgroundColor: 'var(--status-unsolved)' }} />
          </div>
          <p className="header-subtitle">
            Administer tracked developers and check/clear outstanding fines.
          </p>
        </div>

        <div className="header-right">
          {lastUpdated && (
            <span 
              className="last-updated-text"
              style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginRight: '0.25rem' }}
            >
              {relativeTime}
            </span>
          )}

          {/* Add User control */}
          <button 
            onClick={() => {
              setShowAddForm(prev => !prev);
              setAddMessage('');
              setAddStatus('');
            }}
            className="btn-control"
            title="Add new user to track"
          >
            <PlusIcon />
            <span className="btn-label">Add User</span>
          </button>

          <button 
            onClick={() => refreshData(true)} 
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

          <button 
            onClick={handleLogout} 
            className="btn-control"
            style={{ color: 'var(--status-error)', borderColor: 'rgba(239, 68, 68, 0.15)' }}
            title="Logout session"
          >
            <LogoutIcon />
            <span className="btn-label">Log Out</span>
          </button>
        </div>
      </header>

      {/* Add User Section */}
      {showAddForm && (
        <div className="add-user-section">
          <div className="add-user-row">
            <input 
              type="text" 
              placeholder="Display Name (e.g. Nijas)" 
              value={displayNameInput} 
              onChange={(e) => setDisplayNameInput(e.target.value)}
              className="add-user-input"
              disabled={adding}
            />
            <input 
              type="text" 
              placeholder="LeetCode username or profile URL..." 
              value={userInput} 
              onChange={(e) => setUserInput(e.target.value)}
              className="add-user-input"
              disabled={adding}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddUser();
              }}
            />
            <button 
              onClick={handleAddUser} 
              disabled={adding || !userInput.trim() || !displayNameInput.trim()}
              className="btn-add"
            >
              {adding ? 'Verifying...' : 'Add User'}
            </button>
          </div>
          {addMessage && (
            <span className={`add-user-message ${addStatus}`}>
              {addMessage}
            </span>
          )}
        </div>
      )}

      {/* Main Grid Content */}
      <main className="user-grid">
        {loading && users.length === 0 ? (
          Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="user-card shimmer">
              <div className="card-header">
                <div className="user-profile-info">
                  <div className="skeleton-avatar" />
                  <div className="username-container">
                    <div className="skeleton-badge" />
                  </div>
                </div>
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
            No active tracked developers in database. Click &quot;Add User&quot; above.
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
                onClick={(e) => handleCardClick(username, e)}
              >
                {/* Deletion button (Overlay) */}
                <button 
                  onClick={() => handleDeleteUser(username)} 
                  className="btn-delete-card"
                  title={`Stop tracking ${username}`}
                >
                  <TrashIcon />
                </button>

                {/* Profile row */}
                <div className="card-header" style={{ marginRight: '1.75rem' }}>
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

                {/* Metrics */}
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

                {/* Card Details */}
                <div className="card-details">
                  <div className="detail-row">
                    <span className="detail-label">Last Checked Rollover</span>
                    <span className="detail-value time">
                      {user.last_checked_date ? `Processed: ${user.last_checked_date}` : 'Not checked'}
                    </span>
                  </div>
                </div>

                {/* Checkbox paid row */}
                <div className="fine-cleared-checkbox-row">
                  <span>Fine Clearance Status:</span>
                  <div 
                    onClick={() => handleClearFine(user)}
                    className="checkbox-container"
                    title={hasFine ? "Click to mark fine as paid/cleared" : "No active fine to clear"}
                  >
                    <div className={`checkbox-box ${!hasFine ? 'checked' : ''}`}>
                      {!hasFine && <CheckIcon />}
                    </div>
                    <span>{hasFine ? 'Unpaid Fine' : 'No Fines / Cleared'}</span>
                  </div>
                </div>

                {/* History Drawer */}
                <div className="history-section">
                  <h3 className="history-title">7-Day History</h3>
                  {submissionsData.loading ? (
                    <div style={{ textAlign: 'center', padding: '1.25rem 0', color: 'var(--text-tertiary)', fontSize: '0.71875rem' }}>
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

                {/* Expand Chevron */}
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
          <Link href="/" className="footer-link">Public Dashboard</Link>
        </div>
        <div>
          LeetCode Daily Console • Secure Administrator Access.
        </div>
      </footer>
    </div>
  );
}
