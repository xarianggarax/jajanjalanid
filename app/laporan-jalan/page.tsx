"use client"

import type React from "react"
import { useState, useEffect } from "react"
import Link from "next/link"
import dynamic from "next/dynamic"
import { Store, MapPin, Camera, ThumbsUp, Send, Map, X, AlertCircle, CheckCircle, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

// Dynamic imports for map components (avoid SSR issues)
const MapPicker = dynamic(() => import('@/components/maps/MapPicker'), {
  ssr: false,
  loading: () => <div className="h-[400px] bg-muted rounded-lg flex items-center justify-center">Loading map...</div>
})

const ReportsMap = dynamic(() => import('@/components/maps/ReportsMap'), {
  ssr: false,
  loading: () => <div className="h-[500px] bg-muted rounded-lg flex items-center justify-center">Loading map...</div>
})





export default function LaporanJalanPage() {
  const { toast } = useToast()
  const [showReportModal, setShowReportModal] = useState(false)
  const [reports, setReports] = useState<any[]>([])
  const [formData, setFormData] = useState({
    title: "",
    location: "",
    description: "",
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [loading, setLoading] = useState(true)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false)
  const [coordinates, setCoordinates] = useState<{
    lat: number | null
    lng: number | null
  }>({ lat: null, lng: null })


  // Fetch reports from API
  const fetchReports = async () => {
    try {
      const response = await fetch('/api/laporan-jalan?withStats=true')
      const result = await response.json()

      if (result.success) {
        // Map API data to match existing format
        const mappedReports = result.data.map((report: any) => ({
          id: report.id,
          title: report.title,
          location: report.location_text,
          description: report.description,
          image: report.photo_url || "/jalan-rusak-berlubang.jpg",
          votes: report.vote_count || 0,
          status: mapStatus(report.status),
          date: new Date(report.created_at).toISOString().split("T")[0],
          lat: report.lat,
          lng: report.lng,
        }))
        setReports(mappedReports)
      }
    } catch (error) {
      console.error('Error fetching reports:', error)
    } finally {
      setLoading(false)
    }
  }

  // Map backend status to frontend status
  const mapStatus = (status: string) => {
    // Backend now returns 'Pending', 'Pengajuan', 'Selesai' directly
    // But we handle case sensitivity just in case
    const statusLower = status.toLowerCase()

    if (statusLower === 'pending') return 'Pending'
    if (statusLower === 'pengajuan' || statusLower === 'processing') return 'Pengajuan'
    if (statusLower === 'selesai' || statusLower === 'completed') return 'Selesai'

    return status // Fallback
  }

  useEffect(() => {
    fetchReports()
  }, [])

  // Handle photo file selection
  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    if (!allowedTypes.includes(file.type)) {
      toast({
        title: "Format file tidak valid",
        description: "Hanya file JPEG, PNG, dan WebP yang diperbolehkan",
        variant: "destructive",
      })
      return
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024
    if (file.size > maxSize) {
      toast({
        title: "Ukuran file terlalu besar",
        description: "Maksimal ukuran file adalah 5MB",
        variant: "destructive",
      })
      return
    }

    setPhotoFile(file)

    // Create preview
    const reader = new FileReader()
    reader.onloadend = () => {
      setPhotoPreview(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  // Remove photo
  const handleRemovePhoto = () => {
    setPhotoFile(null)
    setPhotoPreview(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.title || !formData.location || !formData.description) {
      toast({
        title: "Data tidak lengkap",
        description: "Mohon isi semua kolom form",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    try {
      let photoUrl = null

      // Upload photo first if exists
      if (photoFile) {
        setIsUploadingPhoto(true)
        const uploadFormData = new FormData()
        uploadFormData.append('photo', photoFile)

        const uploadResponse = await fetch('/api/laporan-jalan/upload', {
          method: 'POST',
          body: uploadFormData,
        })

        const uploadResult = await uploadResponse.json()

        if (uploadResult.success) {
          photoUrl = uploadResult.data.url
        } else {
          toast({
            title: "Gagal upload foto",
            description: uploadResult.error || "Terjadi kesalahan saat upload foto",
            variant: "destructive",
          })
          setIsUploadingPhoto(false)
          setIsSubmitting(false)
          return
        }
        setIsUploadingPhoto(false)
      }

      // Create report with photo URL
      const response = await fetch('/api/laporan-jalan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description,
          location_text: formData.location,
          lat: coordinates.lat,
          lng: coordinates.lng,
          photo_url: photoUrl,
        }),
      })

      const result = await response.json()

      if (result.success) {
        // Refresh reports list
        fetchReports()

        setFormData({ title: "", location: "", description: "" })
        setPhotoFile(null)
        setPhotoPreview(null)
        setCoordinates({ lat: null, lng: null })
        setShowReportModal(false)

        toast({
          title: "Laporan berhasil dikirim!",
          description: "Terima kasih atas partisipasi Anda dalam membangun infrastruktur Banjit.",
        })
      } else {
        toast({
          title: "Gagal mengirim laporan",
          description: result.error || "Terjadi kesalahan",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error submitting report:', error)
      toast({
        title: "Gagal mengirim laporan",
        description: "Terjadi kesalahan koneksi",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleVote = (id: number) => {
    toast({
      title: "Vote berhasil!",
      description: "Terima kasih atas dukungan Anda untuk laporan ini.",
    })
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "Selesai":
        return <CheckCircle className="h-5 w-5 text-green-600" />
      case "Pengajuan":
        return <Clock className="h-5 w-5 text-blue-600" />
      default: // Pending
        return <AlertCircle className="h-5 w-5 text-yellow-600" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Selesai":
        return "bg-green-100 text-green-800 border-green-300"
      case "Pengajuan":
        return "bg-blue-100 text-blue-800 border-blue-300"
      default: // Pending
        return "bg-yellow-100 text-yellow-800 border-yellow-300"
    }
  }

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
              <Link href="/umkm" className="text-sm font-medium hover:text-primary transition-colors">
                UMKM
              </Link>
              <Link href="/laporan-jalan" className="text-sm font-medium text-primary">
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
        {/* Hero Section */}
        <div className="mb-12">
          <h1 className="text-4xl font-bold mb-3">Kampanye Sosial Infrastruktur Jalan</h1>
          <p className="text-lg text-muted-foreground mb-6">
            Laporkan kondisi jalan rusak dan berikan dukungan untuk prioritas perbaikan di Kecamatan Banjit
          </p>
          <Button size="lg" onClick={() => setShowReportModal(true)} className="gap-2 bg-blue-600 hover:bg-blue-700">
            <Camera className="h-5 w-5" />
            Buat Laporan Jalan Rusak
          </Button>
        </div>

        <div className="grid lg:grid-cols-4 gap-6 mb-12">
          {/* Stats Cards */}
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-4xl font-bold text-blue-600">{reports.length}</p>
                <p className="text-sm text-muted-foreground mt-2">Total Laporan</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-4xl font-bold text-yellow-600">
                  {reports.filter((r) => r.status === "Pending").length}
                </p>
                <p className="text-sm text-muted-foreground mt-2">Menunggu Proses</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-4xl font-bold text-blue-600">
                  {reports.filter((r) => r.status === "Pengajuan").length}
                </p>
                <p className="text-sm text-muted-foreground mt-2">Sedang Diproses</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-4xl font-bold text-green-600">
                  {reports.filter((r) => r.status === "Selesai").length}
                </p>
                <p className="text-sm text-muted-foreground mt-2">Selesai Diperbaiki</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Galeri Laporan */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold mb-6">Galeri Laporan Jalan Rusak</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {reports.map((report) => (
              <Card key={report.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <div className="relative">
                  <img
                    src={report.image || "/placeholder.svg"}
                    alt={report.location}
                    className="w-full h-48 object-cover"
                  />
                  <div className="absolute top-3 right-3 flex items-center gap-2">
                    {getStatusIcon(report.status)}
                    <Badge className={`${getStatusColor(report.status)} border`}>{report.status}</Badge>
                  </div>
                </div>
                <CardContent className="pt-4">
                  <div className="space-y-3">
                    <div>
                      <div className="flex items-start gap-2 mb-2">
                        <MapPin className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg">{report.location}</h3>
                          <p className="text-xs text-muted-foreground">{report.date}</p>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed ml-7">{report.description}</p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t">
                      <span className="text-sm font-medium text-muted-foreground">{report.votes} orang mendukung</span>
                      <Button size="sm" variant="outline" onClick={() => handleVote(report.id)} className="gap-2">
                        <ThumbsUp className="h-4 w-4" />
                        Dukung
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Peta Lokasi Laporan */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Map className="h-5 w-5" />
              Peta Lokasi Laporan
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ReportsMap
              reports={reports.map(r => ({
                id: r.id.toString(),
                lat: r.lat || -4.7943875,
                lng: r.lng || 104.4890156,
                title: r.title || r.location,
                status: r.status.toLowerCase().replace(/\s+/g, '_'),
                location_text: r.location,
                description: r.description,
                created_at: r.date
              }))}
              height="500px"
            />
          </CardContent>
        </Card>
      </div>

      {showReportModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <CardHeader className="flex flex-row items-center justify-between border-b sticky top-0 bg-background">
              <CardTitle>Buat Laporan Jalan Rusak</CardTitle>
              <button onClick={() => setShowReportModal(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </CardHeader>
            <CardContent className="pt-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Judul Laporan</Label>
                  <Input
                    id="title"
                    placeholder="Contoh: Jalan Berlubang Besar"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="location">Lokasi Jalan</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="location"
                      placeholder="Contoh: Jl. Raya Banjit KM 15"
                      className="pl-10"
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Deskripsi Kondisi Jalan</Label>
                  <Textarea
                    id="description"
                    placeholder="Jelaskan kondisi jalan rusak, lubang, retak, atau kerusakan lainnya..."
                    rows={4}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    required
                  />
                </div>

                {/* Map Picker for Location Selection */}
                <div className="space-y-2">
                  <Label>Pilih Lokasi di Peta</Label>
                  <MapPicker
                    onLocationSelect={(data) => {
                      setCoordinates({ lat: data.lat, lng: data.lng })
                      // Auto-fill location field if address is available
                      if (data.address && !formData.location) {
                        setFormData({ ...formData, location: data.address })
                      }
                    }}
                    initialLat={coordinates.lat || undefined}
                    initialLng={coordinates.lng || undefined}
                    height="400px"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Upload Foto (Opsional)</Label>
                  {photoPreview ? (
                    <div className="relative">
                      <img
                        src={photoPreview}
                        alt="Preview"
                        className="w-full h-48 object-cover rounded-lg"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="absolute top-2 right-2"
                        onClick={handleRemovePhoto}
                      >
                        <X className="h-4 w-4 mr-1" />
                        Hapus
                      </Button>
                    </div>
                  ) : (
                    <label htmlFor="photo-upload" className="block">
                      <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary transition-colors cursor-pointer">
                        <Camera className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                        <p className="text-sm text-muted-foreground">Klik untuk upload foto</p>
                        <p className="text-xs text-muted-foreground mt-1">JPEG, PNG, WebP (Max 5MB)</p>
                      </div>
                      <input
                        id="photo-upload"
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/webp"
                        className="hidden"
                        onChange={handlePhotoChange}
                      />
                    </label>
                  )}
                </div>

                <div className="flex gap-3 pt-4">
                  <Button
                    type="submit"
                    className="flex-1 bg-blue-600 hover:bg-blue-700 gap-2"
                    disabled={isSubmitting}
                  >
                    <Send className="h-4 w-4" />
                    {isUploadingPhoto ? 'Mengupload foto...' : isSubmitting ? 'Mengirim...' : 'Kirim Laporan'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1 bg-transparent"
                    onClick={() => setShowReportModal(false)}
                  >
                    Batal
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
