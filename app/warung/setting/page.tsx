"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { WarungLayout } from "@/components/warung-layout"
import { withAuth } from "@/components/route-guard"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Save, Eye, EyeOff, Loader2, AlertTriangle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { AuthClient } from "@/lib/utils/auth-client"
import { useRouter } from "next/navigation"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

function WarungSettingPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [isEditing, setIsEditing] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [updatingPassword, setUpdatingPassword] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [logoFile, setLogoFile] = useState<File | null>(null)
  
  const [formData, setFormData] = useState({
    ownerName: "",
    email: "",
    phone: "",
    name: "",
    category: "",
    village: "Kelurahan Banjit",
    description: "",
    openTime: "06:00",
    closeTime: "22:00",
    whatsappNumber: "",
  })

  const [originalData, setOriginalData] = useState({
    ownerName: "",
    email: "",
    phone: "",
    name: "",
    category: "",
    village: "Kelurahan Banjit",
    description: "",
    openTime: "06:00",
    closeTime: "22:00",
    whatsappNumber: "",
  })

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  })

  // Load user data on mount
  useEffect(() => {
    loadUserProfile()
  }, [])

  const loadUserProfile = async () => {
    try {
      const token = AuthClient.getAccessToken()
      if (!token) {
        toast({
          title: "❌ Error",
          description: "Token tidak ditemukan. Silakan login kembali.",
          variant: "destructive",
        })
        return
      }

      const response = await fetch('/api/warung/profile', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (response.ok && data.success) {
        // Parse open hours safely
        let openHoursParts = ["06:00", "22:00"]
        if (data.warung?.open_hours) {
          const parts = data.warung.open_hours.split('-')
          if (parts.length === 2) {
            openHoursParts = parts
          }
        }
        
        const userData = {
          ownerName: data.user.name || "",
          email: data.user.email || "",
          phone: data.user.phone || "",
          name: data.warung?.name || "",
          category: data.warung?.category || "",
          village: data.warung?.village || "Kelurahan Banjit",
          description: data.warung?.description || "",
          openTime: openHoursParts[0],
          closeTime: openHoursParts[1],
          whatsappNumber: data.warung?.whatsapp_number || "",
        }
        setFormData(userData)
        setOriginalData(userData)
        setLogoUrl(data.warung?.logo_url || null)
      } else {
        toast({
          title: "❌ Error",
          description: data.error || "Gagal memuat data profil",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error loading profile:', error)
      toast({
        title: "❌ Error",
        description: "Terjadi kesalahan saat memuat data profil",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setPasswordData((prev) => ({ ...prev, [name]: value }))
  }

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: "❌ Error",
        description: "Ukuran file terlalu besar. Maksimal 2MB.",
        variant: "destructive",
      })
      return
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "❌ Error",
        description: "File harus berupa gambar.",
        variant: "destructive",
      })
      return
    }

    setLogoFile(file)

    // Preview image
    const reader = new FileReader()
    reader.onloadend = () => {
      setLogoUrl(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleSaveProfile = async () => {
    setSaving(true)
    try {
      const token = AuthClient.getAccessToken()
      if (!token) {
        toast({
          title: "❌ Error",
          description: "Token tidak ditemukan. Silakan login kembali.",
          variant: "destructive",
        })
        return
      }

      // Prepare data with logo
      const dataToSend = {
        ...formData,
        logo_url: logoUrl,
      }

      const response = await fetch('/api/warung/update-profile', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(dataToSend),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        toast({
          title: "✅ Berhasil",
          description: "Profil berhasil diperbarui",
        })
        setOriginalData(formData)
        setIsEditing(false)
        
        // Update stored user data
        AuthClient.saveUser(data.user)
      } else {
        toast({
          title: "❌ Gagal",
          description: data.error || "Gagal memperbarui profil",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error updating profile:', error)
      toast({
        title: "❌ Error",
        description: "Terjadi kesalahan saat memperbarui profil",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleUpdatePassword = async () => {
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      toast({
        title: "❌ Error",
        description: "Semua field password wajib diisi",
        variant: "destructive",
      })
      return
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast({
        title: "❌ Error",
        description: "Konfirmasi password tidak cocok",
        variant: "destructive",
      })
      return
    }

    setUpdatingPassword(true)
    try {
      const token = AuthClient.getAccessToken()
      if (!token) {
        toast({
          title: "❌ Error",
          description: "Token tidak ditemukan. Silakan login kembali.",
          variant: "destructive",
        })
        return
      }

      const response = await fetch('/api/warung/update-password', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(passwordData),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        toast({
          title: "✅ Berhasil",
          description: "Password berhasil diubah",
        })
        // Reset password form
        setPasswordData({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        })
      } else {
        toast({
          title: "❌ Gagal",
          description: data.error || "Gagal mengubah password",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error updating password:', error)
      toast({
        title: "❌ Error",
        description: "Terjadi kesalahan saat mengubah password",
        variant: "destructive",
      })
    } finally {
      setUpdatingPassword(false)
    }
  }

  const handleCancelEdit = () => {
    setFormData(originalData)
    setIsEditing(false)
  }

  const handleDeleteAccount = async () => {
    setDeleting(true)
    try {
      const token = AuthClient.getAccessToken()
      if (!token) {
        toast({
          title: "❌ Error",
          description: "Token tidak ditemukan. Silakan login kembali.",
          variant: "destructive",
        })
        return
      }

      const response = await fetch('/api/warung/delete-account', {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (response.ok && data.success) {
        toast({
          title: "✅ Berhasil",
          description: "Akun berhasil dinonaktifkan",
        })

        // Logout and redirect to login page
        AuthClient.logout()
        setTimeout(() => {
          router.push('/warung/login')
        }, 1000)
      } else {
        toast({
          title: "❌ Gagal",
          description: data.error || "Gagal menonaktifkan akun",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error deactivating account:', error)
      toast({
        title: "❌ Error",
        description: "Terjadi kesalahan saat menonaktifkan akun",
        variant: "destructive",
      })
    } finally {
      setDeleting(false)
      setShowDeleteDialog(false)
    }
  }

  if (loading) {
    return (
      <WarungLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </WarungLayout>
    )
  }

  return (
    <WarungLayout>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h2 className="text-3xl font-bold mb-2">Setting Akun</h2>
          <p className="text-muted-foreground">Kelola informasi warung dan akun Anda</p>
        </div>

        {/* Profil Warung */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Informasi Warung</CardTitle>
            <Button variant={isEditing ? "default" : "outline"} size="sm" onClick={() => setIsEditing(!isEditing)}>
              {isEditing ? "Batal" : "Edit"}
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Nama Warung</label>
                <Input
                  value={formData.name}
                  name="name"
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  placeholder="Nama warung"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Kategori Warung</label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  className="w-full px-3 py-2 border rounded-lg bg-background text-foreground disabled:opacity-50"
                >
                  <option value="">Pilih Kategori</option>
                  <option value="Aneka Nasi">Aneka Nasi</option>
                  <option value="Bakso dan Aneka Nasi">Bakso dan Aneka Nasi</option>
                  <option value="Seblak">Seblak</option>
                  <option value="Aneka Nasi dan Sate">Aneka Nasi dan Sate</option>
                  <option value="Cemilan">Cemilan</option>
                  <option value="Minuman">Minuman</option>
                  <option value="Bakso">Bakso</option>
                  <option value="Cemilan dan Minuman">Cemilan dan Minuman</option>
                  <option value="Bakso Mie Ayam dan Seblak">Bakso Mie Ayam dan Seblak</option>
                  <option value="Sate">Sate</option>
                  <option value="Non Halal">Non Halal</option>
                  <option value="Bakso Mie Ayam dan Minuman">Bakso Mie Ayam dan Minuman</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Nama Pemilik</label>
                <Input value={formData.ownerName} name="ownerName" onChange={handleInputChange} disabled={!isEditing} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Email</label>
                <Input
                  type="email"
                  value={formData.email}
                  name="email"
                  onChange={handleInputChange}
                  disabled={!isEditing}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Nomor Telepon</label>
                <Input value={formData.phone} name="phone" onChange={handleInputChange} disabled={!isEditing} placeholder="08xxxxxxxxxx" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">WhatsApp</label>
                <Input value={formData.whatsappNumber} name="whatsappNumber" onChange={handleInputChange} disabled={!isEditing} placeholder="08xxxxxxxxxx" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Desa</label>
                <select
                  name="village"
                  value={formData.village}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  className="w-full px-3 py-2 border rounded-lg bg-background text-foreground disabled:opacity-50"
                >
                  <option>Kelurahan Banjit</option>
                  <option>Kampung Argomulyo</option>
                  <option>Kampung Bali Sadhar</option>
                  <option>Kampung Donomulyo</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Jam Operasional</label>
                <div className="flex gap-2">
                  <Input
                    type="time"
                    value={formData.openTime}
                    name="openTime"
                    onChange={handleInputChange}
                    disabled={!isEditing}
                  />
                  <span className="py-2">-</span>
                  <Input
                    type="time"
                    value={formData.closeTime}
                    name="closeTime"
                    onChange={handleInputChange}
                    disabled={!isEditing}
                  />
                </div>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-2">Logo Warung</label>
                <div className="space-y-3">
                  {logoUrl ? (
                    <div className="flex items-center gap-4">
                      <img
                        src={logoUrl}
                        alt="Logo Warung"
                        className="w-32 h-32 object-cover rounded-lg border"
                      />
                      {isEditing && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setLogoUrl(null)
                            setLogoFile(null)
                          }}
                        >
                          Hapus Logo
                        </Button>
                      )}
                    </div>
                  ) : (
                    !isEditing && (
                      <p className="text-sm text-muted-foreground">Belum ada logo</p>
                    )
                  )}
                  <div>
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoChange}
                      disabled={!isEditing}
                      className="cursor-pointer"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Maksimal 2MB. Format: JPG, PNG, GIF
                    </p>
                  </div>
                </div>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-2">Deskripsi Warung</label>
                <textarea
                  value={formData.description}
                  name="description"
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  rows={3}
                  className="w-full px-3 py-2 border rounded-lg bg-background text-foreground disabled:opacity-50"
                />
              </div>
            </div>

            {isEditing && (
              <div className="flex gap-3 pt-4 border-t">
                <Button className="gap-2" onClick={handleSaveProfile} disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Simpan Perubahan
                    </>
                  )}
                </Button>
                <Button variant="outline" onClick={handleCancelEdit} disabled={saving}>
                  Batal
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Ubah Password */}
        <Card>
          <CardHeader>
            <CardTitle>Ubah Password</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Password Saat Ini</label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="Masukkan password saat ini"
                  value={passwordData.currentPassword}
                  name="currentPassword"
                  onChange={handlePasswordChange}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Password Baru</label>
              <Input
                type="password"
                placeholder="Masukkan password baru"
                value={passwordData.newPassword}
                name="newPassword"
                onChange={handlePasswordChange}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Konfirmasi Password</label>
              <Input
                type="password"
                placeholder="Konfirmasi password baru"
                value={passwordData.confirmPassword}
                name="confirmPassword"
                onChange={handlePasswordChange}
              />
            </div>

            <Button className="gap-2" onClick={handleUpdatePassword} disabled={updatingPassword}>
              {updatingPassword ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Mengubah...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Ubah Password
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Zona Berbahaya */}
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="text-destructive">Zona Berbahaya</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h4 className="font-medium mb-2">Nonaktifkan Akun</h4>
              <p className="text-sm text-muted-foreground mb-4">
                Menonaktifkan akun akan membuat akun Anda tidak dapat digunakan. Data Anda tetap tersimpan dan dapat diaktifkan kembali oleh admin. Untuk menghapus akun secara permanen, hubungi admin.
              </p>
              <Button 
                variant="destructive" 
                onClick={() => setShowDeleteDialog(true)}
                disabled={deleting}
              >
                {deleting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Menonaktifkan...
                  </>
                ) : (
                  'Nonaktifkan Akun'
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Dialog Konfirmasi Hapus Akun */}
        <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-destructive">
                <AlertTriangle className="h-5 w-5" />
                Konfirmasi Nonaktifkan Akun
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-2 pt-4 text-sm text-muted-foreground">
              <div className="font-semibold">Apakah Anda yakin ingin menonaktifkan akun ini?</div>
              <div>Dengan menonaktifkan akun:</div>
              <ul className="list-disc list-inside space-y-1 text-sm">
                <li>Akun Anda tidak dapat digunakan untuk login</li>
                <li>Data warung tidak akan ditampilkan</li>
                <li>Semua data tetap tersimpan di database</li>
                <li>Akun dapat diaktifkan kembali oleh admin</li>
              </ul>
              <div className="font-semibold text-blue-600 pt-2">
                💡 Untuk menghapus akun secara permanen, hubungi admin melalui halaman admin UMKM.
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                onClick={() => setShowDeleteDialog(false)}
                disabled={deleting}
              >
                Batal
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteAccount}
                disabled={deleting}
              >
                {deleting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Menonaktifkan...
                  </>
                ) : (
                  'Ya, Nonaktifkan Akun'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </WarungLayout>
  )
}

// Protect this route - only 'warung' role can access
export default withAuth(WarungSettingPage, 'warung')
