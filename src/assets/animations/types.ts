import { AppIconId } from '../../types/bolt';

export interface ArcSegment {
  d: string;
  width: number;
  opacity: number;
}

export interface SparkRay {
  angleDeg: number;
  dist: number;
  len: number;
  width: number;
  delay: number;
  color: string;
}

export interface SnowflakeItem {
  left: string;
  top: string;
  size: number;
  driftX: number;
  fallY: number;
  spin: number;
  delay: number;
  opacity: number;
}

export interface ActiveFx {
  id: number;
  iconId: AppIconId;
  intensity: 'subtle' | 'full';
  originX: number;
  originY: number;
  mainPath: string;
  forks: ArcSegment[];
  sparks: SparkRay[];
  snowflakes: SnowflakeItem[];
}

export const DURATION_MS: Record<AppIconId, number> = {
  0: 1700, // Bolt (default): centered blue thunder zoom-in -> dwell/sparks -> lift-out dissolve
  1: 2300, // Pika: bounce-in squash-stretch -> 2 joyful chubby rolls -> leap-out
  2: 2000, // Wizard: wand sweep-in & charge -> stroke-draw golden spell -> retract & lower-out
  3: 2400, // Frost: dark storm clouds + falling snow + Himalayan peaks + thick snow-ice bolt
  4: 2100, // Neon: beam-in -> prism glint -> hero neon bolt surge from tail -> lift-out dissolve
};
