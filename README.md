# Shatter Cast control room

A private-to-your-browser control session and read-only transparent OBS overlay. No API keys or external packages.

- Controller: `/control`
- Copy the unique OBS link from the controller (do not use a bare `/overlay` URL).
- Camera count 0–6, right/left/bottom positions, sizes, labels and layer toggles.
- Add video sources yourself in OBS, under the overlay. Each camera's transform is shown in the controller.
- Layout is saved in the controller's browser and cached by the OBS browser. Keep the controller open during streaming; it restores the server session if a Render free service restarts. Clearing browser data creates a new controller session/link.
- Warnings use the existing NWS feed; SPC outlook and custom WIS are preserved.
- The live alert feed is informational, not a sole means of receiving emergency warnings.

## Run locally
From this folder, run `python3 server.py`, then open `http://127.0.0.1:8765/control`.

## Render
Deploy as a Python Web Service, using build command `python -m py_compile server.py`, start command `python server.py`, health check `/healthz`, and the free plan if available. The server listens on the supplied PORT. No database required; free deployments can sleep/reset state and the controller restores the selected layout on reconnect.
