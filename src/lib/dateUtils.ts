/**
 * Formats a given Date object into YYYY-MM-DD in Asia/Kolkata timezone.
 */
export const formatISTDate = (date: Date): string => {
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

/**
 * Returns the YYYY-MM-DD LeetCode date for a given Unix timestamp (in seconds).
 * Solves made before 6:00 AM IST are attributed to the previous calendar day.
 */
export const getLeetcodeDate = (timestampInSeconds: number): string => {
  const date = new Date(timestampInSeconds * 1000);
  
  // Extract time parts in Asia/Kolkata
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    hour12: false,
  });
  const hourStr = formatter.format(date);
  const hour = parseInt(hourStr, 10);

  // If the local hour is less than 6 (i.e. between 00:00:00 and 05:59:59 AM),
  // then it belongs to the previous LeetCode day.
  const checkDate = new Date(date);
  if (hour < 6) {
    checkDate.setDate(checkDate.getDate() - 1);
  }

  return formatISTDate(checkDate);
};

/**
 * Returns the current active LeetCode date (incorporating 6 AM rollover).
 */
export const getCurrentLeetcodeDate = (): string => {
  return getLeetcodeDate(Math.floor(Date.now() / 1000));
};

/**
 * Gets the date string after the given YYYY-MM-DD date string.
 */
export const getNextDateString = (dateStr: string): string => {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + 1);
  return formatISTDate(date);
};

/**
 * Gets the date string before the given YYYY-MM-DD date string.
 */
export const getPreviousDateString = (dateStr: string): string => {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() - 1);
  return formatISTDate(date);
};
