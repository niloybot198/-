# NILOY HOLOGRAM

A mobile-first photo collection site inspired by an app catalog layout, but it does **not** upload or distribute APKs/apps. Admins upload only an image and its destination website URL. Visitors see photos only; clicking a photo redirects to its attached URL.

## Render Static Site
- Root Directory: leave blank
- Build Command: `npm install && npm run build`
- Publish Directory: `dist`
- Start Command: not needed
- Environment variables:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`

## Supabase setup
1. Create a Supabase project.
2. Create the admin account under Authentication > Users.
3. Run `supabase/schema.sql` in SQL Editor.
4. Copy the Auth user's UUID and run:
   `insert into public.admin_users(user_id) values('YOUR_AUTH_USER_UUID');`
5. Add your Project URL and anon/public key as Render environment variables.
6. Deploy the Edge Function from this project:
   `supabase link --project-ref YOUR_PROJECT_REF`
   `supabase functions deploy redirect --no-verify-jwt`

The Edge Function uses the Supabase server-side service role key provided by the Edge Function runtime. Never put the service-role key in frontend code or VITE_ variables.

## Admin
Use the Admin Login button. Only a user whose Auth UUID is in `admin_users` can upload, edit, or delete. Upload form has only:
- Photo file
- Destination website URL

## Branding / domain
The site displays the brand `NILOY HOLOGRAM`. To use `niloy.hologram.com` as the actual address, you must own/control that domain and configure DNS + custom domain in Render. Otherwise Render gives you a `*.onrender.com` address.
