import * as React from 'react';
export type QuestionnaireItemStatus = 'unanswered' | 'answered' | 'skipped';
export interface QuestionnaireItemDefinition { name: string; required?: boolean; multiple?: boolean; disabled?: boolean; choices?: Array<{ value: string; disabled?: boolean }>; }
export type QuestionnaireLabel = 'progress' | 'step' | 'required' | 'error' | 'previous' | 'skip' | 'next' | 'submit';
export interface QuestionnaireProps extends React.FormHTMLAttributes<HTMLFormElement> { items?: QuestionnaireItemDefinition[]; item?: string; defaultItem?: string; onItemChange?: (item: string) => void; shortcuts?: 'letters' | 'numbers'; 
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<QuestionnaireLabel, string>>;
}
export declare const Questionnaire: React.ForwardRefExoticComponent<QuestionnaireProps & React.RefAttributes<HTMLFormElement>>;
export declare const QuestionnaireProgress: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLDivElement> & React.RefAttributes<HTMLDivElement>>;
export interface QuestionnaireItemProps extends React.FieldsetHTMLAttributes<HTMLFieldSetElement> { name: string; multiple?: boolean; invalid?: boolean; onStatusChange?: (status: QuestionnaireItemStatus) => void; }
export declare const QuestionnaireItem: React.ForwardRefExoticComponent<QuestionnaireItemProps & React.RefAttributes<HTMLFieldSetElement>>;
/** The legend of an item. A `required` item adds the root's `required` word (" (required)", " (wajib)" with `lang="id"`), read as part of the legend. */
export type QuestionnaireTitleProps = React.HTMLAttributes<HTMLLegendElement>;
export declare const QuestionnaireTitle: React.ForwardRefExoticComponent<QuestionnaireTitleProps & React.RefAttributes<HTMLLegendElement>>;
export declare const QuestionnaireDescription: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLParagraphElement> & React.RefAttributes<HTMLParagraphElement>>;
export declare const QuestionnaireChoices: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLDivElement> & React.RefAttributes<HTMLDivElement>>;
export interface QuestionnaireChoiceProps extends Omit<React.LabelHTMLAttributes<HTMLLabelElement>, 'onChange'> { value: string; checked?: boolean; defaultChecked?: boolean; disabled?: boolean; onChange?: React.ChangeEventHandler<HTMLInputElement>; }
export declare const QuestionnaireChoice: React.ForwardRefExoticComponent<QuestionnaireChoiceProps & React.RefAttributes<HTMLInputElement>>;
export declare const QuestionnaireInput: React.ForwardRefExoticComponent<React.InputHTMLAttributes<HTMLInputElement> & React.RefAttributes<HTMLInputElement>>;
export declare const QuestionnaireError: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLParagraphElement> & React.RefAttributes<HTMLParagraphElement>>;
export declare const QuestionnaireActions: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLDivElement> & React.RefAttributes<HTMLDivElement>>;
export declare const QuestionnairePrevious: React.ForwardRefExoticComponent<React.ButtonHTMLAttributes<HTMLButtonElement> & React.RefAttributes<HTMLButtonElement>>;
export declare const QuestionnaireSkip: React.ForwardRefExoticComponent<React.ButtonHTMLAttributes<HTMLButtonElement> & React.RefAttributes<HTMLButtonElement>>;
export declare const QuestionnaireNext: React.ForwardRefExoticComponent<React.ButtonHTMLAttributes<HTMLButtonElement> & React.RefAttributes<HTMLButtonElement>>;
export declare const QuestionnaireSubmit: React.ForwardRefExoticComponent<React.ButtonHTMLAttributes<HTMLButtonElement> & React.RefAttributes<HTMLButtonElement>>;
