# PardaSutra — Installed Skills Selection (`docs/SKILL_SELECTION.md`)

Checked installed skill directories under `C:\Users\sadab\.gemini\config\skills\`:
- Note: **`gravitas`** is **not installed** in this environment (`Test-Path` returned `False`), so it is **not** claimed as used.
- **`agy-fast`** MCP plugin (`run_checks`, `apply_edits`, `batch_search`, `quick_outline`) **is** mounted and actively used for batched checks/searches.

| Development Stage | Skill Discovered | Why Relevant | How It Is Applied |
|---|---|---|---|
| Architecture & Planning | `writing-plans`, `executing-plans` | Structured phased architecture & interface locking | Preserve existing AWS/CV modules while extending API & multi-route UI |
| Visual Design & Craft | `frontend-design`, `ui-ux-pro-max`, `web-design-guidelines` | Premium light-theme AgriTech SaaS visual system, hierarchy, accessibility | Forest-green (`#14532d`), warm off-white (`#f6f7f3`), hairline borders, semantic pills, tabular numerals, WCAG AA contrast |
| React / Component Patterns | `react-best-practices`, `composition-patterns` | Modular reusable cards/tables/charts/shell without prop bloat | Dedicated `Layout`, `StatusBadge`, `MetricCard`, `Charts`, and route pages |
| Backend & Safety TDD | `test-driven-development`, `systematic-debugging` | AST safety isolation, Hypothesis fuzzing, API contract tests | Extend `pytest` covering farms/sheds/zones/alerts/incidents/CSV + existing AWS `moto` flows |
| Final QA & Visual Review | `webapp-testing`, `verification-before-completion`, `requesting-code-review` | Zero-error Playwright desktop + mobile verification with fresh screenshots | Test all 10 routes across `1440×900` & `390×844` before final commit |
