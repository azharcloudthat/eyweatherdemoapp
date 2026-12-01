## Plan: Open-Meteo Weather Dashboard

Build a responsive, dependency-light weather dashboard using Python's standard-library HTTP server, vanilla HTML/CSS/JavaScript, and Open-Meteo's geocoding and forecast APIs. The empty workspace has no existing framework or conventions.

**Steps**
1. Create `c:\githubfolder\work\eyapp001\app.py`: serve a fixed set of static files and implement GET `/api/geocode?name=...` and `/api/forecast?latitude=...&longitude=...&units=metric|imperial`. Validate search length and coordinate ranges, construct requests only to fixed Open-Meteo hosts using encoded parameters, use a timeout, return consistent JSON errors, and avoid arbitrary URL proxying. Request current temperature, apparent temperature, humidity, wind, weather code and day/night; hourly temperature, precipitation probability and weather code; seven days of highs, lows, precipitation probability, weather code, sunrise and sunset. Use `timezone=auto` and request appropriately consistent units.
2. In parallel with step 1, create `c:\githubfolder\work\eyapp001\index.html` and `c:\githubfolder\work\eyapp001\styles.css`: responsive, accessible dashboard with city search and selectable disambiguated results, current conditions, details, next 24 hours, seven-day forecast, Celsius/Fahrenheit control, location button and Open-Meteo/GeoNames attribution. Use intentional weather-oriented visuals, readable typography, an informative hierarchy, keyboard and screen-reader labels, responsive layouts, and loading, empty and error states.
3. After steps 1 and 2, create `c:\githubfolder\work\eyapp001\app.js`: handle debounced city search with at least two characters, city selection, initial Berlin fallback, opt-in browser geolocation with an accurate generic location label, refresh, metric/imperial toggle, and persistence of selected city and units in localStorage. Prevent stale requests overwriting newer results; safely render text, handle missing API fields and unmatched WMO weather codes, and use the selected location's timezone for times and daily labels, including DST transitions. Show forecast visually via an accessible hourly strip with temperature and precipitation; handle no matches, network/API errors and geolocation denial with retry or search alternatives.
4. Add `c:\githubfolder\work\eyapp001\README.md` with Python startup (`python app.py`), local URL, internet requirements, API attribution, and Open-Meteo non-commercial/commercial usage caveat. Scope is a local development server, not a production deployment.
5. Add focused standard-library tests under `c:\githubfolder\work\eyapp001\tests\test_app.py` for endpoint validation, upstream responses, empty geocoding results, timeouts and error handling using mocked HTTP requests; avoid depending on live API for automated tests.

**Verification**
1. Run `python -m unittest discover -s tests -v` and `python -m py_compile app.py`; fix failures.
2. Start the server on an available localhost port; make a live city search and forecast request to confirm response fields, units and seven-day data if the network permits.
3. Exercise the UI at desktop and mobile widths: search and select similarly named cities, current conditions, hourly/weekly data, toggle units and refresh, reload saved preferences, keyboard navigation, blocked geolocation, no matches and simulated API errors. Verify labels and displayed times for a different timezone and around a DST change.
4. Leave the local development server running and provide its URL if execution environment supports it; report any unavailable manual/browser validation.

**Decisions and scope**
- No account, API key, database, JS framework, or dependency installation is required; API limits and Open-Meteo's terms still apply.
- Browser geolocation requires explicit action, permission and localhost or HTTPS; fallback uses a searchable default city. No reverse-geocoding provider is added.
- Python proxy provides meaningful backend behavior; endpoints are limited to the two fixed upstream services and local use.
- Historical weather, alerts, authentication, deployment and commercial API credentials are excluded.

**Project structure**
- `c:\githubfolder\work\eyapp001\app.py`: Python development server, static-file allowlist, input validation and fixed Open-Meteo proxy endpoints.
- `c:\githubfolder\work\eyapp001\index.html`: accessible dashboard structure.
- `c:\githubfolder\work\eyapp001\styles.css`: responsive layout and visual styling.
- `c:\githubfolder\work\eyapp001\app.js`: client state, API calls, location search, geolocation, preferences and rendering.
- `c:\githubfolder\work\eyapp001\tests\test_app.py`: standard-library backend and endpoint tests with mocked upstream calls.
- `c:\githubfolder\work\eyapp001\README.md`: setup, usage, attribution and API limitations.
- No package manifest or requirements file is necessary while the application uses only Python's standard library and browser APIs.

