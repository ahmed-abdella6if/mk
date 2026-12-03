# MK — Coffee & Nuts Store

Arabic (RTL) e-commerce site for MK: coffee, nuts, honey, candy and gift boxes. It has weight-based and fixed-price products, guest checkout, and an admin dashboard with WhatsApp order messaging.

**Stack:** React 18 + Vite · Tailwind CSS · Supabase (Postgres, Auth, Storage, RLS) · Vercel

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
```

`.env` holds the Supabase URL and the **publishable** key. This key is public by design; RLS protects the data. The service-role/secret key is never used in the frontend.

## First admin setup (one time)

1. Open `/admin` and choose **"أول مرة؟ أنشئ حساب المدير"**, then sign up with your email and a strong password.
2. Confirm the email Supabase sends, then sign in and press **"فعّل كمدير"**.
   - This works **only while no admin exists**. After the first admin is set, nobody else can claim it.
3. Recommended: in Supabase → Authentication → Providers → Email, **turn off "Allow new users to sign up"**.

## Database (`supabase/`)

| File | Purpose |
|---|---|
| `migrations/0001_init.sql` | Tables, enums, RLS policies, `place_order()` and the other RPCs, storage bucket |
| `migrations/0002_grants.sql` | Data-API role privileges |
| `migrations/0003_function_privileges.sql` | Locks admin-only RPCs |
| `seed.sql` | Starting categories, products, settings, delivery fees |

Tables: `categories`, `products`, `product_images`, `product_weight_options`, `orders`, `order_items`, `admin_users`, `site_settings`, `homepage_sections`, `banners`, `reviews`, `delivery_zones`.

### Security model
- Visitors can read only published products and categories. They **cannot** read orders or write anything.
- Orders are created only through `place_order()`, a Postgres function. It recomputes every price from the database (price per 100g × grams, or the fixed price), checks the weight options and custom-weight rules, rejects Coming Soon and out-of-stock items, and adds the governorate delivery fee. Any price sent by the browser is ignored.
- `order_items` stores a snapshot of the name, weight, unit price and line total, so later product edits never change old orders.
- The confirmation page needs a random per-order token, so order numbers can't be guessed to read other orders.

## Deploy to Vercel

1. Push this folder to a GitHub repo and import it in Vercel (framework: **Vite**).
2. Add the environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (same values as `.env`).
3. Deploy. `vercel.json` already handles SPA routing.
4. In Supabase → Authentication → URL Configuration, set the **Site URL** to your Vercel domain.

## Admin dashboard (`/admin`)
- **Overview:** totals, revenue, pending/completed orders, 14-day sales chart, recent orders.
- **Orders:** search by name, phone or order number; filter by status and date; change status inline; WhatsApp button next to every phone; full order page with print and a pre-filled WhatsApp message (opens WhatsApp Web on desktop and the app on mobile; nothing is sent automatically).
- **Products:** weight-based or fixed-price; price per 100g; weight options; per-product custom weights (min/max/step); status (Available / Coming Soon / Out of Stock); visible, featured and best-seller toggles; multi-image gallery; ordering.
- **Categories, banners, reviews, delivery fees, homepage sections** (visibility, order, titles, hero) and **site content** (logo, announcement bar, about, why-MK, contact, social links, footer).
