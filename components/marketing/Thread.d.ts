import type { IconSource } from '../icons/Icon.jsx';
export interface ThreadProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The name a screen reader reads for the whole conversation. */
  label: string;
  /** Deals the messages in one by one, once on load. Under reduced motion nothing moves: the messages fade in together over 120 ms. @default true */
  animate?: boolean;
  /** `ThreadMessage` elements, in reading order. */
  children?: React.ReactNode;
}
export declare const Thread: React.ForwardRefExoticComponent<ThreadProps & React.RefAttributes<HTMLDivElement>>;

export interface ThreadMessageProps extends React.LiHTMLAttributes<HTMLLIElement> {
  /** Who speaks. A person's messages sit at the end of the line; an agent's at the start. @default 'agent' */
  from?: 'person' | 'agent';
  /** The label above the message, such as "You" or "Your agent". Left out, no label is drawn. */
  author?: React.ReactNode;
  /** Lucide icon in the label's disc. @default 'user' for a person, 'bot' for an agent */
  icon?: IconSource;
  /** The message: a `Bubble`, a `Confirmation`, a `ToolCall`, a `PostCard`, or several. */
  children?: React.ReactNode;
}
export declare const ThreadMessage: React.ForwardRefExoticComponent<
  ThreadMessageProps & React.RefAttributes<HTMLLIElement>
>;
