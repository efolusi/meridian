import type * as React from 'react';

export interface ContextMenuProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  modal?: boolean;
  children?: React.ReactNode;
}
export declare function ContextMenu(props: ContextMenuProps): React.JSX.Element;

export interface ContextMenuTriggerProps extends React.HTMLAttributes<HTMLElement> { asChild?: boolean; disabled?: boolean; }
export declare const ContextMenuTrigger: React.ForwardRefExoticComponent<ContextMenuTriggerProps & React.RefAttributes<HTMLElement>>;

export interface ContextMenuPortalProps { children?: React.ReactNode; container?: HTMLElement | null; }
export declare function ContextMenuPortal(props: ContextMenuPortalProps): React.JSX.Element;

export interface ContextMenuContentProps extends React.HTMLAttributes<HTMLDivElement> { loop?: boolean; onCloseAutoFocus?: (event: { defaultPrevented: boolean; preventDefault(): void }) => void; }
export declare const ContextMenuContent: React.ForwardRefExoticComponent<ContextMenuContentProps & React.RefAttributes<HTMLDivElement>>;

export declare const ContextMenuGroup: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLDivElement> & React.RefAttributes<HTMLDivElement>>;
export interface ContextMenuLabelProps extends React.HTMLAttributes<HTMLDivElement> { inset?: boolean; }
export declare const ContextMenuLabel: React.ForwardRefExoticComponent<ContextMenuLabelProps & React.RefAttributes<HTMLDivElement>>;
export declare const ContextMenuSeparator: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLDivElement> & React.RefAttributes<HTMLDivElement>>;
export declare const ContextMenuShortcut: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLSpanElement> & React.RefAttributes<HTMLSpanElement>>;

/** What every row of the menu takes. */
export interface ContextMenuRowProps extends React.ButtonHTMLAttributes<HTMLButtonElement> { inset?: boolean; variant?: 'default' | 'danger'; onSelect?: (event: React.SyntheticEvent) => void; }
export interface ContextMenuItemProps extends ContextMenuRowProps, Pick<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'target' | 'rel' | 'download' | 'hrefLang' | 'referrerPolicy'> {
  /** Where the row goes: it is then an `<a role="menuitem">` with the look, keys and focus ring of the button row, so it opens in a new tab and its address can be copied. Enter and Space follow it. Only https, http, mailto, tel and a relative path are used; any other scheme, such as `javascript:` or `data:`, draws the row disabled, without an address. `target="_blank"` gets `rel="noopener"` unless you set a `rel`. `event.preventDefault()` in `onSelect` cancels the navigation, for a router; the menu closes either way. A press with Cmd, Ctrl, Shift or Alt, or the middle button, opens the address elsewhere and does not call `onSelect`. */
  href?: string;
}
export declare const ContextMenuItem: React.ForwardRefExoticComponent<ContextMenuItemProps & React.RefAttributes<HTMLElement>>;

/** A checked item draws a check in the start gutter and is semibold. */
export interface ContextMenuCheckboxItemProps extends Omit<ContextMenuRowProps, 'onCheckedChange'> { checked?: boolean; defaultChecked?: boolean; onCheckedChange?: (checked: boolean) => void; }
export declare const ContextMenuCheckboxItem: React.ForwardRefExoticComponent<ContextMenuCheckboxItemProps & React.RefAttributes<HTMLButtonElement>>;

export interface ContextMenuRadioGroupProps extends React.HTMLAttributes<HTMLDivElement> { value?: string; defaultValue?: string; onValueChange?: (value: string) => void; }
export declare function ContextMenuRadioGroup(props: ContextMenuRadioGroupProps): React.JSX.Element;
/** The selected item draws a filled dot in the start gutter and is semibold. */
export interface ContextMenuRadioItemProps extends ContextMenuRowProps { value: string; }
export declare const ContextMenuRadioItem: React.ForwardRefExoticComponent<ContextMenuRadioItemProps & React.RefAttributes<HTMLButtonElement>>;

export interface ContextMenuSubProps { open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void; children?: React.ReactNode; }
export declare function ContextMenuSub(props: ContextMenuSubProps): React.JSX.Element;
export interface ContextMenuSubTriggerProps extends ContextMenuRowProps {}
export declare const ContextMenuSubTrigger: React.ForwardRefExoticComponent<ContextMenuSubTriggerProps & React.RefAttributes<HTMLButtonElement>>;
export interface ContextMenuSubContentProps extends React.HTMLAttributes<HTMLDivElement> { sideOffset?: number; alignOffset?: number; loop?: boolean; }
export declare const ContextMenuSubContent: React.ForwardRefExoticComponent<ContextMenuSubContentProps & React.RefAttributes<HTMLDivElement>>;
