import pytest

from models.airport import Airport
from services.location_commentary import (
    bearing_deg,
    bearing_label,
    find_nearest_airport,
    haversine_km,
)


def test_haversine_km_same_point_is_zero():
    assert haversine_km(51.5, -0.1, 51.5, -0.1) == pytest.approx(0.0, abs=0.01)


def test_haversine_km_london_to_paris():
    distance = haversine_km(51.5074, -0.1278, 48.8566, 2.3522)
    assert 340 < distance < 360


def test_bearing_label_cardinals():
    assert bearing_label(0) == "north"
    assert bearing_label(90) == "east"
    assert bearing_label(180) == "south"
    assert bearing_label(270) == "west"


def test_bearing_deg_east():
    degrees = bearing_deg(0.0, 0.0, 0.0, 1.0)
    assert degrees == pytest.approx(90.0, abs=1.0)


def test_find_nearest_airport():
    airports = [
        Airport(icao="EGLL", name="Heathrow", lat=51.47, lon=-0.45),
        Airport(icao="EGKK", name="Gatwick", lat=51.15, lon=-0.19),
    ]
    nearest, distance = find_nearest_airport(51.48, -0.46, airports)
    assert nearest is not None
    assert nearest["icao"] == "EGLL"
    assert distance is not None
    assert distance < 5


def test_find_nearest_airport_skips_missing_coords():
    airports = [Airport(icao="XXXX", name="Unknown", lat=None, lon=None)]
    nearest, distance = find_nearest_airport(51.5, -0.1, airports)
    assert nearest is None
    assert distance is None
