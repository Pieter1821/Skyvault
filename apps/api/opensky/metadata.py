AIRLINE_NAMES: dict[str, str] = {
    "SAA": "South African Airways",
    "KLM": "KLM Royal Dutch Airlines",
    "AFR": "Air France",
    "BAW": "British Airways",
    "DLH": "Lufthansa",
    "UAE": "Emirates",
    "QTR": "Qatar Airways",
    "ETH": "Ethiopian Airlines",
    "RAM": "Royal Air Maroc",
    "EZY": "easyJet",
    "RYR": "Ryanair",
    "ACA": "Air Canada",
    "AAL": "American Airlines",
    "UAL": "United Airlines",
    "DAL": "Delta Air Lines",
    "SWA": "Southwest Airlines",
    "JAL": "Japan Airlines",
    "CPA": "Cathay Pacific",
    "SIA": "Singapore Airlines",
    "QFA": "Qantas",
    "TAM": "LATAM Brasil",
    "IBE": "Iberia",
    "ITY": "ITA Airways",
    "SWR": "Swiss International",
    "AUA": "Austrian Airlines",
    "SAS": "Scandinavian Airlines",
    "FIN": "Finnair",
    "TAP": "TAP Air Portugal",
    "VIR": "Virgin Atlantic",
    "VOI": "Volaris",
    "ANA": "All Nippon Airways",
    "CSN": "China Southern",
    "CES": "China Eastern",
    "CCA": "Air China",
    "THY": "Turkish Airlines",
    "ELY": "El Al",
    "GFA": "Gulf Air",
    "ETD": "Etihad Airways",
    "MSR": "EgyptAir",
    "KQA": "Kenya Airways",
    "LNK": "Airlink",
    "CFC": "Comair / kulula",
    "MNO": "Mango",
    "FDB": "flydubai",
    "WZZ": "Wizz Air",
    "NAX": "Norwegian",
}

CATEGORY_LABELS: dict[int, str] = {
    0: "Unknown aircraft",
    1: "Unknown aircraft",
    2: "Light plane",
    3: "Small plane",
    4: "Large jet",
    5: "Large jet (high wake)",
    6: "Wide-body jet",
    7: "Fast jet",
    8: "Helicopter",
    9: "Glider",
    10: "Balloon / airship",
    11: "Parachute",
    12: "Ultralight",
    14: "Drone",
    15: "Spacecraft",
    16: "Emergency vehicle",
    17: "Ground vehicle",
}

TYPE_CODE_HINTS: dict[str, str] = {
    "B738": "Boeing 737-800",
    "B737": "Boeing 737",
    "B739": "Boeing 737-900",
    "B77W": "Boeing 777",
    "B772": "Boeing 777",
    "B773": "Boeing 777",
    "B788": "Boeing 787 Dreamliner",
    "B789": "Boeing 787 Dreamliner",
    "B38M": "Boeing 737 MAX",
    "A320": "Airbus A320",
    "A321": "Airbus A321",
    "A319": "Airbus A319",
    "A20N": "Airbus A320neo",
    "A21N": "Airbus A321neo",
    "A333": "Airbus A330",
    "A359": "Airbus A350",
    "A388": "Airbus A380",
    "B741": "Boeing 747-100",
    "B742": "Boeing 747-200",
    "B743": "Boeing 747-300",
    "B744": "Boeing 747-400",
    "B748": "Boeing 747-8",
    "B74D": "Boeing 747-400",
    "B74F": "Boeing 747 Freighter",
    "B74H": "Boeing 747-8",
    "B74R": "Boeing 747",
    "B74S": "Boeing 747 SP",
    "E190": "Embraer E190",
    "E195": "Embraer E195",
    "E75L": "Embraer E175",
    "DH8D": "De Havilland Dash 8",
    "C172": "Cessna 172",
    "C182": "Cessna 182",
    "C208": "Cessna Caravan",
    "C510": "Cessna Citation",
    "C560": "Cessna Citation",
    "C680": "Cessna Citation",
    "P28A": "Piper Cherokee",
    "SR22": "Cirrus SR22",
    "BE20": "Beechcraft King Air",
    "GLF5": "Gulfstream V",
    "H60": "Sikorsky Black Hawk",
    "AS50": "Airbus Helicopter",
    "EC35": "Airbus Helicopter",
}


def manufacturer_from_type_code(type_code: str | None) -> str | None:
    if not type_code:
        return None
    code = type_code.upper()
    if code.startswith(("A2", "A3", "A35", "A38")):
        return "Airbus"
    if code.startswith(("B7", "B38", "B78")):
        return "Boeing"
    if code.startswith(("C1", "C5", "C6", "C7")):
        return "Cessna"
    if code.startswith("E1") or code.startswith("E2") or code.startswith("E7"):
        return "Embraer"
    if code.startswith("DH"):
        return "De Havilland"
    if code.startswith("P28") or code.startswith("PA"):
        return "Piper"
    if code.startswith("SR"):
        return "Cirrus"
    if code.startswith("BE"):
        return "Beechcraft"
    if code.startswith("GLF"):
        return "Gulfstream"
    if code.startswith(("H6", "AS", "EC", "R44", "B06")):
        return "Helicopter"
    return None


