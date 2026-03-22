import test from 'node:test'
import assert from 'node:assert/strict'
import { buildApp } from '../src/app.js'

function parseJson(body: string) {
  try {
    return JSON.parse(body)
  } catch {
    return undefined
  }
}

test('GET /api/products returns empty array initially', async () => {
  const app = buildApp()

  const res = await app.inject({ method: 'GET', url: '/api/products' })
  assert.equal(res.statusCode, 200)
  assert.deepEqual(parseJson(res.body), [])

  await app.close()
})

test('CRUD lifecycle: create -> read -> update -> delete -> read missing', async () => {
  const app = buildApp()

  const createRes = await app.inject({
    method: 'POST',
    url: '/api/products',
    headers: { 'content-type': 'application/json' },
    payload: {
      name: 'Phone',
      description: 'Smartphone',
      price: 999,
      category: 'electronics',
      inStock: true,
    },
  })
  assert.equal(createRes.statusCode, 201)
  const created = parseJson(createRes.body) as any
  assert.ok(created?.id)
  assert.equal(created.name, 'Phone')

  const getRes = await app.inject({
    method: 'GET',
    url: `/api/products/${created.id}`,
  })
  assert.equal(getRes.statusCode, 200)
  assert.deepEqual(parseJson(getRes.body), created)

  const updateRes = await app.inject({
    method: 'PUT',
    url: `/api/products/${created.id}`,
    headers: { 'content-type': 'application/json' },
    payload: {
      name: 'Phone v2',
      description: 'Smartphone (updated)',
      price: 1000,
      category: 'electronics',
      inStock: false,
    },
  })
  assert.equal(updateRes.statusCode, 200)
  const updated = parseJson(updateRes.body) as any
  assert.equal(updated.id, created.id)
  assert.equal(updated.name, 'Phone v2')
  assert.equal(updated.inStock, false)

  const deleteRes = await app.inject({
    method: 'DELETE',
    url: `/api/products/${created.id}`,
  })
  assert.equal(deleteRes.statusCode, 204)

  const getDeletedRes = await app.inject({
    method: 'GET',
    url: `/api/products/${created.id}`,
  })
  assert.equal(getDeletedRes.statusCode, 404)
  assert.deepEqual(parseJson(getDeletedRes.body), {
    message: 'Product not found',
  })

  await app.close()
})

test('Validation + not found handling', async () => {
  const app = buildApp()

  const invalidUuidRes = await app.inject({
    method: 'GET',
    url: '/api/products/not-a-uuid',
  })
  assert.equal(invalidUuidRes.statusCode, 400)
  assert.deepEqual(parseJson(invalidUuidRes.body), {
    message: 'productId must be a valid UUID',
  })

  const invalidBodyRes = await app.inject({
    method: 'POST',
    url: '/api/products',
    headers: { 'content-type': 'application/json' },
    payload: {
      name: 'Bad',
      description: 'Bad',
      price: 0,
      category: 'electronics',
      inStock: true,
    },
  })
  assert.equal(invalidBodyRes.statusCode, 400)
  assert.deepEqual(parseJson(invalidBodyRes.body), {
    message: 'Invalid request body',
  })

  const missingEndpointRes = await app.inject({
    method: 'GET',
    url: '/some-non/existing/resource',
  })
  assert.equal(missingEndpointRes.statusCode, 404)
  assert.deepEqual(parseJson(missingEndpointRes.body), {
    message: 'Endpoint not found',
  })

  await app.close()
})
