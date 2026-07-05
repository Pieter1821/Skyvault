from opensky.metadata import aircraft_rarity


def test_glider_is_rare():
    is_rare, label = aircraft_rarity(category=9, type_code=None, aircraft_family="glider")
    assert is_rare is True
    assert label == "Glider"


def test_a380_type_code_is_rare():
    is_rare, label = aircraft_rarity(category=6, type_code="A388", aircraft_family="airliner")
    assert is_rare is True
    assert label == "Airbus A380"


def test_b747_variants_are_rare():
    for code in ("B744", "B743", "B748", "B74S", "B74F"):
        is_rare, label = aircraft_rarity(category=6, type_code=code, aircraft_family="airliner")
        assert is_rare is True, code
        assert "747" in (label or ""), code


def test_b747_from_model_text():
    is_rare, label = aircraft_rarity(
        category=6,
        type_code=None,
        aircraft_family="airliner",
        manufacturer="Boeing",
        model="747-400",
    )
    assert is_rare is True
    assert label == "Boeing 747"


def test_a380_from_description():
    is_rare, label = aircraft_rarity(
        category=6,
        type_code=None,
        aircraft_family="airliner",
        aircraft_description="Airbus A380-800",
    )
    assert is_rare is True
    assert label == "Airbus A380"


def test_common_737_not_rare():
    is_rare, label = aircraft_rarity(
        category=4,
        type_code="B738",
        aircraft_family="airliner",
        type_code_count=12,
    )
    assert is_rare is False
    assert label is None


def test_singleton_uncommon_type_is_rare():
    is_rare, label = aircraft_rarity(
        category=4,
        type_code="RJ85",
        aircraft_family="airliner",
        type_code_count=1,
    )
    assert is_rare is True
    assert label == "Only one of this type"
