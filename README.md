# DressMe

DressMe es un probador virtual y catálogo de moda en español. Se ejecuta como aplicación web responsiva con Next.js, React y Tailwind CSS.

## Ejecutar

Requiere Node.js 22 o posterior.

```sh
pnpm install
pnpm dev
```

Abre [DressMe](http://localhost:3000). Para producción, ejecuta `pnpm build` y luego `pnpm start`. La ubicación requiere HTTPS fuera de localhost y permiso del dispositivo.

## Qué incluye

- Catálogo de 12 prendas ilustrativas y prendas de Alo Yoga, Taylor Stitch, Saint and Sofia y AYR, filtros, orden por precio y comparación de hasta cuatro prendas.
- Detalle de cada prenda, enlaces a la tienda, historial, clóset y rebajas de muestra.
- Personajes de mujer y hombre con botón Random y opción de reutilizar una foto corporal guardada previamente, armado de looks y comparativa Antes/Después. La simulación permite ajustar posición y escala.
- Descubrimiento con gestos, botones y teclas de flecha. Racha diaria, puntos y paletas desbloqueables.
- Preferencias de lectura, tema, visitas, historial, foto y combinaciones persistentes en el navegador. Una pestaña recién abierta cuenta como una visita. Recargar la misma pestaña conserva la sesión.
- Look del día por reglas de temperatura con ubicación opcional. La app consulta Open-Meteo con coordenadas redondeadas cuando la persona solicita adaptar el look al clima.

El catálogo consulta los feeds de productos en USD, reutiliza los resultados hasta un minuto y filtra localmente. El selector ES/EN guarda el idioma en el navegador. Los títulos de las prendas se conservan tal como los publica la tienda. Si fallan, se usa la copia de respaldo. Las demás marcas tienen enlaces de búsqueda. El catálogo ilustrativo usa imágenes ilustrativas generadas, precios y tallas de muestra. Los enlaces abren un producto similar cuando hay una ficha de referencia para el mercado o una búsqueda de la tienda. La disponibilidad, la entrega y el precio final se consultan en la tienda. Las monedas provienen de [Unicode CLDR](https://github.com/unicode-org/cldr-json/blob/main/cldr-json/cldr-core/supplemental/currencyData.json) y las conversiones usan una [tabla de referencia de ExchangeRate-API](https://www.exchangerate-api.com/docs/free) incluida con fecha en la interfaz.

## Conectar servicios

Copia `.env.example` a `.env.local` y configura la URL y el token de cada adaptador. Las variables se leen en el servidor. Los comentarios junto a las rutas señalan dónde conectar las credenciales.

| Adaptador | Contrato |
| --- | --- |
| Catálogo `FASHION_API_URL` | GET con `country` ISO de dos letras. Devuelve `{items}`. Cada prenda incluye `id`, `name`, `brand`, `price`, `currency`, `category`, `gender`, `sizes`, `image`, `url` y `placement`. Puede incluir `color`, `cutout` y `previousPrice`. |
| Probador `REPLICATE_API_TOKEN` | [IDM-VTON](https://replicate.com/cuuupid/idm-vton) solo para uso no comercial. Reinicia el servidor después de configurar el token. Cada generación ejecuta una predicción por prenda visible de torso, piernas o vestido. Los accesorios se superponen localmente. |
| Curaduría `LOOK_API_URL` | POST con `{items, temperature, country, day}`. Devuelve `{ids}` con hasta cuatro IDs disponibles. La temperatura puede ser nula. |

El proveedor de catálogo debe adaptar Shopify Storefront, un feed de afiliados u otro catálogo al contrato. Las posiciones de prenda admitidas son `top`, `bottom`, `dress`, `shoes`, `eyes`, `hat` y `bag`. Random cambia el look localmente sin gastar créditos. El botón Generar envía el modelo elegido o la foto corporal previamente guardada y las prendas a Replicate. Sin token se usa la simulación. Antes de publicar el servidor con un token de pago, restringe el acceso al endpoint de generación.

## Estructura

- `app/` contiene la interfaz, los estilos y las rutas de servidor.
- `components/` contiene el probador, las fichas, el modo Descubre y el estado persistente.
- `lib/` contiene el catálogo, las monedas y el servicio de moda.
- `public/images/` contiene la imagen editorial, las fotos ilustrativas y sus recortes para el probador.

### Búsqueda en tiendas

Escribe una consulta y pulsa **Buscar en tiendas**. Nike consulta la página pública del mercado en México y EE. UU. DressMe muestra el precio publicado y abre la ficha oficial de compra.

Para consultar Zara, H&M, Mango y Uniqlo, guarda `SERPAPI_API_KEY` en `.env.local` y reinicia el servidor. El adaptador de [Google Shopping](https://serpapi.com/shopping-results) incorpora ofertas de distintos vendedores en las búsquedas generales. Cuando seleccionas una de las marcas integradas, conserva las fichas oficiales de esa marca para el mercado seleccionado. DressMe omite enlaces intermedios y muestra el precio publicado por el vendedor. Cuando el enlace de una oferta requiere resolución, consulta [Google Immersive Product](https://serpapi.com/google-immersive-product-api). Una búsqueda puede consumir varias consultas del proveedor. Los resultados dependen de las ofertas indexadas para ese mercado. DressMe pagina el conjunto recibido y muestra hasta 10, 50 o 100 tarjetas a la vez. Cambiar de página o de tamaño no consulta SerpApi de nuevo. En México, Uniqlo puede devolver cero resultados según la cobertura del proveedor.

### FASHN VTON v1.5

El botón **Generar con FASHN** envía el personaje sintético y las prendas elegidas a la [demo pública](https://huggingface.co/spaces/fashn-ai/fashn-vton-1.5). La demo funciona con cuota y cola compartidas. Si no devuelve una imagen, el probador muestra la simulación local. Cada prenda de torso, piernas o vestido pasa por una generación separada. Calzado y accesorios se simulan. La opción de foto corporal guardada conserva su integración con Replicate.
