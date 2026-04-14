# Notepad: Zod Boundary Parsing Implementation

## Changes
- Added `zod` as a dependency in `package.json`.
- Updated `src/routes/hermesWebhook.ts` to use `zod` for validating that the incoming JSON body is an object.
- The `isJsonObject` helper now uses `z.record(z.string(), z.unknown()).safeParse()` to ensure the input is a valid JSON object while allowing and preserving unknown keys.

## Verification
- `npm run typecheck`: Passed.
- `npm test -- --run`: All 22 tests passed, confirming no regression in contract behavior.
- `npm run build`: Success.
