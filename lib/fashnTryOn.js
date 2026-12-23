import {readFile} from 'node:fs/promises';

const space = 'https://fashn-ai-fashn-vton-1-5.hf.space';
const api = space+'/gradio_api';
const categories = {top:'tops',bottom:'bottoms',dress:'one-pieces'};
const file = path=>({path,meta:{_type:'gradio.FileData'}});

export async function fashnTryOn(model,garments,signal) {
  const localFiles=['/images/'+model+'.jpg',...garments.map(item=>item.image).filter(image=>image.startsWith('/'))];
  const body=new FormData();
  for (const path of localFiles) {
    const bytes=await readFile(process.cwd()+'/public'+path);
    body.append('files',new Blob([bytes],{type:path.endsWith('.jpg')?'image/jpeg':'image/webp'}),path.split('/').at(-1));
  }
  const upload=await fetch(api+'/upload',{method:'POST',body,signal});
  if (!upload.ok) throw new Error('FASHN upload failed');
  const paths=await upload.json();
  if (!Array.isArray(paths) || paths.length!==localFiles.length) throw new Error('FASHN returned invalid files');
  const uploaded=new Map(localFiles.map((path,index)=>[path,file(paths[index])]));
  let person=uploaded.get(localFiles[0]);
  for (const garment of garments) {
    const local=uploaded.get(garment.image);
    const input=local || {...file(garment.image),url:garment.image};
    const response=await fetch(api+'/call/try_on',{
      method:'POST',headers:{'Content-Type':'application/json'},signal,
      body:JSON.stringify({data:[person,input,categories[garment.placement],local?'flat-lay':'model',20,1.5,42,true]}),
    });
    if (!response.ok) throw new Error('FASHN job failed');
    const {event_id}=await response.json();
    if (typeof event_id!=='string' || !/^[a-f0-9]+$/i.test(event_id)) throw new Error('FASHN returned an invalid job');
    const result=await fetch(api+'/call/try_on/'+event_id,{signal,cache:'no-store'});
    if (!result.ok) throw new Error('FASHN result unavailable');
    const event=(await result.text()).match(/event: complete\s+data: (.+)/);
    if (!event) throw new Error('FASHN did not complete the job');
    [person]=JSON.parse(event[1]);
    if (!person?.url || new URL(person.url).origin!==space) throw new Error('FASHN returned an invalid image');
  }
  return person.url;
}
