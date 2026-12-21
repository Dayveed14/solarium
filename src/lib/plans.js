// Shared wording for monthly plans (lease, energy as a service, rent).
export const KIND = {
  lease: { name: 'Lease plan', short: 'lease', done: 'Fully paid' },
  eaas: { name: 'Energy service', short: 'energy service', done: 'Contract complete' },
  rent: { name: 'Rental', short: 'rental', done: 'Rental complete' },
};
export const kindOf = (p) => KIND[p?.kind ?? 'lease'] ?? KIND.lease;
export const STATUS = (p) => ({
  awaiting_delivery: 'Waiting for delivery', active: 'Active', completed: kindOf(p).done,
  defaulted: p?.kind === 'lease' ? 'In default' : 'Recovery due', cancelled: 'Cancelled',
})[p?.status] ?? p?.status;
export const DEPOSIT_STATUS = { held: 'Held by TerraVoltix', refund_due: 'Refund on its way', refunded: 'Refunded', none: '' };
