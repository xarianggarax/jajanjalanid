import Link from "next/link"
import { Store, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

export default function TentangPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <nav className="border-b bg-card sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Store className="h-6 w-6 text-primary" />
              <span className="text-xl font-semibold">Platform UMKM Banjit</span>
            </div>
            <div className="hidden md:flex items-center gap-6">
              <Link href="/" className="text-sm font-medium hover:text-primary transition-colors">
                Beranda
              </Link>
              <Link href="/umkm" className="text-sm font-medium hover:text-primary transition-colors">
                UMKM
              </Link>
              <Link href="/laporan-jalan" className="text-sm font-medium hover:text-primary transition-colors">
                Laporan Jalan
              </Link>
              <Link href="/tentang" className="text-sm font-medium text-primary">
                Tentang
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-12 max-w-4xl">
        <Link href="/">
          <Button variant="ghost" className="mb-6">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Kembali
          </Button>
        </Link>

        <div className="space-y-8">
          <div>
            <h1 className="text-4xl font-bold mb-4">Tentang Platform</h1>
            <p className="text-lg text-muted-foreground">
              Platform digital untuk memajukan UMKM dan infrastruktur Kecamatan Banjit
            </p>
          </div>

          <Card>
            <CardContent className="p-6 space-y-4">
              <div>
                <h2 className="text-2xl font-semibold mb-3">Latar Belakang</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Platform ini dikembangkan sebagai bagian dari penelitian skripsi dengan judul "Pengembangan Platform
                  Pemesanan Makanan Berbasis UMKM dengan Fitur Kampanye Sosial Infrastruktur Jalan di Kecamatan Banjit".
                  Tujuan utama adalah untuk memberikan solusi digital yang dapat membantu UMKM lokal meningkatkan
                  penjualan sekaligus memberdayakan masyarakat dalam pelaporan kondisi infrastruktur jalan.
                </p>
              </div>

              <div>
                <h2 className="text-2xl font-semibold mb-3">Fitur Utama</h2>
                <ul className="space-y-2 text-muted-foreground">
                  <li className="flex items-start">
                    <span className="mr-2">•</span>
                    <span>Pemesanan makanan dari UMKM lokal melalui WhatsApp</span>
                  </li>
                  <li className="flex items-start">
                    <span className="mr-2">•</span>
                    <span>Pelaporan kondisi jalan rusak oleh masyarakat</span>
                  </li>
                  <li className="flex items-start">
                    <span className="mr-2">•</span>
                    <span>Dashboard admin untuk pengelolaan UMKM dan moderasi laporan</span>
                  </li>
                  <li className="flex items-start">
                    <span className="mr-2">•</span>
                    <span>Sistem voting untuk prioritas perbaikan jalan</span>
                  </li>
                </ul>
              </div>

              <div>
                <h2 className="text-2xl font-semibold mb-3">Teknologi</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Platform ini dibangun menggunakan teknologi web modern dengan Next.js, Tailwind CSS, dan shadcn/ui
                  untuk memberikan pengalaman pengguna yang optimal dan tampilan yang profesional.
                </p>
              </div>

              <div className="pt-4 border-t">
                <p className="text-sm text-muted-foreground">
                  <strong>Catatan:</strong> Ini adalah prototype akademik untuk keperluan penelitian dan presentasi
                  skripsi.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
