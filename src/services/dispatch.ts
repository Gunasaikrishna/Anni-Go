import { Order, Rider } from '../types';

/**
 * Delivery-partner assignment rules (the backend should own this in production,
 * pushing offers to riders via FCM / websockets):
 *   1. Only riders that are approved AND toggled ONLINE are considered.
 *   2. Riders already carrying an active order are skipped.
 *   3. Riders who declined this order are skipped.
 *   4. Nearest rider first. Each offer expires after OFFER_TIMEOUT_MS -> counted as decline.
 *   5. If nobody is left -> "no_riders"; retried automatically after RETRY_MS.
 */
export const OFFER_TIMEOUT_MS = 30000;
export const RETRY_MS = 15000;

export function pickNextRider(order: Order, riders: Rider[], allOrders: Order[]): Rider | undefined {
  const busy = new Set(
    allOrders
      .filter(o => o.riderId && (o.status === 'rider_assigned' || o.status === 'picked_up'))
      .map(o => o.riderId as string),
  );
  // a rider can only hold one pending offer at a time
  const offered = new Set(
    allOrders
      .filter(o => o.id !== order.id && o.dispatch.state === 'offered' && o.dispatch.offeredTo)
      .map(o => o.dispatch.offeredTo as string),
  );
  return riders
    .filter(
      r =>
        r.status === 'approved' &&
        r.online &&
        !busy.has(r.id) &&
        !offered.has(r.id) &&
        !order.dispatch.declinedBy.includes(r.id),
    )
    .sort((a, b) => a.distanceKm - b.distanceKm)[0];
}
