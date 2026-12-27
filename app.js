

'use strict';
const $ = s => document.querySelector(s);
const visible = (s,v) => $(s).classList.toggle('hidden',!v);
const msg = (s,bad=false) => { const x=$('#status'); x.textContent=s; x.style.color=bad?'#a52d44':'#176a83'; };
const node = (tag,text) => { const e=document.createElement(tag); if(text!==undefined)e.textContent=text; return e; };
const button = (t,fn,cls='alt') => { const b=node('button',t); b.type='button'; b.className=cls; b.onclick=fn; return b; };
const configKey='storage-tracker-cloud-config';
let db,user,householdId,locations=[],items=[],storagePhotos=[],itemPhotos=[],active=null,saveEditor;
const requestedBox=new URLSearchParams(location.search).get('box');
let selection=null,pendingTarget=null,previewUrls=[],galleryUrls=[],busy=false,viewToken=0;
function config(){try{return JSON.parse(localStorage.getItem(configKey));}catch{return null;}}
async function init(){const c=config();visible('#setup',!c);visible('#login',false);visible('#app',false);if(!c)return;
 try{if(!window.supabase)throw Error('Supabase library unavailable');db=window.supabase.createClient(c.url,c.key);const {data,error}=await db.auth.getSession();if(error)throw error;user=data.session?.user;await screen();}
 catch(e){msg(e.message,true);visible('#setup',true);}}
async function screen(){visible('#setup',false);visible('#login',!user);visible('#app',!!user);if(user){$('#identity').textContent=user.email;await load();}else msg('Sign in to continue.');}
$('#connect').onclick=()=>{const url=$('#url').value.trim(),key=$('#key').value.trim();if(!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(url)||!key||key.startsWith('sb_secret_'))return msg('Enter a valid URL and publishable key.',true);localStorage.setItem(configKey,JSON.stringify({url,key}));init();};
$('#change').onclick=()=>{localStorage.removeItem(configKey);init();};
$('#signIn').onclick=async()=>{const {data,error}=await db.auth.signInWithPassword({email:$('#email').value.trim(),password:$('#password').value});if(error)return msg(error.message,true);user=data.user;$('#password').value='';await screen();};
$('#signOut').onclick=async()=>{await db.auth.signOut();user=null;active=null;await screen();};
async function load(){try{
 const m=await db.from('household_members').select('household_id,role').eq('user_id',user.id);if(m.error)throw m.error;if(!m.data.length)throw Error('No household membership for this account');householdId=m.data[0].household_id;
 const h=await db.from('households').select('name').eq('id',householdId).maybeSingle();if(h.error)throw h.error;if(!h.data)throw Error('Household record not visible. Check household RLS policy.');$('#household').textContent='Household: '+h.data.name+' · '+m.data[0].role;
 const [a,b,c,d]=await Promise.all([
 db.from('storage_locations').select('*').eq('household_id',householdId),
 db.from('inventory_items').select('*,storage_locations!inner(household_id)').eq('storage_locations.household_id',householdId),
 db.from('storage_photos').select('*,storage_locations!inner(household_id)').eq('storage_locations.household_id',householdId),
 db.from('item_photos').select('*,inventory_items!inner(storage_id,storage_locations!inner(household_id))').eq('inventory_items.storage_locations.household_id',householdId)]);
 for(const x of [a,b,c,d])if(x.error)throw x.error;locations=a.data;items=b.data;storagePhotos=c.data;itemPhotos=d.data;
 if(requestedBox){
   if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestedBox))throw Error('Invalid box link.');
   if(!locations.some(x=>x.id===requestedBox))throw Error('Box not found or you do not have access.');
   active=requestedBox;
 }
 msg('Inventory loaded.');render();
 }catch(e){msg('Loading failed: '+e.message,true);}}
$('#refresh').onclick=load;
function storagePath(l){const names=[l.name],seen=new Set([l.id]);let current=l;while(current.parent_id){const parent=locations.find(x=>x.id===current.parent_id);if(!parent||seen.has(parent.id))break;names.unshift(parent.name);seen.add(parent.id);current=parent;}return names.join(' / ');}
function storageDepth(l){let n=0,current=l;const seen=new Set([l.id]);while(current.parent_id){const parent=locations.find(x=>x.id===current.parent_id);if(!parent||seen.has(parent.id))break;seen.add(parent.id);current=parent;n++;}return n;}
function render(){viewToken++;galleryUrls.forEach(URL.revokeObjectURL);galleryUrls=[];visible('#home',!active);visible('#detail',!!active);if(active)return detail();
 const area=$('#areaFilter'),prev=area.value;area.replaceChildren(new Option('All areas',''));[...new Set(locations.map(x=>x.area))].sort().forEach(x=>area.add(new Option(x,x)));area.value=prev;
 const q=$('#search').value.toLowerCase(),type=$('#typeFilter').value,cards=$('#cards');cards.replaceChildren();
 for(const l of locations.slice().sort((x,y)=>(x.area+'|'+storagePath(x)).localeCompare(y.area+'|'+storagePath(y))).filter(x=>(!area.value||x.area===area.value)&&(!type||x.type===type)&&[x.name,x.area,x.position,...items.filter(i=>i.storage_id===x.id).map(i=>i.name)].join(' ').toLowerCase().includes(q))){const c=node('article');c.className='card';c.style.borderLeft=(3+Math.min(storageDepth(l),6)*3)+'px solid #176a83';c.append(node('h3',l.name),node('p',l.type+' · '+l.area+' · '+storagePath(l)+(l.position?' · '+l.position:'')),button('View',()=>{active=l.id;render();}));cards.append(c);}}
