import { HeadContent, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { NotFound } from "@/components/NotFound";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/lib/AuthContext";
import { OwnershipProvider } from "@/components/sparetime/OwnershipProvider";
import { InstalledProgramsProvider } from "@/components/sparetime/InstalledProgramsProvider";
import { SparetimeProvider } from "@/components/sparetime/SparetimeProvider";
import { PreferencesProvider } from "@/components/sparetime/PreferencesProvider";
import ClockWatch from "@/components/sparetime/clock/ClockWatch";
import CursorTrail from "@/components/sparetime/CursorTrail";
import { Base44Scripts } from "base44:document";
import appCss from "@/index.css?url";
import { APPEARANCE_BOOT_SCRIPT } from "@/lib/appearance";

export const Route = createRootRoute({
  // Per-page <title>/meta come from each route's head(); this is the shared base.
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Sparetime" },
      { name: "description", content: "A quiet little computer for spare moments." },
    ],
    // No icon link: the platform adds the app's logo when serving.
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Anybody:wdth,wght@50..150,100..900&family=Atkinson+Hyperlegible+Next:ital,wght@0,400;0,600;0,700;1,400;1,700&display=swap",
      },
    ],
  }),
  errorComponent: DefaultCatchBoundary,
  notFoundComponent: () => <NotFound />,
  shellComponent: RootDocument,
  component: RootComponent,
});

function RootComponent() {
  return (
    <AuthProvider>
      <OwnershipProvider>
        <InstalledProgramsProvider>
          <SparetimeProvider>
            <PreferencesProvider>
              <Outlet />
              <ClockWatch />
              <CursorTrail />
              <Toaster />
            </PreferencesProvider>
          </SparetimeProvider>
        </InstalledProgramsProvider>
      </OwnershipProvider>
    </AuthProvider>
  );
}

// The document. There is no index.html: the server renders <html> from here.
function RootDocument({ children }) {
  return (
    // suppressHydrationWarning: the appearance boot script sets data-appearance on <html> before React loads.
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
        {/* Sets the saved appearance before the first paint, so a refresh never flashes. */}
        <script dangerouslySetInnerHTML={{ __html: APPEARANCE_BOOT_SCRIPT }} />
      </head>
      {/* data-react-root: the builder's preview bridge looks for #root and falls back to this. */}
      <body data-react-root="true">
        {children}
        <Base44Scripts />
        <Scripts />
      </body>
    </html>
  );
}
