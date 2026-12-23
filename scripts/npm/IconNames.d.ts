export interface IconNamesProps {
  children?: React.ReactNode;
}
/**
 * Every icon by name, for a page that passes names (`iconLeft="check"`) instead of glyphs. Put it once around the app,
 * in the root layout. It brings every glyph into the page; a page that imports its glyphs one by one does not need it.
 */
export declare function IconNames(props: IconNamesProps): React.JSX.Element;
