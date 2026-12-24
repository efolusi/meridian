import type { IconSource } from '../icons/Icon.jsx';
export type PostCardLabel = 'alt';
export interface PostCardProps extends React.HTMLAttributes<HTMLElement> {
  /** `post` shows text and media; `file` shows the text in a block that keeps its line breaks. @default 'post' */
  variant?: 'post' | 'file';
  /** A card tone from the `--tone-*` tokens. Left out, the card is plain. */
  tone?: 'cocoa' | 'copper' | 'sand' | 'olive';
  /** Lucide icon on a round disc at the start of the head, in the card's tone. */
  icon?: IconSource;
  /** The name in the head, such as where the post lands. A `file` card without a label shows its `fileName` here. */
  label?: React.ReactNode;
  /** A short note at the end of the head, such as a handle or a badge. */
  meta?: React.ReactNode;
  /** The post text, or the file's text for a `file` card. Inline content: a post's text sits in a `p`. */
  text?: React.ReactNode;
  /** The picture: an `img` or any art. Drawn only with `mediaAlt`. */
  media?: React.ReactNode;
  /** The picture's alt text: the media is named by it, and an ALT chip shows that the post carries it. */
  mediaAlt?: string;
  /** Shows the ALT chip on the media. @default true */
  altChip?: boolean;
  /** The file's name, for a `file` card: shown in the head when there is no `label`. */
  fileName?: string;
  /** A line at the bottom, such as how the network takes the image. Inline content: it sits in a `p` or a `span`. */
  footer?: React.ReactNode;
  /** Short terms under a hairline at the end of the card, such as what a destination needs: `[{ label: 'Needs', value: 'A bot token' }]`. */
  facts?: { label: React.ReactNode; value: React.ReactNode }[];
  /** `compact` is for a small card in a grid: less padding, the text clamped to two lines, the picture as a thumbnail in one row with its ALT chip and the footer line, and a `file` card showing its `fileName` instead of its text. @default 'default' */
  size?: 'default' | 'compact';
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<PostCardLabel, string>>;
}
export declare const PostCard: React.ForwardRefExoticComponent<PostCardProps & React.RefAttributes<HTMLElement>>;
