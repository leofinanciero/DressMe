import {readFile} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {fashnTryOn} from '../../../lib/fashnTryOn';
import {demoCatalog} from '../../../lib/catalog';

// Configura REPLICATE_API_TOKEN únicamente en .env.local.
const version = '0513734a452173b8173e907e3a59d19a36266e55b48528559432bd21c7d7e985';
const categories = {top:'upper_body',bottom:'lower_body',dress:'dresses'};
const endpoint = 'https://api.replicate.com/v1/predictions';
export const maxDuration = 300;
export function GET() {
  return Response.json({enabled:true, savedEnabled:Boolean(process.env.REPLICATE_API_TOKEN)});
}
async function localImage(path) {
  const bytes = await readFile(process.cwd()+'/public'+path);
  const type = path.endsWith('jpg')?'jpeg':'webp';
  return 'data:image/'+type+';base64,'+bytes.toString('base64');
}
async function predict(input,signal) {
  const headers = {Authorization:'Bearer '+process.env.REPLICATE_API_TOKEN,'Content-Type':'application/json'};
  let response = await fetch(endpoint,{method:'POST',headers,signal,body:JSON.stringify({version,input})});
  while (response.ok) {
    const job = await response.json();
    if (job.status==='succeeded' && /^https:\/\//.test(job.output)) return job.output;
    if (!['starting','processing'].includes(job.status)) break;
    await delay(2000,undefined,{signal});
    response = await fetch(endpoint+'/'+encodeURIComponent(job.id),{headers,signal,cache:'no-store'});
  }
  throw new Error();
}
export async function POST(request) {
  const invalid = ()=>Response.json({error:'Selección inválida.'},{status:400});
  const data = await request.json().catch(()=>null);
  if (!Array.isArray(data?.garments) || !data.garments.length || data.garments.length>2) return invalid();
  const {model,photo,garments} = data;
  if (model==='saved') {
    if (typeof photo!=='string' || photo.length>2500000 || !/^data:image\/jpeg;base64,/.test(photo)) return invalid();
  } else if (!['male','female'].includes(model)) return invalid();
  for (const item of garments) {
    if (!Object.hasOwn(categories,item?.placement) || typeof item.name!=='string' ||
      !(demoCatalog.some(d=>d.image===item.image) || /^https:\/\//.test(item.image))) return invalid();
  }
  if (model!=='saved') {
    try {
      const signal=AbortSignal.any([request.signal,AbortSignal.timeout(150000)]);
      const image=await fashnTryOn(model,garments,signal);
      return Response.json({image,mode:'ai',provider:'fashn'});
    } catch {
      return Response.json({mode:'simulation'});
    }
  }
  if (!process.env.REPLICATE_API_TOKEN) return Response.json({mode:'simulation'});
  try {
    let image = model==='saved'?photo:await localImage('/images/'+model+'.jpg');
    const signal = AbortSignal.any([request.signal,AbortSignal.timeout(260000)]);
    for (const item of garments) {
      const garment = item.image.startsWith('/')?await localImage(item.image):item.image;
      image = await predict({human_img:image,garm_img:garment,garment_des:item.name,
        category:categories[item.placement],crop:true},signal);
    }
    return Response.json({image,mode:'ai',provider:'replicate'});
  } catch {
    return Response.json({error:'Replicate no completó el look. Revisa tu token, saldo e imágenes.'},{status:502});
  }
}
