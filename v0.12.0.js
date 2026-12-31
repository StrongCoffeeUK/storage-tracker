/* Storage Tracker v0.12.0 enhancements. Load after v0.11.0.js, photos.js and ai.js, before backup.js. */
'use strict';
const st12OriginalRender=render;
render=function(){st12OriginalRender();if(!active)st12SortCards();};
function st12SortCards(){
 const cards=$('#cards');if(!cards)return;
 const sort=$('#sortStorage')?.value||'name';
 const arr=[...cards.children];
 for(const card of arr){const title=card.querySelector('h3')?.textContent||'';const record=locations.find(x=>x.name===title);card.dataset.name=title;card.dataset.area=record?.area||'';}
 arr.sort((a,b)=>{const x=a.dataset,y=b.dataset;const ax=sort==='area'?(x.area||'')+'|'+(x.name||''):(x.name||'');const by=sort==='area'?(y.area||'')+'|'+(y.name||''):(y.name||'');return ax.localeCompare(by,undefined,{numeric:true,sensitivity:'base'});});
 cards.replaceChildren(...arr);
}
const st12OriginalDetail=detail;
detail=function(){st12OriginalDetail();st12Breadcrumb();};
function st12Breadcrumb(){
 let host=$('#storageBreadcrumb');
 if(!host){host=node('nav');host.id='storageBreadcrumb';host.setAttribute('aria-label','Storage hierarchy');$('#storageInfo').before(host);}
 host.replaceChildren();let current=locations.find(l=>l.id===active);if(!current)return;
 const chain=[],seen=new Set();while(current&&!seen.has(current.id)){chain.unshift(current);seen.add(current.id);current=locations.find(l=>l.id===current.parent_id);}
 const area=node('span',chain[0]?.area||'');host.append(area);
 for(const l of chain){host.append(node('span',' / '));if(l.id===active)host.append(node('strong',l.name));else host.append(button(l.name,()=>navigate(l.id),'alt'));}
}
const st12OriginalItemEditor=itemEditor;
itemEditor=function(item){
 if(item)return st12OriginalItemEditor(item);
 const boxId=active;
 editor('Add item',[{key:'name',label:'Name',required:true},{key:'quantity',label:'Quantity',value:'1'},{key:'notes',label:'Notes',multi:true}],async v=>{
   const created=await db.from('inventory_items').insert({...v,storage_id:boxId}).select('id').single();if(created.error)throw created.error;
   const file=$('#st12ItemPhoto')?.files?.[0];
   if(file){try{await uploadPhotoFile(file,{kind:'item',id:created.data.id,storageId:boxId,householdId});}catch(e){msg('Item created, but photograph failed: '+e.message,true);}}
 });
 const label=node('label','Optional photograph: camera or gallery');const file=node('input');file.id='st12ItemPhoto';file.type='file';file.accept='image/*';label.append(file);$('#fields').append(label);
 const camera=button('Take photo',()=>{$('#st12Camera').value='';$('#st12Camera').click();});$('#fields').append(camera);
 let capture=$('#st12Camera');if(!capture){capture=node('input');capture.id='st12Camera';capture.type='file';capture.accept='image/*';capture.setAttribute('capture','environment');capture.className='hidden';document.body.append(capture);}
 capture.onchange=()=>{const f=capture.files?.[0];if(f){try{const dt=new DataTransfer();dt.items.add(f);file.files=dt.files;msg('Photograph selected: '+f.name);}catch(e){msg('Camera photo selected; use gallery picker if it does not attach.',true);}}};
};
// Existing delete button is retained. Protect records with children, items or photos before deleting.
const st12OldDelete=$('#deleteStorage').onclick;
$('#deleteStorage').onclick=async()=>{
 const id=active;if(locations.some(l=>l.parent_id===id))return msg('Move child storage first.',true);
 if(items.some(i=>i.storage_id===id))return msg('Move or delete items first.',true);
 if(storagePhotos.some(p=>p.storage_id===id))return msg('Move or delete box photos first.',true);
 if(!confirm('Delete this empty storage location?'))return;
 const r=await db.from('storage_locations').delete().eq('id',id);if(r.error)return msg('Delete failed: '+r.error.message,true);
 navigate(null);await load();
};
// Allow attaching the source box photograph to a newly AI-created item when exactly one is selected.
const st12OriginalAiOpen=$('#aiOpen').onclick;
$('#aiOpen').onclick=()=>{st12OriginalAiOpen();st12AddAiPhotoChoice();};
function st12AddAiPhotoChoice(){
 if($('#st12AiAttach'))return;
 const label=node('label',' Attach analysed photograph to the new item (only if exactly one item is selected)');
 const cb=node('input');cb.type='checkbox';cb.id='st12AiAttach';cb.style.width='auto';label.prepend(cb);
 const move=node('label',' Move photograph from box instead of keeping a copy');const moveCb=node('input');moveCb.type='checkbox';moveCb.id='st12AiMove';moveCb.style.width='auto';move.prepend(moveCb);
 $('#aiReview').append(label,move);
}
const st12OldAiSave=$('#aiSave').onclick;
$('#aiSave').onclick=async()=>{
 if(!$('#st12AiAttach')?.checked)return st12OldAiSave();
 const checked=[...$('#aiRows').children].filter(row=>row.querySelector('input[type=checkbox]')?.checked);
 if(checked.length!==1)return aiStatus('Select exactly one AI suggestion to attach the photograph.');
 const boxId=$('#aiReview').dataset.boxId||active;
 const photoId=$('#aiPhoto').value;
 const photo=storagePhotos.find(p=>p.id===photoId&&p.storage_id===boxId);
 if(!photo)return aiStatus('Source photograph unavailable.');
 const fields=checked[0].querySelectorAll('input');const name=fields[1].value.trim();if(!name)return aiStatus('Enter an item name.');
 const existing=await db.from('inventory_items').select('name').eq('storage_id',boxId);if(existing.error)return aiStatus(existing.error.message);
 if(existing.data.some(x=>x.name.toLowerCase()===name.toLowerCase()))return aiStatus('Item already exists: '+name);
 const result=await db.from('inventory_items').insert({storage_id:boxId,name,quantity:fields[2].value.trim()||'1',notes:fields[3].value.trim()}).select('id').single();
 if(result.error)return aiStatus('Item not created: '+result.error.message);
 const itemId=result.data.id,newPath=householdId+'/'+boxId+'/items/'+itemId+'/'+crypto.randomUUID()+'.jpg';
 const copy=await db.storage.from('storage-photos').copy(photo.file_path,newPath);
 if(copy.error)return aiStatus('Item created, but photo copy failed: '+copy.error.message);
 const attached=await db.from('item_photos').insert({item_id:itemId,file_path:newPath});
 if(attached.error){await db.storage.from('storage-photos').remove([newPath]);return aiStatus('Item created, but photo attachment failed: '+attached.error.message);}
 if($('#st12AiMove')?.checked){const unlink=await db.from('storage_photos').delete().eq('id',photo.id);if(unlink.error)return aiStatus('Item saved with photo; box photo unlink failed: '+unlink.error.message);await db.storage.from('storage-photos').remove([photo.file_path]);}
 $('#aiDialog').close();await load();msg('AI item created with photograph.');
};
// Parent moves already use the Inside dropdown in Edit storage. The database parent guard prevents cycles and cross-area moves.
function st12InstallSort(){
 if($('#sortStorage'))return;
 const select=node('select');select.id='sortStorage';select.setAttribute('aria-label','Sort storage');
 select.add(new Option('Sort by name','name'));select.add(new Option('Sort by area','area'));
 select.onchange=()=>{const list=$('#cards');const rows=[...list.children];for(const card of rows){const title=card.querySelector('h3')?.textContent||'';const record=locations.find(x=>x.name===title);card.dataset.name=title;card.dataset.area=record?.area||'';}rows.sort((a,b)=>{const va=a.dataset[select.value]||a.querySelector('h3')?.textContent||'',vb=b.dataset[select.value]||b.querySelector('h3')?.textContent||'';return va.localeCompare(vb);});list.replaceChildren(...rows);};
 $('#typeFilter').after(select);
}
st12InstallSort();
