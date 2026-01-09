"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Store, MapPin, TrendingUp, ShoppingBag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

interface FeaturedUmkm {
  id: string
  name: string
  category: string
  image: string
}

export default function HomePage() {
  const [stats, setStats] = useState({
    umkm: 0,
    orders: 0,
    laporanJalan: 0
  })
  const [featuredUMKM, setFeaturedUMKM] = useState<FeaturedUmkm[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
    fetchFeaturedUmkm()
  }, [])

  const fetchFeaturedUmkm = async () => {
    try {
      const response = await fetch('/api/umkm/featured')
      const result = await response.json()
      
      if (result.success) {
        setFeaturedUMKM(result.data)
      }
    } catch (error) {
      console.error('Error fetching featured UMKM:', error)
    }
  }

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/stats')
      const result = await response.json()
      
      if (result.success) {
        setStats(result.data)
      }
    } catch (error) {
      console.error('Error fetching stats:', error)
    } finally {
      setLoading(false)
    }
  }

  const statsDisplay = [
    { label: "UMKM Terdaftar", value: loading ? "..." : stats.umkm.toString(), icon: Store },
    { label: "Total Pesanan", value: loading ? "..." : stats.orders.toLocaleString('id-ID'), icon: ShoppingBag },
    { label: "Laporan Jalan", value: loading ? "..." : stats.laporanJalan.toString(), icon: MapPin },
  ]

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
              <Link href="/tentang" className="text-sm font-medium hover:text-primary transition-colors">
                Tentang
              </Link>
            </div>
            <Link href="/admin/login">
              <Button variant="outline" size="sm">
                Admin
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="py-20 bg-gradient-to-b from-muted/50 to-background">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-balance">
              Platform Pemesanan UMKM Lokal Kecamatan Banjit
            </h1>
            <p className="text-lg text-muted-foreground text-pretty">
              Pesan makanan dari UMKM lokal sekaligus berpartisipasi dalam pelaporan kondisi jalan rusak untuk kemajuan
              infrastruktur daerah
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
              <Link href="/umkm">
                <Button size="lg" className="w-full sm:w-auto">
                  <Store className="mr-2 h-5 w-5" />
                  Lihat Warung UMKM
                </Button>
              </Link>
              <Link href="/laporan-jalan">
                <Button size="lg" variant="outline" className="w-full sm:w-auto bg-transparent">
                  <MapPin className="mr-2 h-5 w-5" />
                  Laporkan Jalan Rusak
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* UMKM Unggulan Section */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-3">UMKM Unggulan</h2>
            <p className="text-muted-foreground">Warung pilihan dengan menu terbaik di Kecamatan Banjit</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredUMKM.map((umkm) => (
              <Card key={umkm.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <img src={umkm.image || "/placeholder.svg"} alt={umkm.name} className="w-full h-48 object-cover" />
                <CardContent className="p-4">
                  <h3 className="font-semibold text-lg mb-1">{umkm.name}</h3>
                  <p className="text-sm text-muted-foreground mb-3">{umkm.category}</p>
                  <Link href={`/umkm/${umkm.id}`}>
                    <Button variant="secondary" size="sm" className="w-full">
                      Lihat Detail
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Dampak Sosial Section */}
      <section className="py-16 bg-muted/50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 text-primary mb-3">
              <TrendingUp className="h-5 w-5" />
              <span className="text-sm font-medium uppercase tracking-wide">Dampak Sosial</span>
            </div>
            <h2 className="text-3xl font-bold">Kontribusi Platform untuk Daerah</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {statsDisplay.map((stat, index) => (
              <Card key={index}>
                <CardContent className="p-6 text-center">
                  <stat.icon className="h-10 w-10 text-primary mx-auto mb-4" />
                  <div className="text-3xl font-bold mb-2">{stat.value}</div>
                  <div className="text-sm text-muted-foreground">{stat.label}</div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t bg-card">
        <div className="container mx-auto px-4">
          <div className="text-center text-sm text-muted-foreground">
            <p className="mb-2">Platform Pemesanan UMKM dengan Fitur Kampanye Sosial Infrastruktur Jalan</p>
            <p>Project Skripsi - Kecamatan Banjit - 2025</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
