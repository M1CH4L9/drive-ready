export const defaults = {
  autoNext: false,
  stopOnError: true,
  autoplay: false,
  sound: false,
  soundStyle: "classic",
  vibrate: false,
  vibrationStyle: "classic",
  enabled: false,
  minute: 16 * 60,
  days: 127,
};
export type Preferences = typeof defaults;

export function pulse(style: string, correct: boolean): number | number[] {
  switch (style) {
    case "light":
      return correct ? 14 : 32;
    case "double":
      return correct ? 24 : [0, 22, 65, 30];
    case "strong":
      return correct ? 48 : [0, 50, 70, 65];
    default:
      return correct ? 30 : 80;
  }
}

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
