from __future__ import annotations

import json
import random
import sqlite3
import time
import uuid
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

from flask import (
    Flask,
    abort,
    flash,
    g,
    jsonify,
    redirect,
    render_template,
    request,
    send_from_directory,
    url_for,
)

# Make SocketIO optional for build process
try:
    from flask_socketio import SocketIO, emit, join_room, leave_room
    SOCKETIO_AVAILABLE = True
except ImportError:
    SOCKETIO_AVAILABLE = False
    print("Warning: flask-socketio not available. Real-time features disabled.")

import os
import segno

try:
    import requests
except ImportError:  # pragma: no cover
    requests = None  # type: ignore

app = Flask(__name__)
app.secret_key = "change-me-arsalan-portfolio"

# Initialize SocketIO only if available
if SOCKETIO_AVAILABLE:
    socketio = SocketIO(app, cors_allowed_origins="*")
else:
    socketio = None

BASE_DIR = Path(__file__).resolve().parent
PROJECTS_PATH = BASE_DIR / "data" / "projects.json"
TRANSLATIONS_PATH = BASE_DIR / "data" / "translations.json"
GITHUB_CACHE_PATH = BASE_DIR / "data" / "github_cache.json"
STORY_MODE_PATH = BASE_DIR / "data" / "story_mode.json"
FUTURE_VISION_PATH = BASE_DIR / "data" / "future_vision.json"
ACHIEVEMENTS_PATH = BASE_DIR / "data" / "achievements.json"
MENTOR_KNOWLEDGE_PATH = BASE_DIR / "data" / "mentor_knowledge.json"
LIVE_FEEDS_PATH = BASE_DIR / "data" / "live_feeds.json"
ANALYTICS_DB_PATH = BASE_DIR / "data" / "analytics.db"

COLLAB_ROOMS: Dict[str, set[str]] = defaultdict(set)
RESUME_FOLDER = BASE_DIR / "static" / "resume"
RESUME_FILENAME = "Arsalan_Afzal_Resume.pdf"
RESUME_PATH = RESUME_FOLDER / RESUME_FILENAME

DEFAULT_LOCALE = "en"
LANG_COOKIE = "portfolio_locale"

NAV_ITEMS = [
    {"label_key": "nav.home", "endpoint": "landing", "icon": "bi-house"},
    {"label_key": "nav.about", "endpoint": "about", "icon": "bi-person"},
    {"label_key": "nav.skills", "endpoint": "skills", "icon": "bi-kanban"},
    {"label_key": "nav.projects", "endpoint": "projects", "icon": "bi-folder"},
    {"label_key": "nav.stats", "endpoint": "stats", "icon": "bi-graph-up"},
    {"label_key": "nav.resume", "endpoint": "resume", "icon": "bi-file-earmark-text"},
    {"label_key": "nav.contact", "endpoint": "contact", "icon": "bi-envelope"},
]

GITHUB_USERNAME = "ars2711"
GITHUB_CACHE_TTL_SECONDS = 60 * 60  # one hour cache window
GITHUB_TOP_REPOS = 5

# Behance integration (RSS-based, no API key required)
BEHANCE_USERNAME = "ars2711"
BEHANCE_CACHE_PATH = BASE_DIR / "data" / "behance_cache.json"
BEHANCE_CACHE_TTL_SECONDS = 60 * 60 * 6  # six hours

