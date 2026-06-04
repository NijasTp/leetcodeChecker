import { useState, useEffect, useCallback } from 'react';

// Tracked Users list
const TRACKED_USERS = ['shamveelp', 'nijastp', 'snehanp'];
const CACHE_KEY = 'leetcode_daily_dashboard_cache';

// Helper to determine if a Unix timestamp (seconds) was solved on a specific local date
const isSameDay = (timestampInSeconds, targetDate) => {
  if (!timestampInSeconds) return false;
  const subDate = new Date(Number(timestampInSeconds) * 1000);
  return (
    subDate.getDate() === targetDate.getDate() &&
    subDate.getMonth() === targetDate.getMonth() &&
    subDate.getFullYear() === targetDate.getFullYear()
  );
};

// Helper to check if a Unix timestamp was solved today in user's local timezone
const isSolvedToday = (timestampInSeconds) => {
  return isSameDay(timestampInSeconds, new Date());
};

// Format Unix timestamp into human-readable relative/absolute representation
const formatSubmissionTime = (timestampInSeconds) => {
  if (!timestampInSeconds) return 'Never';
  const date = new Date(Number(timestampInSeconds) * 1000);
  const now = new Date();
  
  // Reset time portions for calendar day difference
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const itemDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffTime = today - itemDate;
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
  
  const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  
  if (diffDays === 0) {
    return `Today at ${timeStr}`;
  } else if (diffDays === 1) {
    return `Yesterday at ${timeStr}`;
  } else {
    const dateStr = date.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
    return `${dateStr} at ${timeStr}`;
  }
};

// Past 7 Days History Generator
const getPast7DaysHistory = (submissions) => {
  const history = [];
  const now = new Date();
  const rawList = submissions || [];
  
  for (let i = 0; i < 7; i++) {
    const targetDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    
    // Find submissions matching this date
    const daySubmissions = rawList.filter(sub => isSameDay(sub.timestamp, targetDate));
    
    // Sort day's submissions descending by time
    const sortedDaySubmissions = daySubmissions.sort((a, b) => Number(b.timestamp) - Number(a.timestamp));
    
    // Format label
    let label = '';
    if (i === 0) label = 'Today';
    else if (i === 1) label = 'Yesterday';
    else {
      label = targetDate.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
    }
    
    history.push({
      label,
      solved: sortedDaySubmissions.length > 0,
      submissions: sortedDaySubmissions
    });
  }
  
  return history;
};

// Inline SVG components
const RefreshIcon = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
    <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
    <path d="M16 16h5v5" />
  </svg>
);

const SunIcon = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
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

const MoonIcon = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
  </svg>
);

const ExternalLinkIcon = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M15 3h6v6" />
    <path d="M10 14 21 3" />
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
  </svg>
);

const AlertIcon = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="12" />
    <line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
);

const ChevronIcon = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

