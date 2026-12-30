import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Meesho & Flipkart Thermal Label Cropper',
  description:
    'Crop Meesho and Flipkart A4 shipping labels to 4x6 thermal format locally in your browser.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
