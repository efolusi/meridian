export interface PlayerHandle {
  jumpTo: (seconds: number) => void;
  play: () => void;
  pause: () => void;
}
export type PlayerLabel = 'seek' | 'position' | 'back' | 'forward' | 'play' | 'pause' | 'mute' | 'unmute';
export interface PlayerProps {
  src?: string;
  title?: React.ReactNode;
  meta?: React.ReactNode;
  /** Normalized 0–1 waveform peaks; deterministic placeholder bars if omitted */
  peaks?: number[];
  /** Bar count when peaks omitted. Default 72 */
  samples?: number;
  onTimeChange?: (seconds: number) => void;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<PlayerLabel, string>>;
}
export declare const Player: React.ForwardRefExoticComponent<PlayerProps & React.RefAttributes<PlayerHandle>>;
