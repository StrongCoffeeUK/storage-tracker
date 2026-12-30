# Storage Tracker version history

## v0.11.0 (development update)
- Parent storage view lists immediate child locations with a count and Open button.
- Optional toggle reveals item names and quantities inside those child locations.
- Storage area editor uses a dropdown seeded with Garage and Loft, plus existing areas.
- Add new area through the dropdown; the area is saved with the storage record, not in a separate area table.
- Storage type choices now include Box, Shelf, Bag and Crate.

## Installation
This is an additive update to v0.10.0, not a complete standalone application.
Keep all v0.10.0 files and add `v0.11.0.js` to the same repository folder.
In index.html, insert `<script src="v0.11.0.js"></script>` immediately after the existing `<script src="photos.js"></script>` line and before `ai.js`.
Change the displayed version text to v0.11.0.
Commit both changes together. No Supabase SQL changes are required.

## Testing
1. Open a parent containing five shelves: all five should appear in Child storage.
2. Toggle child items on and off; open one shelf and use Back.
3. Add a Bag and a Crate in Garage.
4. Add a new area (e.g. Shed) and verify it appears in the next Add storage form.
5. Edit existing storage and confirm parent/area validation still works.
6. Check photographs, Gemini, QR labels and backup still work.

## Limitations
- The toggle shows items only for immediate children, not grandchildren.
- Areas are derived from existing storage records, so an unused area will not remain in the dropdown.
- This update has passed JavaScript syntax checking, not live Supabase/Android testing.
