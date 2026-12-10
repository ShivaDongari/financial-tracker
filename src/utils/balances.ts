import { Account, TransactionType } from '../types'

// A credit card's balance represents money OWED, so it moves opposite to an
// asset account (bank/cash/loan): a charge raises what you owe, a payment
// lowers it. These two helpers are the single source of truth for that rule —
// every balance adjustment in the app goes through them.

export function isCreditCard(type: Account['type']): boolean {
  return type === 'credit_card'
}

/** Money spent: lowers an asset balance, raises a credit card's owed amount. */
export function applyCharge(balance: number, type: Account['type'], amount: number): number {
  return isCreditCard(type) ? balance + amount : balance - amount
}

/** Money received (income, refund, card payment): the reverse of a charge. */
export function applyCredit(balance: number, type: Account['type'], amount: number): number {
  return isCreditCard(type) ? balance - amount : balance + amount
}

// The signed amount a plain transaction ADDS to its account balance. Only
// non-bill, non-refund income/expense move the balance directly (bills and
// refunds have their own flows). Used so create/update/delete stay symmetric:
// create adds the delta, delete subtracts it, update reverses old then adds new.
export function transactionBalanceDelta(type: TransactionType, accountType: Account['type'], amount: number): number {
  const isCard = isCreditCard(accountType)
  if (type === 'expense') return isCard ? amount : -amount
  if (type === 'income') return isCard ? -amount : amount
  return 0 // transfer / refund: no direct effect here
}
