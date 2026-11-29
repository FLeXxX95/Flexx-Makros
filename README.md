# Flexx-Makros

Mobile-first Web-App zum lokalen Tracken von Kalorien und Makros. Kein Konto, keine Cloud-Synchronisierung und kein eigenes Backend. Tagebuchdaten bleiben im Browser des jeweiligen Geräts. Produktdaten werden nur bei einer Suche bei Open Food Facts abgefragt.

## Web-App

Nach dem Aktivieren von GitHub Pages ist die App unter <https://flexxx95.github.io/Flexx-Makros/> erreichbar. Der Workflow in `.github/workflows/pages.yml` veröffentlicht Änderungen am Branch `main` automatisch. In den Repository-Einstellungen muss unter **Settings → Pages → Build and deployment → Source** einmal **GitHub Actions** ausgewählt werden.

Auf dem iPhone den Link in Safari öffnen, Teilen antippen und „Zum Home-Bildschirm“ wählen. Auf Android den Link in Chrome öffnen und im Menü „Installieren“ oder „Zum Startbildschirm hinzufügen“ auswählen.

## Funktionen

- Tagesübersicht mit Kalorien, Makros und vier Mahlzeiten
- Barcode-Scan über die Kamera und manuelle Barcodeeingabe
- Produktsuche sowie lokale manuelle Lebensmittel
- Portionsberechnung, Verlauf und Tagesziele
- JSON-Export und Import
- Offlinefähige App-Oberfläche nach dem ersten Laden

## Lokal starten

Mit Python 3 im Projektverzeichnis:

```powershell
python -m http.server 8000
```

Alternativ kann unter Windows `Start-FlexxFit.ps1` verwendet werden. Öffne danach <http://127.0.0.1:8000>.

## Daten und Datenschutz

Die Website ist öffentlich erreichbar. Einträge, Ziele, Favoriten und Backups werden clientseitig im Browserprofil gespeichert und nicht an GitHub oder einen eigenen Server übertragen. Browserdaten werden nicht zwischen PC und Handy synchronisiert. Regelmäßig ein JSON-Backup exportieren.

Open Food Facts wird zur Produktsuche und für Barcodeabfragen verwendet. Angaben können unvollständig oder fehlerhaft sein. Fehlende Nährwerte bleiben fehlend. Open-Food-Facts-Daten stehen unter ODbL; Details: <https://world.openfoodfacts.org/terms-of-use>.

## Implementierungsnotizen

- Statische HTML/CSS/JavaScript-App ohne Build-Schritt oder npm-Abhängigkeiten.
- Service Worker und Web-App-Manifest für Installation und Offline-Start.
- `localStorage` hält Food-Snapshots und Tagebucheinträge lokal im Browser.
- Barcode-Erkennung braucht einen kompatiblen Browser und HTTPS oder localhost; ansonsten Barcode manuell eingeben.
- GitHub Pages veröffentlicht die Oberfläche; es gibt kein serverseitiges Benutzerkonto oder Synchronisierung.
