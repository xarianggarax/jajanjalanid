"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Store, Search, Filter, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"

interface UMKMItem {
  id: string
  name: string
  category: string
  description: string
  image: string
  status: string
  village: string
  address: string
  is_active: boolean
}

export default function UMKMPage() {
  const { toast } = useToast()
  const [umkmList, setUmkmList] = useState<UMKMItem[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedRegion, setSelectedRegion] = useState("Semua")
  const [selectedCategory, setSelectedCategory] = useState("semua")
  const [searchQuery, setSearchQuery] = useState("")

  // Fetch UMKM data from API
  useEffect(() => {
    const fetchUMKM = async () => {
      try {
        setLoading(true)
        const response = await fetch('/api/umkm')

        if (!response.ok) {
          throw new Error('Failed to fetch UMKM')
        }

        const result = await response.json()
        setUmkmList(result.data || [])
      } catch (error) {
        console.error('Error fetching UMKM:', error)
        toast({
          title: "Error",
          description: "Gagal memuat data UMKM",
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }

    fetchUMKM()
  }, [toast])

  const filteredUMKM = umkmList.filter((umkm) => {
    const regionMatch = selectedRegion === "Semua" || (umkm.village && umkm.village.includes(selectedRegion))
    const categoryMatch = selectedCategory === "semua" || (umkm.category && umkm.category.toLowerCase().includes(selectedCategory))
    const searchMatch =
      (umkm.name && umkm.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (umkm.category && umkm.category.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (umkm.description && umkm.description.toLowerCase().includes(searchQuery.toLowerCase()))
    return regionMatch && categoryMatch && searchMatch
  })

  // Extract unique regions from data
  const regions = ["Semua", ...Array.from(new Set(umkmList.map(u => u.village || u.address).filter(Boolean)))]

  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <nav className="border-b bg-card sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <Store className="h-6 w-6 text-primary" />
              <span className="text-xl font-semibold">Platform UMKM Banjit</span>
            </Link>
            <div className="hidden md:flex items-center gap-6">
              <Link href="/" className="text-sm font-medium hover:text-primary transition-colors">
                Beranda
              </Link>
              <Link href="/umkm" className="text-sm font-medium text-primary">
                UMKM
              </Link>
              <Link href="/laporan-jalan" className="text-sm font-medium hover:text-primary transition-colors">
                Laporan Jalan
              </Link>
              <Link href="/tentang" className="text-sm font-medium hover:text-primary transition-colors">
                Tentang
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-3">Daftar Warung UMKM</h1>
          <p className="text-muted-foreground">
            Temukan berbagai pilihan warung makanan dan minuman lokal di Kecamatan Banjit
          </p>
        </div>

        <div className="mb-8">
          <p className="text-sm font-medium mb-3">Filter Wilayah:</p>
          <div className="flex flex-wrap gap-2">
            {regions.map((region) => (
              <Button
                key={region}
                variant={selectedRegion === region ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedRegion(region)}
                className="transition-colors"
              >
                {region}
              </Button>
            ))}
          </div>
        </div>

        {/* Filter Section */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Cari warung atau menu..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-full md:w-[220px]">
              <Filter className="mr-2 h-4 w-4" />
              <SelectValue placeholder="Filter kategori" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="semua">Semua Kategori</SelectItem>
              <SelectItem value="tradisional">Makanan Tradisional</SelectItem>
              <SelectItem value="minuman">Minuman & Snack</SelectItem>
              <SelectItem value="nasi">Nasi & Lauk</SelectItem>
              <SelectItem value="kopi">Kopi & Gorengan</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="mb-4">
          <p className="text-sm text-muted-foreground">
            Menampilkan {filteredUMKM.length} dari {umkmList.length} UMKM
          </p>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-2 text-muted-foreground">Memuat data UMKM...</span>
          </div>
        )}

        {/* UMKM Grid */}
        {!loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredUMKM.length > 0 ? (
              filteredUMKM.map((umkm) => (
                <Card key={umkm.id} className="overflow-hidden hover:shadow-lg transition-shadow group">
                  <div className="relative">
                    <img
                      src={umkm.image || "/placeholder.svg"}
                      alt={umkm.name}
                      className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <Badge
                      className="absolute top-3 right-3"
                      variant={umkm.is_active ? "default" : "secondary"}
                    >
                      {umkm.is_active ? "Aktif" : "Nonaktif"}
                    </Badge>
                  </div>
                  <CardContent className="p-4">
                    <h3 className="font-semibold text-lg mb-1">{umkm.name}</h3>
                    <Badge variant="outline" className="mb-2">
                      {umkm.category}
                    </Badge>
                    <p className="text-xs text-primary font-medium mb-2">{umkm.village || umkm.address}</p>
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{umkm.description}</p>
                    <Link href={`/umkm/${umkm.id}`}>
                      <Button variant="secondary" size="sm" className="w-full">
                        Lihat Menu
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="col-span-full text-center py-12">
                <p className="text-muted-foreground">Tidak ada UMKM yang sesuai dengan filter Anda</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
