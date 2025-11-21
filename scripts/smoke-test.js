// Simple smoke test script: create -> delete -> fetch transactions & preferences
// Uses global fetch (Node 18+). Run with: node ./scripts/smoke-test.js

const BASE = 'http://localhost/Finance%20Tracking%20Application%20(1)/src/backend/api'

async function safeJson(res) {
  try { return await res.json() } catch { return null }
}

async function createTransaction(amount = 12.34) {
  const res = await fetch(`${BASE}/transactions/create.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount, type: 'expense', description: 'smoke-test transaction', date: new Date().toISOString() })
  })
  const data = await safeJson(res)
  return { status: res.status, ok: res.ok, data }
}

async function deleteTransaction(id) {
  const res = await fetch(`${BASE}/transactions/delete.php`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id })
  })
  const data = await safeJson(res)
  return { status: res.status, ok: res.ok, data }
}

async function getTransactions() {
  const res = await fetch(`${BASE}/transactions/get.php`)
  const data = await safeJson(res)
  return { status: res.status, ok: res.ok, data }
}

async function getPreferences() {
  const res = await fetch(`${BASE}/user/preferences.php`)
  const data = await safeJson(res)
  return { status: res.status, ok: res.ok, data }
}

async function run() {
  console.log('Smoke test start — API base:', BASE)
  console.log('\n1) Creating transaction...')
  const create = await createTransaction(19.99)
  console.log('create:', create.status, JSON.stringify(create.data))

  // Attempt to locate the created id in the response (various shapes)
  let createdId = null
  if (create.data) {
    createdId = create.data.transaction?.id ?? create.data.transaction_id ?? create.data.id ?? create.data.data?.transaction?.id ?? create.data.data?.id
  }

  if (!createdId) {
    console.log('\nWarning: could not find created transaction id in response. Will list transactions and attempt to find by description instead.')
  } else {
    console.log('\nCreated transaction id:', createdId)
  }

  console.log('\n2) Fetching transactions (to locate created tx) ...')
  const all = await getTransactions()
  console.log('getTransactions:', all.status)
  // print a short list
  const txs = (all.data && (all.data.transactions || all.data.data || all.data)) || []
  console.log('Retrieved transactions count (approx):', Array.isArray(txs) ? txs.length : 'unknown')

  let found = null
  if (Array.isArray(txs)) {
    if (createdId) {
      found = txs.find(t => String(t.id) === String(createdId))
    }
    if (!found) {
      found = txs.find(t => (t.description || '').toLowerCase().includes('smoke-test'))
    }
  }
  console.log('Found transaction (by id or description):', found ? { id: found.id, description: found.description, amount: found.amount } : null)

  // If we can determine an id, try delete
  const idToDelete = createdId ?? (found && found.id)
  if (idToDelete) {
    console.log('\n3) Deleting transaction id:', idToDelete)
    const del = await deleteTransaction(idToDelete)
    console.log('delete:', del.status, JSON.stringify(del.data))
  } else {
    console.log('\n3) No transaction id available to delete — skipping delete step.')
  }

  console.log('\n4) Re-fetching transactions to confirm deletion...')
  const all2 = await getTransactions()
  const txs2 = (all2.data && (all2.data.transactions || all2.data.data || all2.data)) || []
  const stillExists = Array.isArray(txs2) && txs2.some(t => String(t.id) === String(createdId) || (t.description || '').toLowerCase().includes('smoke-test'))
  console.log('Still exists after delete?', stillExists)
  console.log('Retrieved transactions count after delete (approx):', Array.isArray(txs2) ? txs2.length : 'unknown')

  console.log('\n5) Fetching preferences (to check monthly income) ...')
  const prefs = await getPreferences()
  console.log('preferences:', prefs.status, JSON.stringify(prefs.data))

  console.log('\nSmoke test finished')
}

run().catch(err => { console.error('Smoke test failed:', err); process.exit(1) })
