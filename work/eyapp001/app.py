import json
import socket
from pathlib import Path
from urllib.error import URLError
from urllib.parse import urlencode
from urllib.request import urlopen

from flask import Flask, jsonify, request, send_from_directory


ROOT = Path(__file__).resolve().parent
app = Flask(__name__, static_folder=None)


def get_json(url, parameters):
    with urlopen(f"{url}?{urlencode(parameters)}", timeout=10) as response:
        return json.load(response)


@app.get("/")
def index():
    return send_from_directory(ROOT, "index.html")


@app.get("/<any(app.js, styles.css):filename>")
def static_file(filename):
    return send_from_directory(ROOT, filename)


@app.get("/weather")
def weather():
    city = request.args.get("city", "").strip()
    if not 2 <= len(city) <= 100:
        return jsonify(error="City must be between 2 and 100 characters."), 400

    try:
        locations = get_json(
            "https://geocoding-api.open-meteo.com/v1/search",
            {"name": city, "count": 1, "language": "en", "format": "json"},
        )
        results = locations.get("results", [])
        if not results:
            return jsonify(error="City not found."), 404

        location = results[0]
        forecast = get_json(
            "https://api.open-meteo.com/v1/forecast",
            {
                "latitude": location["latitude"],
                "longitude": location["longitude"],
                "current": "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day",
                "timezone": "auto",
            },
        )
        if not isinstance(forecast.get("current"), dict):
            raise ValueError("Missing current weather")
        forecast["name"] = ", ".join(
            part for part in (location.get("name"), location.get("admin1"), location.get("country")) if part
        )
        return jsonify(forecast)
    except (TimeoutError, socket.timeout):
        return jsonify(error="Weather service timed out."), 504
    except URLError as error:
        if isinstance(error.reason, (TimeoutError, socket.timeout)):
            return jsonify(error="Weather service timed out."), 504
        return jsonify(error="Weather service is unavailable."), 502
    except (ValueError, KeyError, TypeError, OSError):
        return jsonify(error="Weather service returned an invalid response."), 502


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000)