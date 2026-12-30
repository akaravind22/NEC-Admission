import { createHash, randomBytes } from 'node:crypto'
import type { Request, Response, RequestHandler } from 'express'
import { one } from './db'
import { z } from 'zod'
export const token = () => randomBytes(32).toString('hex')
export const digest = (s: string) => createHash('sha256').update(s).digest('hex')
export const cookie = {
  httpOnly: true,
  sameSite: 'strict' as const,
  secure: process.env.SECURE_COOKIE === 'true',
}
export function check(ok: unknown, message: string, status = 400): asserts ok {
  if (!ok) throw Object.assign(new Error(message), { status })
}
export const positive = z.coerce.number().int().positive()
export const line = (size = 100) => z.string().trim().min(1).max(size)
export type User = {
  id: number
  name: string
  email: string
  role: 'Student' | 'Admin' | 'Principal'
  student: number
}
export function permit(
  roles: string[],
  handler: (req: Request, res: Response, user: User) => Promise<unknown>,
): RequestHandler {
  return async (req, res) => {
    const user = await one(
      `SELECT a.id,a.actor AS role,a.display_name AS name,a.email,s.id AS student FROM sessions l JOIN accounts a ON l.account=a.id
 LEFT JOIN campusgate_student.students s ON s.account=a.id WHERE digest=? AND expires>NOW()`,
      [digest(req.cookies.session || '')],
    )
    check(user, 'Please sign in again.', 401)
    check(roles.includes(user.role), 'You do not have permission for this action.', 403)
    const result = await handler(req, res, user)
    if (!res.headersSent) res.json(result ?? { ok: true })
  }
}
export function computer(req: Request) {
  const ua = req.get('user-agent') || ''
  return (
    /Windows NT|Macintosh|X11|CrOS/.test(ua) &&
    !/Mobile|Tablet|Android|iPhone|iPad|iPod|Kindle|Silk|Windows Phone|PlayBook/i.test(ua) &&
    req.get('sec-ch-ua-mobile') !== '?1' &&
    req.get('x-computer') === 'desktop'
  )
}
export const student = (fn: Parameters<typeof permit>[1]) => permit(['Student'], fn)
export const admin = (fn: Parameters<typeof permit>[1]) => permit(['Admin'], fn)
export const staff = (fn: Parameters<typeof permit>[1]) => permit(['Admin', 'Principal'], fn)
