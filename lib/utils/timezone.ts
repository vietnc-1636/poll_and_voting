/**
 * Format date to local timezone
 * @param utcDate UTC date string or Date object
 * @param locale Locale string (default: 'en-US')
 * @returns Formatted date string
 */
export const formatToLocalTime = (
  utcDate: string | Date,
  locale: string = 'en-US'
): string => {
  const date = typeof utcDate === 'string' ? new Date(utcDate) : utcDate;
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(date);
};

/**
 * Calculate time remaining until deadline
 * @param deadline Deadline date string or Date object
 * @returns Object with days, hours, minutes, seconds remaining
 */
export const getTimeRemaining = (
  deadline: string | Date
): {
  total: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isExpired: boolean;
} => {
  const deadlineDate = typeof deadline === 'string' ? new Date(deadline) : deadline;
  const now = new Date();
  const total = deadlineDate.getTime() - now.getTime();

  if (total <= 0) {
    return {
      total: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isExpired: true,
    };
  }

  const seconds = Math.floor((total / 1000) % 60);
  const minutes = Math.floor((total / 1000 / 60) % 60);
  const hours = Math.floor((total / (1000 * 60 * 60)) % 24);
  const days = Math.floor(total / (1000 * 60 * 60 * 24));

  return {
    total,
    days,
    hours,
    minutes,
    seconds,
    isExpired: false,
  };
};

/**
 * Format countdown timer display
 * @param deadline Deadline date string or Date object
 * @returns Formatted countdown string (e.g., "2d 5h 30m" or "30m 15s")
 */
export const formatCountdown = (deadline: string | Date): string => {
  const remaining = getTimeRemaining(deadline);

  if (remaining.isExpired) {
    return 'Voting closed';
  }

  if (remaining.days > 0) {
    return `${remaining.days}d ${remaining.hours}h ${remaining.minutes}m`;
  }

  if (remaining.hours > 0) {
    return `${remaining.hours}h ${remaining.minutes}m ${remaining.seconds}s`;
  }

  if (remaining.minutes > 0) {
    return `${remaining.minutes}m ${remaining.seconds}s`;
  }

  return `${remaining.seconds}s`;
};

/**
 * Convert local date to UTC for database storage
 * @param localDate Local date string or Date object
 * @returns UTC date string in ISO format
 */
export const convertToUTC = (localDate: string | Date): string => {
  const date = typeof localDate === 'string' ? new Date(localDate) : localDate;
  return date.toISOString();
};
