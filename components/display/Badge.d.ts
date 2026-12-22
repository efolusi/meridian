/**
 * `default` is a quiet neutral badge (sunken surface, strong border, ink text).
 * `solid` is the filled accent badge, the same fill as the primary button.
 * `success` is the green status tint (Verified, Live). `brand` is the warm cream tint, the dark accent tint in dark.
 * `accent` is the soft copper tint (`--accent-subtle`). `warning` is the amber status tint (Degraded, Needs attention).
 * `soon` marks a part that is not built yet; it says "Coming soon" when it has no children ("Segera hadir" with `lang="id"`), and takes the ink of the
 * toned card or band that holds it.
 */
export type BadgeVariant = 'default' | 'secondary' | 'danger' | 'outline' | 'ghost' | 'link' | 'solid' | 'success' | 'brand' | 'accent' | 'warning' | 'soon';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** @default 'default' */
  variant?: BadgeVariant;
  /** Render the single child as the badge root. */
  asChild?: boolean;
}

export declare function badgeVariants(options?: Pick<BadgeProps, 'variant'> & { className?: string }): string;
export declare const Badge: React.ForwardRefExoticComponent<BadgeProps & React.RefAttributes<HTMLElement>>;
