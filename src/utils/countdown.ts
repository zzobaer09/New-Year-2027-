export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMsRemaining: number;
  isComplete: boolean;
}

export function hasReachedTarget(nowMs: number, targetMs: number): boolean {
  return nowMs >= targetMs;
}

export function resolveTargetTimestampMs(
  nowMs: number,
  targetDateIso: string,
  testCountdownSeconds?: number | null,
): number {
  if (typeof testCountdownSeconds === 'number') {
    if (testCountdownSeconds <= 0) {
      return nowMs;
    }
    return nowMs + Math.round(testCountdownSeconds * 1000);
  }
  return new Date(targetDateIso).getTime();
}

export function getCountdownParts(nowMs: number, targetMs: number): CountdownParts {
  const diff = Math.max(0, targetMs - nowMs);
  if (diff <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalMsRemaining: 0,
      isComplete: true,
    };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days,
    hours,
    minutes,
    seconds,
    totalMsRemaining: diff,
    isComplete: false,
  };
}

export function formatTwoDigits(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, '0');
}
