"use client"

import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import L from 'leaflet'
import { MAP_CONFIG } from '@/lib/config/maps'
import { MapPin, Calendar, AlertCircle, Clock, CheckCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import 'leaflet/dist/leaflet.css'

// Fix Leaflet default marker icon in Next.js
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
    iconRetinaUrl: '/leaflet/marker-icon-2x.png',
    iconUrl: '/leaflet/marker-icon.png',
    shadowUrl: '/leaflet/marker-shadow.png',
})

interface Report {
    id: string
    lat: number
    lng: number
    title: string
    status: string
    location_text: string
    description: string
    created_at: string
}

interface ReportsMapProps {
    reports: Report[]
    height?: string
}

// Create custom colored markers based on status
function createColoredIcon(status: string) {
    const color = MAP_CONFIG.MARKER_COLORS[status as keyof typeof MAP_CONFIG.MARKER_COLORS] || MAP_CONFIG.MARKER_COLORS.pending

    const svgIcon = `
    <svg width="25" height="41" viewBox="0 0 25 41" xmlns="http://www.w3.org/2000/svg">
      <path d="M12.5 0C5.596 0 0 5.596 0 12.5c0 9.375 12.5 28.125 12.5 28.125S25 21.875 25 12.5C25 5.596 19.404 0 12.5 0z" fill="${color}"/>
      <circle cx="12.5" cy="12.5" r="6" fill="white"/>
    </svg>
  `

    return L.divIcon({
        html: svgIcon,
        className: 'custom-marker',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
    })
}

// Get status icon
function getStatusIcon(status: string) {
    switch (status) {
        case 'completed':
            return <CheckCircle className="h-4 w-4 text-green-600" />
        case 'in_progress':
            return <Clock className="h-4 w-4 text-blue-600" />
        default:
            return <AlertCircle className="h-4 w-4 text-yellow-600" />
    }
}

// Get status color
function getStatusColor(status: string) {
    switch (status) {
        case 'completed':
            return "bg-green-100 text-green-800 border-green-300"
        case 'in_progress':
            return "bg-blue-100 text-blue-800 border-blue-300"
        default:
            return "bg-yellow-100 text-yellow-800 border-yellow-300"
    }
}

// Map status to Indonesian
function mapStatusToIndonesian(status: string) {
    const statusMap: Record<string, string> = {
        'pending': 'Diajukan',
        'approved': 'Diajukan',
        'in_progress': 'Diproses',
        'completed': 'Selesai',
        'rejected': 'Ditolak'
    }
    return statusMap[status] || 'Diajukan'
}

export default function ReportsMap({ reports, height = '500px' }: ReportsMapProps) {
    // Filter reports that have valid coordinates
    const validReports = reports.filter(r => r.lat && r.lng)

    if (validReports.length === 0) {
        return (
            <div
                style={{ height }}
                className="rounded-lg border bg-muted flex items-center justify-center"
            >
                <div className="text-center text-muted-foreground">
                    <MapPin className="h-12 w-12 mx-auto mb-2" />
                    <p className="text-sm">Belum ada laporan dengan koordinat lokasi</p>
                </div>
            </div>
        )
    }

    return (
        <div style={{ height }} className="rounded-lg overflow-hidden border">
            <MapContainer
                center={[MAP_CONFIG.DEFAULT_CENTER.lat, MAP_CONFIG.DEFAULT_CENTER.lng]}
                zoom={MAP_CONFIG.DEFAULT_ZOOM}
                style={{ height: '100%', width: '100%' }}
                scrollWheelZoom={true}
            >
                <TileLayer
                    attribution={MAP_CONFIG.TILE_LAYER.attribution}
                    url={MAP_CONFIG.TILE_LAYER.url}
                />

                {validReports.map((report) => (
                    <Marker
                        key={report.id}
                        position={[report.lat, report.lng]}
                        icon={createColoredIcon(report.status)}
                    >
                        <Popup maxWidth={300}>
                            <div className="space-y-2 py-1">
                                <div className="flex items-start justify-between gap-2">
                                    <h3 className="font-semibold text-sm">{report.title}</h3>
                                    <div className="flex items-center gap-1">
                                        {getStatusIcon(report.status)}
                                    </div>
                                </div>

                                <Badge className={`${getStatusColor(report.status)} border text-xs`}>
                                    {mapStatusToIndonesian(report.status)}
                                </Badge>

                                <div className="flex items-start gap-2 text-xs text-muted-foreground">
                                    <MapPin className="h-3 w-3 mt-0.5 flex-shrink-0" />
                                    <span>{report.location_text}</span>
                                </div>

                                <p className="text-xs text-muted-foreground line-clamp-2">
                                    {report.description}
                                </p>

                                <div className="flex items-center gap-1 text-xs text-muted-foreground pt-1 border-t">
                                    <Calendar className="h-3 w-3" />
                                    <span>{new Date(report.created_at).toLocaleDateString('id-ID')}</span>
                                </div>
                            </div>
                        </Popup>
                    </Marker>
                ))}
            </MapContainer>

            {/* Legend */}
            <div className="absolute bottom-4 right-4 bg-white/95 backdrop-blur-sm rounded-lg shadow-lg p-3 z-[1000] border">
                <p className="text-xs font-semibold mb-2">Status Laporan:</p>
                <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: MAP_CONFIG.MARKER_COLORS.pending }}></div>
                        <span>Diajukan</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: MAP_CONFIG.MARKER_COLORS.in_progress }}></div>
                        <span>Diproses</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: MAP_CONFIG.MARKER_COLORS.completed }}></div>
                        <span>Selesai</span>
                    </div>
                </div>
            </div>
        </div>
    )
}
