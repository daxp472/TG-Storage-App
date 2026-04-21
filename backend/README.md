# Telegram Media Storage Backend

This backend stores media in a private Telegram channel and keeps only metadata in MongoDB.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env` and fill in the values.

3. Start the API:

```bash
npm run dev
```

## Environment Variables

- `PORT` - server port, default `5000`
- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - JWT signing secret
- `BOT_TOKEN` - Telegram bot token
- `CHANNEL_ID` - private channel id, for example `-100xxxxxxxxxx`
- `ADMIN_USERNAME` - login username
- `ADMIN_PASSWORD` - login password

## Authentication

Get a JWT token:

```http
POST /api/auth/login
Content-Type: application/json

{
  "username": "your_username",
  "password": "your_password"
}
```

Use the returned token as `Authorization: Bearer <token>` for all file routes.

## API Routes

### POST /api/upload
Multipart upload with fields:
- `file` - required
- `tags` - optional comma-separated string
- `description` - optional string
- `type` - optional `photo`, `video`, or `document`
- `original_name` - optional override for the filename stored in MongoDB

### GET /api/files
Query params:
- `page`
- `limit`
- `type`
- `tag`
- `search`

### GET /api/files/:id
Returns the MongoDB record plus a fresh Telegram download URL.

### DELETE /api/files/:id
Deletes the MongoDB record only.

## Postman Checks

1. Login with `POST /api/auth/login` and store the token.
2. Call `POST /api/upload` with form-data and a media file.
3. Call `GET /api/files` to confirm the record exists.
4. Call `GET /api/files/:id` to confirm the Telegram download URL is fresh.
5. Call `DELETE /api/files/:id` to remove metadata.
