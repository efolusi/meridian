import type { IconSource } from '../icons/Icon.jsx';
export type InputLabel = 'chooseFile' | 'noFile';
export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** Clear glass, for a search field in a bar or toolbar (design-tokens docs/glass.md) */
  glass?: boolean;
  /** Field label rendered above. */
  label?: string;
  /** Muted helper text below. */
  hint?: string;
  /** Error message below; also sets invalid styling. */
  error?: string;
  /** Icon (a glyph or a Meridian name) inside the field at inline start. */
  iconLeft?: IconSource;
  /** Native numeric width or Meridian's additive visual sizes. */
  size?: number | 'sm' | 'md' | 'lg' | 'xl';
  invalid?: boolean;
  /** Adds a show/hide button to a password field. */
  revealable?: boolean;
  /** @default 'Show password' ('Tampilkan kata sandi' with `lang="id"`) */
  revealLabel?: string;
  /** @default 'Hide password' ('Sembunyikan kata sandi' with `lang="id"`) */
  hideLabel?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<InputLabel, string>>;
}
export declare const Input: React.ForwardRefExoticComponent<InputProps & React.RefAttributes<HTMLInputElement>>;
