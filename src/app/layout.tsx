import type { Metadata } from "next";
import { Archivo, Barlow } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/AppContext";
import { Navbar } from "@/components/Navbar";
import { MemberProfilePromptModal } from "@/components/MemberProfilePromptModal";
import { VaultGateOverlay } from "@/components/VaultGateOverlay";
import { getSiteSettings, isMaintenanceActive } from "@/lib/site-settings";

const barlow = Barlow({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  style: ["normal", "italic"],
  variable: "--font-barlow",
});

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-archivo",
});

export const metadata: Metadata = {
  title: "HAHAHA Digital — Official Protected Video Vault",
  description:
    "Official digital video vault linked from HAHAHA Corp (hahahacorp.com). Unlock exclusive 4K stand-up & comedy specials with personalized watermarked fullscreen streaming.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSiteSettings();
  const initialMaintenance = {
    maintenanceEnabled: settings.maintenanceEnabled,
    maintenanceUntil: settings.maintenanceUntil,
    maintenanceMessage: settings.maintenanceMessage,
    maintenanceActive: isMaintenanceActive(settings),
  };

  return (
    <html lang="en" className={`${barlow.variable} ${archivo.variable}`}>
      <body className="min-h-screen bg-[#F5F5F5] text-[#121212] antialiased selection:bg-[#111111] selection:text-[#FDFDFD]">
        <AppProvider>
          <VaultGateOverlay initialMaintenance={initialMaintenance} />
          <Navbar />
          <MemberProfilePromptModal />
          <main>{children}</main>
        </AppProvider>
      </body>
    </html>
  );
}
