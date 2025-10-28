# Firebase Cloud Functions - Flask App
from flask import Flask
from app import app

# This is the entry point for Firebase Cloud Functions
def app_function(request):
    """
    Firebase Cloud Function entry point
    """
    with app.request_context(request.environ):
        return app.full_dispatch_request()
