# Deploy Backend to Render

This backend runs on Node.js/Express with MongoDB Atlas and Nodemailer. Follow these steps to deploy on Render and connect your Expo app.

## 1) Prereqs

- Have a MongoDB Atlas connection string (MONGO_URI)
- An email account for OTP (Gmail works): EMAIL, PASS (App Password recommended)
- A random JWT secret (JWT_SECRET)

## 2) Repo structure

Make sure the `Backend/` folder is in a GitHub repo. This project contains a `render.yaml` blueprint you can import directly.

## 3) Render deploy (two options)

### Option A — New Blueprint deploy
1. Push this repo to GitHub.
2. Go to Render → New + → Blueprint and select your repo.
3. Review `render.yaml` and click Apply.
4. In the service settings, set environment variables:
	- MONGO_URI = your Atlas URI
	- EMAIL = your SMTP email (e.g., Gmail)
	- PASS = app password or SMTP password
	- JWT_SECRET = random secret (generated automatically if not set)
5. Deploy. After it’s live, note the service URL, e.g., `https://sefinal-backend.onrender.com`.

### Option B — Manual Web Service
1. New + → Web Service → Connect repo
2. Root directory: `Backend`
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Set env vars (MONGO_URI, EMAIL, PASS, JWT_SECRET)
6. Create & deploy → copy the URL

## 4) Health check

The service exposes `/` which returns `OK` and `/auth/*` endpoints for auth flows.

## 5) Wire the app

In the Expo app, set the public env so the app calls your Render URL.

For local builds and EAS:

```sh
# One-off (local dev)
setx EXPO_PUBLIC_API_BASE "https://<your-render-url>"

# Or add to eas.json build profile (preferred for cloud builds)
```

In `myApp/constants/config.ts` the app reads `EXPO_PUBLIC_API_BASE`; otherwise it falls back to `10.0.2.2:5000` (Android emulator) or `localhost:5000`.

## 6) Build an APK (Android)

Install EAS CLI if needed and log in, then run:

```sh
eas build -p android --profile preview
```

Tips:
- Ensure `EXPO_PUBLIC_API_BASE` is set in the build environment (EAS build profile or Secrets).
- Use the provided APK/AAB link once the build completes.

## Troubleshooting

- Render Crash: Check Logs tab. Common issues: wrong MONGO_URI or missing EMAIL/PASS.
- CORS: This server enables CORS by default. If you need custom domains, add options in `server.js`.
- Android emulator can’t reach localhost: use `10.0.2.2` for local dev; production should use the Render URL.
