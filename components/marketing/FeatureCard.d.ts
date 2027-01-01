import type { IconSource } from '../icons/Icon.jsx';
export interface FeatureGridProps extends React.HTMLAttributes<HTMLDivElement> {}
export declare const FeatureGrid: React.ForwardRefExoticComponent<FeatureGridProps & React.RefAttributes<HTMLDivElement>>;

export interface FeatureCardProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  /** Makes the whole card a link. An address on another site opens a new tab and says so to a screen reader. */
  href?: string;
  /** Overrules that decision: `true` opens a new tab, `false` stays in the tab. @default decided from `href` */
  external?: boolean;
  /** Icon: a glyph or a Lucide name shown in the card's top corner. */
  icon?: IconSource;
  /** The card title. */
  title: React.ReactNode;
  /** One or two sentences under the title. */
  body?: React.ReactNode;
  /** Link label at the bottom, with an arrow. */
  cta?: React.ReactNode;
  /** A mark in a row with the icon, at the end, above the title, such as `<Badge variant="soon" />`. Without it the card draws as before. */
  badge?: React.ReactNode;
  /** Brand-wide fill from the `--tone-*` tokens. Every tone keeps a 1px edge. `cocoa`, `copper`, `sand` and `olive` are the card tones of a marketing page: the same colours in light and dark, the icon on a round disc in the card's own tone. @default 'default' */
  tone?: 'default' | 'peach' | 'band' | 'amber' | 'cocoa' | 'copper' | 'sand' | 'olive';
  /** Heading element for the title. @default 'h3' */
  as?: 'h2' | 'h3' | 'h4';
}
export declare const FeatureCard: React.ForwardRefExoticComponent<FeatureCardProps & React.RefAttributes<HTMLElement>>;
