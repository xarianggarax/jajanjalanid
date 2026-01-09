"use client"

import { useState, useEffect } from "react"
import { Eye, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { AdminLayout } from "@/components/admin-layout"
import { withAuth } from "@/components/route-guard"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { RoadReportWithStats, ReportStatus } from "@/types/roadReport"

function AdminLaporanPage() {
  const { toast } = useToast()
  const [reportList, setReportList] = useState<RoadReportWithStats[]>([])
  const [loading, setLoading] = useState(true)

  const fetchReports = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/laporan-jalan?withStats=true')
      const result = await response.json()

      if (result.success) {
        setReportList(result.data)
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.error('Error fetching reports:', error)
      toast({
        title: "Error",
        description: "Gagal memuat daftar laporan",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchReports()
  }, [])

  const handleStatusChange = async (id: string, newStatus: ReportStatus) => {
    try {
      const response = await fetch(`/api/laporan-jalan/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: newStatus,
          // TODO: Add moderated_by when auth context provides user info
          moderated_by: 'admin'
        }),
      })

      const result = await response.json()

      if (result.success) {
        setReportList(reportList.map((report) =>
          report.id === id ? { ...report, status: newStatus } : report
        ))
        toast({
          title: "Status diperbarui",
          description: `Status laporan telah diubah menjadi ${newStatus}`,
        })
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.error('Error updating status:', error)
      toast({
        title: "Error",
        description: "Gagal memperbarui status",
        variant: "destructive",
      })
    }
  }

  const getStatusBadgeVariant = (status: ReportStatus) => {
    switch (status) {
      case ReportStatus.COMPLETED:
        return "default"
      case ReportStatus.PENDING:
      case 'pending' as any: // Handle legacy data
        return "secondary"
      case ReportStatus.PROCESSING:
        return "outline" // Or existing appropriate variant
      default:
        return "outline"
    }
  }

  const formatDate = (dateString: string | Date) => {
    return new Date(dateString).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Moderasi Laporan Jalan Rusak</h1>
        </div>

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle>Daftar Laporan</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : reportList.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                Tidak ada laporan ditemukan
              </div>
            ) : (
              <div className="space-y-4">
                {reportList.map((report) => (
                  <div key={report.id} className="border rounded-lg p-4">
                    <div className="flex flex-col md:flex-row gap-4">
                      <img
                        src={report.photo_url || "/placeholder.svg"}
                        alt={report.location_text}
                        className="w-full md:w-32 h-32 object-cover rounded-lg flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-2 mb-2">
                          <div>
                            <h3 className="font-semibold text-lg">{report.title}</h3>
                            <p className="text-sm font-medium text-muted-foreground">{report.location_text}</p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {formatDate(report.created_at)}
                            </p>
                          </div>
                          <Badge variant={getStatusBadgeVariant(report.status)}>
                            {report.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{report.description}</p>
                        <div className="flex flex-wrap items-center gap-3">
                          <div className="flex gap-3 text-sm font-medium text-muted-foreground">
                            <span>{report.vote_count || 0} votes</span>
                            <span>{report.comment_count || 0} komentar</span>
                          </div>

                          <div className="flex items-center gap-2 ml-auto w-full md:w-auto">
                            <Select
                              defaultValue={(report.status as any) === 'pending' ? ReportStatus.PENDING : report.status}
                              onValueChange={(value) => handleStatusChange(report.id, value as ReportStatus)}
                            >
                              <SelectTrigger className="w-full md:w-[180px] h-9">
                                <SelectValue placeholder="Ubah status" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value={ReportStatus.PENDING}>Pending</SelectItem>
                                <SelectItem value={ReportStatus.PROCESSING}>Pengajuan</SelectItem>
                                <SelectItem value={ReportStatus.COMPLETED}>Selesai</SelectItem>
                              </SelectContent>
                            </Select>
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button variant="outline" size="sm">
                                  <Eye className="mr-2 h-3 w-3" />
                                  Detail
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                                <DialogHeader>
                                  <DialogTitle>{report.title}</DialogTitle>
                                  <DialogDescription>{report.location_text}</DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4">
                                  <img
                                    src={report.photo_url || "/placeholder.svg"}
                                    alt={report.location_text}
                                    className="w-full h-64 object-cover rounded-lg"
                                  />
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                      <p className="text-sm"><strong>ID Laporan:</strong> <span className="text-muted-foreground">{report.id}</span></p>
                                      <p className="text-sm"><strong>Tanggal:</strong> <span className="text-muted-foreground">{formatDate(report.created_at)}</span></p>
                                      <p className="text-sm"><strong>Status:</strong> <Badge variant={getStatusBadgeVariant(report.status)}>{report.status}</Badge></p>
                                    </div>
                                    <div className="space-y-2">
                                      <p className="text-sm"><strong>Votes:</strong> <span className="text-muted-foreground">{report.vote_count}</span></p>
                                      <p className="text-sm"><strong>Komentar:</strong> <span className="text-muted-foreground">{report.comment_count}</span></p>
                                    </div>
                                  </div>

                                  <div>
                                    <p className="text-sm font-semibold mb-1">Deskripsi:</p>
                                    <p className="text-sm text-muted-foreground bg-muted p-3 rounded-md">{report.description}</p>
                                  </div>

                                  {report.lat && report.lng && (
                                    <div>
                                      <p className="text-sm font-semibold mb-1">Koordinat:</p>
                                      <p className="text-sm text-muted-foreground">{report.lat}, {report.lng}</p>
                                      <a
                                        href={`https://www.google.com/maps/search/?api=1&query=${report.lat},${report.lng}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-xs text-primary hover:underline"
                                      >
                                        Lihat di Google Maps
                                      </a>
                                    </div>
                                  )}

                                </div>
                              </DialogContent>
                            </Dialog>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  )
}

// Protect this route - only 'admin' role can access
export default withAuth(AdminLaporanPage, 'admin')
