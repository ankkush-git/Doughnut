import type { Metadata } from 'next';
import './globals.css';
import '@fontsource/bagel-fat-one/400.css'
import '@fontsource/dm-sans/500.css'
import './glaze.css'
import './bakery.css';
export const metadata: Metadata = { title: 'Glazier — good food, good company', description: 'Find a table worth gathering around.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
