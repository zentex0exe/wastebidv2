import type { Metadata } from "next";
import { Inter, Prompt } from "next/font/google";
import "./globals.css";
import MinimalNavbar from "./components/Navbar";
import { ThemeProvider } from "./components/ThemeProvider";
import { Toaster } from "sonner";
import { ModalProvider } from "./components/providers/ModalProvider";

// 1. Setup Fonts
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const prompt = Prompt({
  variable: "--font-prompt",
  subsets: ["thai", "latin"],
  weight: ["200", "300", "400", "500", "600", "700", "800", "900"],
});

// 2. SEO Metadata
export const metadata: Metadata = {
  title: "WasteBid",
  description: "",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="th"
      className={`${inter.variable} ${prompt.variable} h-full antialiased scroll-smooth`}
      suppressHydrationWarning
    >
      <body className="min-h-screen flex flex-col font-prompt antialiased text-slate-900 dark:text-slate-100 selection:bg-emerald-200 dark:selection:bg-emerald-900/50 bg-[#FAFAFA] dark:bg-slate-950 transition-colors duration-500">
        <ThemeProvider attribute="class" defaultTheme="dark" forcedTheme="dark" disableTransitionOnChange>
          <ModalProvider>
            <MinimalNavbar />

            <div className="flex-grow w-full transition-opacity duration-700">
              {children}
            </div>
            <Toaster position="top-center" richColors />
          </ModalProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

