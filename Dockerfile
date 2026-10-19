# Build optimized React/Vite frontend.
FROM node:22-alpine AS frontend-build
WORKDIR /frontend
COPY package.json ./
RUN npm install --no-audit --no-fund
COPY . .
RUN npm run build

# Run Flask API and serve the React build from the same origin.
FROM python:3.13-slim AS app
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    FLASK_ENV=production \
    FRONTEND_DIST=/app/dist \
    PORT=10000
WORKDIR /app
COPY backend_flask/requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r /app/requirements.txt
COPY backend_flask /app/backend_flask
COPY --from=frontend-build /frontend/dist /app/dist
ENV PYTHONPATH=/app/backend_flask
WORKDIR /app/backend_flask
EXPOSE 10000
CMD ["sh", "-c", "flask --app run.py db upgrade && exec gunicorn --bind 0.0.0.0:${PORT:-10000} --workers 2 --threads 4 --timeout 120 run:app"]