**Architecture**

```mermaid
flowchart LR
	User["User"]
	Browser["Browser: HTML, CSS and JavaScript"]
	Storage["Browser localStorage"]
	Location["Browser geolocation"]
	Server["Python HTTP server"]
	Geocoding["Open-Meteo Geocoding API"]
	Forecast["Open-Meteo Forecast API"]

	User <--> Browser
	Browser <--> Storage
	Browser -->|Explicit permission| Location
	Location -->|Coordinates| Browser
	Browser <-->|Static assets and JSON| Server
	Server <-->|Location search| Geocoding
	Server <-->|Weather data| Forecast
```

- Browser: static HTML for structure, CSS for presentation, and JavaScript for application state, rendering, search, geolocation and API requests. A single state model tracks selected location, units, forecast data, search results and loading/error statuses. Render remote strings as text, not HTML.
- Browser storage: localStorage persists only the selected location (coordinates plus an optional display label) and unit preference; validate restored values, and fall back to Berlin if missing or invalid. Geolocation coordinates are stored only after the user explicitly selects the location button and grants permission.
- Python HTTP server: localhost-only development server serves an explicit allowlist of static assets and two fixed GET endpoints. It validates parameters and constructs Open-Meteo URLs itself, sets upstream timeouts, returns JSON, and translates upstream failures into stable HTTP errors. It does not expose a generic proxy, accept upstream URLs, or require credentials.
- Upstream: Open-Meteo Geocoding API resolves search text to candidate names, administrative areas, countries and coordinates. Open-Meteo Forecast API resolves coordinates into current, hourly and daily weather and a location timezone. Apply Open-Meteo and GeoNames attribution and adhere to usage terms.

**Data flow**

```mermaid
sequenceDiagram
	actor User
	participant Browser
	participant Storage as localStorage
	participant Server as Python server
	participant Geo as Geocoding API
	participant Forecast as Forecast API

	Browser->>Storage: Restore location and units
	Note over Browser: Fall back to Berlin and metric if needed
	opt City search
		User->>Browser: Search for a city
		Browser->>Server: GET /api/geocode?name=...
		Server->>Geo: Search locations
		Geo-->>Server: Matching locations
		Server-->>Browser: Search results
		User->>Browser: Select a location
		Browser->>Storage: Save location
	end
	opt Device location
		User->>Browser: Select location button
		Browser->>Browser: Request geolocation permission
		Browser->>Storage: Save coordinates if granted
	end
	Browser->>Server: GET /api/forecast with coordinates and units
	Server->>Server: Validate parameters
	Server->>Forecast: Request current, hourly and daily data
	Forecast-->>Server: Weather data and timezone
	Server-->>Browser: Forecast JSON or error
	Browser-->>User: Render forecast or actionable error
```

1. Startup: browser restores validated location and units from localStorage, or defaults to Berlin and metric; GET forecast from Python; Python requests Open-Meteo and returns the response; browser renders current, 24-hour and seven-day views.
2. Search: user types at least two characters; browser debounces GET `/api/geocode?name=...`; Python validates and queries the fixed geocoding host; browser displays labeled candidates and handles empty results. Selecting a candidate updates and persists location, then starts a forecast request.
3. Device location: only on explicit button press, browser asks for geolocation permission. On success, use the returned coordinates and generic label, persist the selection and request the forecast; on denial or unsupported browsers retain the previous location and show an actionable error. No reverse-geocoding provider is assumed.
4. Forecast: browser sends GET `/api/forecast?latitude=...&longitude=...&units=metric|imperial`; Python validates coordinate ranges and the units enum, maps units to Open-Meteo parameters and requests current, hourly and daily variables with `timezone=auto` and seven forecast days. Browser interprets the returned units and WMO codes and displays times in the returned location timezone. Use an unambiguous representation for timestamps and explicitly test daily boundaries and DST.
5. Unit changes and refresh: update unit preference and request a new forecast for the same coordinates; retain the last successful data only if it remains clearly labeled with its actual location and units, while indicating loading or failure. Do not label old data as belonging to a newly selected location. Abort superseded requests or use request identifiers to prevent out-of-order results overwriting newer choices. Search requests have independent cancellation/state.
6. Errors: invalid client requests return HTTP 400; upstream/network failures and timeouts return stable JSON errors with appropriate 502/504 statuses; the client provides retry and maintains usable search. Missing forecast fields display placeholders instead of fabricated values. No API payloads or location history are stored server-side.
