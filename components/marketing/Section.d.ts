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
  /** Where the heading sits, one of the named cases. `stacked`: above its content, on the content's left edge. `row` (a head row): the heading on the left and one link, action or lead line on the right, centred on each other; it wraps under on a narrow screen. Every closing call takes `row`. `beside`: the text block (with real content as `children`) next to a `visual`, side by side from 1024px; the text is centred on the visual when it is shorter and starts at the top when it is as tall or taller. `beside-mirrored`: the same with the visual on the left; the text stays first in reading and tab order. `hero`: centred, only for a page's hero or a short statement no wider than half the content. Never set a heading alone beside a list, cards, a table, steps or questions: stack it. @default 'stacked' */
  placement?: 'stacked' | 'row' | 'beside' | 'beside-mirrored' | 'hero';
  /** The one link, action or lead line on the right of a `row`. Without it, `row` puts the `lede` there. Ignored by the other placements. */
  aside?: React.ReactNode;
  /** The picture, terminal or panel of `beside` and `beside-mirrored`. Without it those placements draw `stacked`. */
  visual?: React.ReactNode;
  /** Heading element for the title. @default 'h2' */
  as?: 'h1' | 'h2' | 'h3';
}
export declare const SectionHead: React.ForwardRefExoticComponent<SectionHeadProps & React.RefAttributes<HTMLDivElement>>;
