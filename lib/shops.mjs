export const shops = [
  ['Alo Yoga','www.aloyoga.com',Array.from({length:7},(_,index)=>index===0?'?limit=100':`?limit=100&page=${index+1}`)],
  ['Taylor Stitch','www.taylorstitch.com'],
  ['Saint and Sofia','www.saintandsofia.com',['?limit=100'],'Mujer'],
  ['AYR','www.ayr.com',[''],'Mujer'],
];

export function normalize(products, [brand,host,,defaultGender]) {
  return products.flatMap(product => {
    const type = String(product.product_type || '').toLowerCase();
    const variants = product.variants.filter(v=>v.available && Number(v.price)>0);
    const image = product.images[0]?.src;
    if (!variants.length || !image?.startsWith('https://') || /accessories|bras|onesies|swimwear|bags|clogs|flats|shoes|sneakers/.test(type)) return [];
    let category = 'Playeras';
    let placement = 'top';
    if (/bottom|pants|jeans|denim|shorts|skirts|culottes/.test(type)) {
      category = 'Pantalones y Jeans';
      placement = 'bottom';
      if (/skirts|shorts/.test(type)) category = 'Faldas y shorts';
    } else if (/dress/.test(type)) {
      category = 'Vestidos';
      placement = 'dress';
    } else if (/outerwear|sweater|jacket|jumper|knitwear/.test(type)) category = 'Abrigos y Chamarras';
    else if (/woven|blouse|^shirts?$/.test(type)) category = 'Camisas y Blusas';
    return [{
      id:host+'-'+product.id, brand, name:product.title, category, placement, image,
      gender:type.startsWith('women')?'Mujer':type.startsWith('men')?'Hombre':defaultGender || 'Hombre',
      url:'https://'+host+'/products/'+product.handle,
      sizes:variants.map(v=>v.title), currency:'USD', price:Math.min(...variants.map(v=>Number(v.price))),
    }];
  });
}
