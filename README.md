# RedFrame — Photo Link Redirect Website

A React + Vite + Tailwind + Supabase project. Visitors can view the public photo gallery and click a photo to be redirected. Only explicitly allowlisted Supabase Auth users can manage gallery content.

## 1. Requirements
- Node.js 18+ (Node 20 LTS recommended)
- A Supabase project

## 2. Install and configure
```bash
npm install
cp .env.example .env
```
Edit `.env` and set:
- `VITE_SUPABASE_URL`: Supabase Project URL
- `VITE_SUPABASE_ANON_KEY`: Supabase anon/public key

Never put the Supabase `service_role` key in `.env` or frontend code.

## 3. Set up Supabase database and storage
1. Open your Supabase project → SQL Editor.
2. Create an administrator in Authentication → Users (invite/create the admin email and set a strong password).
3. Copy that user's UUID.
4. Open `supabase/schema.sql`. Replace `YOUR_AUTH_USER_UUID` in the final INSERT comment with the UUID and run the actual INSERT statement:
   ```sql
   insert into public.admin_users (user_id) values ('YOUR_AUTH_USER_UUID');
   ```
5. Run the complete schema SQL. If you already ran it, run the insert separately.

The `admin_users` table is an allowlist. Creating a normal Supabase Auth account does NOT make someone an admin. Only users whose UUID is inserted into `admin_users` can manage photos.

## 4. Deploy the secure redirect function
The destination URL is intentionally excluded from the public gallery RPC. A Supabase Edge Function performs the redirect server-side.

Install Supabase CLI and sign in, then from this project folder:
```bash
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy redirect --no-verify-jwt
```
The function uses Supabase's server-side `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` environment secrets supplied by the Edge Functions runtime. Do not expose these secrets in the browser.

## 5. Run locally
```bash
npm run dev
```
Build production files:
```bash
npm run build
```
Deploy the generated `dist/` folder to Vercel, Netlify, or another static hosting provider. Set the same two `VITE_` environment variables in the hosting dashboard.

## 6. Admin usage
- Open the site and choose **Admin**.
- Sign in with the Supabase Auth account whose UUID is in `admin_users`.
- Upload an image, enter a valid `https://` or `http://` destination, optionally add a title, then publish.
- Edit or delete items from the admin controls below each photo.

## Security notes
- RLS restricts photo table access to allowlisted admins.
- Public gallery RPC returns only `id`, `title`, `image_path`, and `created_at`.
- Public users cannot query `redirect_url` from the database.
- The redirect Edge Function uses the service role server-side and returns an HTTP 302 redirect.
- Storage images are publicly readable by design; writes/deletes are admin-only.
- Use a strong admin password and enable MFA in Supabase for production.
