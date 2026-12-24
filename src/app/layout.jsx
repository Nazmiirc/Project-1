import "./globals.css";
import ThemeToggle from "@/components/ui/ThemeToggle";

const themeScript = `try{var t=localStorage.getItem("theme");var valid=t==="light"||t==="dark";var d=valid?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches;var r=document.documentElement;r.dataset.theme=d?"dark":"light";r.style.colorScheme=d?"dark":"light";}catch(e){}`;

export const metadata = {
  title: "Absensi Perusahaan",
  description: "Sistem absensi karyawan dengan pendaftaran, profil, dan monitoring.",
  manifest: "/manifest.json",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#7C3AED",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-screen antialiased"
      >
        {children}
        <ThemeToggle />
      </body>
    </html>
  );
}
