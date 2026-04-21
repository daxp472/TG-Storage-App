# Telegram Vault Mobile App

Flutter client for browsing, uploading, and managing media stored in a private Telegram channel.

## Setup

1. Update `lib/services/api_service.dart` and replace `baseUrl` with your server IP.
2. Install dependencies:

```bash
flutter pub get
```

3. Run the app:

```bash
flutter run
```

## Notes

- JWT is stored using `flutter_secure_storage`.
- Dio automatically attaches `Authorization: Bearer <token>` to every request.
- Android internet permission and iOS HTTP transport allowance are already included.
