'use strict';
async function drawPhotos(rows,table,container){container.replaceChildren();const token=viewToken;for(const p of rows){const card=node('div');card.className='photo';const img=node('img');img.alt='Storage photo';card.append(img,button('Delete',()=>deletePhoto(p,table),'danger'));container.append(card);
 const {data,error}=await db.storage.from('storage-photos').download(p.file_path);if(token!==viewToken)return;if(error){card.append(node('small','Photo unavailable: '+error.message));continue;}
 const url=URL.createObjectURL(data);galleryUrls.push(url);img.src=url;img.onclick=()=>{$('#largePhoto').src=url;$('#viewer').showModal();};}}
$('#closeViewer').onclick=()=>$('#viewer').close();
function choose(kind,id,camera=false){if(busy)return;pendingTarget={kind,id,storageId:active,householdId};const input=$(camera?'#camera':'#gallery');input.value='';input.click();}
$('#storageGallery').onclick=()=>choose('storage',active);$('#storageCamera').onclick=()=>choose('storage',active,true);
for(const selector of ['#camera','#gallery'])$(selector).addEventListener('change',e=>{const files=Array.from(e.target.files||[]).slice(0,10);if(!files.length)return;
 selection={files,target:{...pendingTarget}};previewUrls.forEach(URL.revokeObjectURL);previewUrls=[];const box=$('#previews');box.replaceChildren();
 for(const f of files){const url=URL.createObjectURL(f);previewUrls.push(url);const wrap=node('div');wrap.className='photo';const img=node('img');img.src=url;img.alt='Selected photo preview';wrap.append(img,node('small',f.name||'Camera photo'));box.append(wrap);}
 $('#uploadTargetName').textContent=selection.target.kind==='item'?'Individual item':'Box or shelf';$('#uploadFeedback').textContent=files.length+' selected. Tap Upload photograph(s) to save.';$('#uploadProgress').value=0;$('#uploader').showModal();});
function closeUpload(){if(busy)return;$('#uploader').close();selection=null;previewUrls.forEach(URL.revokeObjectURL);previewUrls=[];$('#gallery').value='';$('#camera').value='';}
$('#cancelUpload').onclick=closeUpload;
// Robust image handling: decode when possible, otherwise upload an original JPEG without conversion.
async function prepareImage(file){
 if(!file.size||file.size>20*1024*1024)throw Error('Image is empty or exceeds 20 MB');
 const name=(file.name||'').toLowerCase();const jpeg=file.type==='image/jpeg'||/\.(jpg|jpeg)$/.test(name);
 let image=null,cleanup=()=>{},errors=[];
 try{if(typeof createImageBitmap==='function'){image=await createImageBitmap(file);cleanup=()=>image.close();}}catch(e){errors.push('Bitmap decoder: '+e.message);}
 if(!image){const url=URL.createObjectURL(file);try{image=await new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Browser image decoder failed'));im.src=url;});}catch(e){errors.push(e.message);}finally{URL.revokeObjectURL(url);}}
 if(image){try{const w=image.width||image.naturalWidth,h=image.height||image.naturalHeight;if(!w||!h)throw Error('Invalid image dimensions');const scale=Math.min(1,1600/Math.max(w,h)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('JPEG conversion returned no data')),'image/jpeg',.78));if(blob.type==='image/jpeg')return {blob,note:'Resized JPEG'};errors.push('JPEG encoder unavailable');}catch(e){errors.push('Conversion: '+e.message);}finally{cleanup();}}
 if(jpeg){return {blob:file,note:'Original JPEG uploaded without resizing'};}
 throw Error('Could not process this image. '+errors.join('; '));
}
$('#confirmUpload').onclick=async()=>{if(!selection||busy)return;busy=true;$('#confirmUpload').disabled=true;$('#cancelUpload').disabled=true;const {files,target}=selection;let completed=0;const errors=[];
 try{for(let i=0;i<files.length;i++){try{$('#uploadFeedback').textContent='Preparing photo '+(i+1)+' of '+files.length;const prepared=await prepareImage(files[i]);const path=target.householdId+'/'+target.storageId+(target.kind==='item'?'/items/'+target.id:'')+'/'+crypto.randomUUID()+'.jpg';$('#uploadFeedback').textContent='Uploading photo '+(i+1)+' of '+files.length+' ('+prepared.note+')';
 const upload=await db.storage.from('storage-photos').upload(path,prepared.blob,{contentType:'image/jpeg',upsert:false});if(upload.error)throw upload.error;
 const table=target.kind==='item'?'item_photos':'storage_photos',record=target.kind==='item'?{item_id:target.id,file_path:path}:{storage_id:target.id,file_path:path};const inserted=await db.from(table).insert(record);if(inserted.error){await db.storage.from('storage-photos').remove([path]);throw inserted.error;}completed++;
 }catch(err){errors.push((files[i].name||'Photo')+': '+err.message);}$('#uploadProgress').value=Math.round((i+1)/files.length*100);}
 $('#uploadFeedback').textContent=completed+' uploaded.'+(errors.length?'\nErrors: '+errors.join('\n'):'');if(completed){await load();msg(completed+' photo(s) uploaded successfully.');}if(errors.length)msg('Photo upload issue: '+errors.join('; '),true);
 }catch(err){$('#uploadFeedback').textContent='Upload failed: '+err.message;msg(err.message,true);}finally{busy=false;$('#confirmUpload').disabled=false;$('#cancelUpload').disabled=false;if(completed&&!errors.length)closeUpload();}};
async function deletePhoto(p,table){if(!confirm('Delete photograph?'))return;const r=await db.storage.from('storage-photos').remove([p.file_path]);if(r.error)return msg(r.error.message,true);const d=await db.from(table).delete().eq('id',p.id);if(d.error)return msg(d.error.message,true);await load();}