export default function App() {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('theme');
    if (saved) return saved;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  const [expandedUsers, setExpandedUsers] = useState({});

  const [usersState, setUsersState] = useState(() => {
    try {
      const cachedData = localStorage.getItem(CACHE_KEY);
      if (cachedData) {
        const { data } = JSON.parse(cachedData);
        const updatedCache = {};
        Object.keys(data).forEach(username => {
          const user = data[username];
          const latestTimestamp = user.latestSubmission?.timestamp;
          const solvedToday = latestTimestamp ? isSolvedToday(latestTimestamp) : false;
          
          updatedCache[username] = {
            ...user,
            solvedToday,
            submissionsToday: user.submissionsToday.filter(sub => isSolvedToday(sub.timestamp))
          };
        });
        return updatedCache;
      }
    } catch (e) {
      console.warn("Failed to parse cache", e);
    }
    
    return TRACKED_USERS.reduce((acc, user) => {
      acc[user] = {
        username: user,
        solvedToday: false,
        solvedCountToday: 0,
        latestSubmission: null,
        submissionsToday: [],
        submissionsList: [],
        error: null,
        isFromCache: false
      };
      return acc;
    }, {});
  });

  const [loading, setLoading] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(() => {
    try {
      const cachedData = localStorage.getItem(CACHE_KEY);
      if (cachedData) {
        const { timestamp } = JSON.parse(cachedData);
        return new Date(timestamp);
      }
    } catch (e) {}
    return null;
  });
  const [relativeTime, setRelativeTime] = useState('Never updated');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    if (!lastUpdated) return;

    const calculateRelative = () => {
      const diff = Math.floor((new Date() - lastUpdated) / 1000);
      if (diff < 60) {
        setRelativeTime('Just now');
      } else if (diff < 3600) {
        const mins = Math.floor(diff / 60);
        setRelativeTime(`${mins}m ago`);
      } else {
        const hours = Math.floor(diff / 3600);
        setRelativeTime(`${hours}h ago`);
      }
    };

    calculateRelative();
    const interval = setInterval(calculateRelative, 30000);
    return () => clearInterval(interval);
  }, [lastUpdated]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  const toggleUserExpand = (username) => {
    setExpandedUsers(prev => ({
      ...prev,
      [username]: !prev[username]
    }));
  };

  const handleCardClick = (e, username) => {
    if (e.target.closest('a') || e.target.closest('button')) {
      return;
    }
    toggleUserExpand(username);
  };

  const refreshData = useCallback(async () => {
    setLoading(true);
    setIsSpinning(true);

    const updatedState = { ...usersState };
    let successCount = 0;

    await Promise.all(
      TRACKED_USERS.map(async (username) => {
        try {
          const res = await fetch(`https://alfa-leetcode-api.onrender.com/${username}/acSubmission`);
          if (!res.ok) {
            throw new Error(`Server returned HTTP ${res.status}`);
          }
          
          const data = await res.json();
          let submissions = [];
          
          if (Array.isArray(data)) {
            submissions = data;
          } else if (data && data.submission && Array.isArray(data.submission)) {
            submissions = data.submission;
          }

          const accepted = submissions.filter(sub => sub.statusDisplay === 'Accepted');
          const sorted = accepted.sort((a, b) => Number(b.timestamp) - Number(a.timestamp));
          const todaySubmissions = sorted.filter(sub => isSolvedToday(sub.timestamp));
          const solvedToday = todaySubmissions.length > 0;
          
          updatedState[username] = {
            username,
            solvedToday,
            solvedCountToday: todaySubmissions.length,
            latestSubmission: sorted[0] || null,
            submissionsToday: todaySubmissions,
            submissionsList: sorted,
            error: null,
            isFromCache: false
          };
          successCount++;
        } catch (err) {
          console.error(`Error fetching data for ${username}:`, err);
          updatedState[username] = {
            ...updatedState[username],
            error: `Unable to refresh. Displaying snapshot.`,
            isFromCache: true
          };
        }
      })
    );

    if (successCount > 0) {
      const now = new Date();
      setLastUpdated(now);
      try {
        localStorage.setItem(
          CACHE_KEY,
          JSON.stringify({
            data: updatedState,
            timestamp: now.getTime()
          })
        );
      } catch (e) {
        console.error("Failed to cache API response", e);
      }
    }

    setUsersState(updatedState);
    setLoading(false);
    
    setTimeout(() => {
      setIsSpinning(false);
    }, 400);
  }, [usersState]);

  useEffect(() => {
    refreshData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="dashboard-container">
      {/* Header */}
      <header className="dashboard-header">
        <div className="header-left">
          <div className="header-title-row">
            <h1 className="header-title">LeetCode Daily</h1>
            <span 
              className="pulse-indicator" 
              title="Dashboard active"
            />
          </div>
          <p className="header-subtitle">
            Tracking private daily accepted submissions.
          </p>
        </div>

        <div className="header-right">
          <span 
            style={{ 
              fontSize: '0.6875rem', 
              color: 'var(--text-tertiary)', 
              fontFamily: 'var(--font-mono)', 
              marginRight: '0.25rem' 
            }}
            title={lastUpdated ? `Exact local time: ${lastUpdated.toLocaleString()}` : ''}
          >
            {relativeTime}
          </span>
          
          <button 
            onClick={refreshData} 
            disabled={loading}
            className="btn-control"
            title="Refresh submissions data"
          >
            <RefreshIcon className={isSpinning ? 'animate-spin-once' : ''} />
            <span>Refresh</span>
          </button>

          <button 
            onClick={toggleTheme} 
            className="btn-control" 
            title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
            style={{ padding: '0.375rem' }}
          >
            {theme === 'light' ? <MoonIcon /> : <SunIcon />}
          </button>
        </div>
      </header>

      {/* Info Banner when displaying cache states */}
      {Object.values(usersState).some(user => user.error) && (
        <div className="info-banner">
          <div className="info-banner-left">
            <AlertIcon />
            <span>Sync failed with LeetCode. Cached snapshots are shown.</span>
          </div>
        </div>
      )}

      {/* Main Grid Content */}
      <main className="user-grid">
        {TRACKED_USERS.map((username) => {
          const user = usersState[username];
          const isExpanded = !!expandedUsers[username];

          if (loading && !lastUpdated) {
            return (
              <div key={username} className="user-card shimmer">
                <div className="card-header">
                  <div className="user-profile-info">
                    <div className="skeleton-avatar" style={{ backgroundColor: 'var(--border-color)' }} />
                    <div className="username-container" style={{ gap: '0.2rem' }}>
                      <div className="skeleton-text-medium" style={{ backgroundColor: 'var(--border-color)' }} />
                      <div className="skeleton-text-short" style={{ backgroundColor: 'var(--border-color)' }} />
                    </div>
                  </div>
                </div>
                <div className="card-status-container" style={{ gap: '0.375rem' }}>
                  <div className="skeleton-badge" style={{ backgroundColor: 'var(--border-color)' }} />
                  <div className="skeleton-title" style={{ backgroundColor: 'var(--border-color)' }} />
                </div>
                <div className="card-details" style={{ gap: '0.5rem' }}>
                  <div className="skeleton-line" style={{ backgroundColor: 'var(--border-color)' }} />
                  <div className="skeleton-line-half" style={{ backgroundColor: 'var(--border-color)' }} />
                </div>
              </div>
            );
          }

          const pastHistory = getPast7DaysHistory(user.submissionsList);

          return (
            <div 
              key={username} 
              className={`user-card ${isExpanded ? 'is-expanded' : ''}`}
              onClick={(e) => handleCardClick(e, username)}
            >
              {/* Header profile details */}
              <div className="card-header">
                <div className="user-profile-info">
                  <div className="user-avatar">
                    {username.slice(0, 2)}
                  </div>
                  <div className="username-container">
                    <a 
                      href={`https://leetcode.com/u/${username}/`} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="username-link"
                      title="Open LeetCode Profile"
                    >
                      <span>{username}</span>
                      <ExternalLinkIcon className="icon-ext-link" />
                    </a>
                    <span className="user-subtext">LeetCode Member</span>
                  </div>
                </div>

                {/* Status Dot */}
                <div className="status-indicator-row">
                  {user.error ? (
                    <>
                      <span className="status-dot error" />
                      <span className="status-text-label error">Offline</span>
                    </>
                  ) : user.solvedToday ? (
                    <>
                      <span className="status-dot solved" />
                      <span className="status-text-label solved">Solved</span>
                    </>
                  ) : (
                    <>
                      <span className="status-dot unsolved" />
                      <span className="status-text-label unsolved">Pending</span>
                    </>
                  )}
                </div>
              </div>

              {/* Status block */}
              <div className="card-status-container">
                <h2 className="status-desc">
                  {user.error ? (
                    'Profile sync suspended'
                  ) : user.solvedToday ? (
                    `Solved ${user.solvedCountToday} problem${user.solvedCountToday > 1 ? 's' : ''} today`
                  ) : (
                    'No solutions accepted today'
                  )}
                </h2>
              </div>

              {/* Detail list */}
              <div className="card-details">
                <div className="detail-row">
                  <span className="detail-label">Most recent accepted problem</span>
                  {user.latestSubmission ? (
                    <a 
                      href={`https://leetcode.com/problems/${user.latestSubmission.titleSlug}/`} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="detail-value problem-link"
                    >
                      <span>{user.latestSubmission.title}</span>
                      <ExternalLinkIcon className="icon-ext-link" />
                    </a>
                  ) : (
                    <span className="detail-value empty-value">No submissions found</span>
                  )}
                </div>

                <div className="detail-row">
                  <span className="detail-label">Latest accepted submission time</span>
                  {user.latestSubmission ? (
                    <span className="detail-value time">
                      {formatSubmissionTime(user.latestSubmission.timestamp)}
                    </span>
                  ) : (
                    <span className="detail-value empty-value">—</span>
                  )}
                </div>
              </div>

              {/* History section (2-column, ultra-stable, overflow hidden) */}
              <div className="history-section">
                <h3 className="history-title">7-Day History</h3>
                <table className="history-table">
                  <thead>
                    <tr>
                      <th className="history-day-cell">Day</th>
                      <th className="history-activity-cell">Activity</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pastHistory.map((day, index) => (
                      <tr key={index}>
                        <td className="history-day-cell">{day.label}</td>
                        <td className="history-activity-cell">
                          {day.solved ? (
                            <div className="history-problem-wrapper">
                              {day.submissions.map((sub, sIndex) => (
                                <div key={sIndex} className="history-problem-row">
                                  <span className="history-check-mark">✓</span>
                                  <a 
                                    href={`https://leetcode.com/problems/${sub.titleSlug}/`} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="history-problem-link"
                                    title={sub.title}
                                  >
                                    <span>{sub.title}</span>
                                    <ExternalLinkIcon className="icon-ext-link" style={{ marginLeft: '2px' }} />
                                  </a>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="empty-value" style={{ fontStyle: 'normal' }}>—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Expand Indicator at the card base */}
              <div className="expand-indicator-row">
                <span>{isExpanded ? 'Click to collapse history' : 'Click to expand history'}</span>
                <ChevronIcon className="expand-chevron" />
              </div>
            </div>
          );
        })}
      </main>

      {/* Footer */}
      <footer className="dashboard-footer">
        <div className="footer-links">
          <a href="https://leetcode.com" target="_blank" rel="noopener noreferrer" className="footer-link">LeetCode</a>
          <span style={{ color: 'var(--border-color)' }}>•</span>
          <a href="https://github.com/alfaarghya/alfa-leetcode-api" target="_blank" rel="noopener noreferrer" className="footer-link">Alfa API</a>
        </div>
        <div>
          Designed as a premium macOS internal tool. Made in 2026.
        </div>
      </footer>
    </div>
  );
}
