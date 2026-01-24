import { Geist, Geist_Mono } from "next/font/google";
import type { Metadata } from "next";
import "./globals.css";
import { ReduxProvider } from "@/store/Provider";
import ThemeScript from "@/components/ThemeScript/ThemeScript";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AI Mindmap Canvas",
  description: "Spatial canvas for AI conversations",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  const stored = localStorage.getItem("theme");
                  const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
                  const theme = stored === "dark" || (!stored && systemPrefersDark) ? "dark" : "light";
                  const html = document.documentElement;
                  if (theme === "dark") {
                    html.classList.add("dark");
                    html.classList.remove("light");
                  } else {
                    html.classList.remove("dark");
                    html.classList.add("light");
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
        <ThemeScript />
        <ReduxProvider>{children}</ReduxProvider>
      </body>
    </html>
  );
}
