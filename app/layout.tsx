import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/wdth.css";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { Shell } from "@/components/Shell";

export const metadata: Metadata = {
  title: { default: "Traction", template: "%s, Traction" },
  description: "Everything you need to do in one place, and one easy thing to start right now.",
  appleWebApp: { capable: true, title: "Traction", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#0F5C4D", width: "device-width", initialScale: 1, viewportFit: "cover" };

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
