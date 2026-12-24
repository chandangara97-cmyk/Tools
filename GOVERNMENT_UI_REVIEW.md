# Hamirpur GIS — UI correction and QA notes

## Applied
- Replaced the conflicting dark/gradient theme with one light government-office palette (navy header, neutral workspace, white panels, restrained status colours).
- Standardised typography, borders, buttons, form controls, table headers and row states.
- Reworked GIS sidebar presentation to a restrained white navigation panel with a navy section heading and clear active state.
- Removed the duplicate static footer from `index.html`; the React `CopyrightFooter` remains the single footer source.
- Corrected mobile GIS table handling: tables retain a readable minimum content width inside horizontal-scroll containers instead of being clipped by the page.
- Added responsive navigation wrapping, compact mobile sizing, keyboard focus visibility and reduced-motion handling.
- Updated browser theme metadata to light mode and government navy.
- Kept the application logic, Firebase integration, data model, permissions and survey workflows unchanged.

## Important verification limits
- `npm ci --ignore-scripts --no-audit --no-fund` did not complete before the environment timeout. Consequently a fresh TypeScript/Vite production build could not be run here.
- No live Firebase credentials or production service were exercised. Authentication, data writes, map tiles, Excel export/import and field-device behaviour require deployment/staging verification.
- Existing `dist/` build assets were retained and the visual CSS/HTML corrections were mirrored into that build for immediate static preview. For a clean release build, run `npm ci` followed by `npm run build` in the deployment environment.

## Recommended release checks
1. `npm ci && npm run build`
2. Test 320px, 375px, 768px, 1024px and desktop widths.
3. Verify all GIS table columns can be reached by horizontal scrolling on mobile.
4. Test town selection, login/roles, property create/edit, photo capture, map layers, Excel import/export and all navigation destinations.
5. Confirm Firebase security rules and production environment variables before deployment.
