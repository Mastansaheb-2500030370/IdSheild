# IdShield Deployment Guide

## Overview
This project has a Python FastAPI backend and a React frontend. Both are configured for easy cloud deployment.

**Status:**
- ✅ Backend: Ready for Render deployment
- ✅ Frontend: Ready for Vercel deployment  
- ✅ Git: Fresh repository initialized at `d:\OneDrive\Desktop\IdSheild`

---

## Step 1: Push to GitHub

### 1.1 Create a New GitHub Repository
1. Go to [github.com](https://github.com)
2. Click **New Repository**
3. Name it: `IdSheild`
4. Description: `AI-powered identity verification and document forensics platform`
5. Choose **Public** or **Private**
6. Do NOT initialize with README (we already have one)
7. Click **Create Repository**

### 1.2 Push Your Local Repository
Copy the commands GitHub shows you and run them in PowerShell at `d:\OneDrive\Desktop\IdSheild`:

```powershell
git remote add origin https://github.com/YOUR_USERNAME/IdSheild.git
git branch -M main
git push -u origin main
```

Replace `YOUR_USERNAME` with your actual GitHub username.

---

## Step 2: Deploy Backend to Render

### 2.1 Create a Render Account
1. Go to [render.com](https://render.com)
2. Sign up with GitHub (recommended for auto-deployment)
3. Authorize Render to access your repositories

### 2.2 Deploy Backend Service
1. On Render dashboard, click **New +** → **Web Service**
2. Connect your GitHub repository (IdSheild)
3. Configure:
   - **Name:** `idsheild-backend`
   - **Environment:** Python 3
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `python -m uvicorn main:app --host 0.0.0.0 --port $PORT`
   - **Root Directory:** `backend`
4. Click **Create Web Service**
5. Wait for deployment (2-3 minutes)

### 2.3 Get Your Backend URL
- After deployment completes, copy the URL (looks like `https://idsheild-backend.onrender.com`)
- Save this for Step 3

---

## Step 3: Deploy Frontend to Vercel

### 3.1 Create a Vercel Account
1. Go to [vercel.com](https://vercel.com)
2. Sign up with GitHub (recommended)
3. Authorize Vercel to access your repositories

### 3.2 Import Project to Vercel
1. On Vercel dashboard, click **Add New** → **Project**
2. Select your `IdSheild` repository
3. Configure:
   - **Project Name:** `idsheild` (or your choice)
   - **Root Directory:** `frontend`
   - **Framework:** Vite
   - **Build Command:** `npm run build` (should auto-detect)
   - **Output Directory:** `dist` (should auto-detect)

### 3.3 Add Environment Variable
1. Click **Environment Variables**
2. Add new variable:
   - **Name:** `VITE_API_URL`
   - **Value:** `https://idsheild-backend.onrender.com` (from Step 2.3)
   - **Environment:** Production
3. Click **Deploy**
4. Wait for deployment (1-2 minutes)

### 3.4 Get Your Frontend URL
- After deployment, copy the URL (looks like `https://idsheild.vercel.app`)
- This is your live app!

---

## Step 4: Verify Deployment

### 4.1 Test Backend
Open in browser:
```
https://idsheild-backend.onrender.com/api/health
```
Should return:
```json
{"status":"ok","service":"fake_id_detector","version":"2.1.0"}
```

### 4.2 Test Frontend
Open in browser:
```
https://idsheild.vercel.app
```
The app should load and be able to:
- View sample scenarios
- Run document verification
- See forensic analysis results

### 4.3 Test End-to-End
1. Click "Run Sample" on the homepage
2. Verify it processes and shows results
3. Check History tab to see stored scans

---

## Step 5: Future Updates

### Push Updates to GitHub
```powershell
cd d:\OneDrive\Desktop\IdSheild
git add .
git commit -m "Your message"
git push origin main
```

### Auto-Deployments
- **Vercel:** Automatically redeploys when you push to `main` branch
- **Render:** Same - automatic on push to `main` branch

No manual redeployment needed! Just push to GitHub.

---

## Troubleshooting

### Frontend shows "Cannot reach backend"
- Check that `VITE_API_URL` environment variable is set in Vercel
- Verify backend URL is correct and backend service is running on Render
- Check browser console for CORS errors

### Backend service keeps crashing
- Check Render logs for errors
- Verify all Python dependencies are in `requirements.txt`
- Ensure no hardcoded localhost URLs in backend code

### Need to restart a service
- **Vercel:** Click "Deployments" → "Redeploy" on latest deployment
- **Render:** Go to service settings → click "Manual Deploy"

---

## Local Development

### Start Backend Locally
```powershell
cd d:\OneDrive\Desktop\IdSheild\backend
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### Start Frontend Locally
```powershell
cd d:\OneDrive\Desktop\IdSheild\frontend
npm run dev
```
Opens at `http://localhost:5173`

---

## Project Files Reference

- `frontend/vercel.json` - Vercel deployment config
- `render.yaml` - Render deployment config
- `backend/Procfile` - Alternative deployment config
- `.gitignore` - Git ignore patterns
- `backend/requirements.txt` - Python dependencies
- `frontend/package.json` - Node.js dependencies

---

## Support

For issues, check:
1. Render logs: https://dashboard.render.com
2. Vercel logs: https://vercel.com/deployments
3. Backend logs: Render dashboard → Service → Logs
4. Frontend logs: Browser DevTools → Console

---

**All set! Follow the steps above to deploy your project.** 🚀
