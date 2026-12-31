import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
 title: 'KING SERVICE | Velkoobchod pro gastro',
 description: 'Velkoobchodní zásobování restaurací, kebabů a pizzerií. Potraviny, obaly, nápoje a profesionální gastro vybavení.',
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
 return <html lang="cs"><body>{children}</body></html>;
}
