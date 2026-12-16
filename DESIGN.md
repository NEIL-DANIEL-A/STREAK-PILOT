# StreakPilot design

Glass panels over a few soft colour glows. Little text, one action per row.

- **Color** (in `src/app/globals.css`): `--text-*` for text, `--accent` for actions, `--success`, `--warning`, `--danger` for state only. Dark and light.
- **Glass**: `.surface-card` for panels (blur 28px, lit top edge), `.elevated-card` for rows and chips inside them. Never blur inside a blur.
- **Type**: Geist. Page title 24px, section 16px, body 14px, notes 12px.
- **Shape**: panels `rounded-2xl`, controls `rounded-xl` or `rounded-lg`. One shadow.
- **Pages**: each app page starts with `PageHeader`; panels are `rounded-3xl`, full content width.
- **Components**: `.btn-primary` (accent gradient), `.btn-glass`, `.field`, lucide icons.
- **Layout**: fixed sidebar with four items, content up to 64rem.

Not based on a survey of other sites.
