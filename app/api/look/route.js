export async function POST(request) {
  // Si cuentas con un curador de IA, configura LOOK_API_URL y LOOK_API_KEY en .env.local.
  const {LOOK_API_URL, LOOK_API_KEY} = process.env;
  if (!LOOK_API_URL) return Response.json({ids:[]});
  try {
    const {items, temperature, country, day} = await request.json();
    if (!Array.isArray(items) || items.length > 48 || !/^[A-Z]{2}$/.test(country)
      || typeof day !== 'string' || (temperature !== null && !Number.isFinite(temperature))) {
      return Response.json({error:'Solicitud inválida.'},{status:400});
    }
    const allowed = new Set(items.map(item=>item.id));
    const upstream = await fetch(LOOK_API_URL,{
      method:'POST',
      headers:{'Content-Type':'application/json',...(LOOK_API_KEY && {Authorization:'Bearer ' + LOOK_API_KEY})},
      body:JSON.stringify({items, temperature, country, day}),
      signal:AbortSignal.timeout(10000),
    });
    if (!upstream.ok) return Response.json({ids:[]});
    const {ids} = await upstream.json();
    return Response.json({ids:Array.isArray(ids) ? [...new Set(ids.filter(id=>allowed.has(id)))].slice(0,4) : []});
  } catch {
    return Response.json({ids:[]});
  }
}
