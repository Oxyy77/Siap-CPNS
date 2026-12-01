import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Instrument_Serif, Plus_Jakarta_Sans } from "next/font/google";
import { getSession } from "@/lib/auth";
import { getUserSavedFormasiIds } from "@/lib/queries/targets";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});

const ibmMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Siap CPNS '26 | Eksplorasi Formasi, Berkas Anti-TMS & Simulasi CAT",
    template: "%s | Siap CPNS '26",
  },
  description:
    "Platform persiapan seleksi CPNS 2026: saring ribuan formasi sesuai jurusan, checklist berkas administrasi anti-TMS, dan simulasi CAT SKD yang tenang.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/logos/logo.svg",
    shortcut: "/logos/logo.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#165B45",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  const savedCount = session
    ? (await getUserSavedFormasiIds(session.id)).length
    : 0;

  return (
    <html
      lang="id"
      className={`${jakarta.variable} ${instrumentSerif.variable} ${ibmMono.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-paper text-ink antialiased selection:bg-pine-tint selection:text-pine">
        <AppShell user={session} initialSavedCount={savedCount}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}

