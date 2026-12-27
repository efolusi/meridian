export interface TerminalLine {
  text: string;
  /**
   * cmd gets a $ prompt; success/danger/info are tinted; question is a prompt waiting for an answer,
   * such as `Continue? [y/N]`, and on a live terminal the caret waits after it when it is the last line
   */
  type?: 'cmd' | 'out' | 'success' | 'danger' | 'info' | 'question';
  /** Muted timestamp prefix */
  time?: string;
}
export interface TerminalProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Header label, e.g. "deploy@efolusi-prod" */
  host?: string;
  /** Strings or line objects */
  lines?: Array<string | TerminalLine>;
  /** Output that is still coming: the body is a polite log (`role="log"`, `aria-live`) in the tab order, with a caret. Without it the body is a static named group. */
  live?: boolean;
  /**
   * `quiet` is a command line on the page itself, such as the install line under a hero: no window head
   * (a `host` still names the terminal), the sunken page ground and the page inks, so it follows the theme.
   * @default 'default'
   */
  variant?: 'default' | 'quiet';
  /** `display` is the larger body of a terminal that is the picture of a section: 14 px text from 768 px. @default 'default' */
  size?: 'default' | 'display';
  /** @default 260 */
  maxHeight?: number;
  style?: React.CSSProperties;
  className?: string;
}
export declare function Terminal(props: TerminalProps): React.JSX.Element;
