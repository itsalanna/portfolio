import type { Metadata } from "next";
import Shell from "@/components/Shell";
import ThemeToggle from "@/components/ThemeToggle";
import { loadFiles } from "@/lib/content";
import "./globals.css";


export const metadata: Metadata = {
  title: "Alanna’s Portfolio",
  description: "A file box of projects, notes and things worth keeping.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const files = loadFiles();
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* set the saved colour mode before first paint, so there is no flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("theme");if(t==="dark"||t==="pink")document.documentElement.classList.add(t)}catch(e){}`,
          }}
        />
        {/* General Sans (Fontshare): the one typeface for everything */}
        <link rel="preconnect" href="https://api.fontshare.com" crossOrigin="" />
        <link rel="stylesheet" href="https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600,700&display=swap" />
        {/* JetBrains Mono (Google Fonts): body copy, incl. box-drawing glyphs for flow charts */}
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700&display=swap" />
        {/* Adobe Fonts project: Nimbus Sans Condensed, for tab names and headings */}
        <link rel="stylesheet" href="https://use.typekit.net/cog5uox.css" />
      </head>
      <body>
        <Shell files={files} />
        <ThemeToggle />
        {children}
      </body>
    </html>
  );
}
