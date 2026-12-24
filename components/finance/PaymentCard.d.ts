export type PaymentCardLabel = 'frozen' | 'holder' | 'expires';
export interface PaymentCardProps {
  /** @default 'ADA OBI' */
  name?: string;
  /** Masked number @default '•••• •••• •••• 4242' */
  number?: string;
  /** @default '09/29' */
  expiry?: string;
  /** Top-left brand text @default 'Meridian' */
  network?: string;
  /** @default 'espresso' */
  variant?: 'espresso' | 'caramel' | 'paper';
  /** Grayscale frozen state */
  frozen?: boolean;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<PaymentCardLabel, string>>;
}
export declare function PaymentCard(props: PaymentCardProps): React.JSX.Element;
