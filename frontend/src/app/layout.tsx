import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";
import { AuthProvider } from "@/src/lib/auth";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const jetBrainsMono = JetBrains_Mono({ variable: "--font-jetbrains-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "VoiceDesk | AI Receptionist",
  description: "Manage your AI voice receptionist workspace.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en" className={`${inter.variable} ${jetBrainsMono.variable} h-full antialiased`}>
    <body className="min-h-full flex flex-col"><AuthProvider>{children}</AuthProvider></body>
  </html>;
}
