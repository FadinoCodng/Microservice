import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { CircuitOpenError } from '../failures.js'
import { backoffDelay, createBreaker, retry } from '../resilience.js'

const base = { retries: 2, baseMs: 100, capMs: 1000 }

function failing(times) {
    let calls = 0
    return {
        calls: () => calls,
        task: async () => {
            calls++
            if (calls <= times) throw new Error('gagal')
            return 'berhasil'
        },
    }
}

describe('backoffDelay', () => {
    it('batas atas naik dua kali lipat dan berhenti di cap', () => {
        const full = () => 0.999
        assert.equal(backoffDelay(0, base, full), 99)
        assert.equal(backoffDelay(1, base, full), 199)
        assert.equal(backoffDelay(2, base, full), 399)
        assert.equal(backoffDelay(4, base, full), 999)
    })
})

describe('retry', () => {
    it('berhasil setelah gagal sementara', async () => {
        const { task, calls } = failing(2)
        const result = await retry(task, { ...base, wait: async () => {}, random: () => 0 })
        assert.equal(result, 'berhasil')
        assert.equal(calls(), 3)
    })

    it('berhenti setelah jatah percobaan habis', async () => {
        const { task, calls } = failing(10)
        await assert.rejects(retry(task, { ...base, wait: async () => {}, random: () => 0 }))
        assert.equal(calls(), 3)
    })

    it('tidak mengulang error yang tidak pantas diulang', async () => {
        const { task, calls } = failing(10)
        await assert.rejects(
            retry(task, { ...base, shouldRetry: () => false, wait: async () => {} }),
        )
        assert.equal(calls(), 1)
    })

    it('menghormati Retry-After', async () => {
        const waits = []
        let calls = 0
        const task = async () => {
            calls++
            if (calls === 1) {
                const error = new Error('pelan-pelan')
                error.retryAfterMs = 1000
                throw error
            }
            return 'berhasil'
        }
        await retry(task, { ...base, random: () => 0, wait: async (ms) => waits.push(ms) })
        assert.deepEqual(waits, [1000])
    })

    it('berhenti lebih awal kalau sisa anggaran tidak cukup untuk menunggu', async () => {
        let clock = 0
        const waits = []
        const { task, calls } = failing(10)
        await assert.rejects(
            retry(task, {
                ...base,
                budgetMs: 40,
                now: () => clock,
                random: () => 0.5,
                wait: async (ms) => {
                    waits.push(ms)
                    clock += ms
                },
            }),
        )
        assert.equal(calls(), 1)
        assert.deepEqual(waits, [])
    })
})

describe('createBreaker', () => {
    it('terbuka setelah gagal berturut-turut, lalu menolak tanpa menjalankan task', async () => {
        let clock = 0
        const breaker = createBreaker({
            name: 'product-service',
            failureThreshold: 3,
            resetMs: 1000,
            now: () => clock,
        })
        let calls = 0
        const task = async () => {
            calls++
            throw new Error('gagal')
        }

        for (let i = 0; i < 3; i++) await assert.rejects(breaker.execute(task))
        assert.equal(breaker.snapshot().state, 'open')
        await assert.rejects(breaker.execute(task), CircuitOpenError)
        assert.equal(calls, 3)
    })

    it('half-open mengizinkan satu percobaan dan menutup lagi kalau berhasil', async () => {
        let clock = 0
        const breaker = createBreaker({
            name: 'review-service',
            failureThreshold: 1,
            resetMs: 1000,
            now: () => clock,
        })
        await assert.rejects(breaker.execute(async () => { throw new Error('gagal') }))
        clock = 1001
        assert.equal(await breaker.execute(async () => 'pulih'), 'pulih')
        assert.equal(breaker.snapshot().state, 'closed')
        assert.equal(breaker.snapshot().failures, 0)
    })

    it('error yang bukan kegagalan service tidak membuka breaker', async () => {
        const breaker = createBreaker({
            name: 'product-service',
            failureThreshold: 1,
            resetMs: 1000,
            isFailure: (error) => error.status >= 500,
        })
        const notFound = Object.assign(new Error('tidak ada'), { status: 404 })
        await assert.rejects(breaker.execute(async () => { throw notFound }))
        assert.equal(breaker.snapshot().state, 'closed')
    })
})
