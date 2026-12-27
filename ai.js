'use strict';
const aiStatus = text => { $('#aiStatus').textContent=text; };
$('#aiOpen').onclick = () => {
  const boxId=active;
  if(!boxId)return;
  const photos=storagePhotos.filter(p=>p.storage_id===boxId);
  const select=$('#aiPhoto');select.replaceChildren();
  photos.forEach((p,i)=>select.add(new Option('Photograph '+(i+1),p.id)));
  $('#aiReview').classList.add('hidden');$('#aiRows').replaceChildren();
  $('#aiAnalyse').disabled=!photos.length;
  aiStatus(photos.length?'Choose a photograph, then analyse.':'Upload a box photograph first, then return here.');
  $('#aiDialog').showModal();
};
$('#aiClose').onclick=()=>$('#aiDialog').close();
$('#aiAnalyse').onclick=async()=>{
  const boxId=active,photoId=$('#aiPhoto').value,btn=$('#aiAnalyse');
  if(!boxId||!photoId)return;
  btn.disabled=true;$('#aiReview').classList.add('hidden');aiStatus('Analysing photograph…');
  try{
    const {data,error}=await db.functions.invoke('analyse-box-photo',{body:{boxId,photoId}});
    if(error){let detail=error.message;try{const body=await error.context?.json();detail=body?.error||detail;}catch{}throw Error(detail);}
    if(data?.error)throw Error(data.error);
    const rows=$('#aiRows');rows.replaceChildren();
    for(const x of (data?.items||[]).slice(0,30)){
      const row=node('div');row.className='ai-row';
      const check=node('input');check.type='checkbox';check.checked=true;check.setAttribute('aria-label','Include item');
      const name=node('input');name.value=String(x.name||'');name.maxLength=120;name.setAttribute('aria-label','Item name');
      const quantity=node('input');quantity.value=String(x.quantity||'1');quantity.maxLength=30;quantity.className='ai-quantity';quantity.setAttribute('aria-label','Quantity');
      const notes=node('input');notes.value=String(x.notes||'');notes.maxLength=300;notes.className='ai-notes';notes.placeholder='Notes';notes.setAttribute('aria-label','Notes');
      row.append(check,name,quantity,notes);rows.append(row);
    }
    $('#aiReview').classList.toggle('hidden',!rows.children.length);
    aiStatus(rows.children.length+' suggestions. Review before saving.');
  }catch(e){aiStatus('Analysis failed: '+e.message);}finally{btn.disabled=false;}
};
$('#aiSave').onclick=async()=>{
  const btn=$('#aiSave'),boxId=active;btn.disabled=true;
  try{
    if(!locations.some(x=>x.id===boxId))throw Error('Box no longer selected.');
    const existing=await db.from('inventory_items').select('name').eq('storage_id',boxId);
    if(existing.error)throw existing.error;
    const names=new Set(existing.data.map(x=>x.name.trim().toLowerCase()));const entries=[];
    for(const row of $('#aiRows').children){
      const [check,name,qty,notes]=row.querySelectorAll('input');if(!check.checked)continue;
      const value=name.value.trim();if(!value)continue;
      if(names.has(value.toLowerCase()))throw Error('Duplicate item: '+value+'. Untick or rename it.');
      names.add(value.toLowerCase());entries.push({storage_id:boxId,name:value,quantity:qty.value.trim()||'1',notes:notes.value.trim()});
    }
    if(!entries.length)throw Error('No new items selected.');
    const result=await db.from('inventory_items').insert(entries);if(result.error)throw result.error;
    $('#aiDialog').close();await load();msg(entries.length+' AI-reviewed items saved.');
  }catch(e){aiStatus('Save failed: '+e.message);}finally{btn.disabled=false;}
};
init();
