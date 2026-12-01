import socket
import unittest
from unittest.mock import patch
from urllib.error import URLError

from app import app


class WeatherEndpointTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    @patch("app.get_json")
    def test_returns_weather_for_city(self, get_json):
        get_json.side_effect = [
            {"results": [{"name": "Berlin", "country": "Germany", "latitude": 52.52, "longitude": 13.41}]},
            {"current": {"temperature_2m": 12}, "current_units": {"temperature_2m": "\u00b0C"}},
        ]
        response = self.client.get("/weather", query_string={"city": "Berlin"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json["name"], "Berlin, Germany")
        self.assertEqual(response.json["current"]["temperature_2m"], 12)
        self.assertEqual(get_json.call_args_list[1].args[1]["latitude"], 52.52)

    @patch("app.get_json")
    def test_rejects_invalid_city(self, get_json):
        for city in ("", "x", "x" * 101):
            self.assertEqual(self.client.get("/weather", query_string={"city": city}).status_code, 400)
        get_json.assert_not_called()

    @patch("app.get_json", return_value={})
    def test_city_not_found(self, get_json):
        self.assertEqual(self.client.get("/weather?city=Unknown").status_code, 404)

    @patch("app.get_json", side_effect=URLError(socket.timeout()))
    def test_upstream_timeout(self, get_json):
        self.assertEqual(self.client.get("/weather?city=Berlin").status_code, 504)

    @patch("app.get_json", side_effect=URLError("offline"))
    def test_upstream_failure(self, get_json):
        self.assertEqual(self.client.get("/weather?city=Berlin").status_code, 502)

    @patch("app.get_json", side_effect=[{"results": [{"latitude": 1, "longitude": 2}]}, {}])
    def test_invalid_forecast(self, get_json):
        self.assertEqual(self.client.get("/weather?city=Berlin").status_code, 502)

    def test_serves_only_dashboard_assets(self):
        for path, status in (("/", 200), ("/app.js", 200), ("/styles.css", 200), ("/app.py", 404)):
            with self.client.get(path) as response:
                self.assertEqual(response.status_code, status)


if __name__ == "__main__":
    unittest.main()