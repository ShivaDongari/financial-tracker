import { Account } from '../types'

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
