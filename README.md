# JJK Cursed Survival — multiplayer web game + Android wrapper

This project contains the game client, a Node/Socket.IO multiplayer server, and the Android WebView wrapper.

## 1) Deploy the online server (required for multiplayer)

1. Create a GitHub repository and upload **all files in this folder**, including `public/`, `server.js`, `package.json`, `render.yaml`, `app/`, and `.github/`.
2. On Render, choose **New → Blueprint**, connect that repository, and deploy the `render.yaml` service.
3. Wait for the service to become Live. Your game URL will look like `https://jjk-cursed-survival.onrender.com`.
4. Open that URL in your phone browser first. Choose a character and check that the game loads.

The server currently allows two simultaneous players. Both players open the same deployed URL. Free hosting may sleep when idle, so the first connection can take a little time.

## 2) Put the server URL into the Android app

Open:
`app/src/main/java/com/jjk/cursedsurvival/MainActivity.java`

Replace:
`https://YOUR-RENDER-SERVICE.onrender.com`

with your actual Render URL, keeping `https://`. Commit and push the change.

## 3) Build and download the APK

The included GitHub Actions workflow builds the Android APK automatically after you push.

1. Open your repository on GitHub → **Actions**.
2. Open the latest **Build APK** run and wait until it succeeds.
3. Open the run's **Artifacts** section and download `JJK-Cursed-Survival-APK`.
4. Extract the downloaded ZIP and install `app-debug.apk` on your Android phone.

## Controls

- Mobile: left joystick to move; JUMP and CURSED ATTACK buttons on the right.
- Desktop: WASD to move, Space to jump, mouse click or Enter to attack.

## Notes

- The Android app is a WebView wrapper: internet access and the deployed server are required.
- This is a playable prototype, not a finished commercial game. Character models are simple 3D placeholders, and the multiplayer room is limited to two players.
- If the Render URL changes, update `SERVER_URL` and rebuild the APK.
