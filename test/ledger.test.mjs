import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readLedger } from '../src/ledger.ts'
import { resetSharedStore } from '../src/store.ts'

resetSharedStore(undefined)

function gateway() {
  let rows = []
  const original = globalThis.fetch
  globalThis.fetch = async (url) => {
    const params = new URL(url).searchParams
    const from = Number(params.get('start_timestamp'))
    const to = Number(params.get('end_timestamp'))
    const page = Number(params.get('p'))
    const matches = rows.filter(row => row.created_at >= from && row.created_at <= to).sort((a, b) => b.created_at - a.created_at)
    return new Response(JSON.stringify({ success: true, data: { total: matches.length, items: matches.slice((page - 1) * 100, page * 100) } }))
  }
  return { setRows: value => { rows = value }, restore: () => { globalThis.fetch = original } }
}

function row(id, created_at) {
  return { request_id: String(id), created_at, quota: 1, model_name: 'model', token_name: 'token' }
}

test('增量超过两页时不遗漏任何记录', async () => {
  const mock = gateway()
  try {
    const now = Math.floor(Date.now() / 1000)
    const initial = row('initial', now - 400)
    mock.setRows([initial])
    assert.equal((await readLedger('http://increment.test', 'account', 'secret')).rows, 1)
    mock.setRows([initial, ...Array.from({ length: 250 }, (_, i) => row(i, now - 300 + i))])
    const result = await readLedger('http://increment.test', 'account', 'secret')
    assert.equal(result.rows, 251)
    assert.equal(result.amountQuota.total, 251)
  } finally { mock.restore() }
})

test('加载已缺行的旧缓存时重新扫描全天', async () => {
  const mock = gateway()
  const now = Math.floor(Date.now() / 1000)
  const existing = { id: 'existing', t: (now - 1) * 1000, q: 1, i: 1, o: 0, r: 0, w: 0, pi: 0, po: 0, pr: 0, pw: 0 }
  resetSharedStore({ getDay: () => ({ rows: [existing], newest: now - 1, serverTotal: 151, truncated: false }), appendRows() {}, prune() {}, close() {} })
  try {
    mock.setRows([...Array.from({ length: 150 }, (_, i) => row('old' + i, now - 300 + i)), row('existing', now - 1)])
    const result = await readLedger('http://repair.test', 'account', 'secret')
    assert.equal(result.rows, 151)
    assert.equal(result.amountQuota.total, 151)
  } finally { mock.restore(); resetSharedStore(undefined) }
})
