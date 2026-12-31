import type { Metadata, Viewport } from "next";
import "@fontsource/old-standard-tt/400.css";
import "@fontsource/old-standard-tt/400-italic.css";
import "@fontsource/old-standard-tt/700.css";
import "@fontsource/unifrakturcook/latin-700.css";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { Shell } from "@/components/Shell";

export const metadata: Metadata = {
  title: { default: "Traction", template: "%s, Traction" },
  description: "Everything you need to do in one place, and one easy thing to start right now.",
  appleWebApp: { capable: true, title: "Traction", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#efede5" },
    { media: "(prefers-color-scheme: dark)", color: "#171613" },
  ], width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <AppProvider>
          <Shell>{children}</Shell>
        </AppProvider>
      </body>
    </html>
  );
}
