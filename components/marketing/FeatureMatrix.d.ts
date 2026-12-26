export interface FeatureMatrixPlan {
  /** The key the features' `values` use. */
  id: string;
  /** The plan or edition, as the column header. */
  name: React.ReactNode;
  /** One short line under the name, such as who it is for. */
  note?: React.ReactNode;
  /** The `id` of its plan group. Neighbouring plans of one group share a header cell above them. */
  group?: string;
  /** `available` draws the name in the success ink, so a page can tell what works today from what is coming. */
  state?: 'available' | 'soon';
}

export interface FeatureMatrixPlanGroup {
  id: string;
  /** The header over its plans, a real `th scope="colgroup"`. @default id */
  label?: string;
  /** `available` draws the header in the success ink with an edge under it. */
  state?: 'available' | 'soon';
}

/** `true` is included, `false` or no value is not included, `'soon'` is Coming soon, anything else is a short value shown as it is. */
export type FeatureMatrixValue = boolean | 'soon' | React.ReactNode;

export interface FeatureMatrixFeature {
  /** Stable key. Defaults to the name and its place. */
  id?: string;
  /** The feature, as the row header. */
  name: React.ReactNode;
  /** One short line under the name. */
  note?: React.ReactNode;
  /** The `id` of its group. Features without one come first, under no heading. */
  group?: string;
  /** The value for each plan, by plan `id`. */
  values?: Record<string, FeatureMatrixValue>;
}

export interface FeatureMatrixGroup {
  id: string;
  /** The heading of the group's rows. @default id */
  label?: string;
}

export type FeatureMatrixLabel = 'feature' | 'plan' | 'yes' | 'no' | 'soon' | 'empty';

export interface FeatureMatrixProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The columns, in order. Up to eight get the phone switch; more scroll sideways on a phone. */
  plans: FeatureMatrixPlan[];
  /** The rows, in order within their group. */
  features: FeatureMatrixFeature[];
  /** The order and names of the groups. Groups that features use and this list leaves out follow, in order of first use. */
  groups?: FeatureMatrixGroup[];
  /** The table's caption, read by screen readers; the page shows its own heading. */
  label: string;
  /** Groups of plans, in a header row above the plan names: each run of neighbouring plans with the same `group` gets one cell. Hidden in the narrow one-plan view. */
  planGroups?: FeatureMatrixPlanGroup[];
  /** `compact` sizes each plan column to its words (4.5rem at least, smaller type, tighter padding), so 11 plans fit a 75rem page, and draws a Coming soon cell as a clock with the words for screen readers. `default` gives each plan 8rem at least and a Coming soon badge. @default 'default' */
  size?: 'default' | 'compact';
  /** Language of the built-in words. `en` and `id` have words; another language uses the English words. @default 'en' */
  lang?: string;
  /** Override the built-in words: `feature` (the first column's header), `plan` (the switch), `yes`, `no`, `empty`. */
  labels?: Partial<Record<FeatureMatrixLabel, string>>;
  /** The `id` of the plan the phone layout shows first. @default the first plan */
  defaultPlan?: string;
}

/** Plans across, features down, in grouped rows: a table with a held header row and first column, one plan at a time on a phone. */
export declare const FeatureMatrix: React.ForwardRefExoticComponent<
  FeatureMatrixProps & React.RefAttributes<HTMLDivElement>
>;
