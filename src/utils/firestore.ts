import {
  getFirestore, collection, doc, setDoc, deleteDoc,
  getDocs, writeBatch, serverTimestamp,
} from 'firebase/firestore'
import { auth } from '../firebase'
import { db as idb } from '../db'

const firestore = getFirestore()

function userCol(col: string) {
  const uid = auth.currentUser?.uid
  if (!uid) throw new Error('Not authenticated')
  return collection(firestore, 'users', uid, col)
}

function userDoc(col: string, id: string) {
  const uid = auth.currentUser?.uid
  if (!uid) throw new Error('Not authenticated')
  return doc(firestore, 'users', uid, col, id)
}

// ── Push local IndexedDB → Firestore ─────────────────────────────────────────

export async function pushToFirestore() {
  if (!auth.currentUser) return
  const batch = writeBatch(firestore)

  const [accounts, transactions, bills, subscriptions, budgets, goals, reconciliations, settings] = await Promise.all([
    idb.accounts.toArray(),
    idb.transactions.toArray(),
    idb.bills.toArray(),
    idb.subscriptions.toArray(),
    idb.budgets.toArray(),
    idb.goals.toArray(),
    idb.reconciliations.toArray(),
    idb.settings.toArray(),
  ])

  const write = (col: string, items: any[]) =>
    items.forEach(item => batch.set(userDoc(col, item.id), { ...item, _synced: serverTimestamp() }))

  write('accounts', accounts)
  write('transactions', transactions)
  write('bills', bills)
  write('subscriptions', subscriptions)
  write('budgets', budgets)
  write('goals', goals)
  write('reconciliations', reconciliations)
  settings.forEach(s => batch.set(userDoc('settings', s.id ?? 'app'), { ...s, _synced: serverTimestamp() }))

  await batch.commit()
}

// ── Pull Firestore → local IndexedDB ─────────────────────────────────────────

export async function pullFromFirestore() {
  if (!auth.currentUser) return

  const pull = async (col: string) => {
    const snap = await getDocs(userCol(col))
    return snap.docs.map(d => { const data = { ...d.data() }; delete data._synced; return data })
  }

  const [accounts, transactions, bills, subscriptions, budgets, goals, reconciliations, settings] = await Promise.all([
    pull('accounts'), pull('transactions'), pull('bills'),
    pull('subscriptions'), pull('budgets'), pull('goals'), pull('reconciliations'), pull('settings'),
  ])

  await idb.transaction('rw',
    [idb.accounts, idb.transactions, idb.bills, idb.subscriptions, idb.budgets, idb.goals, idb.reconciliations, idb.settings],
    async () => {
      if (accounts.length)      { await idb.accounts.clear();      await idb.accounts.bulkPut(accounts as any) }
      if (transactions.length)  { await idb.transactions.clear();  await idb.transactions.bulkPut(transactions as any) }
      if (bills.length)         { await idb.bills.clear();         await idb.bills.bulkPut(bills as any) }
      if (subscriptions.length) { await idb.subscriptions.clear(); await idb.subscriptions.bulkPut(subscriptions as any) }
      if (budgets.length)       { await idb.budgets.clear();       await idb.budgets.bulkPut(budgets as any) }
      if (goals.length)         { await idb.goals.clear();         await idb.goals.bulkPut(goals as any) }
      if (reconciliations.length) { await idb.reconciliations.clear(); await idb.reconciliations.bulkPut(reconciliations as any) }
      if (settings.length)      { await idb.settings.clear();      await idb.settings.bulkPut(settings as any) }
    }
  )
}

// ── Sync a single document ────────────────────────────────────────────────────

export async function syncDoc(col: string, item: any) {
  if (!auth.currentUser) return
  try {
    await setDoc(userDoc(col, item.id), { ...item, _synced: serverTimestamp() }, { merge: true })
  } catch (e) {
    console.warn('Firestore sync failed:', e)
  }
}

export async function deleteDoc_(col: string, id: string) {
  if (!auth.currentUser) return
  try {
    await deleteDoc(userDoc(col, id))
  } catch (e) {
    console.warn('Firestore delete failed:', e)
  }
}
