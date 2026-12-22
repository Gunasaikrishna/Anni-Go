# AnniGo — Everything you need. Just go Anni Go.

Two Android apps built from **one** React Native (0.89, TypeScript) codebase in this folder:

| App | Package | Who uses it | Code entry |
|---|---|---|---|
| **AnniGo** | `com.annigo` | Customers: order, pay, track, rate | [App.tsx](App.tsx) → [CustomerNavigator](src/navigation/CustomerNavigator.tsx) |
| **AnniGo Partner** | `com.annigo.partner` | Vendors (store partners), delivery partners (riders), admin | [PartnerApp.tsx](PartnerApp.tsx) → [PartnerNavigator](src/navigation/PartnerNavigator.tsx) |

They are two Android **product flavors** (`customer`, `partner`) in [android/app/build.gradle](android/app/build.gradle).
Each flavor has its own app id, name and icon, so both can be installed side by side.
[index.js](index.js) registers both apps, and `MainActivity` opens the one named by `BuildConfig.MAIN_COMPONENT`.
Screens, components, store and services under `src/` are shared.

| Role | App | Login | What they do |
|---|---|---|---|
| **Customer** | AnniGo | Mobile number + OTP | Browse **Food / Grocery / Fashion** stores nearby, cart, pay (Razorpay or COD), live tracking, in-app call, rating, order history |
| **Vendor** (store partner) | AnniGo Partner | Vendor ID + password (register first) | Accept/reject orders, **Packing completed** → nearby riders are alerted, track rider, catalog & prices, earnings |
| **Delivery partner** | AnniGo Partner | Rider ID + password (register first) | Online/offline toggle, accept/decline delivery requests, pickup → OTP delivery, history, wallet, COD deposit via UPI QR |
| **Admin** (you) | AnniGo Partner | username + password | Dashboard (orders, GMV, profit, areas), all orders with money breakdown, approve vendors/riders, P&L, pricing & commission, weekly payouts |

Login is persisted (Redux + redux-persist on AsyncStorage). Users stay logged in until they log out or uninstall the app (`allowBackup=false`).

> **Until the backend is connected, the two apps do not share data.** Each app keeps its own sample data on the phone,
> so an order placed in AnniGo does not appear in AnniGo Partner yet. Once both apps call the same backend
> ([src/services/api.ts](src/services/api.ts)), the customer → vendor → rider flow works across the two apps with no screen changes.

---

## Run

```bash
npm install
npm start                    # Metro (serves both apps)
npm run android              # AnniGo (customer) debug build
npm run android:partner      # AnniGo Partner debug build

# release APKs for both apps (recommended on slow emulators):
npm run build:apks
adb install -r android/app/build/outputs/apk/customer/release/app-customer-release.apk
adb install -r android/app/build/outputs/apk/partner/release/app-partner-release.apk
```

## Demo accounts (sample data)

| Role | ID | Password / OTP |
|---|---|---|
| Customer | any valid 10-digit number | OTP **1234** |
| Vendor – Food | `VEN1001` (Spice Route Biryani) | `123456` |
| Vendor – Grocery | `VEN1002` (FreshMart) | `123456` |
| Vendor – Fashion | `VEN1003` (Trendz) | `123456` |
| Rider | `RID2001` (Ravi Kumar) | `123456` |
| Admin | `admin` | `admin123` |

### Try the flows (sample data, no backend yet)
**AnniGo Partner app**: vendor → rider flow, using the sample customer orders already in the app:
1. **Rider** `RID2001` → toggle **Online** → log out.
2. **Vendor** `VEN1001` → New tab → open order **AG10031** → **Accept** → **Packing completed**. The order is offered to the nearest online rider (RID2001).
3. **Rider** `RID2001` → the request pops up with a 30 s countdown → **Accept** → Picked up → enter the OTP (shown as *Demo OTP* under the box) → **Delivered**. Earnings and COD cash go to the wallet.
4. **Admin** → dashboard, order money breakdown, partner approvals, payouts, pricing.

If RID2001 is offline, the order goes to the simulated riders. The first one declines and the next nearest accepts, so you can watch the reassignment.

**AnniGo app**: customer flow:
1. Login with any number, OTP **1234** → Food → *Spice Route Biryani* → add items → Cart → pay (COD or mock Razorpay) → tracking screen.
2. Turn on **Account → Demo autopilot** to simulate the vendor and rider steps. The order then moves to *Delivered* and you can rate it.

