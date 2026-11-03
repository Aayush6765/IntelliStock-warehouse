
import type { Metadata } from "next";
import "../styles/globals.css";

export const metadata: Metadata = {
  title: "IntelliStock | Warehouse Management",
  description:
    "Intelligent warehouse inventory, bin locations and stock management.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
