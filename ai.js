'use strict';
const aiStatus = text => { $('#aiStatus').textContent=text; };
let aiBusy=false;
$('#aiOpen').onclick=()=>{const photos=storagePhotos.filter(p=>p.storage_id===active);const sel=$('#aiPhoto');sel.replaceChildren();photos.forEach((p,i)=>sel.add(new Option('Photograph '+(i+1),p.id)));$('#aiAnalyse').disabled=!photos.length;$('#aiReview').classList.add('hidden');$('#aiRows').replaceChildren();aiStatus(photos.length?'Choose a photograph or take a new one.':'No stored photographs yet. Take a new one to analyse.');$('#aiDialog').showModal();};
$('#aiClose').onclick=()=>{if(!aiBusy)$('#aiDialog').close();};
$('#aiCapture').onclick=()=>{if(!aiBusy){$('#aiCamera').value='';$('#aiCamera').click();}};
$('#aiCamera').onchange=async e=>{const file=e.target.files?.[0];if(!file||aiBusy)return;aiBusy=true;$('#aiCapture').disabled=true;$('#aiAnalyse').disabled=true;try{
 aiStatus('Preparing and uploading camera photograph…');const prepared=await prepareImage(file);const path=householdId+'/'+active+'/'+crypto.randomUUID()+'.jpg';
 const up=await db.storage.from('storage-photos').upload(path,prepared.blob,{contentType:'image/jpeg',upsert:false});if(up.error)throw up.error;
 const record=await db.from('storage_photos').insert({storage_id:active,file_path:path}).select('id').single();if(record.error){await db.storage.from('storage-photos').remove([path]);throw record.error;}
 await analyseBoxPhoto(record.data.id);
 await load();
 }catch(err){aiStatus('Camera analysis failed: '+err.message);}finally{aiBusy=false;$('#aiCapture').disabled=false;$('#aiAnalyse').disabled=false;}};
$('#aiAnalyse').onclick=async()=>{if(aiBusy||!$('#aiPhoto').value)return;aiBusy=true;$('#aiCapture').disabled=true;$('#aiAnalyse').disabled=true;try{await analyseBoxPhoto($('#aiPhoto').value);}finally{aiBusy=false;$('#aiCapture').disabled=false;$('#aiAnalyse').disabled=false;}};
async function analyseBoxPhoto(photoId){$('#aiReview').classList.add('hidden');aiStatus('Gemini is analysing the photograph…');try{
 const {data,error}=await db.functions.invoke('analyse-box-photo',{body:{boxId:active,photoId}});
 if(error){let message=error.message;try{const payload=await error.context?.json();message=payload?.error||message;}catch{}throw Error(message);}
 if(data?.error)throw Error(data.error);const rows=$('#aiRows');rows.replaceChildren();for(const item of (data?.items||[]).slice(0,30)){
 const row=node('div');row.className='ai-row';const check=node('input');check.type='checkbox';check.checked=true;check.setAttribute('aria-label','Include suggestion');
 const name=node('input');name.value=String(item.name||'');name.maxLength=120;name.setAttribute('aria-label','Item name');
 const qty=node('input');qty.value=String(item.quantity||'1');qty.maxLength=30;qty.className='ai-quantity';qty.setAttribute('aria-label','Quantity');
 const notes=node('input');notes.value=String(item.notes||'');notes.maxLength=300;notes.className='ai-notes';notes.placeholder='Notes';notes.setAttribute('aria-label','Notes');row.append(check,name,qty,notes);rows.append(row);
 }$('#aiReview').classList.toggle('hidden',!rows.children.length);aiStatus(rows.children.length+' suggestions. Check and edit before saving.');
 }catch(e){aiStatus('Analysis failed: '+e.message);}}
$('#aiSave').onclick=async()=>{const btn=$('#aiSave');btn.disabled=true;try{const boxId=active;const old=await db.from('inventory_items').select('name').eq('storage_id',boxId);if(old.error)throw old.error;const known=new Set(old.data.map(x=>x.name.trim().toLowerCase()));const entries=[];for(const row of $('#aiRows').children){const [check,name,qty,notes]=row.querySelectorAll('input');if(!check.checked)continue;const n=name.value.trim();if(!n)continue;if(known.has(n.toLowerCase()))throw Error('Duplicate: '+n+'. Untick or rename it.');known.add(n.toLowerCase());entries.push({storage_id:boxId,name:n,quantity:qty.value.trim()||'1',notes:notes.value.trim()});}if(!entries.length)throw Error('No new items selected.');const result=await db.from('inventory_items').insert(entries);if(result.error)throw result.error;$('#aiDialog').close();await load();msg(entries.length+' approved items added.');}catch(e){aiStatus('Save failed: '+e.message);}finally{btn.disabled=false;}};
