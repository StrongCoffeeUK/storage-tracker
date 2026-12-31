# Storage Tracker v0.12.0

## Changes
1. Sorting storage by name or area, alongside existing filters.
2. Clickable parent hierarchy navigation from a child box/shelf.
3. Bag and Crate type constraint fixed separately in Supabase SQL (already completed by owner).
4. Move a storage box between parents using Edit > Inside, preserving its items. Same-area and no-cycle rules still apply.
5. Readable HTML formatting via apply_v0.12.0.py; remove `-dev` version suffix.
6. Delete empty storage, including test crates, with safeguards for child storage, items and photos.
7. Camera or gallery photo during initial item creation.
8. Optional attachment of an AI-analyzed box photograph to a single newly created item; keep copy by default or move from parent.

## Install
This is an additive patch, NOT a complete standalone copy of the app. Extract a fresh copy of v0.11.0 into a new v0.12.0 folder. Copy `v0.12.0.js` and `apply_v0.12.0.py` into that folder, then run `python apply_v0.12.0.py` once. The script inserts the patch after `ai.js`, updates version references and, when BeautifulSoup is installed, formats HTML. Upload the changed index.html and v0.12.0.js together.

## Testing / limitations
- No new SQL needed: Bag/Crate CHECK constraint was already updated.
- Test with disposable records first. Supabase Storage policies may block `.copy()` into item-photo paths.
- Parent moves are limited to the same area by the existing database trigger.
- Item creation and photograph copy are separate operations; if the photo fails, the item can remain.
- AI photograph transfer supports exactly one selected AI item.
- Not yet tested against live Supabase or Android; do not treat this as a certified production release.
- Keep v0.11.0 and inventory ZIP backups for rollback. Reverting code does not revert Supabase changes.
