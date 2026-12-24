import * as React from 'react';

export type ToastPosition = 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
/** `custom` renders `title`, a React element, as the whole toast with no Meridian chrome around it. */
export type ToastType = 'default' | 'success' | 'info' | 'warning' | 'danger' | 'loading' | 'custom';
export interface ToastOptions {
  id?: string | number;
  title: React.ReactNode;
  description?: React.ReactNode;
  type?: ToastType;
  /** ms before the toast dismisses itself; default is the --hold-notice token. Ignored for danger, loading and action toasts, which never dismiss themselves; 0 keeps any toast. */
  duration?: number;
  actionProps?: React.ButtonHTMLAttributes<HTMLButtonElement>;
  /** Show Dismiss on this toast; overrides the Toaster. */
  closeButton?: boolean;
}
export interface ToastPromiseOptions<T> {
  loading: React.ReactNode | Partial<ToastOptions>;
  success: React.ReactNode | Partial<ToastOptions> | ((value: T) => React.ReactNode | Partial<ToastOptions>);
  error: React.ReactNode | Partial<ToastOptions> | ((error: unknown) => React.ReactNode | Partial<ToastOptions>);
  duration?: number;
}
export interface ToastManager {
  add(options: ToastOptions): string | number;
  close(id?: string | number): void;
  promise<T>(promise: Promise<T> | (() => Promise<T>), options: ToastPromiseOptions<T>): string | number;
}
export const toast: ToastManager;
export type ToasterLabel = 'dismiss';
export interface ToasterProps extends React.HTMLAttributes<HTMLDivElement> { position?: ToastPosition; visibleToasts?: number; /** Default true. */ closeButton?: boolean; richColors?: boolean; /** Default for toasts that dismiss themselves; the --hold-notice token when omitted. */ duration?: number; toastOptions?: Partial<ToastOptions>; expand?: boolean; theme?: 'light' | 'dark' | 'system'; dir?: 'ltr' | 'rtl'; gap?: number; offset?: number | string; mobileOffset?: number | string; label?: string; children?: React.ReactNode 
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<ToasterLabel, string>>;
}
export function Toaster(props: ToasterProps): React.JSX.Element;
