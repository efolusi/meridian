export interface UsageMeterProps extends React.HTMLAttributes<HTMLDivElement> {
  used: number;
  limit: number;
  /** @default 'Usage' ('Pemakaian' with `lang="id"`) */
  label?: string;
  /** Appended to figures, e.g. 'tokens' */
  unit?: string;
  /** Mono figure bottom-right, e.g. '$4.82' */
  cost?: string;
  /** Muted note bottom-left */
  hint?: string;
  /** Warning tone threshold (0-1) @default 0.8 */
  warnAt?: number;
  /** Count the figure and bar up on mount/change */
  animated?: boolean;
  /** Figure formatter @default Intl.NumberFormat(locale), whole numbers */
  format?: (v: number) => string;
  /** BCP 47 locale for number formatting (fixed default keeps server and browser output identical) @default 'en-US' */
  locale?: string;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
}
export declare function UsageMeter(props: UsageMeterProps): React.JSX.Element;
