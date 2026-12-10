# GitHub Pages deployment (static, local-first)

Pulse Studio is a static browser application. It does not need a server-side API, database service, secrets or environment variables.

## Publish from the repository root

1. Create a GitHub repository. Extract the ZIP and place the **contents** of the `pulse-studio/` folder at the repository root. Do not commit the ZIP as the only repository file.
2. Confirm that `index.html`, `sw.js`, `manifest.webmanifest`, `css/`, `js/`, `assets/` and `demo-audio/` are at the root level.
3. Commit and push the project to the `main` branch.
4. Open **Settings → Pages** in the repository.
5. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/(root)`, then save.
6. Wait for the GitHub Pages deployment action to finish, then open the HTTPS URL shown in Settings → Pages.
7. Open the published site once while online. Wait for the Service Worker to install and control the app, then reload. Use DevTools → Application → Service Workers to inspect the registration.
8. Test offline in DevTools by enabling Network → Offline and reloading. Use the `diagnostics.html` page and the manual checklist to verify the actual deployed origin.

## Project-site paths

The app uses relative paths (`./`) for its scripts, styles, manifest, worker, demo audio and Service Worker. This supports a project URL with a repository subpath, provided the project contents are placed at the selected Pages publish root. Keep `sw.js` at that same root so its default scope covers the application.

## Static-site notes

- Keep `.nojekyll` at the repository root so GitHub Pages does not run Jekyll processing over the static application files.
- Do not add API keys, personal audio, private recordings or private session exports to the repository. The two included demo WAVs are generated for this project and are safe to publish.
- GitHub Pages sites are public by default. Treat every committed file as public.
- GitHub Pages is static hosting only. Browser-side audio processing and local browser storage continue to run on the visitor's device.

## Deployment verification

Record the deployment URL, commit SHA, deployment time, browser/version and the results of `diagnostics.html`. Confirm the Service Worker scope, cached app shell, offline navigation, demo WAV loading and both deck playback paths. A successful deployment alone does not demonstrate offline, audio, accessibility or performance acceptance.
