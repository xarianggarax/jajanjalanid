'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { AdminLayout } from '@/components/admin-layout'
import { withAuth } from '@/components/route-guard'
import { AuthClient } from '@/lib/utils/auth-client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { UserStatus } from '@/types/user'

interface User {
  id: string
  name: string
  email: string
  phone: string
  role: 'admin' | 'warung'
  status: UserStatus
  created_at: string
  warung?: {
    id: string
    name: string
    category: string
    is_active: boolean
  } | null
}

function AdminUsersPage() {
  const router = useRouter()
  const [users, setUsers] = useState<User[]>([])
  const [filteredUsers, setFilteredUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [roleFilter, setRoleFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'warung' as 'admin' | 'warung',
    status: UserStatus.ACTIVE,
    profile_picture: ''
  })

  useEffect(() => {
    fetchUsers()
  }, [])

  useEffect(() => {
    filterUsers()
  }, [users, roleFilter, searchQuery])

  const fetchUsers = async () => {
    try {
      setLoading(true)
      const token = AuthClient.getAccessToken()

      if (!token) {
        window.location.href = '/admin/login'
        return
      }

      const response = await fetch('/api/admin/users', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      if (response.status === 401 || response.status === 403) {
        AuthClient.logout()
        window.location.href = '/admin/login'
        return
      }

      const data = await response.json()

      if (data.success) {
        setUsers(data.data)
      } else {
        console.error('Failed to fetch users:', data.error)
      }
    } catch (error) {
      console.error('Error fetching users:', error)
    } finally {
      setLoading(false)
    }
  }

  const filterUsers = () => {
    let filtered = users

    // Filter by role
    if (roleFilter !== 'all') {
      filtered = filtered.filter(user => user.role === roleFilter)
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(user => 
        user.name.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        user.phone.includes(query) ||
        (user.warung && user.warung.name.toLowerCase().includes(query))
      )
    }

    setFilteredUsers(filtered)
  }

  const handleStatusChange = async (userId: string, newStatus: UserStatus) => {
    try {
      const token = AuthClient.getAccessToken()

      const response = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          userId,
          status: newStatus,
        }),
      })

      const data = await response.json()

      if (data.success) {
        // Update local state
        setUsers(users.map(user => 
          user.id === userId ? { ...user, status: newStatus } : user
        ))
      } else {
        alert('Gagal mengubah status: ' + data.error)
      }
    } catch (error) {
      console.error('Error updating status:', error)
      alert('Terjadi kesalahan saat mengubah status')
    }
  }

  const handleDeleteUser = async () => {
    if (!selectedUser) return

    try {
      const token = AuthClient.getAccessToken()

      const response = await fetch(`/api/admin/users?userId=${selectedUser.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (response.ok && data.success) {
        // Remove from local state
        setUsers(users.filter(user => user.id !== selectedUser.id))
        setDeleteDialogOpen(false)
        setSelectedUser(null)
        alert('User berhasil dihapus')
      } else {
        alert('Gagal menghapus user: ' + (data.error || 'Unknown error'))
      }
    } catch (error) {
      console.error('Error deleting user:', error)
      alert('Terjadi kesalahan saat menghapus user')
    }
  }

  const openDeleteDialog = (user: User) => {
    setSelectedUser(user)
    setDeleteDialogOpen(true)
  }

  const openCreateDialog = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      password: '',
      role: 'warung',
      status: UserStatus.ACTIVE,
      profile_picture: ''
    })
    setCreateDialogOpen(true)
  }

  const openEditDialog = (user: User) => {
    setSelectedUser(user)
    setFormData({
      name: user.name,
      email: user.email,
      phone: user.phone,
      password: '',
      role: user.role,
      status: user.status,
      profile_picture: (user as any).profile_picture || ''
    })
    setEditDialogOpen(true)
  }

  const handleUpdateUser = async () => {
    if (!selectedUser) return

    try {
      const token = AuthClient.getAccessToken()

      // Validate required fields
      if (!formData.name || !formData.email || !formData.phone) {
        alert('Nama, email, dan telepon wajib diisi')
        return
      }

      const updateData: any = {
        userId: selectedUser.id,
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        role: formData.role,
        status: formData.status,
        profile_picture: formData.profile_picture
      }

      // Only include password if it's provided
      if (formData.password && formData.password.length > 0) {
        if (formData.password.length < 6) {
          alert('Password minimal 6 karakter')
          return
        }
        updateData.password = formData.password
      }

      const response = await fetch('/api/admin/users/update', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(updateData),
      })

      const data = await response.json()

      if (data.success) {
        // Refresh user list
        await fetchUsers()
        setEditDialogOpen(false)
        setSelectedUser(null)
        alert('User berhasil diperbarui')
      } else {
        alert('Gagal memperbarui user: ' + data.error)
      }
    } catch (error) {
      console.error('Error updating user:', error)
      alert('Terjadi kesalahan saat memperbarui user')
    }
  }

  const handleCreateUser = async () => {
    try {
      const token = AuthClient.getAccessToken()

      // Validate required fields
      if (!formData.name || !formData.email || !formData.phone || !formData.password) {
        alert('Semua field wajib diisi')
        return
      }

      if (formData.password.length < 6) {
        alert('Password minimal 6 karakter')
        return
      }

      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          password: formData.password,
          role: formData.role,
          status: formData.status,
          profile_picture: formData.profile_picture
        }),
      })

      const data = await response.json()

      if (data.success) {
        // Refresh user list
        await fetchUsers()
        setCreateDialogOpen(false)
        alert('User berhasil ditambahkan')
      } else {
        alert('Gagal menambahkan user: ' + data.error)
      }
    } catch (error) {
      console.error('Error creating user:', error)
      alert('Terjadi kesalahan saat menambahkan user')
    }
  }

  const getStatusBadge = (status: UserStatus) => {
    const statusMap = {
      [UserStatus.ACTIVE]: { label: 'Aktif', variant: 'default' as const },
      [UserStatus.SUSPENDED]: { label: 'Ditangguhkan', variant: 'destructive' as const },
      [UserStatus.INACTIVE]: { label: 'Nonaktif', variant: 'secondary' as const },
    }

    const statusInfo = statusMap[status] || { label: status, variant: 'default' as const }
    return <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
  }

  const getRoleBadge = (role: string) => {
    return (
      <Badge variant={role === 'admin' ? 'default' : 'outline'}>
        {role === 'admin' ? 'Admin' : 'Warung'}
      </Badge>
    )
  }

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-4 text-gray-600">Memuat data...</p>
          </div>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Manajemen User</h1>
            <p className="text-gray-600 mt-1">Kelola akun user dan warung</p>
          </div>
          <Button onClick={openCreateDialog}>
            + Tambah User
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Filter & Pencarian</CardTitle>
            <CardDescription>Cari dan filter user berdasarkan kriteria</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Role</Label>
                <Select value={roleFilter} onValueChange={setRoleFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih Role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua Role</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="warung">Warung</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Pencarian</Label>
                <Input
                  placeholder="Cari nama, email, telepon, atau nama warung..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4">
          {filteredUsers.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-gray-500">
                Tidak ada user yang ditemukan
              </CardContent>
            </Card>
          ) : (
            filteredUsers.map((user) => (
              <Card key={user.id}>
                <CardContent className="pt-6">
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                    <div className="flex-1 space-y-3">
                      <div className="flex items-center gap-3">
                        <h3 className="font-semibold text-lg">{user.name}</h3>
                        {getRoleBadge(user.role)}
                        {getStatusBadge(user.status)}
                      </div>
                      
                      <div className="space-y-1 text-sm text-gray-600">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">Email:</span>
                          <span>{user.email}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">Telepon:</span>
                          <span>{user.phone}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">Terdaftar:</span>
                          <span>{new Date(user.created_at).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric'
                          })}</span>
                        </div>
                      </div>

                      {user.warung && (
                        <>
                          <Separator className="my-2" />
                          <div className="space-y-1 text-sm">
                            <div className="flex items-center gap-2">
                              <span className="font-medium">Nama Warung:</span>
                              <span>{user.warung.name}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">Kategori:</span>
                              <span>{user.warung.category}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">Status Warung:</span>
                              <Badge variant={user.warung.is_active ? 'default' : 'secondary'}>
                                {user.warung.is_active ? 'Aktif' : 'Nonaktif'}
                              </Badge>
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="flex flex-col gap-2 md:min-w-[200px]">
                      <Label className="text-sm">Ubah Status</Label>
                      <Select
                        value={user.status}
                        onValueChange={(value) => handleStatusChange(user.id, value as UserStatus)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={UserStatus.ACTIVE}>Aktif</SelectItem>
                          <SelectItem value={UserStatus.SUSPENDED}>Ditangguhkan</SelectItem>
                          <SelectItem value={UserStatus.INACTIVE}>Nonaktif</SelectItem>
                        </SelectContent>
                      </Select>

                      <Button
                        variant="outline"
                        onClick={() => openEditDialog(user)}
                        className="w-full"
                      >
                        Edit User
                      </Button>

                      <Button
                        variant="destructive"
                        onClick={() => openDeleteDialog(user)}
                        className="w-full"
                      >
                        Hapus User
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        <div className="text-sm text-gray-600">
          Menampilkan {filteredUsers.length} dari {users.length} user
        </div>
      </div>

      {/* Edit User Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>
              Perbarui informasi user
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Nama Lengkap</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Masukkan nama lengkap"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-email">Email</Label>
              <Input
                id="edit-email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="contoh@email.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-phone">Nomor Telepon</Label>
              <Input
                id="edit-phone"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="08xxxxxxxxxx"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-password">Password Baru (opsional)</Label>
              <Input
                id="edit-password"
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="Kosongkan jika tidak ingin mengubah"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-role">Role</Label>
              <Select
                value={formData.role}
                onValueChange={(value: 'admin' | 'warung') => setFormData({ ...formData, role: value })}
              >
                <SelectTrigger id="edit-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="warung">Warung</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-status">Status</Label>
              <Select
                value={formData.status}
                onValueChange={(value: UserStatus) => setFormData({ ...formData, status: value })}
              >
                <SelectTrigger id="edit-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={UserStatus.ACTIVE}>Aktif</SelectItem>
                  <SelectItem value={UserStatus.SUSPENDED}>Ditangguhkan</SelectItem>
                  <SelectItem value={UserStatus.INACTIVE}>Nonaktif</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setEditDialogOpen(false)
                setSelectedUser(null)
              }}
            >
              Batal
            </Button>
            <Button onClick={handleUpdateUser}>
              Simpan Perubahan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create User Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tambah User Baru</DialogTitle>
            <DialogDescription>
              Buat akun user baru untuk sistem
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nama Lengkap</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Masukkan nama lengkap"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="contoh@email.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Nomor Telepon</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="08xxxxxxxxxx"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="Minimal 6 karakter"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="role">Role</Label>
              <Select
                value={formData.role}
                onValueChange={(value: 'admin' | 'warung') => setFormData({ ...formData, role: value })}
              >
                <SelectTrigger id="role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="warung">Warung</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select
                value={formData.status}
                onValueChange={(value: UserStatus) => setFormData({ ...formData, status: value })}
              >
                <SelectTrigger id="status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={UserStatus.ACTIVE}>Aktif</SelectItem>
                  <SelectItem value={UserStatus.SUSPENDED}>Ditangguhkan</SelectItem>
                  <SelectItem value={UserStatus.INACTIVE}>Nonaktif</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCreateDialogOpen(false)}
            >
              Batal
            </Button>
            <Button onClick={handleCreateUser}>
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Konfirmasi Hapus User</DialogTitle>
            <DialogDescription>
              Apakah Anda yakin ingin menghapus user ini?
            </DialogDescription>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-2 py-4">
              <div className="text-sm">
                <span className="font-medium">Nama:</span> {selectedUser.name}
              </div>
              <div className="text-sm">
                <span className="font-medium">Email:</span> {selectedUser.email}
              </div>
              {selectedUser.warung && (
                <div className="text-sm text-red-600 font-medium">
                  ⚠️ Warung "{selectedUser.warung.name}" juga akan dihapus
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDeleteDialogOpen(false)
                setSelectedUser(null)
              }}
            >
              Batal
            </Button>
            <Button variant="destructive" onClick={handleDeleteUser}>
              Hapus
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  )
}

export default withAuth(AdminUsersPage, 'admin')