DEFAULT_GITHUB_STATS: Dict[str, Any] = {
    "profile": {
        "username": GITHUB_USERNAME,
        "name": "Arsalan Afzal",
        "avatar_url": "https://avatars.githubusercontent.com/u/000000?v=4",
        "html_url": f"https://github.com/{GITHUB_USERNAME}",
        "bio": "Creative technologist blending storytelling, data, and interactive experiences.",
    },
    "totals": {
        "repos": 12,
        "stars": 184,
        "followers": 68,
        "recent": 6,
    },
    "languages": [
        {"name": "JavaScript", "count": 8, "percentage": 40.0},
        {"name": "Python", "count": 6, "percentage": 30.0},
        {"name": "TypeScript", "count": 3, "percentage": 15.0},
        {"name": "GLSL", "count": 2, "percentage": 10.0},
        {"name": "Go", "count": 1, "percentage": 5.0},
    ],
    "top_repos": [
        {
            "name": "immersive-portfolio",
            "description": "Interactive portfolio template with WebGL storytelling components.",
            "stars": 42,
            "url": f"https://github.com/{GITHUB_USERNAME}/immersive-portfolio",
            "language": "JavaScript",
            "pushed_at": "2024-02-18T12:00:00Z",
        },
        {
            "name": "storywave-pipeline",
            "description": "Microservice toolkit for narrative-driven analytics dashboards.",
            "stars": 36,
            "url": f"https://github.com/{GITHUB_USERNAME}/storywave-pipeline",
            "language": "Python",
            "pushed_at": "2023-11-05T09:15:00Z",
        },
    ],
    "cached_at": int(time.time()),
    "source": "fallback",
}

TIMELINE_YEARS = ["2018", "2020", "2022", "2024", "2025"]

SKILL_GROUPS = [
    {
        "key": "frontend",
        "skills": [
            {"name": "React", "level": 90, "demo_key": "skills.demos.react"},
            {"name": "TailwindCSS", "level": 85, "demo_key": "skills.demos.tailwind"},
            {"name": "Three.js", "level": 70, "demo_key": "skills.demos.three"},
        ],
    },
    {
        "key": "backend",
        "skills": [
            {"name": "Flask", "level": 88, "demo_key": "skills.demos.flask"},
            {"name": "FastAPI", "level": 80, "demo_key": "skills.demos.fastapi"},
            {"name": "PostgreSQL", "level": 75, "demo_key": "skills.demos.postgres"},
        ],
    },
    {
        "key": "tools",
        "skills": [
            {"name": "Docker", "level": 78, "demo_key": "skills.demos.docker"},
            {"name": "GitHub Actions", "level": 82, "demo_key": "skills.demos.gh_actions"},
            {"name": "Figma", "level": 74, "demo_key": "skills.demos.figma"},
        ],
    },
    {
        "key": "soft",
        "skills": [
            {"name": "Leadership", "level": 88, "demo_key": "skills.demos.leadership"},
            {"name": "Storytelling", "level": 92, "demo_key": "skills.demos.storytelling"},
            {"name": "Mentorship", "level": 85, "demo_key": "skills.demos.mentorship"},
        ],
    },
]

_translations_cache: Dict[str, Any] | None = None


def load_translations() -> Dict[str, Any]:
    global _translations_cache
    if _translations_cache is None:
        if not TRANSLATIONS_PATH.exists():
            _translations_cache = {DEFAULT_LOCALE: {}}
        else:
            with TRANSLATIONS_PATH.open("r", encoding="utf-8") as fp:
                _translations_cache = json.load(fp)
    return _translations_cache


def get_available_locales() -> List[str]:
    translations = load_translations()
    return list(translations.keys()) or [DEFAULT_LOCALE]


def get_default_locale() -> str:
    available = get_available_locales()
    return DEFAULT_LOCALE if DEFAULT_LOCALE in available else available[0]


def get_locale() -> str:
    return getattr(g, "current_locale", get_default_locale())


def _dig(data: Any, keys: List[str]) -> Any:
    current = data
    for key in keys:
        if isinstance(current, dict) and key in current:
            current = current[key]
        else:
            return None
    return current


def translate(key: str, locale: str | None = None, default: Any | None = None) -> Any:
    translations = load_translations()
    target_locale = locale or get_locale()
    keys = key.split(".")

    for lang in [target_locale, get_default_locale()]:
        data = translations.get(lang)
        if not data:
            continue
        value = _dig(data, keys)
        if value is not None:
            return value

    return default if default is not None else key


