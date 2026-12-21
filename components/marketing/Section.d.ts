export interface SectionProps extends React.HTMLAttributes<HTMLElement> {
  /** `band` paints the section on the brand ground. `band-strong` paints it on a band that stays warm in light and dark, for a marketing hero; a primary `Button` inside takes the band's own fill so it keeps its edge, and a secondary one the band's edge. `band-dark` puts the content in a raised panel that is dark in light and dark, for the apps or plans further down a page; buttons take the band's action and edge, and a plain `FeatureCard` and an outline `Badge` are drawn for the band. @default 'default' */
  tone?: 'default' | 'band' | 'band-strong' | 'band-dark';
  /** Draws a hairline above the section. @default false */
  ruled?: boolean;
}
export declare const Section: React.ForwardRefExoticComponent<SectionProps & React.RefAttributes<HTMLElement>>;

export interface SectionHeadProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Short mono label above the title. */
  eyebrow?: React.ReactNode;
  /** The section title. */
  title: React.ReactNode;
  /** One or two sentences under the title. */
  lede?: React.ReactNode;
  /** @default 'start' */
  align?: 'start' | 'center';
  /** Heading element for the title. @default 'h2' */
  as?: 'h1' | 'h2' | 'h3';
}
export declare const SectionHead: React.ForwardRefExoticComponent<SectionHeadProps & React.RefAttributes<HTMLDivElement>>;
