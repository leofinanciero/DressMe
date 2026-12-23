import {searchNike, searchShopping,targetBrands} from '../../../lib/brandSearch';

export async function GET(request) {
  const params=new URL(request.url).searchParams;
  const country=params.get('country') || 'MX';
  const query=(params.get('q') || '').trim();
  const brand=params.get('brand') || '';
  const language=params.get('language')==='en'?'en':'es';
  if (!/^[A-Z]{2}$/.test(country) || query.length>100 || (brand && !targetBrands.includes(brand))) {
    return Response.json({}, {status:400});
  }
  const useNike=(!brand || brand==='NIKE') && ['MX','US'].includes(country);
  const [nike,shopping]=await Promise.all([
    useNike?searchNike(country,query,request.signal):{items:[],state:'idle'},
    brand==='NIKE'&&useNike?{items:[],state:'idle'}:searchShopping(country,language,query,brand,request.signal),
  ]);
  const items=[...new Map([...shopping.items,...nike.items].map(item=>[item.id,item])).values()];
  return Response.json({items,nike:nike.state,shopping:shopping.state},{headers:{'Cache-Control':'no-store'}});
}
