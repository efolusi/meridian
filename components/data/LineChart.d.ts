export interface LinePoint { label?: string; value: number; }
export type LineChartLabel = 'summary.one' | 'summary.other' | 'empty' | 'label' | 'value';
export interface LineChartProps {
  data: LinePoint[];
  /** Px @default 150 */
  height?: number;
  /** Soft fill under the line @default true */
  showArea?: boolean;
  /** Dot on every point @default false */
  showDots?: boolean;
  /** Tooltip value formatter */
  format?: (value: number) => string;
  /** BCP 47 locale for number formatting (fixed default keeps server and browser output identical) @default 'en-US' */
  locale?: string;
  /** Accessible name for the chart (role=img); defaults to a summary of the series. A visually hidden table carries every value. */
  'aria-label'?: string;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<LineChartLabel, string>>;
}
export declare function LineChart(props: LineChartProps): React.JSX.Element;
