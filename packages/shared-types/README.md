# Shared types

- Extension preferences + message protocol: `apps/extension/src/shared/types.ts`
  (`Prefs`, `ContentRequest`, `SpeechState`, `VoiceInfo`).
- Studio API contracts: `apps/studio/frontend/lib/api.ts` mirrors the FastAPI
  response models in `apps/studio/backend/app/main.py` (`ScanRecord`, `Finding`, `Comparison`).

Keep these in sync when changing the API. The backend Pydantic models are the source of truth
for scan reports; the frontend types are a typed mirror, not a second implementation.
