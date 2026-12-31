export interface BackdropDismissInput {
  isBackdropTarget: boolean;
  startedOnBackdrop: boolean;
  elapsedSinceMountMs: number;
  clickDetail: number;
  minGhostClickGuardMs?: number;
}

/**
 * Determines whether a click event on a modal backdrop should dismiss the modal.
 *
 * Prevents mobile "ghost clicks" synthesized after a short touch tap on an underlying
 * canvas star (which opened the modal on pointerdown) from immediately closing the modal,
 * while ensuring any fresh tap or click that starts on the backdrop closes it immediately.
 */
export function shouldDismissModalOnBackdropClick({
  isBackdropTarget,
  startedOnBackdrop,
  elapsedSinceMountMs,
  clickDetail,
  minGhostClickGuardMs = 450,
}: BackdropDismissInput): boolean {
  if (!isBackdropTarget) return false;
  if (startedOnBackdrop) return true;
  // Allow assistive-technology / keyboard-synthesized clicks (detail === 0) once mount grace passes.
  return clickDetail === 0 && elapsedSinceMountMs >= minGhostClickGuardMs;
}
