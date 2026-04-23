import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LearnWise Email Agent",
  description:
    "AI-powered BDR outreach — generate hyper-personalized emails from LinkedIn profiles",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
