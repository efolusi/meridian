# FeatureMatrix

Use `FeatureMatrix` to compare plans or editions feature by feature: plans across, features down, in grouped rows. Each cell is included (a check), not included (a dash), Coming soon (the soon `Badge`, in the matrix's `lang`) or a short value such as "50" or "No limit". Every cell says its meaning in words to a screen reader, and a part not built yet keeps its row with Coming soon, never left out. For a list of tools or integrations use `IntegrationGrid`; for three to six headline points use `FeatureGrid`.

It is a real table: a caption (`label`, read by screen readers; the page shows its own heading), a header cell per plan, a row header per feature, and a `tbody` per group with its heading spanning the row. On a wide screen the table scrolls in its own box (at most 80vh tall, `--ef-feature-matrix-height` to change it), with the header row and the first column held in place; the box takes keyboard focus only when it scrolls.

Where the matrix is narrower than 40rem it shows one plan at a time beside the first column, with a row of buttons to choose the plan (native radio buttons in a fieldset). The other columns are hidden by CSS through the chosen button, so the switch works before and without JavaScript. Up to eight plans get the switch; more scroll sideways with the first column held. `defaultPlan` picks the plan shown first.

```jsx
<FeatureMatrix
  label="Compare plans"
  plans={[{ id: 'free', name: 'Free', note: 'For one person' }, { id: 'team', name: 'Team' }]}
  groups={[{ id: 'access', label: 'Access' }]}
  features={[
    { name: 'Servers', group: 'access', values: { free: '3', team: '50' } },
    { name: 'Single sign-on', note: 'SAML and OIDC', group: 'access', values: { free: false, team: true } },
    { name: 'Log export', group: 'access', values: { free: false, team: 'soon' } },
  ]}
/>
```

```jsx
<FeatureMatrix label="Bandingkan paket" lang="id" plans={plans} groups={groups} features={features} />
```

Highlight no plan as "most popular": the table compares, the page around it recommends. `labels` changes any built-in word (`feature`, `plan`, `yes`, `no`, `soon`, `empty`).

With many plans, such as channels or integrations side by side, pass `size="compact"`: each column takes the width of its words (4.5rem at least) in smaller type, so 11 plans fit a 75rem page where the default 8rem columns fit 8. A Coming soon cell is then a clock, with "Coming soon" for screen readers; show a legend beside the table for sighted readers (a check, a clock and a dash, with their words).

Group the plans with `planGroups`: give each plan a `group`, and each run of neighbouring plans of one group gets one header cell above their names (a real `th` with `scope="colgroup"`). `state: 'available'` on a plan or a group draws it in the success ink, so what works today stands apart from what is coming; the words still say it, the colour only adds to them.

```jsx
<FeatureMatrix
  label="Capabilities by channel" size="compact"
  planGroups={[{ id: 'on', label: 'Available', state: 'available' }, { id: 'social', label: 'Coming soon: social networks' }]}
  plans={[
    { id: 'tg', name: 'Telegram', group: 'on', state: 'available' },
    { id: 'fb', name: 'Facebook', group: 'social' },
  ]}
  features={capabilities}
/>
```
