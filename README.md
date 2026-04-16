# 🔥 Community Forum

A Reddit-like forum for YouTube channel communities — post, share memes/photos, upvote/downvote, and comment.

**Tech Stack:** React + Vite • Python FastAPI • Supabase (Auth + Storage + Postgres)

---

## Quick Start

### 1. Supabase Setup

1. Create a project at [supabase.com](https://supabase.com)
2. **Run the database schema** — Go to **SQL Editor** → paste the contents of [`supabase/schema.sql`](supabase/schema.sql) → click **Run**
   - This creates all tables (`profiles`, `posts`, `comments`, `votes`), RLS policies, triggers, **and the `media` storage bucket** for photo/meme uploads
3. **Enable Google OAuth** — Go to **Authentication → Providers → Google** → toggle on and add your Google OAuth Client ID/Secret ([guide](https://supabase.com/docs/guides/auth/social-login/auth-google))
4. **Copy your credentials** — Go to **Settings → API** → copy:
   - `Project URL`
   - `anon` public key/Publishable key
   - `service_role` secret key/Service role key

> **Note:** The `media` storage bucket is created automatically by `schema.sql`. If you need to create it manually instead, go to **Storage** in the Supabase dashboard → **New Bucket** → name it `media` → set it to **Public**.

### 2. Backend (Python)

```bash
cd backend
copy .env.example .env     # Fill in your Supabase credentials
pip install -r requirements.txt
uvicorn api.index:app --reload
```
Note> How to fill the superbase credentials:
1. Go to your supabase project
2. Go to Project Settings → API
3. Copy the Project URL, Anon Key, and Service Role Key
4. Paste them into the .env file

Runs at **http://localhost:8000** — API docs at **http://localhost:8000/docs**

### 3. Frontend (React)

```bash
cd frontend
copy .env.example .env     # Fill in Supabase URL + Anon Key
npm install
npm run dev
```

Runs at **http://localhost:5173**

---

## Environment Variables

### Backend (`backend/.env`)
| Variable | Description |
|---|---|
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_KEY` | Supabase `anon` (public) key |
| `SUPABASE_SERVICE_KEY` | Supabase `service_role` key |
| `FRONTEND_URL` | Deployed frontend URL (for CORS) |

### Frontend (`frontend/.env`)
| Variable | Description |
|---|---|
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase `anon` (public) key |
| `VITE_API_URL` | Backend URL (default: `http://localhost:8000`) |

---

## Media Storage

Photos and memes are stored in a **Supabase Storage bucket** named `media`.

- **Max size:** 10MB per file
- **Allowed types:** JPG, PNG, GIF, WebP, MP4
- **Access:** Public read, authenticated write
- **Path format:** `{user_id}/{uuid}.{ext}`

The bucket and its access policies are created by `schema.sql`. Files are uploaded directly from the frontend via the Supabase JS client during post creation.

---

## Deployment


### Backend → Vercel
```bash
cd backend
vercel login
vercel --prod   # Deploy to production
```
![vercelDeployedDashboard](vercelDeployedDashboard.png)


### Install CLI tools
```bash
npm i -g vercel  # Install Vercel CLI
npm i -g netlify-cli  # Install Netlify CLI
```

Go to vercel project settings -> Environment Variables -> Add Environment Variable -> from `/backend/.env file   -> select the environment variables and set the environment variables.

### Frontend → Netlify
Note> Set `VITE_API_URL` in Netlify env vars to your deployed Vercel backend URL. before deploying to Netlify.
```bash
cd frontend
npm i -g netlify-cli
netlify deploy --prod
```

### Superbase authentication

When User authentication happens in frontend, it will redirect to the superbase authentication page. After successful authentication, it will redirect back to the frontend.   

- Configure the redirect URL in superbase authentication settings. 
- copy the frontend URL and paste it in the superbase URL Configuration-> Site URL. 
![alt text](image.png)

## Features

- 🔐 Google OAuth sign-in
- 📝 Create posts with markdown body + flair tags
- 🖼️ Drag-and-drop image/meme upload
- ⬆️⬇️ Animated upvote/downvote
- 💬 Threaded comments with replies
- 👤 User profiles with karma
- 🌙 Premium dark theme
