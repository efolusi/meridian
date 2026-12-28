/**
 * One icon, imported by itself from the npm package: `import { checkGlyph } from '@efolusi/meridian/icons/check.js'`.
 * A page that passes glyphs ships only those icons. Only a glyph the package made draws: the npm Icon refuses any other object.
 */
export interface IconGlyph {
  readonly name: IconName;
  /** The SVG markup, 24x24 with a 2px stroke, as in assets/icons/. */
  readonly svg: string;
}
/** The name of a file in assets/icons/. tests/light-pages.test.jsx keeps this list equal to the folder. */
export type IconName =
  | 'activity'
  | 'archive'
  | 'arrow-down-right'
  | 'arrow-right'
  | 'arrow-up-right'
  | 'at-sign'
  | 'badge-check'
  | 'ban'
  | 'banknote'
  | 'battery'
  | 'bell'
  | 'book-open'
  | 'bot'
  | 'brain'
  | 'briefcase'
  | 'bug'
  | 'calendar'
  | 'chart-candlestick'
  | 'chart-column'
  | 'chart-line'
  | 'check'
  | 'chevron-down'
  | 'chevron-left'
  | 'chevron-right'
  | 'chevron-up'
  | 'circle'
  | 'circle-alert'
  | 'circle-check'
  | 'clock'
  | 'cloud'
  | 'code'
  | 'coins'
  | 'copy'
  | 'corner-up-left'
  | 'cpu'
  | 'credit-card'
  | 'database'
  | 'download'
  | 'ellipsis'
  | 'ellipsis-vertical'
  | 'external-link'
  | 'eye'
  | 'eye-off'
  | 'file'
  | 'file-text'
  | 'files'
  | 'fingerprint'
  | 'folder'
  | 'funnel'
  | 'github'
  | 'github-brand'
  | 'globe'
  | 'hard-drive'
  | 'house'
  | 'image'
  | 'inbox'
  | 'info'
  | 'key'
  | 'key-round'
  | 'laptop'
  | 'layers'
  | 'layout-dashboard'
  | 'life-buoy'
  | 'link'
  | 'linkedin'
  | 'list-todo'
  | 'loader-circle'
  | 'lock'
  | 'log-in'
  | 'log-out'
  | 'mail'
  | 'menu'
  | 'message-square'
  | 'mic'
  | 'minus'
  | 'monitor'
  | 'moon'
  | 'mouse-pointer'
  | 'music'
  | 'network'
  | 'package'
  | 'panel-left'
  | 'paperclip'
  | 'pause'
  | 'pencil'
  | 'play'
  | 'plug'
  | 'plus'
  | 'qr-code'
  | 'refresh-cw'
  | 'rocket'
  | 'scan'
  | 'search'
  | 'send'
  | 'server'
  | 'settings'
  | 'shield'
  | 'shield-check'
  | 'signal'
  | 'skip-back'
  | 'skip-forward'
  | 'sliders-horizontal'
  | 'smartphone'
  | 'sparkles'
  | 'square'
  | 'star'
  | 'sun'
  | 'table'
  | 'tablet'
  | 'terminal'
  | 'thumbs-down'
  | 'thumbs-up'
  | 'trash-2'
  | 'trending-up'
  | 'triangle-alert'
  | 'upload'
  | 'user'
  | 'users'
  | 'video'
  | 'volume-2'
  | 'volume-x'
  | 'wallet'
  | 'wifi'
  | 'wrench'
  | 'x'
  | 'x-brand'
  | 'zap';
/**
 * An icon: a glyph, or the name of a file in assets/icons/ (e.g. "arrow-right"). In the npm package a name draws only
 * under `<IconNames>` (`@efolusi/meridian/icons/IconNames.js`); without it the Icon throws while rendering on the server
 * and in development.
 */
export type IconSource = IconName | IconGlyph;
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
