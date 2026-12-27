export interface HeroProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  /** The page title. Wrap one word in `HeroAccent` to underline it. */
  title: React.ReactNode;
  /** One or two sentences under the title. */
  sub?: React.ReactNode;
  /** Calls to action, usually `Button shape="pill"`. At 640px and below they stack in one column as wide as the widest button (every set of actions, short pairs included; a child that is not a button is stretched to that width). */
  actions?: React.ReactNode;
  /** A picture of the product beside the title, such as a `Thread`. From 1024px it sits beside the text; between a phone and 1024px under it; on a phone between the title and the actions, with the `sub` moved below the actions. The markup keeps the reading order, so Tab reaches the actions before a control in the visual. Use it with `align="start"`. Without it the hero is as before. */
  visual?: React.ReactNode;
  /** `full` makes the stacked actions as wide as the column on a phone (640px and below), each on its own line. @default 'content' */
  actionsWidth?: 'content' | 'full';
  /** A short proof line under the actions, such as a status dot and a fact. */
  proof?: React.ReactNode;
  /** @default 'center' */
  align?: 'center' | 'start';
  /** Heading element for the title. @default 'h1' */
  as?: 'h1' | 'h2';
}
export declare const Hero: React.ForwardRefExoticComponent<HeroProps & React.RefAttributes<HTMLElement>>;

export interface HeroAccentProps extends React.HTMLAttributes<HTMLSpanElement> {}
/** A hand-drawn underline that draws itself once; static with reduced motion. */
export declare function HeroAccent(props: HeroAccentProps): React.ReactElement;
