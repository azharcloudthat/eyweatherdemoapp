# Weather Dashboard

Install the dependency and start the local development server:

```sh
python -m pip install -r requirements.txt
python app.py
```

Open http://127.0.0.1:5000. The `/weather?city=Berlin` endpoint looks up the first matching city and returns its current forecast as JSON. An internet connection is required.

Weather data is provided by [Open-Meteo](https://open-meteo.com/); location data is based on [GeoNames](https://www.geonames.org/). Check Open-Meteo's terms for commercial use and API limits. The Flask server is intended for local development, not production.

Run the tests with `python -m unittest discover -s tests -v`.