/* Storage Tracker v0.13.0: item-level search results.
   Load after v0.12.0.js. Does not alter inventory data. */
'use strict';
const st13OriginalRender = render;
render = function () {
  st13OriginalRender();
  if (!active) st13RenderMatches();
};
function st13RenderMatches() {
  const q = ($('#search')?.value || '').trim().toLocaleLowerCase();
  let section = $('#st13Matches');
  if (!section) {
    section = node('section');
    section.id = 'st13Matches';
    section.className = 'card';
    section.setAttribute('aria-label', 'Matching inventory items');
    $('#cards').before(section);
  }
  section.replaceChildren();
  if (!q) { section.classList.add('hidden'); return; }
  section.classList.remove('hidden');
  const area = $('#areaFilter')?.value || '';
  const type = $('#typeFilter')?.value || '';
  const matches = items.filter(item => {
    const box = locations.find(l => l.id === item.storage_id);
    if (!box || (area && box.area !== area) || (type && box.type !== type)) return false;
    return [item.name, item.notes, item.quantity].some(v => String(v ?? '').toLocaleLowerCase().includes(q));
  });
  section.append(node('h3', 'Matching items (' + matches.length + ')'));
  if (!matches.length) {
    section.append(node('p', 'No individual items match this search. Storage locations matching the search are listed below.'));
    return;
  }
  const list = node('ul');
  for (const item of matches) {
    const box = locations.find(l => l.id === item.storage_id);
    const row = node('li');
    const name = node('strong', item.name);
    const details = node('p', [item.quantity ? 'Quantity: ' + item.quantity : '', item.notes || '', 'Stored in: ' + box.area + ' / ' + storagePath(box)].filter(Boolean).join(' · '));
    const open = button('Open ' + box.name, () => navigate(box.id));
    row.append(name, details, open);
    list.append(row);
  }
  section.append(list);
}
// app.js assigned oninput=render before this patch loaded, retaining the old function reference.
// Explicitly register a new listener so item matches update on every keystroke.
$('#search').addEventListener('input', () => {
  if (!active) st13RenderMatches();
});
for (const selector of ['#areaFilter', '#typeFilter']) {
  $(selector).addEventListener('change', () => {
    if (!active) st13RenderMatches();
  });
}
// Initialise after the inventory has loaded, including PWA refreshes.
if (!active) st13RenderMatches();
