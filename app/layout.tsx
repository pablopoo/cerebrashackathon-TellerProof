import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TellerProof Express",
  description: "Real-time validation for high-speed bank teller operations"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
