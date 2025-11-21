# Deploying this app to Firebase Hosting

This repository is configured to host the built site from the `build/` folder. Follow these steps to deploy to Firebase Hosting.

Local manual deploy

1. Install Firebase CLI (global) or use the dev dependency:

   - Global (recommended for interactive use):

     ```powershell
     npm install -g firebase-tools
     ```

   - Or use the included devDependency:

     ```powershell
     npm ci
     npx firebase --version
     ```

2. Login to Firebase from your machine:

   ```powershell
   npx firebase login
   ```

3. Initialize hosting (only once). When prompted, choose or create a Firebase project and set the public directory to `build` and configure the app as a single-page app (Yes to rewrites):

   ```powershell
   npx firebase init hosting
   ```

4. Build the app and deploy:

   ```powershell
   npm run build
   npx firebase deploy --only hosting
   ```

CI / GitHub Actions deploy

- The repository includes a GitHub Actions workflow at `.github/workflows/firebase-hosting.yml` that runs on pushes to `main`/`master`.
- To enable it you must add a repository secret named `FIREBASE_SERVICE_ACCOUNT` containing a Firebase service account JSON (base64-encoded or raw JSON). Create the service account in the Firebase Console (IAM -> Service accounts), grant it the `Firebase Hosting Admin` role, then generate a key and add its JSON as the secret.
- Set `YOUR_FIREBASE_PROJECT_ID` in `.firebaserc` and in the workflow file (or replace the placeholder in the workflow). The workflow uses `npm ci` and `npm run build:ci`.

Non-interactive CI deploy (alternative)

- You can also generate a token locally with `npx firebase login:ci` and add it as the secret `FIREBASE_TOKEN` in GitHub, using the `firebase deploy --token "$FIREBASE_TOKEN"` approach.

Notes

- The app is served from the `build/` folder. The project already contains a `build/` output; if you need a fresh build run `npm run build`.
- If your app needs server-side APIs you should configure Firebase Functions or another backend; this guide only covers Hosting.
