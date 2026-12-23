import type { IconSource } from '../icons/Icon.jsx';
export interface ToolCallProps {
  /** Tool name, mono */
  name: string;
  /** One line under the name in the head, such as the arguments as typed. Long text wraps under the name, so the status stays on the first line. */
  summary?: string;
  /** @default 'busy' */
  status?: 'pending' | 'approval' | 'busy' | 'success' | 'danger';
  /** Input args: an object renders a key/value grid, a string renders raw */
  args?: object | string;
  /** Result body (also accepts children) */
  result?: React.ReactNode;
  /** Error message shown in the body */
  error?: React.ReactNode;
  /** Pulses the last arg row while args stream in */
  streaming?: boolean;
  /** Approve action, rendered when status is 'approval' */
  onApprove?: () => void;
  /** Reject action, rendered when status is 'approval' */
  onReject?: () => void;
  /** @default 'Approve' */
  approveLabel?: string;
  /** @default 'Reject' */
  rejectLabel?: string;
  /** Lucide icon @default 'wrench' */
  icon?: IconSource;
  /** Body visibility; errors and approvals open by default */
  defaultOpen?: boolean;
  children?: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
}
export declare function ToolCall(props: ToolCallProps): React.JSX.Element;
