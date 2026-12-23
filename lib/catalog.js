export const categories = ['Abrigos y Chamarras', 'Camisas y Blusas', 'Playeras', 'Pantalones y Jeans', 'Vestidos', 'Calzado', 'Accesorios', 'Trajes'];

const rows = [
  ['Blazer oversize estructurado','ZARA',1699,0,'Mujer','XS S M L','Chocolate','top','blazer oversize'],
  ['Gabardina de corte clásico','MANGO',2699,0,'Mujer','XS S M L XL','Marfil','top','gabardina'],
  ['Playera de algodón premium','UNIQLO',549,2,'Unisex','XS S M L XL','Blanco','top','crew neck t-shirt'],
  ['Bolso de hombro Studio','MASSIMO DUTTI',2195,6,'Unisex','Única','Espresso','bag','bolso hombro'],
  ['Jeans wide leg','H&M',799,3,'Mujer','24 26 28 30 32','Azul','bottom','wide leg jeans'],
  ['Vestido midi satinado','ASOS',1299,4,'Mujer','XS S M L','Negro','dress','black satin midi dress'],
  ['Tenis retro de perfil bajo','NIKE',2099,5,'Unisex','23 24 25 26 27 28','Crema','shoes','retro tenis'],
  ['Lentes de sol aviador','FARFETCH',3299,6,'Unisex','Única','Dorado','eyes','aviator sunglasses'],
  ['Camisa Oxford relajada','PULL&BEAR',699,1,'Hombre','S M L XL','Azul','top','camisa oxford'],
  ['Pantalón de sastrería recto','ZARA',999,7,'Hombre','28 30 32 34 36','Negro','bottom','pantalón vestir'],
  ['Chamarra bomber utilitaria','H&M',1299,0,'Hombre','S M L XL','Oliva','top','bomber'],
  ['Gorra de algodón clásica','NIKE',599,6,'Unisex','Única','Arena','hat','gorra algodón'],
];

const retailReferences = [
  "https://www.zara.com/mx/es/blazer-oversize-cuello-contraste-p05030740.html",
  "https://shop.mango.com/mx/es/p/mujer/abrigos/gabardinas/trench-clasico-cinturon/37084795/08/00",
  "https://www.uniqlo.com/us/en/products/E422992-000/00?colorDisplayCode=00",
  "https://www.massimodutti.com/mx/bolso-de-hombro-de-piel-napa-l06977606?pelement=71535049",
  "https://www2.hm.com/es_mx/productpage.1308115009.html",
  "https://www.asos.com/asos-design/asos-design-satin-midi-dress-in-black/prd/205745756",
  "https://www.nike.com/mx/t/tenis-con-detalles-reflejantes-v2k-run-FfdzNz/FD0736-119",
  "https://www.farfetch.com/mx/shopping/men/ray-ban-aviator-sunglasses-item-11091342.aspx",
  null,
  "https://www.zara.com/mx/es/pantalon-regular-fit-traje-p01081888.html",
  "https://www2.hm.com/es_mx/productpage.1311039001.html",
  "https://www.nike.com/mx/t/cappello-club-unstructured-futura-wash-b1sDph/FB5368-297"
];

export const demoCatalog = rows.map(([name, brand, price, category, gender, sizes, color, placement, query], i) => ({
  id: String(i + 1), name, brand, price, currency:'MXN', category: categories[category], gender, color, placement, query,
  sizes: sizes.split(' '), image: '/images/item-' + (i + 1) + '.webp',
  cutout: '/images/cutout-' + (i + 1) + '.webp',
  previousPrice: [2, 4, 6, 9].includes(i) ? Math.round(price * 1.2) : undefined,
  demo: true, reference:retailReferences[i],
}));
