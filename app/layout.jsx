import './globals.css';

export const metadata = {
  title: 'DressMe | Tu estilo, a tu manera',
  description: 'Descubre moda, combina prendas y pruébalas en tu propia foto.',
};

export default function Layout({ children }) {
  return <html lang="es-MX"><body>{children}</body></html>;
}
