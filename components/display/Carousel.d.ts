export interface CarouselApi {
  canScrollNext(): boolean;
  canScrollPrev(): boolean;
  containerNode(): HTMLElement | null;
  destroy(): void;
  off(event: string, callback: (api: CarouselApi) => void): CarouselApi;
  on(event: string, callback: (api: CarouselApi) => void): CarouselApi;
  reInit(): void;
  rootNode(): HTMLElement | null;
  scrollNext(): void;
  scrollPrev(): void;
  scrollSnapList(): number[];
  scrollTo(index: number): void;
  selectedScrollSnap(): number;
  slideNodes(): HTMLElement[];
}
export interface CarouselOptions { align?: 'start' | 'center' | 'end'; loop?: boolean; direction?: 'ltr' | 'rtl'; }
export interface CarouselPlugin { init?(api: CarouselApi): void; destroy?(): void; }
export type CarouselLabel = 'carousel' | 'slide' | 'slides' | 'previous' | 'next';
export interface CarouselProps extends React.HTMLAttributes<HTMLDivElement> { orientation?: 'horizontal' | 'vertical'; opts?: CarouselOptions; plugins?: CarouselPlugin[]; setApi?: (api: CarouselApi | undefined) => void; 
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<CarouselLabel, string>>;
}
export declare const Carousel: React.ForwardRefExoticComponent<CarouselProps & React.RefAttributes<HTMLDivElement>>;
export interface CarouselContentProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The words of the group name: after the root's name when the root has one ('Featured work Slides'), alone otherwise. Translate them here @default 'Slides' ('Slide' with `lang="id"`) */
  label?: string;
  /** Replaces the whole name of the group, root name included */
  'aria-label'?: string;
  /** Names the group by another element; wins over `aria-label` */
  'aria-labelledby'?: string;
}
export declare const CarouselContent: React.ForwardRefExoticComponent<CarouselContentProps & React.RefAttributes<HTMLDivElement>>;
export declare const CarouselItem: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLDivElement> & React.RefAttributes<HTMLDivElement>>;
export declare const CarouselPrevious: React.ForwardRefExoticComponent<React.ButtonHTMLAttributes<HTMLButtonElement> & React.RefAttributes<HTMLButtonElement>>;
export declare const CarouselNext: React.ForwardRefExoticComponent<React.ButtonHTMLAttributes<HTMLButtonElement> & React.RefAttributes<HTMLButtonElement>>;
