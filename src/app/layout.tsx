import type { Metadata } from "next";
import "./globals.css";
import { HelpButton } from "@/components/ui/HelpButton";

export const metadata: Metadata = {
  metadataBase: new URL("https://workproxy.fun"),
  title: {
    default: "Work Proxy | Freight Dispatch and AI Evaluation Courses",
    template: "%s | Work Proxy",
  },
  description:
    "Learn freight dispatch or AI evaluation with free first lessons. Tailor your CV and browse jobs and remote-work tools.",
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    siteName: "Work Proxy",
    url: "https://workproxy.fun",
    title: "Work Proxy | Freight Dispatch and AI Evaluation Courses",
    description:
      "Courses in freight dispatch and AI evaluation, a CV creator, and job listings.",
  },
  twitter: { card: "summary_large_image", title: "Work Proxy", description: "Courses in freight dispatch and AI evaluation, a CV creator, and job listings." },
  icons: {
    icon: '/logo.jpg',
    apple: '/logo.jpg',
  },
};

import { Providers } from "@/components/Providers";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
        <HelpButton />
      </body>
    </html>
  );
}
