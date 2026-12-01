Donut with center figure + legend; hover highlights a slice. Slices take `--chart-1`..`--chart-5` in order; keep it to five slices and fold the rest into "Other".

```jsx
<DonutChart centerValue="$8.4k" centerLabel="This month" data={[
  { label: 'AI agents', value: 4200 }, { label: 'Infrastructure', value: 2600 }, { label: 'Automation', value: 1600 },
]} />
```

The figure and the legend share a row; in a column too narrow for both, the legend moves below the figure. The legend keeps the width of its longest label and does not shrink beside the figure, so a label of about 27 to 30 characters (the letters decide) moves it below the figure in a 400px column.
