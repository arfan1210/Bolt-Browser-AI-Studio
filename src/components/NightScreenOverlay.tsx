import { useBolt } from '../state/BoltContext';

/**
 * Port of com.bolt.browser.util.NightScreen (v1.3.39–1.3.50, active in wip/v1437):
 * Two non-interactive full-window veils active ONLY when nightScreen is enabled:
 * 1) Warm amber blue-light filter following nightIntensity (0..100)
 * 2) Dimming black veil following nightBrightness (0..100, default 50)
 */
export function NightScreenOverlay() {
  const { prefs } = useBolt();
  if (!prefs.nightScreen) return null;

  const amberAlpha = Math.max(0, Math.min(0.45, (prefs.nightIntensity / 100) * 0.42));
  const dimAlpha = Math.max(0, Math.min(0.68, ((100 - prefs.nightBrightness) / 100) * 0.65));

  return (
    <div className="pointer-events-none fixed inset-0 z-[100]" aria-hidden="true">
      <div
        className="absolute inset-0"
        style={{ backgroundColor: `rgba(255, 138, 36, ${amberAlpha.toFixed(3)})` }}
      />
      {dimAlpha > 0.01 && (
        <div
          className="absolute inset-0"
          style={{ backgroundColor: `rgba(0, 0, 0, ${dimAlpha.toFixed(3)})` }}
        />
      )}
    </div>
  );
}
