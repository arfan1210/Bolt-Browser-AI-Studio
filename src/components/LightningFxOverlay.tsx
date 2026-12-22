import { useEffect, useState } from 'react';
import { useBolt } from '../state/BoltContext';
import { LightningEventDetail, onLightning, playLightningSound } from '../lib/lightningFx';
import { AppIconId } from '../types/bolt';
import {
  ActiveFx,
  BoltStrikeFx,
  DURATION_MS,
  FrostStormFx,
  NeonPrismFx,
  PikaRollFx,
  WizardCastFx,
  buildArc,
  buildSnowflakes,
  buildSparks,
} from '../assets/animations';

/**
 * Dispatcher for Bolt's 5 themed full-screen animations.
 * Individual animation components live in /src/assets/animations/.
 */
export function LightningFxOverlay() {
  const { prefs } = useBolt();
  const [fx, setFx] = useState<ActiveFx | null>(null);

  useEffect(() => {
    let seq = 0;
    let clearTimer: number | undefined;

    const unsub = onLightning((detail: LightningEventDetail) => {
      const iconId = (detail.iconId ?? prefs.appIcon ?? 0) as AppIconId;
      if (prefs.lightningSound) {
        playLightningSound(iconId);
      }
      if (!prefs.lightningFx) return;

      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return;

      const intensity = detail.intensity || 'full';
      const originX = detail.originX ?? 0.5;
      const originY = detail.originY ?? 0.3;

      const arc =
        iconId === 2
          ? buildArc({ x: 268, y: 705 }, { x: 905, y: 115 }, 4, 0.15)
          : buildArc(
              { x: Math.max(200, Math.min(800, originX * 1000)), y: 0 },
              { x: Math.max(200, Math.min(800, originX * 1000 + (Math.random() - 0.5) * 140)), y: 980 },
              3,
              0.17
            );

      const sparks = buildSparks(
        intensity === 'subtle' ? 8 : 16,
        intensity === 'subtle' ? 56 : 115,
        intensity === 'subtle' ? 110 : 255
      );
      const snowflakes = iconId === 3 ? buildSnowflakes() : [];

      seq += 1;
      setFx({ id: seq, iconId, intensity, originX, originY, ...arc, sparks, snowflakes });

      window.clearTimeout(clearTimer);
      const ms = intensity === 'subtle' ? 680 : DURATION_MS[iconId];
      clearTimer = window.setTimeout(() => setFx(null), ms);
    });

    return () => {
      unsub();
      window.clearTimeout(clearTimer);
    };
  }, [prefs.lightningFx, prefs.lightningSound, prefs.appIcon]);

  if (!fx) return null;

  const isSubtle = fx.intensity === 'subtle';

  return (
    <div key={fx.id} className="pointer-events-none fixed inset-0 z-[70] overflow-hidden" aria-hidden="true">
      {(fx.iconId === 0 || isSubtle) && <BoltStrikeFx fx={fx} />}
      {!isSubtle && fx.iconId === 1 && <PikaRollFx />}
      {!isSubtle && fx.iconId === 2 && <WizardCastFx fx={fx} />}
      {!isSubtle && fx.iconId === 3 && <FrostStormFx fx={fx} />}
      {!isSubtle && fx.iconId === 4 && <NeonPrismFx fx={fx} />}
    </div>
  );
}
