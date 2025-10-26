import "@/styles/globals.css";
import { Metadata } from "next";
import { Fira_Code as FontMono, Inter as FontSans } from "next/font/google";
import Header from "@/components/Header";
import Toast from "@/components/Toast";
import ErrorBoundary from "@/components/ErrorBoundary";

const fontSans = FontSans({
  subsets: ["latin"],
  variable: "--font-sans",
});

const fontMono = FontMono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
});

export const metadata: Metadata = {
  title: {
    default: "Entangle - AI 안과 전문의 상담 서비스",
    template: `%s | Entangle`,
  },
  description: "백내장 수술 전문 AI 안과 의사와 실시간으로 상담하세요. 24시간 이용 가능한 온라인 안과 상담 플랫폼",
  keywords: "안과, 백내장, AI 상담, 온라인 진료, 백내장 수술, 안과 전문의, 의료 상담",
  authors: [{ name: "Entangle Platform Team" }],
  creator: "Entangle",
  publisher: "Entangle",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL("https://entangle.com"),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Entangle - AI 안과 전문의 상담 서비스",
    description: "백내장 수술 전문 AI 안과 의사와 실시간으로 상담하세요",
    url: "https://entangle.com",
    siteName: "Entangle",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Entangle - AI 안과 전문의 상담",
      },
    ],
    locale: "ko_KR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Entangle - AI 안과 전문의 상담",
    description: "백내장 수술 전문 AI 안과 의사와 실시간 상담",
    images: ["/twitter-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      suppressHydrationWarning
      className={`${fontSans.variable} ${fontMono.variable} font-sans`}
      lang="ko"
    >
      <head />
      <body className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 text-slate-900">
        <ErrorBoundary>
          <Header />
          <main>
            {children}
          </main>
          <Toast />
        </ErrorBoundary>
      </body>
    </html>
  );
}
