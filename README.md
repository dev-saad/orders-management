# Orders Management

A web dashboard for a small store to track orders, products and customers, built with Next.js and Supabase.

## Features

- Email sign-up, login and password reset (Supabase Auth)
- Create, edit and delete orders, with Processing, Delivered, Returned and Canceled statuses
- Product records with variants, buying price, selling price, packaging and extra costs
- Customer records with phone, address and city (Bangladesh city list)
- Dashboard with sales and profit from delivered orders, charts, top products and top customers
- Search and filtering
- Light and dark themes
- A pricing page for subscription plans (interface only)

## Tech stack

Next.js (App Router), React, TypeScript, Supabase, Tailwind CSS, shadcn/ui, Zustand, React Hook Form, Zod, Recharts

## Run locally

1. Install dependencies: `npm install`
2. Create `.env.local`:

   ```
   NEXT_PUBLIC_SUPABASE_URL=your-project-url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```

3. In your Supabase project, create the `customers`, `products`, `orders` and `order_items` tables. The schema is not included in this repository.
4. Start the app: `npm run dev`, then open http://localhost:3000
