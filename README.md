# EYRA Mobile

EYRA is a dark-first personal productivity and business management app.

## Stack
- React Native
- Expo SDK 54
- TypeScript
- Expo SecureStore for on-device session credentials
- EYRA API: https://eyra-api.onrender.com

## Run locally
1. Install Node.js (LTS) and npm.
2. Clone this repository.
3. Run `npm install`.
4. Run `npx expo start`.
5. Open the project with Expo Go on an Android device, or use an Android emulator.

Optional API override: copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL`.

## Authentication implemented
- Account registration
- Email/password login
- Resend verification email
- Email verification deep-link handling for `eyra://verify-email?token=...`
- Forgot password request
- Password reset deep-link handling for `eyra://reset-password?token=...`
- Secure storage of access and refresh tokens
- Refresh-token revocation on sign out

## Current limitations
- This is the first authentication milestone, not the full EYRA product.
- The API currently builds email links using its `APP_URL` setting. Configure the production app link / universal link before expecting email links to open the installed app automatically.
- The authenticated home screen is a placeholder until workspace, planner, task and business modules are connected.
- Refresh-on-expiry and authenticated API request helpers will be added with protected app features.

## Security
Never commit API keys, passwords, access tokens or refresh tokens. Session credentials are stored using Expo SecureStore. If a token is exposed, revoke its session and sign in again.