import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { getSiteUrl } from "@/lib/siteConfig";
import "./globals.css";
import { AuthProvider } from "../context/AuthContext";
import { ThemeProvider } from "../context/ThemeContext";
import InternshipCalendarPopup from "@/components/features/InternshipCalendarPopup";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600"],
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: {
    default: "Free ATS Score Checker, Resume Tester & CV Screening Tool | careerstart.in",
    template: "%s | careerstart.in",
  },
  description:
    "Test and score your resume free in 60 seconds with careerstart.in (career start). Free ATS score checker, CV & resume screening tool, AI job search suite & mock interviews. Founded by Abhinay Kumar Yadav.",
  keywords: [
    "ATS score checker",
    "free ATS score checker",
    "resume tester",
    "score resume",
    "resume score",
    "cv screening tool",
    "resume screening tool",
    "check ATS score",
    "ATS score",
    "ATS resume checker India",
    "AI job search suite",
    "AI resume builder",
    "mock interview AI",
    "careerstart",
    "career start",
    "careerstart.in",
    "Abhinay Kumar Yadav",
  ].join(", "),
  authors: [{ name: "Abhinay Kumar Yadav", url: `${siteUrl}/about` }],
  creator: "Abhinay Kumar Yadav",
  publisher: "careerstart.in",
  metadataBase: new URL(siteUrl),
  openGraph: {
    title: "Free ATS Score Checker, Resume Tester & CV Screening Tool | careerstart.in",
    description:
      "Score your resume free in 60 seconds. AI-powered ATS checker, CV screening tool, job search suite & mock interviews. Founded by Abhinay Kumar Yadav.",
    url: siteUrl,
    siteName: "careerstart.in",
    type: "website",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "Free ATS Score Checker & Resume Tester | careerstart.in",
    description:
      "Check your ATS score, test your resume & screen CVs free. Built by Abhinay Kumar Yadav for students and job seekers in India.",
    site: "@careerstartIN",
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
  alternates: {
    canonical: siteUrl,
  },
};

const siteJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${siteUrl}/#organization`,
      name: "careerstart.in",
      alternateName: ["careerstart", "career start"],
      url: siteUrl,
      disambiguatingDescription:
        "Independent Indian AI career platform founded by Abhinay Kumar Yadav, offering a free ATS score checker, resume tester, CV screening tool, AI job search suite, mock interviews, and CS internship resources. Unrelated to SAS CareerStart.",
      description:
        "AI-powered career platform offering a free ATS score checker, resume tester, CV screening tool, computer science internship calendar, AI job search suite, and mock interviews for students and job seekers in India.",
      knowsAbout: [
        "ATS Score Checker",
        "Resume Tester",
        "CV Screening Tool",
        "Computer Science Internships in India",
        "AI Job Search",
        "Mock Interview Preparation",
      ],
      founder: {
        "@id": `${siteUrl}/#founder`,
      },
      foundingLocation: {
        "@type": "Country",
        name: "India",
      },
    },
    {
      "@type": "Person",
      "@id": `${siteUrl}/#founder`,
      name: "Abhinay Kumar Yadav",
      jobTitle: "Founder",
      description:
        "Founder of careerstart.in — building accessible AI career tools including the free ATS score checker, CV screening tool, and AI job search suite.",
      url: `${siteUrl}/about`,
      worksFor: {
        "@id": `${siteUrl}/#organization`,
      },
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      url: siteUrl,
      name: "careerstart.in",
      alternateName: ["careerstart", "career start"],
      inLanguage: "en-IN",
      publisher: {
        "@id": `${siteUrl}/#organization`,
      },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd) }}
        />
      </head>
      <body className={`${inter.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} antialiased`}>
        <ThemeProvider>
          <AuthProvider>
            {children}
            <InternshipCalendarPopup />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