def load_projects() -> List[Dict[str, Any]]:
    if not PROJECTS_PATH.exists():
        return []
    with PROJECTS_PATH.open("r", encoding="utf-8") as fp:
        return json.load(fp)


def _load_json_file(path: Path, default: Any) -> Any:
    if not path.exists():
        return json.loads(json.dumps(default))
    try:
        with path.open("r", encoding="utf-8") as fp:
            return json.load(fp)
    except (json.JSONDecodeError, OSError):
        return json.loads(json.dumps(default))


def load_story_mode() -> Dict[str, Any]:
    fallback = {
        "intro": "Explore milestone levels from Arsalan's journey. Scroll to progress the narrative.",
        "panels": [],
    }
    return _load_json_file(STORY_MODE_PATH, fallback)


def load_future_vision() -> Dict[str, Any]:
    fallback = {
        "title": "Future milestones",
        "subtitle": "Step into Arsalan's next chapters.",
        "beacons": [],
        "verses": [],
    }
    return _load_json_file(FUTURE_VISION_PATH, fallback)


def load_achievements() -> Dict[str, Any]:
    fallback = {
        "items": {},
        "order": [],
        "toast": {
            "title": "Achievement unlocked",
            "body": "A new badge has been added to your dossier.",
        },
    }
    return _load_json_file(ACHIEVEMENTS_PATH, fallback)


def load_mentor_knowledge() -> Dict[str, Any]:
    fallback = {
        "persona": {
            "name": "AI Arsalan",
            "tagline": "Your interactive mentor",
            "intro": "Ask about projects, process, or future vision.",
        },
        "responses": [],
    }
    return _load_json_file(MENTOR_KNOWLEDGE_PATH, fallback)


def _load_live_feed_cache() -> Dict[str, Any]:
    fallback = {
        "github_heatmap": [],
        "spotify": {
            "track": "Ambient Focus",
            "artist": "Synthwave Studio",
            "url": "https://open.spotify.com/track/0ZZf9jz85",
            "updated": datetime.now(timezone.utc).isoformat(),
        },
        "blog": [],
    }
    return _load_json_file(LIVE_FEEDS_PATH, fallback)


def _save_live_feed_cache(payload: Dict[str, Any]) -> None:
    try:
        with LIVE_FEEDS_PATH.open("w", encoding="utf-8") as fp:
            json.dump(payload, fp, indent=2)
    except OSError:
        pass


def ensure_analytics_db() -> None:
    if ANALYTICS_DB_PATH.exists():
        return
    with sqlite3.connect(ANALYTICS_DB_PATH) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS visits (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                path TEXT NOT NULL,
                locale TEXT,
                mode TEXT,
                user_agent TEXT,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_visits_path ON visits(path)"
        )
        conn.commit()


def record_visit(path: str, locale: str, mode: str, user_agent: str) -> None:
    ensure_analytics_db()
    with sqlite3.connect(ANALYTICS_DB_PATH) as conn:
        conn.execute(
            "INSERT INTO visits (path, locale, mode, user_agent, created_at) VALUES (?, ?, ?, ?, ?)",
            (path, locale, mode, user_agent[:200], datetime.now(timezone.utc).isoformat()),
        )
        conn.commit()


