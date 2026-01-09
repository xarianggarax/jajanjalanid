"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Store, Mail, Lock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { AuthClient } from "@/lib/utils/auth-client"
import Link from "next/link"

export default function WarungLoginPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      console.log('Mengirim request login...', formData)
      const response = await fetch('/api/warung/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      console.log('Response status:', response.status)
      const data = await response.json()
      console.log('Response data:', data)

      if (response.ok && data.success) {
        // Save tokens and user data
        AuthClient.saveTokens(data.tokens.accessToken, data.tokens.refreshToken)
        AuthClient.saveUser(data.user)

        console.log('Tokens dan user disimpan, redirect ke dashboard...')

        toast({
          title: "✅ Login berhasil!",
          description: `Selamat datang, ${data.user.name}`,
        })

        // Redirect to warung dashboard
        setTimeout(() => {
          router.push("/warung/dashboard")
        }, 500)
      } else {
        console.error('Login gagal:', data.error)
        toast({
          title: "❌ Login Gagal",
          description: data.error || "Email atau password salah. Silakan coba lagi.",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error saat login:', error)
      toast({
        title: "Error",
        description: "Terjadi kesalahan saat login. Coba lagi.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-muted/50 to-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
            <Store className="h-6 w-6 text-primary" />
          </div>
          <CardTitle className="text-2xl">Dashboard Warung</CardTitle>
          <CardDescription>Platform UMKM & Kampanye Sosial Jalan Banjit</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="warung@banjit.id"
                  className="pl-10"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  className="pl-10"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                />
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Memproses..." : "Masuk"}
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t space-y-4">
            <p className="text-xs text-muted-foreground text-center">
              Login dengan akun warung Anda
            </p>
            <div className="flex gap-2 flex-col">
              <Link href="/" className="text-sm text-primary hover:underline text-center">
                Kembali ke Beranda
              </Link>
              <Link href="/admin/login" className="text-sm text-primary hover:underline text-center">
                Login sebagai Admin
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
