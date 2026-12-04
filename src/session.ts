import 'dotenv/config'
import fs from 'node:fs/promises'
import path from 'node:path'
import { Client } from '@atproto/lex'
import { PasswordSession, type SessionData } from '@atproto/lex-password-session'

const SESSION_FILE = path.resolve(process.cwd(), '.session.json')

async function saveSession(data: SessionData): Promise<void> {
  await fs.writeFile(SESSION_FILE, JSON.stringify(data, null, 2), { mode: 0o600 })
}

async function clearSession(): Promise<void> {
  await fs.rm(SESSION_FILE, { force: true })
}

export async function getAuthenticatedClient(): Promise<Client> {
  const callbacks = {
    onUpdated: (data: SessionData) => saveSession(data),
    onDeleted: () => clearSession(),
  }

  try {
    const raw = await fs.readFile(SESSION_FILE, 'utf8')
    const saved = JSON.parse(raw) as SessionData
    const session = await PasswordSession.resume(saved, callbacks)
    return new Client(session)
  } catch {
    // Fall back to fresh login if no valid cached session exists.
  }

  const service = (process.env.ATPROTO_SERVICE || 'https://eurosky.social').trim()
  const identifier = process.env.ATPROTO_IDENTIFIER?.trim().replace(/^@/, '')
  const password = process.env.ATPROTO_PASSWORD

  if (!identifier || !password) {
    throw new Error(
      'Missing ATPROTO_IDENTIFIER or ATPROTO_PASSWORD in .env (copy .env.example to .env first).'
    )
  }

  const session = await PasswordSession.login({
    service,
    identifier,
    password,
    ...callbacks,
  })

  return new Client(session)
}
