let enabled = true;

export function setHapticsEnabled(on: boolean) {
  enabled = on;
}

/** Short vibration where supported (Android Chrome). Silently does nothing elsewhere. */
export function haptic(pattern: number | number[] = 12) {
  if (!enabled) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* unsupported */
  }
}
