export type ConfirmDialogLabel = 'typeToConfirm';
export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Called on confirm (dialog closes itself after) */
  onConfirm?: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** @default 'Delete' ('Hapus' with `lang="id"`) */
  confirmLabel?: string;
  /** @default 'Cancel' ('Batal' with `lang="id"`) */
  cancelLabel?: string;
  /** 'danger' (red confirm) or 'primary' @default 'danger' */
  tone?: 'danger' | 'primary';
  /** Require typing this string to enable confirm */
  typeToConfirm?: string;
  children?: React.ReactNode;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<ConfirmDialogLabel, string>>;
}
export declare function ConfirmDialog(props: ConfirmDialogProps): React.JSX.Element;
