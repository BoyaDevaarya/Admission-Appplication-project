# EduConnect – Online Admission Management System

React.js + Supabase (Auth, PostgreSQL, Storage, Row Level Security). Blue / white / light-grey design.

## 1. Run the project (VS Code)

1. Unzip the folder and open it in VS Code (**File → Open Folder → educonnect**).
2. Open the terminal (**Ctrl + `**) and run:
   ```bash
   npm install
   ```
3. Create your Supabase project (next section), fill `.env`, then start the app:
   ```bash
   npm run dev
   ```
   The site opens at http://localhost:5173

## 2. Set up Supabase

1. Go to https://supabase.com → **New project** (save the database password).
2. **SQL Editor → New query** → paste the whole file `supabase/schema.sql` → **Run**.
   This creates all tables, security rules (RLS), triggers, the private `documents` storage bucket and 6 starter courses.
3. **Project Settings → API**: copy the **Project URL** and the **anon / publishable key** into `.env`:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
   Never use the `service_role` key in this project.
4. **Authentication → Providers → Email**: for easy testing turn **off** "Confirm email".
   (If you leave it on, students must click the link in their email before logging in.)
5. Restart `npm run dev` after editing `.env`.

## 3. Create the admin account

1. Open http://localhost:5173/register and register with the email you want to use as admin.
2. In Supabase **SQL Editor** run (use your email):
   ```sql
   update public.profiles set role = 'admin' where email = 'admin@example.com';
   ```
3. Log in at http://localhost:5173/admin/login.

Admin rights are stored only in the database, so nobody can become admin from the browser.

## 4. Quick test checklist

1. Student: register → browse courses → apply (5-step form) → upload documents → submit.
2. Admin: open Applications → Review → verify every required document → Approve (or Reject with reason).
3. Student: check Track Application and Notifications – they update automatically.

## 5. Folder structure

```
educonnect/
├── supabase/schema.sql        # run in Supabase SQL Editor
├── .env                       # your Supabase URL + anon key
└── src/
    ├── main.jsx, App.jsx, index.css
    ├── lib/        supabaseClient, constants, utils, storage (upload with progress)
    ├── context/    AuthContext (session + profile + role)
    ├── components/ layout, modals, uploader, timeline, tables, badges
    └── pages/
        ├── Landing, Login, Register, AdminLogin
        ├── student/ Dashboard, Profile, Courses, ApplicationForm, Documents, Tracking, History, Notifications
        └── admin/   Dashboard, Applications, ApplicationDetail, Documents, Students, Courses, Announcements, Reports
```

## 6. How security works

- Row Level Security: students only read/write their own applications, documents and notifications.
- Database triggers stop students from changing status, remarks or role; only admins can verify documents and approve/reject.
- Approval requires all 5 mandatory documents to be verified and a free seat.
- Documents live in a **private** bucket (2 MB, PDF/JPG/PNG only). Files are opened through short-lived signed links.
- Status history and notifications are written automatically by database triggers.

## 7. Troubleshooting

| Problem | Fix |
|---|---|
| "Connect Supabase to continue" screen | Fill `.env`, then restart `npm run dev` |
| Can't log in right after registering | Turn off "Confirm email" or confirm via email |
| "You do not have permission" | Re-run `supabase/schema.sql` completely |
| Admin login says no access | Run the `update public.profiles set role = 'admin'` SQL |
| Upload fails | Check the `documents` bucket exists (Storage tab) and file is PDF/JPG/PNG under 2 MB |
