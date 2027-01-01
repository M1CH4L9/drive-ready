export const defaults = {
  autoNext: false,
  stopOnError: true,
  autoplay: false,
  sound: false,
  vibrate: false,
  enabled: false,
  minute: 16 * 60,
  days: 127,
};
export type Preferences = typeof defaults;

export function shouldAdvance(
  options: Preferences,
  correct: boolean,
  caution: boolean,
) {
  return options.autoNext && !caution && (correct || !options.stopOnError);
}

export function toggleDay(mask: number, index: number) {
  return mask ^ (1 << index) || mask;
}

export function timeLabel(minute: number) {
  return [Math.floor(minute / 60), minute % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
