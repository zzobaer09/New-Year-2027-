export interface ShortcutEventLike {
  key: string;
  code?: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
}

/**
 * Returns true if the keyboard event matches a known screenshot / screen-snip trigger
 * (PrintScreen, macOS Cmd+Shift+3/4/5, Windows/browser Meta/Ctrl+Shift+S).
 */
export function isScreenshotShortcut(e: ShortcutEventLike): boolean {
  const key = (e.key || '').toLowerCase();
  const code = (e.code || '').toLowerCase();

  if (key === 'printscreen' || code === 'printscreen') {
    return true;
  }

  // macOS Cmd+Shift+3 / 4 / 5 / 6
  if (e.metaKey && e.shiftKey && ['3', '4', '5', '6'].includes(key)) {
    return true;
  }

  // Windows Win+Shift+S or browser screenshot Ctrl/Cmd+Shift+S
  if ((e.metaKey || e.ctrlKey) && e.shiftKey && key === 's') {
    return true;
  }

  return false;
}

/**
 * Returns true if the keyboard shortcut should be blocked to resist casual image saving,
 * printing to PDF, source inspection, or copying while a protected photo is displayed.
 */
export function shouldBlockProtectedShortcut(
  e: ShortcutEventLike,
  opts: { isEditableTarget: boolean; isMediaVisible: boolean },
): boolean {
  if (opts.isEditableTarget) return false;

  if (isScreenshotShortcut(e)) {
    return true;
  }

  const key = (e.key || '').toLowerCase();
  const mod = Boolean(e.ctrlKey || e.metaKey);

  // Block Save Page (Ctrl/Cmd+S), Print / Save as PDF (Ctrl/Cmd+P), View Source (Ctrl/Cmd+U)
  if (mod && !e.shiftKey && (key === 's' || key === 'p' || key === 'u')) {
    return true;
  }

  // Block Copy while viewing protected memory photos
  if (mod && !e.shiftKey && key === 'c' && opts.isMediaVisible) {
    return true;
  }

  // Deter casual DevTools shortcuts (F12, Ctrl/Cmd+Shift+I/J/C)
  if (key === 'f12') {
    return true;
  }
  if (mod && e.shiftKey && (key === 'i' || key === 'j' || key === 'c')) {
    return true;
  }

  return false;
}

/**
 * Checks whether an event target is an editable text input where normal typing/shortcuts must work.
 */
export function isEditableElement(target: EventTarget | null): boolean {
  if (!target || typeof HTMLElement === 'undefined') return false;
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
}
