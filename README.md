# MyBus Connect

A Sinhala-first, mobile-friendly bus route and timetable finder for Sri Lanka. The app is a static Progressive Web App (PWA): it runs in a browser and can be installed from supported mobile browsers, including Android Chrome.

## Run locally

Serve this directory over HTTP (the app loads its timetable file with `fetch`):

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`. The app needs no build step or runtime dependencies.

## Timetable data

The supplied source is in `data/timetables.txt`. The app indexes each `LBG-###` record, searches the original text for origin, destination, route number, or operator, and shows the source text in the route details. The source states a range of LBG-221 to LBG-272, but the supplied text ends at LBG-267; some IDs and schedule details are missing. The app displays this coverage warning and labels all source data as unverified. Confirm times and routes with the operator before travelling.

Replace or update `data/timetables.txt` with the latest source text to refresh the route list. Keep the `🔵 LBG-###` heading format so records can be indexed.

## Android and offline use

Deploy over HTTPS to enable PWA installation and offline caching. On Android Chrome, use the app's install button when available, or choose **Install app** / **Add to Home screen** from the browser menu. This creates an installable web app; it is not a Play Store APK.
