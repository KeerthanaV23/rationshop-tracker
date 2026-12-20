#!/usr/bin/env bash
# Render build command: ./build.sh   |  Start command: gunicorn rationtracker.wsgi
set -o errexit
pip install -r requirements.txt
python manage.py collectstatic --noinput
python manage.py migrate
