# Trainingstagebuch

Statische Web-App für Trainingsplan und Krafttraining. Dieses Repo
enthält nur den Code. Die Daten liegen als JSON-Dateien unter `data/` auf dem
Branch `web-app` eines privaten GitHub-Repos; die App liest und schreibt sie über die GitHub-API.

## Einrichten

1. Pages aktivieren: Settings → Pages → Deploy from a branch → `main` / root.
2. Fine-grained Token erstellen: nur das private Daten-Repo auswählen,
   Berechtigung «Contents: Read and write».
3. App öffnen, zum Startbildschirm hinzufügen, dort Repo und Token eingeben.

Token und Datenkopie liegen im `localStorage` des Browsers. Niemals einen Token
oder Trainingsdaten in dieses Repo committen.

## Dateien

- `index.html`, `style.css`, `app.js`: Oberfläche
- `store.js`: GitHub-Zugriff, Zwischenspeicher, Warteschlange ohne Empfang
- `sw.js`, `manifest.webmanifest`: Installation und Offline-Start
