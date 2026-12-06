# QuadPulse frontend

React frontend built with Vite. It connects directly to `https://demo-vsnp.onrender.com`; it does not use the local `backend` folder and has no sign-in or authorization flow.

## Run locally

```bash
npm install
npm run dev
```

The API base URL is set in `src/api.js`. The demo role and user selectors only choose IDs sent to the API; they are not authentication.

## Deploy on Vercel

Import the repository in Vercel and set **Root Directory** to `frontend`. The included `vercel.json` uses `npm ci`, runs `npm run build`, publishes `dist`, and rewrites app routes to `index.html`. No environment variables are required for the current API setup.
