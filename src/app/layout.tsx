import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
import "./globals.css";
import "./interface.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  // The system bars follow the top of the page: green on phones, the page background on computers.
  themeColor: [
    { media: "(max-width: 899px) and (prefers-color-scheme: light)", color: "#006b3d" },
    { media: "(max-width: 899px) and (prefers-color-scheme: dark)", color: "#234a35" },
    { media: "(prefers-color-scheme: light)", color: "#f6f8f6" },
    { media: "(prefers-color-scheme: dark)", color: "#17181c" },
  ],
};

export const metadata: Metadata = {
  title: "PET Folha Mensal",
  applicationName: "PET Folha Mensal",
  appleWebApp: { capable: true, title: "PET Folha Mensal" },
  description:
    "Gestão e emissão da folha de frequência mensal para bolsistas do PET-Saúde Clima (SMS Goiânia, SES Goiás e UFG).",
  icons: {
    icon: "/images/avatar-pet-clima.png",
    apple: { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
  },
};

import { DialogProvider } from "@/context/DialogContext";
import { ToastProvider } from "@/context/ToastContext";
import { Analytics } from "@vercel/analytics/next";
import { UpdateNotice } from "@/components/UpdateNotice";
import { AppSplash } from "@/components/AppSplash";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" data-theme="light" className={`${inter.variable} ${jakarta.variable}`} suppressHydrationWarning>
      <head>
        {/* A plain inline script runs while the <head> is parsed, before the first paint: theme and opening
            animation are set without a flash. (next/script "beforeInteractive" ran after the first paint.) */}
        <script
          id="pet-theme-init"
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var p = new URLSearchParams(window.location.search);
                  var requested = p.get('theme');
                  var saved = localStorage.getItem('pet_theme');
                  var preference = requested === 'light' || requested === 'dark' || requested === 'system' ? requested : saved === 'system' || saved === 'dark' ? saved : 'light';
                  var t = preference === 'system' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : preference;
                  document.documentElement.setAttribute('data-theme-preference', preference);
                  document.documentElement.setAttribute('data-theme', t);
                  if (requested === 'light' || requested === 'dark' || requested === 'system') localStorage.setItem('pet_theme', preference);
                  document.documentElement.setAttribute('data-pet-start', localStorage.getItem('pet_folha_active_profile_id_v2') ? 'app' : 'entry');
                  // Opening animation once per app session; never with reduced motion, nor under automation unless ?splash=1.
                  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                  if (!reduce && !sessionStorage.getItem('pet_splash_seen') && (p.get('splash') === '1' || !navigator.webdriver)) document.documentElement.setAttribute('data-pet-splash', '');
                  sessionStorage.setItem('pet_splash_seen', '1');
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="min-h-screen antialiased">
        <AppSplash />
        <ToastProvider><DialogProvider>{children}</DialogProvider></ToastProvider>
        <UpdateNotice />
        <Analytics />
      </body>
    </html>
  );
}
