import type { Metadata } from "next";
import { DM_Sans, Sora } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { DemoModeBoundary, DemoProvider } from "@/contexts/demo-context";
import { SyncProvider } from "@/contexts/sync-context";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { getDbMode, getDbProblem } from "@/lib/db";
import { Callout } from "@/components/shared/callout";
import { MobileTabBar } from "@/components/layout/mobile-tab-bar";

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "BanKing - Personal Banking App",
  description:
    "A personal banking app for importing and analyzing financial transactions from German bank CSV exports",
};

import { Toaster } from "@/components/ui/sonner";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialDemoMode = (await getDbMode()) === "demo";
  const dbProblem = initialDemoMode ? null : await getDbProblem();

  return (
    <html
      lang="de"
      className={`${sora.variable} ${dmSans.variable}`}
      suppressHydrationWarning
    >
      <body className="antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange={false}
        >
          <DemoProvider initialDemoMode={initialDemoMode}>
            <SyncProvider>
              <div className="bk-shell">
                <AppSidebar />
                <main className="bk-main">
                  <div className="bk-content">
                    {dbProblem ? (
                      <Callout
                        title="Your saved data could not be opened"
                        description={dbProblem.message}
                        technicalDetails={dbProblem.details}
                      />
                    ) : null}
                    <DemoModeBoundary>{children}</DemoModeBoundary>
                  </div>
                </main>
                <MobileTabBar />
              </div>
              <Toaster />
            </SyncProvider>
          </DemoProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
