# Shatter Cast control room

A private-to-your-browser control session and read-only transparent OBS overlay. No API keys or external packages.

- Controller: `/control`
- Copy the unique OBS link from the controller (do not use a bare `/overlay` URL).
- Set the OBS browser source width to 1280 and height to 720. The overlay uses a native 720p layout and scales to fit other viewport sizes; the controller preview and camera transforms use 1280 × 720 coordinates.
- The controller embeds the real read-only live overlay in its preview. The grid shows transparent areas; radar and other separate OBS captures are not visible in the web preview. The preview fetches live data independently, so popup timing can differ slightly from OBS.
- Camera count 0–6, right/left/bottom positions, sizes, labels and layer toggles.
- Each camera has a provider and playback mode: OBS manual capture, WeatherWise and WeatherFront storm chasers, YouTube cameras, or Roadze cameras.
- YouTube plays public embeddable video URLs in camera boxes (muted; box must be at least 200 × 200). Direct public image snapshots and browser-playable MP4/WebM links are also supported. No native provider catalog or undocumented APIs; choose OBS capture for provider pages without embeddable media. Each camera's capture transform is shown in the controller.
- Use only media that you have permission to rebroadcast. Never enter private or signed URLs: source settings are readable by anyone with the unique OBS link.
- Layout is saved in the controller's browser and cached by the OBS browser. Keep the controller open during streaming; it restores the server session if a Render free service restarts. Clearing browser data creates a new controller session/link.
- Warnings use the existing NWS feed; SPC outlook and custom WIS are preserved.
- The live alert feed is informational, not a sole means of receiving emergency warnings.

## Run locally
From this folder, run `python3 server.py`, then open `http://127.0.0.1:8765/control`.

## Render
Deploy as a Python Web Service, using build command `python -m py_compile server.py`, start command `python server.py`, health check `/healthz`, and the free plan if available. The server listens on the supplied PORT. No database required; free deployments can sleep/reset state and the controller restores the selected layout on reconnect.
