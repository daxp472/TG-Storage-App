# Telegram Media Vault Frontend

React + Vite web app for browsing, uploading, and managing media stored in a private Telegram channel.

## Setup

1. Install dependencies

```bash
npm install
```

2. Copy `.env.example` to `.env` and adjust `VITE_API_URL` if needed.

3. Run the app

```bash
npm run dev
```

## Notes

- JWT is stored in `localStorage` under `tg-storage-token`.
- Axios automatically attaches `Authorization: Bearer <token>` to every request.
- All API calls target the backend at `VITE_API_URL`.
