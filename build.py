#!/usr/bin/env python3
"""
Build script to generate static HTML files from Flask templates
for Firebase Hosting deployment
"""

import os
import sys
from pathlib import Path

# Temporarily disable SocketIO import if not available
os.environ['SKIP_SOCKETIO'] = '1'

try:
    from app import app
except ImportError as e:
    print(f"Error importing app: {e}")
    print("Installing required packages...")
    import subprocess
    subprocess.check_call([sys.executable, "-m", "pip", "install", "-r", "requirements.txt"])
    from app import app

# Create public directory
PUBLIC_DIR = Path('public')
PUBLIC_DIR.mkdir(exist_ok=True)

# Copy static files
import shutil
if Path('static').exists():
    shutil.copytree('static', PUBLIC_DIR / 'static', dirs_exist_ok=True)
    print("✓ Static files copied")

# Routes to generate
routes = [
    ('/', 'index.html'),
    ('/projects', 'projects.html'),
    ('/about', 'about.html'),
    ('/skills', 'skills.html'),
    ('/contact', 'contact.html'),
    ('/resume', 'resume.html'),
    ('/stats', 'stats.html'),
    ('/offline', 'offline.html'),
    ('/hidden/easter', 'hidden/easter.html'),
]

# Generate static HTML files
with app.test_client() as client:
    for route, filename in routes:
        try:
            # Make directory if needed
            file_path = PUBLIC_DIR / filename
            file_path.parent.mkdir(parents=True, exist_ok=True)
            
            # Get the page content
            response = client.get(route)
            
            if response.status_code == 200:
                # Write HTML file
                file_path.write_text(response.get_data(as_text=True), encoding='utf-8')
                print(f"✓ Generated {filename}")
            else:
                print(f"✗ Failed to generate {filename} (status {response.status_code})")
        except Exception as e:
            print(f"✗ Error generating {filename}: {e}")

print("\n🎉 Static site built successfully in 'public/' directory!")
print("📦 Ready for Firebase deployment: firebase deploy")
