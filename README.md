# Arsalan Afzal Portfolio

Hybrid portfolio application built with Flask, Tailwind, GSAP, and Three.js. It blends a recruiter-friendly tour with playful extras like terminal mode and a 3D hero widget for Arsalan Afzal.

## Features

- Landing page with animated hero, featured projects, and a Three.js widget
- Terminal overlay (`whois`, `projects`, `open <slug>`, `love`)
- Projects loaded from `data/projects.json` and exposed through `/api/projects`
- Project detail pages with iframe preview modal
- Skills toggle between proficiency bars and interactive demos
- Chatbot-inspired contact form with flash messaging
- Hidden easter egg route at `/hidden/easter`

## Project Structure

```text
app.py
/data
  └── projects.json
/templates
  ├── base.html
  ├── index.html
  ├── about.html
  ├── skills.html
  ├── projects.html
  ├── project_detail.html
  ├── contact.html
  ├── hidden_easter.html
  └── 404.html
/static/js
  ├── app.js
  ├── terminal.js
  └── three-widget.js
```

## Getting Started

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install flask
python app.py
```

Visit <http://127.0.0.1:5000>.

## Environment Variables

- `FLASK_ENV=development` (optional for auto-reload)
- `SECRET_KEY` (override default for production)

## API Endpoint

- `GET /api/projects` → Returns JSON array of projects defined in `data/projects.json`.

## Tests & Validation

Basic syntax validation:

```powershell
python -m compileall app.py
```

Run this command after edits to ensure the Flask app compiles.
