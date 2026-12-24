export type BarChartLabel = 'summary.one' | 'summary.other' | 'empty' | 'label' | 'value';
export interface BarChartProps {
  /** Numbers, or { value, label } for hover titles */
  data: Array<number | { value: number; label?: string }>;
  /** @default 140 */
  height?: number;
  /** Highlight the last N bars: copper fill with a 1px accent-edge outline (the base bars have none), so the highlight is not carried by tone alone */
  highlightLast?: number;
  /** X-axis names, spread edge to edge */
  categories?: string[];
  /** Hover value formatter */
  format?: (v: number) => string;
  /** BCP 47 locale for number formatting (fixed default keeps server and browser output identical) @default 'en-US' */
  locale?: string;
  /** Accessible name for the chart (role=img); defaults to a summary of the series. A visually hidden table carries every value. */
  'aria-label'?: string;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<BarChartLabel, string>>;
}
export declare function BarChart(props: BarChartProps): React.JSX.Element;
