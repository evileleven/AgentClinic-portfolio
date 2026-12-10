import type { Context } from 'hono'
import type { Child } from 'hono/jsx'
import { Layout } from './layout'

const nameCollator = new Intl.Collator('en', { sensitivity: 'base' })

export function compareNames(left: { id: number; name: string }, right: { id: number; name: string }) {
  return nameCollator.compare(left.name, right.name) || left.id - right.id
}

export function recordId(value: unknown) {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return undefined
  const id = Number(value)
  return Number.isSafeInteger(id) ? id : undefined
}

export async function formFields(context: Context) {
  const contentType = context.req.header('content-type')?.split(';')[0].trim().toLowerCase()
  if (contentType !== 'application/x-www-form-urlencoded') return {}
  return context.req.parseBody({ all: true })
}

export function page(context: Context, title: string, content: Child, status: 200 | 400 | 404 | 409 | 500 | 503 = 200) {
  return context.html(`<!doctype html>${<Layout title={title}>{content}</Layout>}`, status)
}
