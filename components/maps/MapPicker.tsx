"use client"

import { useState, useEffect, useRef } from 'react'
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet'
import L from 'leaflet'
import { MAP_CONFIG } from '@/lib/config/maps'
import { searchLocation, reverseGeocode } from '@/lib/utils/geocoding'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { MapPin, Navigation, Search, X } from 'lucide-react'
import 'leaflet/dist/leaflet.css'

// Fix Leaflet default marker icon in Next.js
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
    iconRetinaUrl: '/leaflet/marker-icon-2x.png',
    iconUrl: '/leaflet/marker-icon.png',
    shadowUrl: '/leaflet/marker-shadow.png',
})

interface MapPickerProps {
    onLocationSelect: (data: {
        lat: number
        lng: number
        address: string
    }) => void
    initialLat?: number
    initialLng?: number
    height?: string
}

interface SearchResult {
    place_id: number
    display_name: string
    lat: string
    lon: string
}

// Component to handle map clicks and marker dragging
function MapClickHandler({
    onLocationSelect
}: {
    onLocationSelect: (lat: number, lng: number) => void
}) {
    useMapEvents({
        click: (e) => {
            onLocationSelect(e.latlng.lat, e.latlng.lng)
        },
    })
    return null
}

// Component to update map view
function ChangeView({ center, zoom }: { center: [number, number]; zoom: number }) {
    const map = useMap()
    useEffect(() => {
        map.setView(center, zoom)
    }, [center, zoom, map])
    return null
}

export default function MapPicker({
    onLocationSelect,
    initialLat,
    initialLng,
    height = '400px'
}: MapPickerProps) {
    const [position, setPosition] = useState<[number, number]>([
        initialLat || MAP_CONFIG.DEFAULT_CENTER.lat,
        initialLng || MAP_CONFIG.DEFAULT_CENTER.lng
    ])
    const [searchQuery, setSearchQuery] = useState('')
    const [searchResults, setSearchResults] = useState<SearchResult[]>([])
    const [showResults, setShowResults] = useState(false)
    const [isSearching, setIsSearching] = useState(false)
    const [isGettingLocation, setIsGettingLocation] = useState(false)
    const searchTimeoutRef = useRef<NodeJS.Timeout>()
    const markerRef = useRef<L.Marker>(null)

    // Handle search with debounce
    useEffect(() => {
        if (searchQuery.length < 3) {
            setSearchResults([])
            setShowResults(false)
            return
        }

        setIsSearching(true)

        // Clear previous timeout
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current)
        }

        // Debounce search
        searchTimeoutRef.current = setTimeout(async () => {
            const results = await searchLocation(searchQuery)
            setSearchResults(results)
            setShowResults(true)
            setIsSearching(false)
        }, 500)

        return () => {
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current)
            }
        }
    }, [searchQuery])

    // Handle location selection from map click or marker drag
    const handleLocationSelect = async (lat: number, lng: number) => {
        setPosition([lat, lng])

        // Reverse geocode to get address
        const address = await reverseGeocode(lat, lng)

        onLocationSelect({
            lat,
            lng,
            address
        })
    }

    // Handle search result selection
    const handleResultSelect = async (result: SearchResult) => {
        const lat = parseFloat(result.lat)
        const lng = parseFloat(result.lon)

        setPosition([lat, lng])
        setSearchQuery('')
        setShowResults(false)

        onLocationSelect({
            lat,
            lng,
            address: result.display_name
        })
    }

    // Get user's current location
    const handleUseMyLocation = () => {
        setIsGettingLocation(true)

        if ('geolocation' in navigator) {
            navigator.geolocation.getCurrentPosition(
                async (position) => {
                    const lat = position.coords.latitude
                    const lng = position.coords.longitude

                    setPosition([lat, lng])

                    const address = await reverseGeocode(lat, lng)
                    onLocationSelect({ lat, lng, address })

                    setIsGettingLocation(false)
                },
                (error) => {
                    console.error('Error getting location:', error)
                    setIsGettingLocation(false)
                    alert('Tidak dapat mengakses lokasi Anda. Pastikan izin lokasi diaktifkan.')
                }
            )
        } else {
            setIsGettingLocation(false)
            alert('Browser Anda tidak mendukung geolocation')
        }
    }

    // Handle marker drag
    const handleMarkerDrag = () => {
        const marker = markerRef.current
        if (marker) {
            const { lat, lng } = marker.getLatLng()
            handleLocationSelect(lat, lng)
        }
    }

    return (
        <div className="space-y-3">
            {/* Search Input */}
            <div className="relative">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        type="text"
                        placeholder="Cari lokasi di Banjit..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10 pr-10"
                    />
                    {searchQuery && (
                        <button
                            onClick={() => {
                                setSearchQuery('')
                                setShowResults(false)
                            }}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    )}
                </div>

                {/* Search Results Dropdown */}
                {showResults && searchResults.length > 0 && (
                    <div className="absolute z-[1000] w-full mt-1 bg-background border rounded-lg shadow-lg max-h-60 overflow-y-auto">
                        {searchResults.map((result) => (
                            <button
                                key={result.place_id}
                                onClick={() => handleResultSelect(result)}
                                className="w-full px-4 py-3 text-left hover:bg-muted transition-colors border-b last:border-b-0 flex items-start gap-2"
                            >
                                <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                                <span className="text-sm">{result.display_name}</span>
                            </button>
                        ))}
                    </div>
                )}

                {isSearching && (
                    <div className="absolute z-[1000] w-full mt-1 bg-background border rounded-lg shadow-lg p-4 text-center text-sm text-muted-foreground">
                        Mencari lokasi...
                    </div>
                )}

                {showResults && searchResults.length === 0 && !isSearching && searchQuery.length >= 3 && (
                    <div className="absolute z-[1000] w-full mt-1 bg-background border rounded-lg shadow-lg p-4 text-center text-sm text-muted-foreground">
                        Tidak ada hasil untuk "{searchQuery}". Coba kata kunci lain atau klik langsung di peta.
                    </div>
                )}
            </div>

            {/* Use My Location Button */}
            <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleUseMyLocation}
                disabled={isGettingLocation}
                className="w-full"
            >
                <Navigation className="h-4 w-4 mr-2" />
                {isGettingLocation ? 'Mendapatkan lokasi...' : 'Gunakan Lokasi Saya'}
            </Button>

            {/* Map */}
            <div style={{ height }} className="rounded-lg overflow-hidden border">
                <MapContainer
                    center={position}
                    zoom={MAP_CONFIG.DEFAULT_ZOOM}
                    style={{ height: '100%', width: '100%' }}
                    scrollWheelZoom={true}
                >
                    <TileLayer
                        attribution={MAP_CONFIG.TILE_LAYER.attribution}
                        url={MAP_CONFIG.TILE_LAYER.url}
                    />

                    <ChangeView center={position} zoom={MAP_CONFIG.DEFAULT_ZOOM} />

                    <MapClickHandler onLocationSelect={handleLocationSelect} />

                    <Marker
                        position={position}
                        draggable={true}
                        eventHandlers={{
                            dragend: handleMarkerDrag
                        }}
                        ref={markerRef}
                    />
                </MapContainer>
            </div>

            {/* Coordinates Display */}
            <div className="text-xs text-muted-foreground text-center">
                <MapPin className="h-3 w-3 inline mr-1" />
                Koordinat: {position[0].toFixed(6)}, {position[1].toFixed(6)}
                <br />
                <span className="text-xs">Klik pada peta atau drag marker untuk menyesuaikan lokasi</span>
            </div>
        </div>
    )
}
