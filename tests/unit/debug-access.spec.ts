// @vitest-environment node
import { exportJWK, generateKeyPair, SignJWT } from 'jose'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { requireDebugAccess } from '../../server/utils/debug-access'

const origin = 'https://ledger.example.com'
const env = {
  NUXT_LEDGERULI_ORIGIN: origin,
  DEBUG_ACCESS_ISSUER: 'https://example.cloudflareaccess.com',
  DEBUG_ACCESS_AUDIENCE: 'ledgeruli',
  DEBUG_ACCESS_EMAIL: 'owner@example.com',
}
const { privateKey, publicKey } = await generateKeyPair('RS256', { extractable: true })
const jwks = { keys: [{ ...(await exportJWK(publicKey)), kid: 'test' }] }

function authorize(token?: string, requestOrigin = origin, bindings: Partial<typeof env> = env) {
  const headers = new Headers({ 'Cf-Access-Authenticated-User-Email': env.DEBUG_ACCESS_EMAIL })
  if (token) headers.set('Cf-Access-Jwt-Assertion', token)
  const setHeader = vi.fn()
  const event = {
    context: {
      cloudflare: { request: new Request(`${requestOrigin}/debug`, { headers }), env: bindings },
    },
    node: { res: { setHeader } },
  } as unknown as Parameters<typeof requireDebugAccess>[0]
  const result = requireDebugAccess(event)
  expect(setHeader).toHaveBeenCalledWith('Cache-Control', 'private, no-store')
  return result
}

function sign(claims: Record<string, unknown> = {}, key = privateKey) {
  return new SignJWT({
    type: 'app',
    email: env.DEBUG_ACCESS_EMAIL,
    exp: Math.floor(Date.now() / 1000) + 60,
    iss: env.DEBUG_ACCESS_ISSUER,
    aud: [env.DEBUG_ACCESS_AUDIENCE],
    ...claims,
  })
    .setProtectedHeader({ alg: 'RS256', kid: 'test' })
    .sign(key)
}

beforeEach(() => {
  vi.stubGlobal('fetch', async () => Response.json(jwks))
})

afterEach(() => vi.unstubAllGlobals())

it('returns the verified Cloudflare Access email for the configured owner', async () => {
  const email = 'Owner@example.com'
  await expect(authorize(await sign({ email }))).resolves.toBe(email)
})

it('denies unsigned or invalid identity, other users, and non-production hosts', async () => {
  const { privateKey: untrustedKey } = await generateKeyPair('RS256')
  const invalidTokens = [
    undefined,
    await sign({}, untrustedKey),
    await sign({ email: 'someone-else@example.com' }),
    await sign({ aud: ['different-app'] }),
    await sign({ iss: 'https://another.cloudflareaccess.com' }),
    await sign({ exp: 1 }),
    await sign({ type: 'org' }),
  ]
  for (const token of invalidTokens) {
    await expect(authorize(token)).rejects.toMatchObject({ statusCode: 403 })
  }
  await expect(authorize(await sign(), 'https://preview.workers.dev')).rejects.toMatchObject({
    statusCode: 403,
  })
  await expect(authorize(await sign(), origin, {})).rejects.toMatchObject({ statusCode: 403 })
  await expect(
    authorize(await sign(), origin, { ...env, NUXT_LEDGERULI_ORIGIN: undefined }),
  ).rejects.toMatchObject({ statusCode: 403 })
})
