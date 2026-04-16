Setup for demo-forum

1) Checkout
- git clone <repo-url>
- cd demo-forum

2) Backend (Python / FastAPI)
- cd backend
- python -m venv .venv
- PowerShell: .\.venv\Scripts\Activate.ps1  (Cmd: .\.venv\Scripts\activate)
- pip install -r requirements.txt
- Copy .env.example to .env and set required variables (SUPABASE_URL, SUPABASE_KEY, etc.)
- Run development server:
  uvicorn api.index:app --reload --host 0.0.0.0 --port 8000

3) Frontend (React / Vite)
- cd frontend
- npm install
- Create frontend env vars if needed (e.g., VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) in a .env file
- Start dev server:
  npm run dev

4) Access
- Frontend: http://localhost:5173 (default Vite port)
- Backend API: http://localhost:8000

Notes
- Ensure you set Supabase (or other) credentials in the appropriate .env files for frontend and backend.
- If you use a different package manager, replace npm install/npm run dev with your manager's commands.
