export interface TableColumn {
  /** Row field to read */
  key: string;
  label: React.ReactNode;
  width?: number | string;
  align?: 'start' | 'center' | 'end';
  /** Mono tabular figures */
  numeric?: boolean;
  /** Show a sort control in the header for this column */
  sortable?: boolean;
  /** Value to sort on, when it is not simply row[key] */
  sortAccessor?: (row: any) => any;
  /** Custom cell: (value, row, rowIndex) => node */
  render?: (value: any, row: any, index: number) => React.ReactNode;
}
export interface TableSort {
  key: string;
  direction: 'asc' | 'desc';
}
export type TableLabel = 'selectAll' | 'deselectAll' | 'selectRow';
export interface TableProps extends React.TableHTMLAttributes<HTMLTableElement> {
  columns?: TableColumn[];
  rows?: any[];
  /** Field name or fn for React keys @default index */
  rowKey?: string | ((row: any) => string);
  /** Makes rows clickable and focusable (tabIndex 0); Enter or Space on a focused row also calls it. */
  onRowClick?: (row: any) => void;
  dense?: boolean;
  /** Controlled sort. Omit and the table sorts itself. */
  sort?: TableSort | null;
  defaultSort?: TableSort;
  onSortChange?: (sort: TableSort) => void;
  /** Adds a leading checkbox column with a select-all header */
  selectable?: boolean;
  /** Controlled selection, as row keys */
  selected?: Array<string | number>;
  defaultSelected?: Array<string | number>;
  onSelectionChange?: (selected: Array<string | number>) => void;
  /** Pin the header while the body scrolls (implies a scroll box) */
  stickyHeader?: boolean;
  /** Height of the scroll box @default 320 when sticky */
  maxHeight?: number | string;
  /** Replace the body with shimmer rows. The table sets aria-busy="true" while it loads, and under reduced motion the rows pulse in place instead of sweeping. */
  loading?: boolean;
  /** @default 3 */
  loadingRows?: number;
  /** Default name of the wrapper while the table scrolls and you give none; the wrapper is then a group. @default 'Table' ('Tabel' with `lang="id"`) */
  label?: string;
  /** Names the wrapper while the table scrolls and makes it a region (or use `aria-labelledby`, which wins) */
  'aria-label'?: string;
  /** Shown when there are no rows @default 'Nothing to show yet.' ('Belum ada yang ditampilkan.' with `lang="id"`) */
  empty?: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<TableLabel, string>>;
}
/** Ref lands on the scrolling wrapper element. */
export declare const Table: React.ForwardRefExoticComponent<
  TableProps & React.RefAttributes<HTMLTableElement>
>;
export declare const TableHeader: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLTableSectionElement> & React.RefAttributes<HTMLTableSectionElement>>;
export declare const TableBody: typeof TableHeader;
export declare const TableFooter: typeof TableHeader;
export declare const TableRow: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLTableRowElement> & React.RefAttributes<HTMLTableRowElement>>;
export declare const TableHead: React.ForwardRefExoticComponent<React.ThHTMLAttributes<HTMLTableCellElement> & React.RefAttributes<HTMLTableCellElement>>;
export declare const TableCell: React.ForwardRefExoticComponent<React.TdHTMLAttributes<HTMLTableCellElement> & React.RefAttributes<HTMLTableCellElement>>;
export declare const TableCaption: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLTableCaptionElement> & React.RefAttributes<HTMLTableCaptionElement>>;
