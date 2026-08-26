"""Assign real EV charging-station photographs to seeded data.

Station images are real photographs of actual electric-vehicle charging
stations sourced from Wikimedia Commons (freely licensed media) at seed
time, saved under media/stations/ as JPEG/PNG:
1. Wikimedia Commons search "electric vehicle charging station",
   deterministic pick by station id
2. Fallback: LoremFlickr "charging,station" tag locked per station id
3. Fallback: Lorem Picsum seeded by station id
4. Offline fallback: locally generated branded SVG card

Avatars remain locally generated initials SVGs under media/avatars/.

Idempotent: stations that already have their photo file are skipped unless
--force is passed.
"""
import hashlib
import json
from pathlib import Path
from urllib.error import URLError
from urllib.parse import quote_plus
from urllib.request import Request, urlopen
from xml.sax.saxutils import escape

from django.conf import settings
from django.core.management.base import BaseCommand

from apps.accounts.models import UserProfile
from apps.stations.models import Station

PHOTO_WIDTH = 800
PHOTO_HEIGHT = 480
DOWNLOAD_TIMEOUT = 25
HTTP_HEADERS = {"User-Agent": "VoltWaySeeding/1.0 (development seeding; contact: dev@voltway.local)"}

OPERATOR_COLORS = {
    "sha7en": "#10b981",
    "infinity": "#6366f1",
    "taqa": "#f59e0b",
    "electra": "#06b6d4",
    "elsewedy": "#84cc16",
    "megaplug": "#ec4899",
    "ikarus": "#8b5cf6",
}
DEFAULT_COLOR = "#64748b"

AVATAR_COLORS = ["#0f7b4b", "#2563eb", "#b45309", "#7c3aed", "#be185d", "#0e7490"]


def operator_color(operator):
    low = (operator or "").lower()
    for key, color in OPERATOR_COLORS.items():
        if key in low:
            return color
    return DEFAULT_COLOR


def wrap_name(name, limit=26, max_lines=2):
    words, lines, current = name.split(), [], ""
    for word in words:
        candidate = f"{current} {word}".strip()
        if len(candidate) <= limit or not current:
            current = candidate
        else:
            lines.append(current)
            current = word
            if len(lines) == max_lines - 1:
                break
    if current:
        lines.append(current)
    if len(lines) == max_lines and len(" ".join(words)) > sum(len(l) for l in lines):
        last = lines[-1]
        if len(last) > limit - 1:
            last = last[: limit - 2]
        lines[-1] = (last.rstrip() + "\u2026") if len(words) else last
    return lines


def darken(hex_color, factor=0.35):
    value = hex_color.lstrip("#")
    r, g, b = (int(value[i : i + 2], 16) for i in (0, 2, 4))
    return "#{:02x}{:02x}{:02x}".format(int(r * factor), int(g * factor), int(b * factor))


def station_svg(station):
    color = operator_color(station.get("operator"))
    dark = darken(color)
    name_lines = wrap_name(station["name"])
    op = station.get("operator") or "Charging Station"
    city = escape(f"{station['city']} \u00b7 {station['governorate']}")

    name_svg = "".join(
        f'<text x="64" y="{398 + i * 44}" font-family="Segoe UI,Arial,sans-serif" '
        f'font-size="34" font-weight="700" fill="#ffffff">{escape(line)}</text>'
        for i, line in enumerate(name_lines)
    )
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="{color}"/>
      <stop offset="100%" stop-color="{dark}"/>
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#bg)"/>
  <circle cx="700" cy="60" r="180" fill="#ffffff" opacity="0.07"/>
  <circle cx="90" cy="470" r="140" fill="#000000" opacity="0.12"/>
  <circle cx="640" cy="330" r="90" fill="#000000" opacity="0.10"/>
  <g transform="translate(64 84)">
    <rect x="-14" y="-46" width="76" height="76" rx="18" fill="#ffffff" opacity="0.16"/>
    <path d="M34 -38 L10 -4 h16 l-6 30 L52 -14 H34 l6 -24 z"
          fill="#ffffff" stroke="none" transform="translate(0 4)"/>
  </g>
  {name_svg}
  <text x="64" y="452" font-family="Segoe UI,Arial,sans-serif" font-size="20"
        fill="#ffffff" opacity="0.85">{city}</text>
  <text x="736" y="66" text-anchor="end" font-family="Segoe UI,Arial,sans-serif"
        font-size="19" font-weight="600" fill="#ffffff" opacity="0.92">{escape(op)}</text>
