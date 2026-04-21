# Quick Start Guide

## Project Structure
```
TG storage App/
├── backend/                    # Node.js + Express + MongoDB
│   ├── src/
│   │   ├── models/            # User, Group, File, Album schemas
│   │   ├── routes/            # auth, admin, file, album routes
│   │   ├── middleware/        # auth, permissions middleware
│   │   ├── services/          # API service
│   │   └── utils/             # Telegram integration
│   ├── scripts/
│   │   └── seed.js           # Initialize admin + groups
│   ├── render.yaml           # Render deployment config
│   └── package.json
│
├── frontend/                   # React + Vite + Tailwind
│   ├── src/
│   │   ├── pages/            # Gallery, Login, Upload, Albums, Favourites, Shared
│   │   ├── components/       # Sidebar, Layout, FileCard
│   │   ├── context/          # AuthContext
│   │   ├── hooks/            # useAuth, useFiles
│   │   ├── api/              # API client
│   │   └── App.jsx
│   └── package.json
│
└── mobile/                     # Flutter app
    ├── lib/
    │   ├── models/           # FileModel, UserModel
    │   ├── providers/        # AuthProvider, FileProvider
    │   ├── services/         # ApiService (Dio client)
    │   ├── screens/          # LoginScreen, HomeScreen, UploadScreen, etc.
    │   ├── widgets/          # FileCard, UploadZone, AppBottomNav
    │   └── main.dart
    └── pubspec.yaml
```

## Setup Instructions

### 1. Backend Setup
```bash
cd backend
npm install

# Create .env file
cat > .env << 'EOF'
NODE_ENV=development
BOT_TOKEN=YOUR_TELEGRAM_BOT_TOKEN
FRIENDS_CHANNEL_ID=YOUR_FRIENDS_CHANNEL_ID
FAMILY_CHANNEL_ID=YOUR_FAMILY_CHANNEL_ID
MONGODB_URI=YOUR_MONGODB_CONNECTION_STRING
JWT_SECRET=your_secret_key_here
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=changeme123
APP_URL=http://localhost:5000
PORT=5000
EOF

# Run seed to create admin user + groups
npm run seed

# Start development server
npm run dev
```

### 2. Frontend Setup
```bash
cd frontend
npm install

# Create .env.local
cat > .env.local << 'EOF'
VITE_API_BASE_URL=http://localhost:5000/api
EOF

# Start development server
npm run dev
# Visit http://localhost:5173
```

### 3. Flutter Setup
```bash
cd mobile
flutter pub get

# Update api_service.dart with your server IP
# const String baseUrl = 'http://192.168.x.x:5000/api';

flutter run
```

## Login Credentials
After running `npm run seed`:
- **Email**: admin@example.com
- **Password**: changeme123

## API Endpoints

### Auth
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Current user info

### Files
- `GET /api/files` - List files (with filters)
- `GET /api/files/:id` - File detail
- `GET /api/files/:id/stream` - Video stream with range support
- `POST /api/upload` - Upload file
- `DELETE /api/files/:id` - Delete file
- `POST /api/files/:id/favourite` - Toggle favourite
- `POST /api/files/:id/share` - Generate share link
- `GET /api/shared/:token` - Public share view
- `POST /api/files/bulk-download` - Download ZIP

### Albums
- `GET /api/albums` - List albums
- `POST /api/albums` - Create album
- `PATCH /api/albums/:id` - Update album
- `DELETE /api/albums/:id` - Delete album
- `PATCH /api/albums/:id/file` - Move file to album

### Admin (requires admin role)
- `GET /api/admin/users` - List users
- `POST /api/admin/users` - Create user
- `PATCH /api/admin/users/:id` - Update user
- `DELETE /api/admin/users/:id` - Deactivate user
- `GET /api/admin/groups` - List groups
- `GET /api/admin/stats` - Statistics dashboard

## Features

### User Management
- Admin can create member accounts
- Assign members to groups (Friends/Family)
- Deactivate members (soft delete)
- View user activity stats

### File Organization
- Upload photos, videos, documents
- Auto-organize by uploader's group
- Create albums within groups
- Search by filename/description/tags

### Sharing & Collaboration
- Star files as favourites
- Generate 24-hour share links
- Share publicly without login
- Bulk download as ZIP

### Admin Dashboard
- User management interface
- Group statistics
- Per-group storage usage
- Recent activity timeline

## Troubleshooting

### "MONGODB_URI is not configured"
Set `MONGODB_URI` in `.env` file

### "BOT_TOKEN is not configured"
Ensure `BOT_TOKEN` is set in `.env`

### Files not showing in gallery
Check if file's `group_id` matches your user's group
Admin should see all files, members see only their group

### Video won't play
Ensure backend is running and `/api/files/:id/stream` endpoint works
Check browser console for errors

### Upload fails
Verify file size < 300MB for videos
Check that user is assigned to a group

## Development Tips

- Backend runs on `http://localhost:5000`
- Frontend hot-reloads at `http://localhost:5173`
- Flutter hot-reload with `r` command
- Use `npm run dev` for backend development
- Check `npm run seed` output for initial admin credentials

## Production Deployment

### Using Render:
1. Push code to GitHub
2. Create new Web Service on Render
3. Connect GitHub repository
4. Set environment variables in Render dashboard
5. Deploy (Render will run `npm install` and start with `node src/server.js`)
6. After first deploy, manually run seed script in shell

### Frontend:
1. Run `npm run build` to create dist folder
2. Deploy dist folder to static host (Netlify, Vercel, etc.)
3. Update `VITE_API_BASE_URL` to production backend URL

### Flutter:
1. Run `flutter build apk` for Android
2. Run `flutter build ios` for iOS
3. Upload to app stores or distribute via APK/TestFlight

## Support & Notes

- JWT tokens expire after 7 days
- Share links expire after 24 hours
- Members can only see files from their assigned group
- Admin can view all groups and manage users
- All file types support (photos auto-optimized by Telegram)
