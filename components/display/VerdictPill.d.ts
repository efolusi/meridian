/**
 * `allow` and `deny` are the verdict words of the CLI. The pill says "Allowed" or "Denied" ("Diizinkan" or "Ditolak" with
 * `lang="id"`), with a check-circle or a no-entry glyph, so colour is never the only signal.
 */
export type Verdict = 'allow' | 'deny';

export interface VerdictPillProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** @default 'allow' */
  verdict?: Verdict;
  /** Why it was decided, such as "rule 1" or "no rule". It truncates on one line; the whole text stays in `title` and is read by a screen reader. Leave it out and no gap is left behind. */
  caption?: string;
  /** Draws the loading skeleton (a 72×20 capsule and a 48×8 bar), hidden from assistive technology. @default false */
  loading?: boolean;
}

export declare const VerdictPill: React.ForwardRefExoticComponent<
  VerdictPillProps & React.RefAttributes<HTMLSpanElement>
>;
