# Storage Tracker change log

## v0.13.0: Item-level search (development patch)

### Change
Searching now displays matching **individual inventory items** above the existing matching storage containers.
For example, searching for `green` can display **green picnic bag**, including its quantity, notes and full storage path, rather than showing only the container.
Each result has a button to open the containing box or shelf.

### Behaviour
- Matches item name, notes or quantity (case-insensitive substring search).
- Respects the existing Area and Type filters.
- Retains the existing storage-location search results beneath the item matches.
- Does not alter or delete inventory data.
- Shows no item-results section when the search box is empty.

### Installation
This is an **additive patch** for v0.12.0, not a complete application replacement.
1. Upload `v0.13.0.js` to the same GitHub repository folder as `index.html`.
2. In `index.html`, add `<script src="v0.13.0.js"></script>` immediately after the `v0.12.0.js` script tag.
3. Change the displayed version number to `v0.13.0`.
4. Commit the HTML change and new JavaScript file together.
5. Refresh the installed PWA, preferably with a fresh browser session, and test the search.

### Testing
- Search for `green` and verify the **green picnic bag** is named explicitly in results.
- Tap Open and confirm it opens the correct storage container.
- Test searching by notes, empty search, and area/type filters.
- Check QR/NFC navigation, photos, AI and backups still work.

### Limitations
- Item search shows direct item records, not inferred contents of child storage.
- Duplicate item names can appear as separate results when stored in different boxes.
- JavaScript syntax was checked; live Android/Supabase behaviour has not been tested.
