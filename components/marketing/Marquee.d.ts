export interface MarqueeProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Short labels that move past. Listed once for screen readers. */
  items: React.ReactNode[];
  /** Accessible name of the list. */
  label?: string;
  /** Seconds of one run, 5 at most: a longer value runs 5 seconds. @default 4.5 */
  duration?: number;
}
/** The longest run of a Marquee, in seconds. */
export declare const MARQUEE_MAX_SECONDS: 5;
/** A strip of labels that moves once, for 5 seconds at most, and rests on its finished frame. It runs again when the pointer comes onto it, when focus leaves its list and when it comes back into view; with reduced motion it stands still. */
export declare const Marquee: React.ForwardRefExoticComponent<MarqueeProps & React.RefAttributes<HTMLDivElement>>;
