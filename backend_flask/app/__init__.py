"""Flask application factory for REPUESTOS JARAMILLO EIRL."""
from __future__ import annotations

import os
from pathlib import Path

import click
from flask import Flask, abort, jsonify, send_from_directory
from sqlalchemy import text
from flask_login import LoginManager
from flask_migrate import Migrate
from flask_sqlalchemy import SQLAlchemy
from flask_wtf.csrf import CSRFProtect, generate_csrf


db = SQLAlchemy()
migrate = Migrate()
login_manager = LoginManager()
csrf = CSRFProtect()
login_manager.login_view = "auth.login"
login_manager.login_message = "Inicie sesión para acceder a las funciones administrativas."
login_manager.login_message_category = "warning"


@login_manager.unauthorized_handler
def unauthorized():
    return jsonify({"error": "Debe iniciar sesión para acceder a esta función."}), 401


def create_app(config_name: str | None = None) -> Flask:
    if config_name is None:
        config_name = os.environ.get("FLASK_ENV", "development")
    config_name = config_name.lower()

    from config import config_by_name

    # Keep the source tree clean: uploaded assets live outside the bundled React build.
    app = Flask(__name__, static_folder=None)
    app.config.from_object(config_by_name.get(config_name, config_by_name["development"]))

    if config_name == "production":
        if not os.environ.get("SECRET_KEY"):
            raise RuntimeError("SECRET_KEY is required in production; configure it as a host secret.")
        if not app.config.get("SQLALCHEMY_DATABASE_URI"):
            raise RuntimeError("DATABASE_URL is required in production; configure Supabase PostgreSQL.")
        if "sqlite" in str(app.config["SQLALCHEMY_DATABASE_URI"]).lower():
            raise RuntimeError("Production must use PostgreSQL; SQLite is for local development only.")
        if os.environ.get("STORAGE_TYPE", "local").lower() == "supabase":
            server_key = os.environ.get("SUPABASE_SECRET_KEY") or os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
            if not os.environ.get("SUPABASE_URL") or not server_key:
                raise RuntimeError("SUPABASE_URL and SUPABASE_SECRET_KEY are required when STORAGE_TYPE=supabase.")

    db.init_app(app)
    migrate.init_app(app, db)
    login_manager.init_app(app)
    csrf.init_app(app)

    from app.routes.public import public_bp
    from app.routes.auth import auth_bp
    from app.routes.admin import admin_bp

    app.register_blueprint(public_bp, url_prefix="/api/public")
    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(admin_bp, url_prefix="/api/admin")

    @app.get("/api/health")
    def health():
        # A lightweight health endpoint used by the host; do not leak credentials.
        try:
            db.session.execute(text("SELECT 1"))
            return jsonify({"status": "ok", "database": "reachable"})
        except Exception:
            db.session.rollback()
            app.logger.exception("Health check database connection failed")
            return jsonify({"status": "error", "database": "unavailable"}), 503

    @app.get("/api/auth/csrf")
    def csrf_token():
        return jsonify({"csrf_token": generate_csrf()})

    @app.get("/uploads/<path:filename>")
    def local_uploads(filename: str):
        if os.environ.get("STORAGE_TYPE", "local").lower() == "supabase":
            abort(404)
        return send_from_directory(app.config["UPLOAD_FOLDER"], filename)

    frontend_dist = Path(os.environ.get("FRONTEND_DIST", Path(__file__).resolve().parents[2] / "dist"))

    @app.route("/", defaults={"path": ""})
    @app.route("/<path:path>")
    def serve_frontend(path: str):
        # API/auth/admin paths must never fall through to the SPA.
        if path == "api" or path.startswith(("api/", "auth/", "admin/")):
            abort(404)
        if not (frontend_dist / "index.html").is_file():
            return jsonify({
                "service": "REPUESTOS JARAMILLO EIRL API",
                "status": "ok",
                "hint": "Build the React frontend with npm run build to serve the visual website here."
            })
        if path:
            candidate = frontend_dist / path
            if candidate.is_file():
                return send_from_directory(frontend_dist, path)
        return send_from_directory(frontend_dist, "index.html")

    @app.cli.command("create-admin")
    def create_admin_command():
        """Create an administrator interactively; never sets a default password."""
        from app.models import User

        username = click.prompt("Usuario administrador").strip()
        if not username or User.query.filter_by(username=username).first():
            raise click.ClickException("El usuario está vacío o ya existe.")
        password = click.prompt("Contraseña (mínimo 12 caracteres)", hide_input=True, confirmation_prompt=True)
        if len(password) < 12:
            raise click.ClickException("La contraseña debe tener al menos 12 caracteres.")
        full_name = click.prompt("Nombre completo")
        email = click.prompt("Correo (opcional)", default="", show_default=False)
        user = User(username=username, full_name=full_name.strip(), role="Administrador", email=email.strip() or None)
        user.set_password(password)
        db.session.add(user)
        db.session.commit()
        click.echo(f"Administrador '{username}' creado correctamente.")

    return app
