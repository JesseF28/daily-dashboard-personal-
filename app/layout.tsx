import type { Metadata } from 'next';
import './globals.css';
export const metadata:Metadata={title:'Daily Life · Your command center',description:'Your calendar, school and commitments. Automatically organized.',icons:{icon:'/favicon.svg'}};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="en"><body>{children}</body></html>}
