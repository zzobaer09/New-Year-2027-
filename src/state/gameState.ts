export type AppStage =
  | 'INTRO'
  | 'COUNTDOWN'
  | 'FIREWORKS'
  | 'HOW_TO_PLAY'
  | 'STAR_GAME'
  | 'ENVELOPE';

export function getStageAfterIntro(nowMs: number, targetMs: number): AppStage {
  return nowMs >= targetMs ? 'FIREWORKS' : 'COUNTDOWN';
}

export function stageToBodyState(stage: AppStage): string {
  return stage.toLowerCase();
}

export function parseInitialStageFromSearch(search: string): AppStage | null {
  if (!search) return null;
  const params = new URLSearchParams(search);
  const explicitStage = params.get('stage')?.toLowerCase();

  switch (explicitStage) {
    case 'countdown':
      return 'COUNTDOWN';
    case 'fireworks':
      return 'FIREWORKS';
    case 'howtoplay':
    case 'how_to_play':
      return 'HOW_TO_PLAY';
    case 'game':
    case 'star_game':
      return 'STAR_GAME';
    case 'envelope':
      return 'ENVELOPE';
    default:
      break;
  }

  if (params.get('autostart') === '1' || params.get('test') === '1') {
    return 'COUNTDOWN';
  }

  return null;
}

/**
 * Optional query override `?fireworksMs=10000` (clamped between 4s and 60s)
 * for previewing the full fireworks arc and finale message cleanly.
 */
export function parseFireworksDurationOverride(search: string): number | null {
  if (!search) return null;
  const params = new URLSearchParams(search);
  const raw = params.get('fireworksMs');
  if (!raw) return null;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 4000 || parsed > 60000) return null;
  return Math.round(parsed);
}

/**
 * Optional query override `?countdownSec=0` (simulate after-midnight arrival)
 * or `?countdownSec=10` (short countdown verification).
 */
export function parseCountdownOverrideSeconds(search: string): number | null {
  if (!search) return null;
  const params = new URLSearchParams(search);
  const raw = params.get('countdownSec');
  if (raw === null || raw.trim() === '') return null;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 86400) return null;
  return parsed;
}

export function isSecretAnswerMatch(input: string, acceptedAnswers: readonly string[]): boolean {
  const normalized = input.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!normalized) return false;
  return acceptedAnswers.some(
    (answer) => answer.trim().toLowerCase().replace(/\s+/g, ' ') === normalized,
  );
}
