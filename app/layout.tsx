import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Ingoude AI Development",
  description:
    "Ingoude designs and builds custom AI software, agentic AI agents and workflow automation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
