export enum UserRole {
  ADMIN = 'admin',
  WARUNG = 'warung'
}

export enum UserStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  SUSPENDED = 'suspended'
}

export interface User {
  id: string
  name: string
  email: string
  phone?: string
  Password: string
  role: UserRole
  status: UserStatus
  created_at: Date
  updated_at: Date
}

export interface CreateUserInput {
  name: string
  email: string
  phone?: string
  password: string
  role: UserRole
  status?: UserStatus
}

export interface UpdateUserInput {
  name?: string
  email?: string
  phone?: string
  password?: string
  role?: UserRole
  status?: UserStatus
}
