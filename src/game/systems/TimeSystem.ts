export const MINUTES_PER_DAY = 1440;
export const CAMPAIGN_START_MINUTES = 7 * 60; // Day 1, 07:00 AM

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export type DayPeriod = 'morning' | 'daytime' | 'evening' | 'night';

export interface DerivedGameTime {
  totalMinutes: number;
  day: number;
  hour: number;
  minute: number;
  weekday: string;
  formattedTime: string;
  period: DayPeriod;
}

export function deriveGameTime(totalMinutes: number): DerivedGameTime {
  const safe = Math.max(0, Math.floor(totalMinutes));
  const day = Math.floor(safe / MINUTES_PER_DAY) + 1;
  const minuteOfDay = safe % MINUTES_PER_DAY;
  const hour = Math.floor(minuteOfDay / 60);
  const minute = minuteOfDay % 60;
  const weekday = WEEKDAYS[(day - 1) % WEEKDAYS.length] ?? 'Mon';

  const period12 = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  const formattedTime = `${String(displayHour).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${period12}`;

  let period: DayPeriod = 'night';
  if (hour >= 6 && hour < 9) period = 'morning';
  else if (hour >= 9 && hour < 16) period = 'daytime';
  else if (hour >= 16 && hour < 19) period = 'evening';

  return {
    totalMinutes: safe,
    day,
    hour,
    minute,
    weekday,
    formattedTime,
    period,
  };
}

export function formatDurationRemaining(deltaMinutes: number): string {
  if (deltaMinutes <= 0) return 'DUE NOW';
  const hours = Math.floor(deltaMinutes / 60);
  const mins = Math.floor(deltaMinutes % 60);
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const remH = hours % 24;
    return `${days}d ${remH}h`;
  }
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}
