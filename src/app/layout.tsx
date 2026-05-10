import "./globals.css";

// Root layout is intentionally minimal. The locale-aware <html lang>, fonts,
// metadata, and providers live in src/app/[locale]/layout.tsx so they can read
// the active locale from the URL segment.
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
