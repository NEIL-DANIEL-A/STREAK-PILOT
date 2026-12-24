# StreakPilot design

White, quiet and large. The pixel badges bring the colour.

- **Color** (tokens in `src/app/globals.css`): `--text` and `--text-secondary` for text, `--line` for dividers, `--accent` (purple) for links and progress text, `--fill` for progress, `--success`, `--warning`, `--danger` for state only. Light is the default; dark uses the same tokens.
- **Type**: Instrument Sans. `.title` for the one large page title, `.heading` for sections, 16px body, `.note` (15px) is the smallest text.
- **Shape**: no cards, shadows, gradients or blur. Rows are split by `--line`. Tiles and day squares have 22% corners, buttons are pills, fields 12px.
- **Badges**: `BadgeTile` draws them from `badgeArt.ts`. Colour rises from the bottom with progress. Blue is Getting Started, green is Quality, purple is Hot Streaks, as on Builder Center. The drawings are our own, not AWS's files. Always show the name and progress as text too.
- **Components**: `PageHeader`, `BadgeTile`, `VisitPath`, `.btn` with `.btn-primary` or `.btn-danger`, `.field`, `.link`, lucide icons.
- **Layout**: one centred column up to 73.75rem, text links on top. Touch targets are at least 44px.
