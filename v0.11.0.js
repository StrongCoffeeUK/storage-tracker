/* Storage Tracker v0.11.0 additive update. Load after app.js and photos.js. */
'use strict';
const previousDetail_v011=detail;
detail=function(){
  previousDetail_v011();
  const host=$('#detail');
  let section=$('#childStorageSection');
  if(!section){section=node('section');section.id='childStorageSection';section.className='card';const itemCard=$('#items')?.closest('.card');if(itemCard)host.insertBefore(section,itemCard);else host.append(section);}
  section.replaceChildren();
  const children=locations.filter(l=>l.parent_id===active).sort((a,b)=>a.name.localeCompare(b.name));
  if(!children.length){section.classList.add('hidden');return;}
  section.classList.remove('hidden');
  const heading=node('h3','Child storage ('+children.length+')');
  const toggle=node('label',' Show items within child locations');
  const checkbox=node('input');checkbox.type='checkbox';checkbox.style.width='auto';checkbox.style.margin='0 8px';
  toggle.prepend(checkbox);
  const list=node('div');
  function draw(){list.replaceChildren();for(const child of children){
    const card=node('article');card.className='card';
    const count=items.filter(i=>i.storage_id===child.id).length;
    card.append(node('strong',child.name),node('p',child.type+' · '+(child.position||child.area)+' · '+count+' item(s)'),button('Open',()=>navigate(child.id)));
    if(checkbox.checked){const ul=node('ul');for(const i of items.filter(i=>i.storage_id===child.id))ul.append(node('li',i.name+(i.quantity?' · '+i.quantity:'')));if(!ul.children.length)ul.append(node('li','No items recorded'));card.append(ul);}
    list.append(card);
  }}
  checkbox.onchange=draw;section.append(heading,toggle,list);draw();
};
storageEditor=function(l,defaultParent=null){
  const blocked=new Set();if(l){blocked.add(l.id);let changed=true;while(changed){changed=false;for(const x of locations){if(x.parent_id&&blocked.has(x.parent_id)&&!blocked.has(x.id)){blocked.add(x.id);changed=true;}}}}
  const parentOptions=[{label:'No parent (top level)',value:''},...locations.filter(x=>!blocked.has(x.id)).sort((a,b)=>storagePath(a).localeCompare(storagePath(b))).map(x=>({label:x.area+' / '+storagePath(x),value:x.id}))];
  const areaNames=[...new Set(['Garage','Loft',...locations.map(x=>x.area).filter(Boolean),l?.area].filter(Boolean))].sort();
  const newAreaValue='__new_area__';
  editor(l?'Edit storage':'Add storage',[
    {key:'name',label:'Name',value:l?.name,required:true},
    {key:'type',label:'Type',value:l?.type||'Box',options:['Box','Shelf','Bag','Crate']},
    {key:'area',label:'Area',value:l?.area||locations.find(x=>x.id===defaultParent)?.area||'Loft',options:[...areaNames.map(x=>({label:x,value:x})),{label:'+ Add new area...',value:newAreaValue}]},
    {key:'parent_id',label:'Inside (parent box or shelf)',value:l?.parent_id||defaultParent||'',options:parentOptions},
    {key:'position',label:'Position',value:l?.position},
    {key:'notes',label:'Notes',value:l?.notes,multi:true}
  ],async v=>{
    if(v.area===newAreaValue)throw Error('Please choose or create an area.');
    const parent=locations.find(x=>x.id===v.parent_id);
    if(v.parent_id&&!parent)throw Error('Select a valid parent.');
    if(parent&&parent.area!==v.area)throw Error('Parent and child must have the same area.');
    v.parent_id=v.parent_id||null;
    const r=l?await db.from('storage_locations').update(v).eq('id',l.id):await db.from('storage_locations').insert({...v,user_id:user.id,household_id:householdId});
    if(r.error)throw r.error;
  });
  const select=$('#fields select[name="area"]');
  select.addEventListener('change',()=>{
    if(select.value!==newAreaValue)return;
    const entered=prompt('Name of new area (e.g. Shed):');
    const name=(entered||'').trim();
    if(!name){select.value=l?.area||locations.find(x=>x.id===defaultParent)?.area||'Loft';return;}
    if(name.length>80){msg('Area name must be 80 characters or fewer.',true);select.value=l?.area||'Loft';return;}
    const existing=[...select.options].find(o=>o.value.toLowerCase()===name.toLowerCase());
    if(existing){select.value=existing.value;return;}
    const option=new Option(name,name);select.add(option,select.options.length-1);select.value=name;
  });
};