function detail(){const l=locations.find(x=>x.id===active);if(!l){active=null;render();return;}
 $('#storageName').textContent=l.name;$('#storageInfo').textContent=l.type+' · '+l.area+' · '+storagePath(l)+(l.position?' · '+l.position:'');$('#storageNotes').textContent=l.notes||'';
 drawPhotos(storagePhotos.filter(p=>p.storage_id===active),'storage_photos',$('#storagePhotos'));
 const ul=$('#items');ul.replaceChildren();for(const i of items.filter(x=>x.storage_id===active)){
 const li=node('li');li.append(node('strong',i.name+' · '+(i.quantity||'')),node('p',i.notes||''),button('Edit',()=>itemEditor(i)),button('Choose photos',()=>choose('item',i.id)),button('📷 Take photo',()=>choose('item',i.id,true)),button('Delete',async()=>{if(itemPhotos.some(p=>p.item_id===i.id))return msg('Delete item photos first.',true);if(!confirm('Delete item?'))return;const r=await db.from('inventory_items').delete().eq('id',i.id);if(r.error)msg(r.error.message,true);else load();},'danger'));
 const gallery=node('div');gallery.className='photos';li.append(gallery);ul.append(li);drawPhotos(itemPhotos.filter(p=>p.item_id===i.id),'item_photos',gallery);}}
function editor(title,fields,fn){$('#formTitle').textContent=title;$('#fields').replaceChildren();for(const f of fields){const label=node('label',f.label),input=node(f.options?'select':f.multi?'textarea':'input');input.name=f.key;input.required=!!f.required;if(f.options)f.options.forEach(x=>input.add(typeof x==='string'?new Option(x,x):new Option(x.label,x.value)));input.value=f.value||'';label.append(input);$('#fields').append(label);}saveEditor=fn;$('#editor').showModal();}
$('#cancel').onclick=()=>$('#editor').close();$('#form').onsubmit=async e=>{e.preventDefault();try{await saveEditor(Object.fromEntries(new FormData(e.target)));$('#editor').close();await load();}catch(err){msg(err.message,true);}};
function storageEditor(l,defaultParent=null){
 const blocked=new Set();if(l){blocked.add(l.id);let changed=true;while(changed){changed=false;for(const x of locations){if(x.parent_id&&blocked.has(x.parent_id)&&!blocked.has(x.id)){blocked.add(x.id);changed=true;}}}}
 const options=[{label:'No parent (top level)',value:''},...locations.filter(x=>!blocked.has(x.id)).sort((x,y)=>storagePath(x).localeCompare(storagePath(y))).map(x=>({label:x.area+' / '+storagePath(x),value:x.id}))];
 editor(l?'Edit storage':'Add storage',[{key:'name',label:'Name',value:l?.name,required:true},{key:'type',label:'Type',value:l?.type||'Box',options:['Box','Shelf']},{key:'area',label:'Area',value:l?.area||locations.find(x=>x.id===defaultParent)?.area||'Loft',required:true},{key:'parent_id',label:'Inside (parent box or shelf)',value:l?.parent_id||defaultParent||'',options},{key:'position',label:'Position',value:l?.position},{key:'notes',label:'Notes',value:l?.notes,multi:true}],async v=>{
  const parent=locations.find(x=>x.id===v.parent_id);if(v.parent_id&&!parent)throw Error('Select a valid parent.');if(parent&&parent.area!==v.area)throw Error('Parent and child must have the same area. Change the area first.');
  v.parent_id=v.parent_id||null;
  const r=l?await db.from('storage_locations').update(v).eq('id',l.id):await db.from('storage_locations').insert({...v,user_id:user.id,household_id:householdId});if(r.error)throw r.error;
 });
}
function itemEditor(i){editor(i?'Edit item':'Add item',[{key:'name',label:'Name',value:i?.name,required:true},{key:'quantity',label:'Quantity',value:i?.quantity},{key:'notes',label:'Notes',value:i?.notes,multi:true}],async v=>{const r=i?await db.from('inventory_items').update(v).eq('id',i.id):await db.from('inventory_items').insert({...v,storage_id:active});if(r.error)throw r.error;});}
$('#newStorage').onclick=()=>storageEditor();$('#editStorage').onclick=()=>storageEditor(locations.find(l=>l.id===active));$('#newItem').onclick=()=>itemEditor();$('#newChild').onclick=()=>storageEditor(null,active);$('#printLabel').onclick=()=>{location.href='./labels.html?box='+encodeURIComponent(active);};
$('#deleteStorage').onclick=async()=>{if(locations.some(x=>x.parent_id===active))return msg('Move or delete child storage first.',true);if(storagePhotos.some(p=>p.storage_id===active)||items.some(i=>i.storage_id===active&&itemPhotos.some(p=>p.item_id===i.id)))return msg('Delete photographs first.',true);if(!confirm('Delete storage and its items?'))return;const r=await db.from('storage_locations').delete().eq('id',active);if(r.error)msg(r.error.message,true);else{active=null;load();}};
$('#back').onclick=()=>{active=null;render();};$('#search').oninput=render;$('#areaFilter').onchange=render;$('#typeFilter').onchange=render;
