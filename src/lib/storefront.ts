/** Battery health as a 0–100 number when the listing states a percentage ("92%", "Battery 88 %"). */
export function batteryPercent(battery: string | null | undefined): number | null {
  const match = battery?.match(/(\d{1,3})\s*%/);
  if (!match) return null;
  const value = Number(match[1]);
  return value >= 0 && value <= 100 ? value : null;
}
