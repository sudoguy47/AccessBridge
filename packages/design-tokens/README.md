# AccessBridge design tokens

Canonical tokens are defined as CSS custom properties in
`apps/studio/frontend/app/globals.css` (`:root`) and mirrored for the extension popup in
`apps/extension/src/popup/popup.css`.

- Background `#0a0d12`, surface `#11151d`, surface-2 `#161c27`, border `#26303f`
- Text `#eef2f8`, muted `#a8b3c4` (≥4.5:1 on the surfaces above)
- Accent `#6db3ff` / strong `#3d8bff`, focus ring `#ffd166` (always 3px `:focus-visible`)
- Severity: critical `#ff7a72`, serious `#ffb35c`, moderate `#ffd75e`, minor `#7dd3a8`
- Radius 10px, system font stack, `prefers-reduced-motion` respected everywhere

Both products share these tokens so the ecosystem feels like one platform, while the extension
popup remains a compact utility (not a mini dashboard).
