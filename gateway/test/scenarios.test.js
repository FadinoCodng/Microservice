import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { after, before, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createChaos } from '../tools/chaos.js'
import { startStubs } from '../tools/stubs.js'

const GATEWAY = 'http://localhost:18080'
let stubs
let productChaos
let reviewChaos

before(async () => {
    stubs = startStubs({ productPort: 4000, reviewPort: 4002 })
    productChaos = createChaos({ target: 'http://localhost:4000', port: 4100 })
    reviewChaos = createChaos({ target: 'http://localhost:4002', port: 4102 })
    await Promise.all([productChaos.start(), reviewChaos.start()])
})

after(async () => {
    await Promise.all([productChaos.stop(), reviewChaos.stop(), stubs.stop()])
})

async function withGateway(fn) {
    productChaos.set({ mode: 'ok' })
    reviewChaos.set({ mode: 'ok' })
    const child = spawn(process.execPath, ['index.js'], {
        cwd: fileURLToPath(new URL('..', import.meta.url)),
        env: {
            ...process.env,
            PORT: '18080',
            JWT_SECRET: 'secret-uji',
            PRODUCT_URL: 'http://localhost:4100',
            REVIEW_URL: 'http://localhost:4102',
            CART_URL: 'http://localhost:4001',
            ORDER_URL: 'http://localhost:4003',
            PROXY_TIMEOUT_MS: '500',
            UPSTREAM_TIMEOUT_MS: '200',
            UPSTREAM_RETRIES: '2',
            RETRY_BASE_MS: '10',
            RETRY_CAP_MS: '50',
            REQUEST_BUDGET_MS: '700',
            BREAKER_THRESHOLD: '3',
            BREAKER_RESET_MS: '700',
        },
        stdio: 'ignore',
    })

    const api = {
        async get(path, headers = {}) {
            const started = Date.now()
            const response = await fetch(GATEWAY + path, { headers })
            const body = await response.json().catch(() => null)
            return { status: response.status, headers: response.headers, body, elapsedMs: Date.now() - started }
        },
    }

    try {
        for (let i = 0; i < 50; i++) {
            try {
                const response = await fetch(`${GATEWAY}/products/1`)
                if (response.ok) break
            } catch {}
            await new Promise((resolve) => setTimeout(resolve, 100))
        }
        productChaos.set({ mode: 'ok' })
        reviewChaos.set({ mode: 'ok' })
        await fn(api)
    } finally {
        child.kill()
    }
}

describe('skenario gateway', () => {
    it('timeout: service lambat dijawab 504 mendekati batas proxy', () => withGateway(async (api) => {
        productChaos.set({ mode: 'slow', delayMs: 2000 })
        const res = await api.get('/products/1')
        assert.equal(res.status, 504)
        assert.ok(res.elapsedMs >= 450 && res.elapsedMs < 1200, `elapsed ${res.elapsedMs}ms`)
        assert.match(res.body.message, /terlalu lama/)
    }))

    it('retry: gagal dua kali lalu pulih, pengguna tetap mendapat 200', () => withGateway(async (api) => {
        reviewChaos.set({ mode: 'failFirst', count: 2, status: 503 })
        const res = await api.get('/catalog')
        assert.equal(res.status, 200)
        assert.equal(res.body.data.length, 3)
        assert.equal(reviewChaos.hits(), 5)
    }))

    it('circuit breaker: terbuka setelah gagal berturut-turut, lalu menolak tanpa menyentuh service', () => withGateway(async (api) => {
        productChaos.set({ mode: 'drop' })
        for (let i = 0; i < 3; i++) assert.equal((await api.get('/products/1')).status, 502)
        assert.equal(productChaos.hits(), 3)

        const res = await api.get('/products/1')
        assert.equal(res.status, 503)
        assert.ok(Number(res.headers.get('retry-after')) >= 1)
        assert.match(res.body.message, /sedang tidak tersedia/)

        for (let i = 0; i < 5; i++) await api.get('/products/1')
        assert.equal(productChaos.hits(), 3)
    }))

    it('fallback rating: review gagal, produk tetap tampil tanpa rating', () => withGateway(async (api) => {
        reviewChaos.set({ mode: 'fail', status: 503 })
        const res = await api.get('/catalog')
        assert.equal(res.status, 200)
        assert.deepEqual(res.body.meta.degraded, ['review-service'])
        assert.ok(res.body.data.every((product) => product.rating === null))
    }))

    it('fallback produk: product mati, daftar terakhir dipakai dan ditandai stale', () => withGateway(async (api) => {
        assert.equal((await api.get('/catalog')).status, 200)
        productChaos.set({ mode: 'drop' })
        const res = await api.get('/catalog')
        assert.equal(res.status, 200)
        assert.equal(res.headers.get('x-cache'), 'stale')
        assert.equal(res.body.meta.stale, true)
        assert.equal(res.body.data.length, 3)
    }))
})