---

## Pricing model (Admin → Finance → Pricing & commission)

Example: the vendor lists an item at **₹150**:

| | Default | Amount |
|---|---|---|
| Markup added for customer | 8 % | ₹12 → customer item price ₹162 |
| Delivery fee | ₹25 up to 2 km, + ₹6/km | ₹25 (free above ₹499) |
| Platform fee | flat | ₹3 |
| **Customer pays** | | **₹190** |
| Vendor receives | 150 − commission (0 % at launch) | ₹150 |
| Rider receives | ₹20 + ₹5/km | ≈ ₹30 |
| Razorpay fee | 2 % of online payments | ≈ ₹3.80 |
| **AnniGo profit** | | **≈ ₹6** |

Every number can be edited live with a preview calculator. Raise `markupPct` or `vendorCommissionPct` as the business grows. The comparison card shows these against a typical aggregator (≈22 % commission).

**Money flow:** the customer pays into AnniGo's Razorpay account. Vendors and riders are settled **weekly** (Admin → Payouts). COD cash is recorded in the rider's wallet. The rider either pays it back through the AnniGo **UPI QR** (Wallet → Deposit) or it is deducted from the weekly payout.

---

## Project structure

```
index.js                        registers both apps: "AnniGo" and "AnniGoPartner"
App.tsx                         AnniGo (customer app) root
PartnerApp.tsx                  AnniGo Partner app root
android/app/src/partner/        Partner app name + icon colour (flavor resources)
src/
  apps/AppShell.tsx             shared startup: store, PersistGate, splash, error boundary, DispatchEngine
  theme/                        colours (brand green #0D4F3C / yellow #FFB020), Poppins, responsive scale
  components/                   Button, Input, Card, Sheet, TrackingMap, OrderTimeline, charts, Icon...
  navigation/                   CustomerNavigator (AnniGo), PartnerNavigator (vendor / rider / admin), shared, route types
  store/                        Redux Toolkit slices, selectors, thunks (actions.ts)
  services/
    api.ts                      ← backend base URL, endpoint map, fetch wrapper
    pricing.ts                  pricing / commission engine (shared by all screens)
    dispatch.ts                 nearest-rider selection rules
    DispatchEngine.tsx          client-side stand-in for the backend dispatcher (delete when the backend is live)
    payment.ts                  Razorpay integration steps
    call.ts                     WebRTC free in-app calling plan
  data/                         SAMPLE DATA (stores, products, riders, vendors, orders, analytics)
  screens/{auth,customer,vendor,rider,admin,common}   auth/Welcome = AnniGo, auth/PartnerWelcome = AnniGo Partner
```

## Wiring your backend

1. Set `API_BASE_URL` in `src/services/api.ts`. Every endpoint the UI needs is listed in `ENDPOINTS`.
2. Each thunk in `src/store/actions.ts` and each reducer in `src/store/slices/*` maps to one API call. Call the API, then dispatch the same action with the server response. Screens don't change.
3. Replace `src/data/*` sample lists with fetched data (load into the slices).
4. Delete `<DispatchEngine />` from `App.tsx`. The server assigns riders and pushes offers to them over FCM or websockets.
5. Trim the persist whitelist in `src/store/index.ts` to `['auth', 'cart', 'settings']`.

### Native integrations (stubs are ready)
- **Razorpay:** `npm i react-native-razorpay`. Follow `src/services/payment.ts` (create the order and verify the signature on the server).
- **Google Maps:** `npm i react-native-maps`, add the API key to `AndroidManifest.xml`, and swap the drawing inside `src/components/TrackingMap.tsx`. The current map needs no key and never shows a blank screen.
- **Free in-app calling (WebRTC):** `npm i react-native-webrtc` plus a small socket signalling room per order. See `src/services/call.ts`. Phone numbers never reach the app; only masked numbers are shown.

## Performance & stability
- The native launch background is brand green, matching the JS splash, so there's no white flash on start.
- Icons and fonts are bundled locally, so nothing loads from the network and nothing flickers.
- Native-stack screens with `freezeOnBlur`, lazy tabs, memoised rows and selectors, and FlatList virtualisation.
- An ErrorBoundary around the app: one broken screen never closes the whole app.
- Portrait only; spacing scales with screen width (clamped for tablets) and wide screens use multi-column grids.
