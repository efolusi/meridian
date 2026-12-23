import type { IconSource } from '../icons/Icon.jsx';
export interface TaskItem {
  /** Icon: a glyph or a Lucide name; omit for a dot */
  icon?: IconSource;
  label: React.ReactNode;
  /** Muted inline detail after the label */
  detail?: React.ReactNode;
}
export interface TaskProps {
  items: TaskItem[];
  /** Pulses the last row while the agent works */
  streaming?: boolean;
  style?: React.CSSProperties;
  className?: string;
}
export declare function Task(props: TaskProps): React.JSX.Element;
