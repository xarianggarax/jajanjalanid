"use client"

import { use, useState, useEffect } from "react"
import Link from "next/link"
import { ArrowLeft, Store, MapPin, Phone, Clock, MessageCircle, Plus, Minus, Trash2, Loader2, Image } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"

interface MenuItem {
  id: string
  name: string
  description: string
  price: number
  image_url: string
  available: boolean
}

interface WarungData {
  id: string
  name: string
  category: string
  description: string
  address: string
  village: string
  phone: string
  hours: string
  image: string
  status: string
  is_active: boolean
  menus: MenuItem[]
}

interface CartItem {
  id: string
  name: string
  price: number
  quantity: number
}

export default function DetailWarungPage({ params }: { params: Promise<{ id: string }> }) {
  const { toast } = useToast()
  const resolvedParams = use(params)
  
  const [warung, setWarung] = useState<WarungData | null>(null)
  const [loading, setLoading] = useState(true)
  const [cart, setCart] = useState<CartItem[]>([])
  const [customerName, setCustomerName] = useState("")
  const [customerAddress, setCustomerAddress] = useState("")
  const [notes, setNotes] = useState("")
  const [deliveryMethod, setDeliveryMethod] = useState<"diantar" | "diambil">("diantar")
  const [pickupTime, setPickupTime] = useState("")
  const [showCart, setShowCart] = useState(false)

  // Fetch warung data from API
  useEffect(() => {
    const fetchWarungData = async () => {
      try {
        setLoading(true)
        const response = await fetch(`/api/umkm/${resolvedParams.id}`)
        
        if (!response.ok) {
          throw new Error('Warung not found')
        }

        const result = await response.json()
        setWarung(result.data)
      } catch (error) {
        console.error('Error fetching warung:', error)
        toast({
          title: "Error",
          description: "Gagal memuat data warung",
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }

    fetchWarungData()
  }, [resolvedParams.id, toast])

  const addToCart = (item: MenuItem) => {
    if (!item.available) return

    setCart((prevCart) => {
      const existingItem = prevCart.find((cartItem) => cartItem.id === item.id)
      if (existingItem) {
        return prevCart.map((cartItem) =>
          cartItem.id === item.id ? { ...cartItem, quantity: cartItem.quantity + 1 } : cartItem,
        )
      }
      return [...prevCart, { id: item.id, name: item.name, price: item.price, quantity: 1 }]
    })
    toast({
      title: "Ditambahkan ke keranjang",
      description: `${item.name} berhasil ditambahkan`,
    })
  }

  const removeFromCart = (itemId: string) => {
    setCart((prevCart) => prevCart.filter((item) => item.id !== itemId))
  }

  const updateQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(itemId)
    } else {
      setCart((prevCart) => prevCart.map((item) => (item.id === itemId ? { ...item, quantity } : item)))
    }
  }

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)

  const generateWhatsAppMessage = async () => {
    if (cart.length === 0) {
      toast({
        title: "Keranjang kosong",
        description: "Silakan tambahkan item ke keranjang terlebih dahulu",
        variant: "destructive",
      })
      return
    }

    if (!customerName.trim()) {
      toast({
        title: "Data tidak lengkap",
        description: "Silakan isi nama Anda",
        variant: "destructive",
      })
      return
    }

    if (deliveryMethod === "diantar" && !customerAddress.trim()) {
      toast({
        title: "Data tidak lengkap",
        description: "Silakan isi alamat pengiriman",
        variant: "destructive",
      })
      return
    }

    if (deliveryMethod === "diambil" && !pickupTime.trim()) {
      toast({
        title: "Data tidak lengkap",
        description: "Silakan isi jam pengambilan",
        variant: "destructive",
      })
      return
    }

    try {
      // Save order to database
      const orderData = {
        customer_name: customerName,
        warung_id: warung.id,
        note: notes,
        delivery_method: deliveryMethod,
        delivery_address: deliveryMethod === "diantar" ? customerAddress : "",
        pickup_time: deliveryMethod === "diambil" ? pickupTime : "",
        items: cart.map(item => ({
          menu_id: item.id,
          menu_name: item.name,
          qty: item.quantity,
          price: item.price,
        })),
      }

      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderData),
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Gagal menyimpan pesanan')
      }

      toast({
        title: "✅ Pesanan tersimpan",
        description: "Pesanan Anda telah disimpan ke database",
      })

      // Get current date and time for order
      const now = new Date()
      const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
      const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
      
      const dayName = days[now.getDay()]
      const date = now.getDate()
      const month = months[now.getMonth()]
      const year = now.getFullYear()
      const hours = String(now.getHours()).padStart(2, '0')
      const minutes = String(now.getMinutes()).padStart(2, '0')
      
      const orderDateTime = `${dayName}, ${date} ${month} ${year} - ${hours}:${minutes}`

      // Generate WhatsApp message
      const cartItems = cart
        .map((item) => `- ${item.name} x${item.quantity} = Rp ${(item.price * item.quantity).toLocaleString('id-ID')}`)
        .join("\n")

      const deliveryInfo = deliveryMethod === "diantar" 
        ? `Metode: Diantar\nAlamat: ${customerAddress}`
        : `Metode: Diambil\nJam Pengambilan: ${pickupTime}`

      const message = encodeURIComponent(
        `Halo ${warung.name}!\n\n*Data Pemesan*\nNama: ${customerName}\n${deliveryInfo}\n\n*Tanggal Pemesanan*\n${orderDateTime}\n\n*Rincian Pesanan*\n${cartItems}\n\n*Total: Rp ${cartTotal.toLocaleString('id-ID')}*\n\n${notes ? `Catatan: ${notes}` : ""}\n\nMohon konfirmasi ketersediaan dan estimasi waktu pesanan. Terima kasih!`,
      )

      window.open(`https://wa.me/${warung.phone.replace(/[^0-9]/g, "")}?text=${message}`, "_blank")
    } catch (error: any) {
      console.error('Error saving order:', error)
      toast({
        title: "❌ Error",
        description: error.message || "Gagal menyimpan pesanan",
        variant: "destructive",
      })
    }
  }

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Memuat data warung...</p>
        </div>
      </div>
    )
  }

  // Error state
  if (!warung) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Store className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Warung tidak ditemukan</h2>
          <p className="text-muted-foreground mb-4">Warung yang Anda cari tidak tersedia</p>
          <Button asChild>
            <Link href="/umkm">Kembali ke Daftar UMKM</Link>
          </Button>
        </div>
      </div>
    )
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

      <div className="container mx-auto px-4 py-8">
        <Link href="/umkm">
          <Button variant="ghost" className="mb-6">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Kembali ke Daftar UMKM
          </Button>
        </Link>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Left Column - Warung Info */}
          <div className="md:col-span-1 space-y-6">
            <Card>
              <img
                src={warung.image || "/placeholder.svg"}
                alt={warung.name}
                className="w-full h-64 object-cover rounded-t-lg"
              />
              <CardContent className="p-6 space-y-4">
                <div>
                  <div className="flex items-start justify-between mb-2">
                    <h1 className="text-2xl font-bold">{warung.name}</h1>
                    <Badge variant={warung.status === "Buka" ? "default" : "secondary"}>{warung.status}</Badge>
                  </div>
                  <Badge variant="outline">{warung.category}</Badge>
                </div>

                <Separator />

                <p className="text-sm text-muted-foreground leading-relaxed">{warung.description}</p>

                <Separator />

                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <MapPin className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span className="text-sm">{warung.address}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="h-5 w-5 text-primary flex-shrink-0" />
                    <span className="text-sm">{warung.phone}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Clock className="h-5 w-5 text-primary flex-shrink-0" />
                    <span className="text-sm">{warung.hours}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Menu */}
          <div className="md:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Daftar Menu</CardTitle>
              </CardHeader>
              <CardContent>
                {warung.menus && warung.menus.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {warung.menus.map((item: MenuItem) => (
                      <Card key={item.id} className="overflow-hidden">
                        <div className="relative">
                          {item.image_url ? (
                            <img
                              src={item.image_url}
                              alt={item.name}
                              className="w-full h-48 object-cover"
                            />
                          ) : (
                            <div className="w-full h-48 bg-muted flex items-center justify-center">
                              <Image className="h-16 w-16 text-muted-foreground" />
                            </div>
                          )}
                          <Badge
                            className="absolute top-2 right-2"
                            variant={item.available ? "default" : "secondary"}
                          >
                            {item.available ? "Aktif" : "Nonaktif"}
                          </Badge>
                        </div>
                        <CardContent className="p-4 space-y-3">
                          <div>
                            <h3 className="font-semibold text-lg">{item.name}</h3>
                            <p className="text-sm text-muted-foreground line-clamp-2">
                              {item.description || "Tidak ada deskripsi"}
                            </p>
                          </div>
                          <p className="text-lg font-bold text-primary">
                            Rp {item.price.toLocaleString('id-ID')}
                          </p>
                          <Button
                            size="sm"
                            className="w-full gap-2"
                            onClick={() => addToCart(item)}
                            disabled={!item.available}
                          >
                            <Plus className="h-4 w-4" />
                            Tambah ke Keranjang
                          </Button>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Store className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>Belum ada menu tersedia</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {cart.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border shadow-xl">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <p className="text-sm font-medium text-muted-foreground">{cart.length} item dalam keranjang</p>
                <p className="text-lg font-bold">Rp {cartTotal.toLocaleString('id-ID')}</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => setShowCart(!showCart)} className="ml-4">
                {showCart ? "Sembunyikan" : "Lihat Keranjang"}
              </Button>
            </div>

            {showCart && (
              <div className="mt-4 pt-4 border-t space-y-4 max-h-96 overflow-y-auto">
                {cart.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div className="flex-1">
                      <p className="font-medium text-sm">{item.name}</p>
                      <p className="text-xs text-muted-foreground">
                        Rp {item.price.toLocaleString('id-ID')} x {item.quantity}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center border rounded-lg">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="px-2 text-xs font-medium min-w-[24px] text-center">{item.quantity}</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                      <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => removeFromCart(item.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}

                <div className="space-y-3 pt-4 border-t">
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-xs">
                      Nama
                    </Label>
                    <Input
                      id="name"
                      placeholder="Nama Anda"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs">
                      Metode Pengiriman
                    </Label>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant={deliveryMethod === "diantar" ? "default" : "outline"}
                        size="sm"
                        className="flex-1"
                        onClick={() => setDeliveryMethod("diantar")}
                      >
                        Diantar
                      </Button>
                      <Button
                        type="button"
                        variant={deliveryMethod === "diambil" ? "default" : "outline"}
                        size="sm"
                        className="flex-1"
                        onClick={() => setDeliveryMethod("diambil")}
                      >
                        Diambil
                      </Button>
                    </div>
                  </div>
                  {deliveryMethod === "diantar" ? (
                    <div className="space-y-2">
                      <Label htmlFor="address" className="text-xs">
                        Alamat Pengiriman
                      </Label>
                      <Input
                        id="address"
                        placeholder="Alamat lengkap"
                        value={customerAddress}
                        onChange={(e) => setCustomerAddress(e.target.value)}
                        className="text-sm"
                      />
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Label htmlFor="pickupTime" className="text-xs">
                        Jam Pengambilan
                      </Label>
                      <Input
                        id="pickupTime"
                        type="time"
                        placeholder="Pilih jam pengambilan"
                        value={pickupTime}
                        onChange={(e) => setPickupTime(e.target.value)}
                        className="text-sm"
                      />
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="notes" className="text-xs">
                      Catatan (opsional)
                    </Label>
                    <Input
                      id="notes"
                      placeholder="Catatan pesanan"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="text-sm"
                    />
                  </div>
                  <Button onClick={generateWhatsAppMessage} className="w-full" size="sm">
                    <MessageCircle className="mr-2 h-4 w-4" />
                    Pesan via WhatsApp
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add bottom padding when cart is visible */}
      {cart.length > 0 && <div className="h-32 md:h-24"></div>}
    </div>
  )
}
