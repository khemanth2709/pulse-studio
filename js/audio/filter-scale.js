/** Perceptual logarithmic DJ filter mapping: 0% = 100 Hz, 100% = 18 kHz. */
export function filterSliderToHz(percent) {
  const normalised = Math.max(0, Math.min(100, Number(percent) || 0)) / 100;
  return Math.round(100 * Math.pow(180, normalised));
}
export function filterHzToSlider(hertz) {
  const value = Number(hertz);
  const safe = Math.max(100, Math.min(18000, Number.isFinite(value) ? value : 18000));
  return Math.round(100 * Math.log(safe / 100) / Math.log(180));
}
