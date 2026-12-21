export interface StageProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The drawing: an inline `svg` or an `img`, drawn with the `--illustration-*` tokens. It takes the one drop shadow of a drawing and is hidden from assistive tech, so the text beside it or a part laid over it says what it shows. */
  art?: React.ReactNode;
}
/** The ground behind a large drawing on a marketing page (`--surface-stage`), and the box the parts laid over it are positioned in. */
export declare const Stage: React.ForwardRefExoticComponent<StageProps & React.RefAttributes<HTMLDivElement>>;
