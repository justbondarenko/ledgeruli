import type { H3Event } from 'h3'
import { createError, setResponseHeader } from 'h3'
import { createRemoteJWKSet, jwtVerify } from 'jose'

let accessKeys: { issuer: string; jwks: ReturnType<typeof createRemoteJWKSet> } | undefined

export async function requireDebugAccess(event: H3Event): Promise<string | null> {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  if (import.meta.dev) return null

  const request: Request | undefined = event.context.cloudflare?.request
  const token = request?.headers.get('Cf-Access-Jwt-Assertion')
  const {
    NUXT_LEDGERULI_ORIGIN: origin,
    DEBUG_ACCESS_ISSUER: issuer,
    DEBUG_ACCESS_AUDIENCE: audience,
    DEBUG_ACCESS_EMAIL,
  } = (event.context.cloudflare?.env ?? {}) as Record<string, string | undefined>
  const owner = DEBUG_ACCESS_EMAIL?.trim().toLowerCase()
  const denied = createError({ statusCode: 403, statusMessage: 'Debug access denied' })
  if (
    !request ||
    !origin?.startsWith('https://') ||
    new URL(request.url).origin !== origin ||
    !token ||
    !issuer ||
    !audience ||
    !owner
  )
    throw denied

  try {
    if (accessKeys?.issuer !== issuer) {
      accessKeys = { issuer, jwks: createRemoteJWKSet(new URL('/cdn-cgi/access/certs', issuer)) }
    }
    const { payload } = await jwtVerify(token, accessKeys.jwks, {
      issuer,
      audience,
      algorithms: ['RS256'],
      requiredClaims: ['email', 'exp'],
    })
    if (
      payload.type === 'app' &&
      typeof payload.email === 'string' &&
      payload.email.toLowerCase() === owner
    )
      return payload.email
  } catch {
    throw denied
  }
  throw denied
}