def get_visit_summary(days: int = 30) -> Dict[str, Any]:
    ensure_analytics_db()
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    summary = {
        "total": 0,
        "paths": {},
        "locales": {},
        "modes": {},
    }
    with sqlite3.connect(ANALYTICS_DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        cursor = conn.execute(
            "SELECT path, locale, mode, COUNT(*) as cnt FROM visits WHERE created_at >= ? GROUP BY path, locale, mode",
            (cutoff.isoformat(),),
        )
        for row in cursor:
            count = row["cnt"]
            summary["total"] += count
            summary["paths"].setdefault(row["path"], 0)
            summary["paths"][row["path"]] += count
            summary["locales"].setdefault(row["locale"] or "unknown", 0)
            summary["locales"][row["locale"] or "unknown"] += count
            summary["modes"].setdefault(row["mode"] or "explorer", 0)
            summary["modes"][row["mode"] or "explorer"] += count
    return summary


def _fetch_github_heatmap() -> List[Dict[str, Any]]:
    cache = _load_live_feed_cache()
    if requests is None:
        return cache.get("github_heatmap", [])
    try:
        resp = requests.get(
            f"https://github-contributions-api.jogruber.de/v4/{GITHUB_USERNAME}",
            timeout=10,
        )
        resp.raise_for_status()
        data = resp.json()
        contributions = data.get("contributions", [])
        if isinstance(contributions, list) and contributions:
            heatmap = contributions[-52:]
            cache["github_heatmap"] = heatmap
            _save_live_feed_cache(cache)
            return heatmap
    except Exception:
        pass
    return cache.get("github_heatmap", [])


def _get_spotify_status(cache: Dict[str, Any]) -> Dict[str, Any]:
    spotify = cache.get("spotify", {})
    fallback_tracks = [
        {
            "track": "Night Drive to Karachi",
            "artist": "Lo-fi Labs",
            "url": "https://open.spotify.com/track/6W4yJZkm",
        },
        {
            "track": "Ambient Focus",
            "artist": "Synthwave Studio",
            "url": "https://open.spotify.com/track/0ZZf9jz85",
        },
        {
            "track": "Desert Skylines",
            "artist": "Neon Qawwali",
            "url": "https://open.spotify.com/track/2Rj8lpaL",
        },
    ]
    selection = spotify or random.choice(fallback_tracks)
    selection["updated"] = datetime.now(timezone.utc).isoformat()
    cache["spotify"] = selection
    _save_live_feed_cache(cache)
    return selection


def get_live_feed_summary() -> Dict[str, Any]:
    cache = _load_live_feed_cache()
    return {
        "github_heatmap": _fetch_github_heatmap(),
        "spotify": _get_spotify_status(cache),
        "blog": cache.get("blog", []),
        "visits": get_visit_summary(),
    }


ensure_analytics_db()


def _load_github_cache(accept_stale: bool = False) -> Optional[Dict[str, Any]]:
    if not GITHUB_CACHE_PATH.exists():
        return None
    try:
        with GITHUB_CACHE_PATH.open("r", encoding="utf-8") as fp:
            data = json.load(fp)
    except (json.JSONDecodeError, OSError):
        return None

    cached_at = data.get("cached_at")
    if isinstance(cached_at, (int, float)):
        age = time.time() - cached_at
        data["cache_age"] = age
        if age > GITHUB_CACHE_TTL_SECONDS and not accept_stale:
            return None
        data.setdefault("source", "cache" if age <= GITHUB_CACHE_TTL_SECONDS else "stale")
        data.setdefault("retrieved_at", datetime.fromtimestamp(cached_at, tz=timezone.utc).isoformat())
    else:
        if not accept_stale:
            return None
        data.setdefault("source", "stale")
        data.setdefault("cache_age", None)
    return data


def _save_github_cache(payload: Dict[str, Any]) -> None:
    try:
        payload["cached_at"] = int(time.time())
        with GITHUB_CACHE_PATH.open("w", encoding="utf-8") as fp:
            json.dump(payload, fp, indent=2)
    except OSError:
        pass


def _load_behance_cache(accept_stale: bool = False) -> Optional[Dict[str, Any]]:
    if not BEHANCE_CACHE_PATH.exists():
        return None
    try:
        with BEHANCE_CACHE_PATH.open("r", encoding="utf-8") as fp:
            data = json.load(fp)
    except (json.JSONDecodeError, OSError):
        return None

    cached_at = data.get("cached_at")
    if isinstance(cached_at, (int, float)):
        age = time.time() - cached_at
        data["cache_age"] = age
        if age > BEHANCE_CACHE_TTL_SECONDS and not accept_stale:
            return None
        data.setdefault("source", "cache" if age <= BEHANCE_CACHE_TTL_SECONDS else "stale")
        data.setdefault("retrieved_at", datetime.fromtimestamp(cached_at, tz=timezone.utc).isoformat())
    else:
        if not accept_stale:
            return None
        data.setdefault("source", "stale")
        data.setdefault("cache_age", None)
    return data


def _save_behance_cache(payload: Dict[str, Any]) -> None:
    try:
        payload["cached_at"] = int(time.time())
        with BEHANCE_CACHE_PATH.open("w", encoding="utf-8") as fp:
            json.dump(payload, fp, indent=2)
    except OSError:
        pass


def fetch_behance_projects(force_refresh: bool = False) -> Dict[str, Any]:
    """Fetch recent Behance projects via RSS and cache results.

    Returns a dict with keys: items (list of projects), source, retrieved_at, cache_age
    """
    if not force_refresh:
        cached = _load_behance_cache()
        if cached:
            return cached

    if requests is None:
        fallback = _load_behance_cache(accept_stale=True) or {"items": [], "source": "fallback", "cache_age": None, "retrieved_at": datetime.now(timezone.utc).isoformat()}
        return fallback

    rss_url = f"https://www.behance.net/{BEHANCE_USERNAME}/projects.rss"
    try:
        resp = requests.get(rss_url, timeout=10, headers={"User-Agent": "arsalan-portfolio-app"})
        resp.raise_for_status()
        content = resp.content
    except Exception:
        fallback = _load_behance_cache(accept_stale=True) or {"items": [], "source": "fallback", "cache_age": None, "retrieved_at": datetime.now(timezone.utc).isoformat()}
        return fallback

    # Parse RSS XML
    try:
        import xml.etree.ElementTree as ET

        root = ET.fromstring(content)
        channel = root.find("channel")
        items = []
        if channel is not None:
            for item in channel.findall("item")[:6]:
                title = item.findtext("title") or "Untitled"
                link = item.findtext("link") or ""
                pubdate = item.findtext("pubDate")
                description = item.findtext("description") or ""
                # attempt to extract first image src from description HTML
                thumb = None
                try:
                    import re

                    m = re.search(r"<img[^>]+src=[\"']([^\"']+)[\"']", description)
                    if m:
                        thumb = m.group(1)
                except Exception:
                    thumb = None
                items.append({"title": title, "url": link, "pubdate": pubdate, "thumb": thumb})
    except Exception:
        items = []

    now_iso = datetime.now(timezone.utc).isoformat()
    payload = {"items": items, "source": "live", "retrieved_at": now_iso}
    payload["cached_at"] = int(time.time())
    payload["cache_age"] = 0
    _save_behance_cache(dict(payload))
    return payload


def _default_github_stats() -> Dict[str, Any]:
    data: Dict[str, Any] = json.loads(json.dumps(DEFAULT_GITHUB_STATS))
    data.setdefault("source", "fallback")
    data.setdefault("cache_age", None)
    data.setdefault("retrieved_at", datetime.now(timezone.utc).isoformat())
    return data


def _compute_language_mix(repos: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    language_counts: Dict[str, int] = {}
    for repo in repos:
        language = repo.get("language")
        if language:
            language_counts[language] = language_counts.get(language, 0) + 1
    total = sum(language_counts.values())
    if total == 0:
        return []
    languages = [
        {
            "name": name,
            "count": count,
            "percentage": round((count / total) * 100, 1),
        }
        for name, count in sorted(language_counts.items(), key=lambda item: item[1], reverse=True)
    ]
    return languages


def _count_recent_repos(repos: List[Dict[str, Any]], days: int = 90) -> int:
    threshold = datetime.now(timezone.utc) - timedelta(days=days)
    recent = 0
    for repo in repos:
        pushed_at = repo.get("pushed_at")
        if not pushed_at:
            continue
        try:
            parsed = datetime.fromisoformat(pushed_at.replace("Z", "+00:00"))
        except ValueError:
            continue
        if parsed >= threshold:
            recent += 1
    return recent


def fetch_github_stats(force_refresh: bool = False) -> Dict[str, Any]:
    if not force_refresh:
        cached = _load_github_cache()
        if cached:
            return cached

    if requests is None:
        fallback = _load_github_cache(accept_stale=True) or _default_github_stats()
        fallback.setdefault("cache_age", None)
        return fallback

    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "arsalan-portfolio-app",
    }

    try:
        user_resp = requests.get(
            f"https://api.github.com/users/{GITHUB_USERNAME}", timeout=10, headers=headers
        )
        user_resp.raise_for_status()
        repos_resp = requests.get(
            f"https://api.github.com/users/{GITHUB_USERNAME}/repos",
            timeout=10,
            headers=headers,
            params={"per_page": 100, "sort": "updated"},
        )
        repos_resp.raise_for_status()
        user_data = user_resp.json()
        repos_data = repos_resp.json()
    except Exception:  # pragma: no cover - network branch
        fallback = _load_github_cache(accept_stale=True) or _default_github_stats()
        fallback.setdefault("cache_age", None)
        return fallback

    if not isinstance(repos_data, list):
        repos_data = []

    totals = {
        "repos": user_data.get("public_repos", len(repos_data)),
        "stars": sum(repo.get("stargazers_count", 0) for repo in repos_data),
        "followers": user_data.get("followers", 0),
        "recent": _count_recent_repos(repos_data),
    }

    top_repos = sorted(
        (
            {
                "name": repo.get("name"),
                "description": repo.get("description"),
                "stars": repo.get("stargazers_count", 0),
                "url": repo.get("html_url"),
                "language": repo.get("language"),
                "pushed_at": repo.get("pushed_at"),
            }
            for repo in repos_data
            if not repo.get("fork")
        ),
        key=lambda item: (item["stars"], item["pushed_at"] or ""),
        reverse=True,
    )[:GITHUB_TOP_REPOS]

    now_iso = datetime.now(timezone.utc).isoformat()
    payload = {
        "profile": {
            "username": user_data.get("login"),
            "name": user_data.get("name"),
            "avatar_url": user_data.get("avatar_url"),
            "html_url": user_data.get("html_url"),
            "bio": user_data.get("bio"),
        },
        "totals": totals,
        "languages": _compute_language_mix(repos_data),
        "top_repos": top_repos,
        "source": "live",
        "retrieved_at": now_iso,
    }

    payload["cached_at"] = int(time.time())
    payload["cache_age"] = 0
    _save_github_cache(dict(payload))
    return payload


def _format_timestamp_label(value: str | None) -> Optional[str]:
    if not value:
        return None
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return value
    return parsed.astimezone(timezone.utc).strftime("%b %d, %Y • %H:%M UTC")


def get_project_by_slug(slug: str) -> Dict[str, Any] | None:
    for project in load_projects():
        if project.get("slug") == slug:
            return project
    return None


@app.before_request
def determine_locale() -> None:
    available = get_available_locales()
    query_lang = request.args.get("lang", type=str)
    if query_lang and query_lang in available:
        g.current_locale = query_lang
        return

    cookie_lang = request.cookies.get(LANG_COOKIE)
    if cookie_lang and cookie_lang in available:
        g.current_locale = cookie_lang
        return

    header_lang = request.accept_languages.best_match(available)
    g.current_locale = header_lang or get_default_locale()


@app.before_request
def capture_request_context() -> None:
    g.request_started_at = datetime.now(timezone.utc)


@app.after_request
def persist_visit(response):
    try:
        if request.path.startswith("/static") or request.path.startswith("/favicon") or request.path.startswith("/socket.io"):
            return response
        mode = request.cookies.get("experience_mode", "explorer")
        record_visit(request.path, get_locale(), mode, request.headers.get("User-Agent", "unknown"))
    except Exception:
        pass
    return response


@app.context_processor
def inject_globals():
    locale = get_locale()
    projects = load_projects()
    featured_projects = [p for p in projects if p.get("featured")]
    nav_links = [
        {
            "endpoint": item["endpoint"],
            "label": translate(item["label_key"], locale=locale),
            "icon": item.get("icon"),
        }
        for item in NAV_ITEMS
    ]
    available_locales = [
        {"code": code, "label": translate(f"locales.{code}")}
        for code in get_available_locales()
    ]
    achievements = load_achievements()

    def t(key: str, default: Any | None = None) -> Any:
        return translate(key, default=default)

    return {
        "nav_links": nav_links,
        "all_projects": projects,
        "featured_projects": featured_projects[:3],
        "current_year": 2025,
        "current_locale": locale,
        "available_locales": available_locales,
        "achievements": achievements,
        "t": t,
    }


@app.post("/i18n/set")
def set_language():
    available = get_available_locales()
    lang = request.form.get("lang", "").lower()
    next_url = request.form.get("next") or request.referrer or url_for("landing")
    response = redirect(next_url)
    if lang in available:
        response.set_cookie(LANG_COOKIE, lang, max_age=60 * 60 * 24 * 365, samesite="Lax")
    return response


@app.route("/")
def landing():
    insights = translate("home.insights.items")
    if not isinstance(insights, list):
        insights = []
    behance_payload = fetch_behance_projects()
    return render_template(
        "index.html",
        page_title=translate("home.hero.title"),
        meta_description=translate("home.hero.subtitle"),
        insights=insights,
        behance_projects=behance_payload.get("items", []),
    )


@app.route("/about")
def about():
    timeline = [
        {
            "year": year,
            "title": translate(f"about.timeline.{year}.title"),
            "description": translate(f"about.timeline.{year}.description"),
        }
        for year in TIMELINE_YEARS
    ]
    story_mode = load_story_mode()
    future_vision = load_future_vision()
    return render_template(
        "about.html",
        page_title=translate("about.title"),
        timeline=timeline,
        story_mode=story_mode,
        future_vision=future_vision,
        meta_description=translate("about.subtitle"),
    )


@app.route("/skills")
def skills():
    skill_groups = [
        {
            "title": translate(f"skills.categories.{group['key']}", default=group["key"].title()),
            "key": group["key"],
            "skills": [
                {
                    "name": skill["name"],
                    "level": skill["level"],
                    "demo": translate(skill["demo_key"], default=""),
                }
                for skill in group["skills"]
            ],
        }
        for group in SKILL_GROUPS
    ]
    return render_template(
        "skills.html",
        page_title=translate("skills.title"),
        skill_groups=skill_groups,
        meta_description=translate("skills.subtitle"),
    )


@app.route("/stats")
def stats():
    force_refresh = request.args.get("refresh") == "1"
    stats_payload = fetch_github_stats(force_refresh=force_refresh)

    # Behance projects (for a Behance panel similar to GitHub)
    behance_payload = fetch_behance_projects(force_refresh=force_refresh)

    impact_items = translate("stats.impact.items")
    if not isinstance(impact_items, list):
        impact_items = []

    totals_labels = translate("stats.totals")
    if not isinstance(totals_labels, dict):
        totals_labels = {}

    languages_copy = translate("stats.languages")
    if not isinstance(languages_copy, dict):
        languages_copy = {}
    top_repos_copy = translate("stats.top_repos")
    if not isinstance(top_repos_copy, dict):
        top_repos_copy = {}

    top_repos = []
    for repo in stats_payload.get("top_repos", []):
        repo_copy = dict(repo)
        repo_copy["display_pushed"] = _format_timestamp_label(repo.get("pushed_at"))
        top_repos.append(repo_copy)

    refreshed_label = _format_timestamp_label(stats_payload.get("retrieved_at"))
    fallback_notice = stats_payload.get("source") != "live"

    fallback_copy = translate("stats.fallback")
    if not isinstance(fallback_copy, dict):
        fallback_copy = {}

    return render_template(
        "stats.html",
        page_title=translate("stats.title"),
        meta_description=translate("stats.meta_description"),
        stats_payload=stats_payload,
        totals=stats_payload.get("totals", {}),
        totals_labels=totals_labels,
        impact_items=impact_items,
        languages=stats_payload.get("languages", []),
        languages_copy=languages_copy,
        top_repos=top_repos,
        top_repos_copy=top_repos_copy,
        refreshed_label=refreshed_label,
        fallback_notice=fallback_notice,
    fallback_copy=fallback_copy,
    behance_projects=behance_payload.get("items", []),
        refresh_url=url_for("stats", refresh=1),
    )


@app.route("/projects")
def projects():
    return render_template(
        "projects.html",
        page_title=translate("projects_page.title"),
        meta_description=translate("projects_page.subtitle"),
    )


@app.route("/project/<slug>")
def project_detail(slug: str):
    project = get_project_by_slug(slug)
    if not project:
        abort(404)
    narrative_text = project.get("long_description") or translate("project_detail.narrative_fallback")
    return render_template(
        "project_detail.html",
        project=project,
        narrative_text=narrative_text,
        page_title=f"{project['title']} — {translate('project_detail.narrative_heading')}",
        meta_description=project.get("description", translate("project_detail.narrative_fallback")),
    )


@app.route("/resume")
def resume():
    sections = translate("resume.sections")
    if not isinstance(sections, dict):
        sections = {}

    cta = translate("resume.cta")
    if not isinstance(cta, dict):
        cta = {}

    return render_template(
        "resume.html",
        page_title=translate("resume.title"),
        meta_description=translate("resume.meta_description"),
        subtitle=translate("resume.subtitle"),
        sections=sections,
        cta=cta,
        resume_available=RESUME_PATH.exists(),
        download_label=translate("resume.download"),
        download_aria=translate("resume.download_aria"),
        download_url=url_for("resume_download"),
        missing_copy=translate("resume.missing"),
    )


@app.route("/resume/download")
def resume_download():
    if not RESUME_PATH.exists():
        flash(translate("resume.missing"), "error")
        return redirect(url_for("resume"))
    return send_from_directory(
        RESUME_FOLDER,
        RESUME_FILENAME,
        as_attachment=True,
        download_name=RESUME_FILENAME,
    )


@app.route("/api/projects")
def api_projects():
    return jsonify(load_projects())


@app.route("/contact", methods=["GET", "POST"])
def contact():
    success_message = None
    if request.method == "POST":
        name = request.form.get("name", "").strip()
        email = request.form.get("email", "").strip()
        message = request.form.get("message", "").strip()
        if not (name and email and message):
            flash(translate("contact.flash.error"), "error")
        else:
            flash(translate("contact.flash.success"), "success")
            success_message = {
                "name": name,
                "email": email,
                "message": message,
            }
    conversation_items = translate("contact.conversation_items")
    if not isinstance(conversation_items, list):
        conversation_items = []
    return render_template(
        "contact.html",
        page_title=translate("contact.title"),
        success_message=success_message,
        conversation_items=conversation_items,
        summary_title=translate("contact.summary_title"),
        meta_description=translate("contact.subtitle"),
    )


@app.route("/hidden/easter")
def hidden_easter():
    chatbot_config = translate("easter.chatbot")
    if not isinstance(chatbot_config, dict):
        chatbot_config = {}
    chatbot_config.setdefault("responses", [])
    chatbot_config.setdefault("suggestions", [])
    return render_template(
        "hidden_easter.html",
        page_title=translate("easter.title"),
        meta_description=translate("easter.meta"),
        chatbot=chatbot_config,
    )


@app.route("/offline")
def offline():
    return render_template(
        "offline.html",
        page_title=translate("offline.title"),
        meta_description=translate("offline.meta"),
        message=translate("offline.message"),
        cta_label=translate("offline.cta"),
    )


@app.errorhandler(404)
def not_found(error):  # type: ignore[override]
    return (
        render_template(
            "404.html",
            page_title=translate("not_found.title"),
            meta_description=translate("not_found.body"),
        ),
        404,
    )


if __name__ == "__main__":
    app.run(debug=True)
