# Storage Tracker version history

## v0.10.0-dev (29 December 2026)
Development build based on v0.9.0 source reviewed from OneDrive. Not yet live-tested.

- Fix selected box resetting on refresh and photo operations; update URL when changing box.
- Move items between boxes; linked item photo records remain associated with the item.
- Add a photograph while creating an item.
- Move box photographs via copy, database update, then best-effort old file removal.
- Create an item from an existing box photograph, keeping or moving the original.
- Select and print multiple QR/NFC labels.
- Display v0.10.0-dev in the application.
- Display browser-local Gemini usage when the Edge Function returns usageMetadata. This is not a quota meter.

## v0.9.0
Last working production baseline, retained on main.

### Known limitations
- Supabase Storage policies may block photo copy operations or item movement. Test on disposable records first.
- No cross-device AI usage accounting. The current Edge Function may not return usageMetadata.
- Item creation and photograph copy are separate operations: a failed copy can leave a created item.
- No separate test Supabase environment is included.
- This package is a development candidate, not a production-certified release.
