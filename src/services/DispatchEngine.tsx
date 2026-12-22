import { useEffect, useRef } from 'react';
import { DEMO } from '../data/people';
import { AppThunk, useAppDispatch, useAppSelector } from '../store';
import { completeDelivery } from '../store/actions';
import {
  markPacked, markPickedUp, noRidersAvailable, offerToRider, restartDispatch, riderAccept,
  riderDecline, vendorAccept,
} from '../store/slices/ordersSlice';
import { OFFER_TIMEOUT_MS, pickNextRider, RETRY_MS } from './dispatch';

/**
 * Client-side stand-in for the backend dispatcher. Mounted once at the app root.
 * In production delete this component: the server assigns riders and pushes updates.
 *
 * - "searching" orders are offered to the nearest free online rider
 * - simulated riders (no real phone in the demo) answer after a few seconds;
 *   the first one declines so you can watch the offer move on to the next rider
 * - the demo rider account (RID2001) waits for a real tap in the rider app
 * - an unanswered offer expires and moves on to the next rider

 */
export default function DispatchEngine() {
  const dispatch = useAppDispatch();
  const orders = useAppSelector(s => s.orders.list);
  const user = useAppSelector(s => s.auth.user);
  const autopilot = useAppSelector(s => s.settings.demoAutopilot);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const wanted = new Map<string, { ms: number; run: () => void }>();

    for (const o of orders) {
      // ----- rider dispatch -----
      if (o.status === 'packed') {
        const d = o.dispatch;
        if (d.state === 'searching') {
          wanted.set(`${o.id}:search:${d.declinedBy.length}`, {
            ms: 1200,
            run: () =>
              dispatch(((dd, getState) => {
                // read fresh state: riders may have toggled online meanwhile
                const s = getState();
                const fresh = s.orders.list.find(x => x.id === o.id);
                if (!fresh || fresh.status !== 'packed' || fresh.dispatch.state !== 'searching') return;
                const next = pickNextRider(fresh, s.partners.riders, s.orders.list);
                if (next) dd(offerToRider({ id: o.id, riderId: next.id }));
                else dd(noRidersAvailable(o.id));
              }) as AppThunk),
          });
        } else if (d.state === 'offered' && d.offeredTo) {
          const riderId = d.offeredTo;
          const isLoggedInRider = user?.role === 'rider' && user.id === riderId;
          const isDemoRider = riderId === DEMO.riderId;
          if (isLoggedInRider || isDemoRider) {
            const elapsed = Date.now() - (d.offeredAt ?? Date.now());
            const limit = isLoggedInRider ? OFFER_TIMEOUT_MS : OFFER_TIMEOUT_MS * 4;
            wanted.set(`${o.id}:timeout:${riderId}:${d.offeredAt}`, {
              ms: Math.max(0, limit - elapsed),
              run: () => dispatch(riderDecline({ id: o.id, riderId })),
            });
          } else {
            // simulated rider decision
            const decline = d.declinedBy.length === 0 && d.attempts === 1;
            wanted.set(`${o.id}:sim:${riderId}:${d.offeredAt}`, {
              ms: 3500,
              run: () =>
                dispatch(decline ? riderDecline({ id: o.id, riderId }) : riderAccept({ id: o.id, riderId })),
            });
          }
        } else if (d.state === 'no_riders') {
          wanted.set(`${o.id}:retry:${d.attempts}`, {
            ms: RETRY_MS,
            run: () => dispatch(restartDispatch(o.id)),
          });
        }
      }

      // ----- demo autopilot (customer view only) -----
      if (autopilot && user?.role === 'customer' && o.customerId === user.id) {
        if (o.status === 'placed') {
          wanted.set(`${o.id}:auto:accept`, { ms: 4000, run: () => dispatch(vendorAccept(o.id)) });
        } else if (o.status === 'accepted') {
          wanted.set(`${o.id}:auto:pack`, { ms: 6000, run: () => dispatch(markPacked(o.id)) });
        } else if (o.status === 'rider_assigned') {
          wanted.set(`${o.id}:auto:pick`, { ms: 8000, run: () => dispatch(markPickedUp(o.id)) });
        } else if (o.status === 'picked_up' && o.riderId !== DEMO.riderId) {
          wanted.set(`${o.id}:auto:deliver`, { ms: 25000, run: () => dispatch(completeDelivery(o.id)) });
        }
      }
    }

    // clear timers no longer wanted, start the new ones
    const map = timers.current;
    for (const [key, t] of map) {
      if (!wanted.has(key)) {
        clearTimeout(t);
        map.delete(key);
      }
    }
    for (const [key, job] of wanted) {
      if (!map.has(key)) {
        map.set(
          key,
          setTimeout(() => {
            map.delete(key);
            job.run();
          }, job.ms),
        );
      }
    }
  }, [orders, user, autopilot, dispatch]);

  useEffect(() => {
    const map = timers.current;
    return () => {
      map.forEach(clearTimeout);
      map.clear();
    };
  }, []);

  return null;
}
