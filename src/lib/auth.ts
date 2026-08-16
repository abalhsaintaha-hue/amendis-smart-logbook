import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'amendis-smart-logbook-secret-key-2024'
const JWT_EXPIRES_IN = '7d'

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10)
}

export function verifyPassword(password: string, hash: string): boolean {
  try {
    return bcrypt.compareSync(password, hash)
  } catch {
    return false
  }
}

export function createAccessToken(subject: string): string {
  return jwt.sign({ sub: subject }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN })
}

export function verifyAccessToken(token: string): { sub: string } | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { sub: string }
    return payload
  } catch {
    return null
  }
}

export interface AuthUser {
  id: string
  firstName: string | null
  lastName: string | null
  fullName: string
  loginId: string
  username: string
  role: 'CHEF' | 'OPERATOR'
  isActive: boolean
  createdAt: Date
}

export function publicUser(u: {
  id: string
  firstName: string | null
  lastName: string | null
  fullName: string
  loginId: string
  username: string
  role: string
  isActive: boolean
  createdAt: Date
}) {
  return {
    id: u.id,
    first_name: u.firstName,
    last_name: u.lastName,
    full_name: u.fullName,
    login_id: u.loginId,
    username: u.username,
    role: u.role as 'CHEF' | 'OPERATOR',
    is_active: u.isActive,
    created_at: u.createdAt.toISOString(),
  }
}