def aircraft_family(category: int | None, type_code: str | None = None) -> str:
    if category == 8:
        return "helicopter"
    if category == 9:
        return "glider"
    if category in (2, 3, 7, 12):
        return "small"
    if category in (4, 5, 6):
        return "airliner"
    if category == 14:
        return "drone"
    if category == 10:
        return "balloon"

    if type_code:
        code = type_code.upper()
        if code.startswith(("B7", "B38", "B78", "A2", "A3", "A35", "A38", "E1", "E7", "DH8")):
            return "airliner"
        if code.startswith(("C1", "C5", "C6", "C7", "P28", "SR2", "BE2")):
            return "small"
        if code.startswith(("H6", "AS", "EC", "R44", "B06")):
            return "helicopter"

    return "other"


def build_aircraft_description(
    *,
    manufacturer: str | None,
    model: str | None,
    type_code: str | None,
    category: int | None,
) -> str | None:
    manufacturer_clean = (manufacturer or "").strip()
    model_clean = (model or "").strip()
    type_clean = (type_code or "").strip().upper()

    if manufacturer_clean and model_clean:
        man = manufacturer_clean.title()
        if man.lower() in manufacturer_clean.lower():
            man = manufacturer_clean.title()
        return f"{man} {model_clean}"

    if type_clean and type_clean in TYPE_CODE_HINTS:
        return TYPE_CODE_HINTS[type_clean]

    if type_clean:
        inferred = manufacturer_from_type_code(type_clean)
        if inferred:
            return f"{inferred} ({type_clean})"

    label = category_label(category)
    if label and label not in ("Unknown aircraft", "No information", "No category info"):
        return label

    return None

POSITION_SOURCE_LABELS: dict[int, str] = {
    0: "ADS-B",
    1: "ASTERIX",
    2: "MLAT",
    3: "FLARM",
}


def airline_from_callsign(callsign: str | None) -> tuple[str | None, str | None]:
    if not callsign:
        return None, None
    code = callsign.strip().upper()[:3]
    if not code:
        return None, None
    name = AIRLINE_NAMES.get(code)
    return code, name or f"Airline {code}"


def category_label(category: int | None) -> str | None:
    if category is None:
        return None
    return CATEGORY_LABELS.get(category, f"Category {category}")


def position_source_label(source: int | None) -> str | None:
    if source is None:
        return None
    return POSITION_SOURCE_LABELS.get(source, f"Source {source}")


RARE_CATEGORIES = {7, 9, 10, 11, 14, 15}
UNCOMMON_CATEGORIES = {8, 12}
RARE_FAMILIES = {"glider", "balloon", "drone"}
RARE_TYPE_CODES = {
    "A388",
    "A346",
    "A343",
    "B748",
    "B744",
    "B742",
    "MD11",
    "MD82",
    "L101",
    "CONC",
    "GLF5",
    "GLF6",
    "GL5T",
    "G650",
    "CL60",
    "F16",
    "F18",
    "C17",
    "A400",
    "AN12",
    "AN24",
    "C130",
}
COMMON_TYPE_CODES = {
    "B738",
    "B737",
    "B739",
    "B38M",
    "A320",
    "A321",
    "A20N",
    "A21N",
    "A319",
    "E190",
    "E195",
    "E75L",
    "DH8D",
    "B772",
    "B77W",
    "A333",
    "A359",
}


RARE_TYPE_PREFIXES: tuple[tuple[str, str], ...] = (
    ("A38", "Airbus A380"),
    ("B74", "Boeing 747"),
)


def _rare_from_model_text(
    manufacturer: str | None,
    model: str | None,
    aircraft_description: str | None = None,
) -> tuple[bool, str | None]:
    text = " ".join(
        part.strip()
        for part in (manufacturer, model, aircraft_description)
        if part and part.strip()
    ).lower()
    if not text:
        return False, None
    if "a380" in text:
        return True, "Airbus A380"
    if "747" in text or "b747" in text:
        return True, "Boeing 747"
    return False, None


def aircraft_rarity(
    *,
    category: int | None,
    type_code: str | None,
    aircraft_family: str | None,
    type_code_count: int = 1,
    manufacturer: str | None = None,
    model: str | None = None,
    aircraft_description: str | None = None,
) -> tuple[bool, str | None]:
    """Return whether a plane is worth flagging for spotters, plus a short label."""
    code = (type_code or "").strip().upper()
    family = (aircraft_family or "").strip().lower()

    if category in RARE_CATEGORIES:
        label = category_label(category) or "Rare aircraft"
        return True, label

    if code in RARE_TYPE_CODES:
        return True, TYPE_CODE_HINTS.get(code, code)

    for prefix, label in RARE_TYPE_PREFIXES:
        if code.startswith(prefix):
            return True, TYPE_CODE_HINTS.get(code, label)

    is_rare, label = _rare_from_model_text(manufacturer, model, aircraft_description)
    if is_rare:
        return True, label

    if family in RARE_FAMILIES:
        return True, family.replace("_", " ").title()

    if category in UNCOMMON_CATEGORIES:
        return True, category_label(category) or "Uncommon"

    if code and type_code_count == 1 and code not in COMMON_TYPE_CODES:
        return True, "Only one of this type"

    if family == "helicopter":
        return True, "Helicopter"

    return False, None
