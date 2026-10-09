import "@/styles/globals.css";
import type { Metadata } from "next";
import { WarehouseShell } from "@/components/WarehouseShell";

export const metadata: Metadata = {
  title: "Intellistock | Warehouse Management",
  description: "Warehouse inventory, bin locations and stock movement management.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><WarehouseShell>{children}</WarehouseShell></body></html>;
}
