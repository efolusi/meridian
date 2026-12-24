export interface TranscriptWord {
  /** Start time of the word in seconds */
  t: number;
  w: string;
}
export interface TranscriptItem {
  start: number;
  end?: number;
  speaker?: string;
  text?: React.ReactNode;
  /** Word-level timings for karaoke highlight */
  words?: TranscriptWord[];
  /** Italic live-caption styling */
  interim?: boolean;
}
export type TranscriptLabel = 'autoScroll';
export interface TranscriptProps {
  title?: string;
  items: TranscriptItem[];
  /** Drive from Player onTimeChange */
  currentTime?: number;
  onJump?: (seconds: number) => void;
  height?: number;
  defaultAutoScroll?: boolean;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<TranscriptLabel, string>>;
}
export declare function Transcript(props: TranscriptProps): React.JSX.Element;