</svg>'''


def _http_get_bytes(url):
    req = Request(url, headers=HTTP_HEADERS)
    with urlopen(req, timeout=DOWNLOAD_TIMEOUT) as resp:
        content_type = resp.headers.get("Content-Type", "")
        data = resp.read()
    if not content_type.startswith("image/") or len(data) <= 5000:
        return None
    return data


def fetch_commons_station_photos():
    """Collect thumbnails of real EV charging-station photos on Commons."""
    queries = (
        "electric vehicle charging station",
        "electric car charging station",
        "EV charging point",
        "Tesla Supercharger",
    )
    urls = []
    for query in queries:
        api = (
            "https://commons.wikimedia.org/w/api.php?action=query&generator=search"
            f"&gsrsearch={quote_plus(query)}"
            "&gsrnamespace=6&gsrlimit=50"
            "&prop=imageinfo&iiprop=url|mime|size"
            f"&iiurlwidth={PHOTO_WIDTH}&format=json"
        )
        try:
            data = json.loads(_http_get_text(api))
        except (URLError, OSError, ValueError):
            continue
        pages = (data.get("query") or {}).get("pages") or {}
        for page in pages.values():
            info = (page.get("imageinfo") or [{}])[0]
            width = info.get("width") or 0
            height = info.get("height") or 0
            if (
                info.get("mime") in ("image/jpeg", "image/png")
                and info.get("thumburl")
                and width >= 800
                and width > height
            ):
                urls.append(info["thumburl"])
    return list(dict.fromkeys(urls))


def _http_get_text(url):
    req = Request(url, headers=HTTP_HEADERS)
    with urlopen(req, timeout=DOWNLOAD_TIMEOUT) as resp:
        charset = resp.headers.get_content_charset() or "utf-8"
        return resp.read().decode(charset, errors="replace")


def download_station_photo(pk, commons_urls):
    """Fetch a real charging-station photo. Returns bytes or None."""
    candidates = []
    if commons_urls:
        candidates.append(commons_urls[pk % len(commons_urls)])
    candidates.append(
        f"https://loremflickr.com/{PHOTO_WIDTH}/{PHOTO_HEIGHT}/charging,station?lock={pk}"
    )
    candidates.append(
        f"https://picsum.photos/seed/voltway-station-{pk}/{PHOTO_WIDTH}/{PHOTO_HEIGHT}"
    )
    for url in candidates:
        try:
            data = _http_get_bytes(url)
        except (URLError, OSError):
            continue
        if data:
            return data
    return None


def initials_for(user):
    first = (user.first_name or "").strip()
    last = (user.last_name or "").strip()
    if first or last:
        return f"{first[:1]}{last[:1]}".upper()
    return user.email[:2].upper()


def avatar_svg(user):
    digest = int(hashlib.md5(user.email.encode()).hexdigest(), 16)
    color = AVATAR_COLORS[digest % len(AVATAR_COLORS)]
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
  <circle cx="128" cy="128" r="128" fill="{color}"/>
  <circle cx="128" cy="104" r="86" fill="#ffffff" opacity="0.08"/>
  <text x="128" y="158" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif"
        font-size="96" font-weight="700" fill="#ffffff">{escape(initials_for(user))}</text>
</svg>'''


class Command(BaseCommand):
    help = "Generate and assign deterministic images for stations and user profiles."

    def add_arguments(self, parser):
        parser.add_argument("--force", action="store_true",
                            help="Regenerate files even if they already exist.")

    def handle(self, *args, **options):
        force = options["force"]
        stations_dir = Path(settings.MEDIA_ROOT) / "stations"
        avatars_dir = Path(settings.MEDIA_ROOT) / "avatars"
        stations_dir.mkdir(parents=True, exist_ok=True)
        avatars_dir.mkdir(parents=True, exist_ok=True)

        assigned = regenerated = downloaded = skipped = 0
        commons_urls = []
        for station in Station.objects.select_related("owner").all():
            filename = f"station-{station.pk}.jpg"
            path = stations_dir / filename
            needs_file = force or not path.exists() or not station.image
            if needs_file:
                if not commons_urls:
                    self.stdout.write("Fetching real charging-station photos from Wikimedia Commons...")
                    commons_urls = fetch_commons_station_photos()
                    self.stdout.write(f"  {len(commons_urls)} unique station photos found.")
                photo = download_station_photo(station.pk, commons_urls)
                if photo:
                    path.write_bytes(photo)
                    # remove the legacy generated SVG if present
                    legacy = stations_dir / f"station-{station.pk}.svg"
                    if legacy.exists():
                        legacy.unlink()
                else:
                    filename = f"station-{station.pk}.svg"
                    path = stations_dir / filename
                    payload = station_svg({
                        "name": station.name,
                        "operator": self._operator_of(station),
                        "city": station.city,
                        "governorate": getattr(station, "governorate", "") or "",
                    })
                    path.write_text(payload, encoding="utf-8")
                regenerated += 1
                if photo:
                    downloaded += 1
            if force or station.image != f"stations/{filename}":
                station.image.name = f"stations/{filename}"
                station.save(update_fields=["image"])
                assigned += 1
            else:
                skipped += 1

        avatars = 0
        for profile in UserProfile.objects.select_related("user").all():
            filename = f"avatar-{profile.user_id}.svg"
            path = avatars_dir / filename
            if force or not path.exists() or not profile.avatar:
                path.write_text(avatar_svg(profile.user), encoding="utf-8")
            if force or profile.avatar != f"avatars/{filename}":
                profile.avatar.name = f"avatars/{filename}"
                profile.save(update_fields=["avatar"])
                avatars += 1

        self.stdout.write(self.style.SUCCESS(
            f"Stations: {assigned} images assigned ({downloaded} photos downloaded, "
            f"{regenerated - downloaded} SVG fallbacks, {skipped} already correct) "
            f"| Profiles: {avatars} avatars assigned."
        ))

    @staticmethod
    def _operator_of(station):
        description = station.description or ""
        if description.startswith("Operated by ") and "." in description:
            return description[len("Operated by "):].split(".")[0].strip()
        return ""
