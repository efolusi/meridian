/**
 * One icon, imported by itself from the npm package: `import { checkGlyph } from '@efolusi/meridian/icons/check.js'`.
 * A page that passes glyphs ships only those icons. Only a glyph the package made draws: any other object draws nothing.
 */
export interface IconGlyph {
  readonly name: string;
  /** The SVG markup, 24x24 with a 2px stroke, as in assets/icons/. */
  readonly svg: string;
}
/**
 * An icon: a glyph, or the name of a file in assets/icons/ (e.g. "arrow-right"). In the npm package a name draws under
 * `<IconNames>` (`@efolusi/meridian/icons/IconNames.js`), or when a Meridian component on the page draws that icon itself.
 */
export type IconSource = string | IconGlyph;
export interface IconProps {
  /** The icon: a glyph, or a Lucide icon name matching a file in assets/icons/, e.g. "arrow-right" */
  name: IconSource;
  /** Square size in px @default 16 */
  size?: number;
  /** Stroke width @default 1.5 */
  strokeWidth?: number;
  /** Accessible label; omit for decorative icons */
  title?: string;
  className?: string;
  style?: React.CSSProperties;
}
export declare function Icon(props: IconProps): React.JSX.Element;
