from flask import Blueprint, jsonify, request
from flask_login import current_user, login_user, logout_user, login_required
from app.models import User


auth_bp = Blueprint('auth', __name__)


def _public_user(user):
    return {
        'id': user.id,
        'username': user.username,
        'full_name': user.full_name,
        'role': user.role,
        'email': user.email or '',
    }


@auth_bp.get('/session')
def session_status():
    if not current_user.is_authenticated:
        return jsonify({'authenticated': False}), 200
    return jsonify({'authenticated': True, 'user': _public_user(current_user)})


@auth_bp.post('/login')
def login():
    data = request.get_json(silent=True) or request.form
    username = (data.get('username') or '').strip()
    password = data.get('password') or ''

    if not username or not password:
        return jsonify({'error': 'Ingrese usuario y contraseña.'}), 400

    user = User.query.filter_by(username=username).first()
    if not user or not user.check_password(password):
        # Keep the error generic to avoid account enumeration.
        return jsonify({'error': 'Credenciales inválidas.'}), 401

    login_user(user, remember=False, fresh=True)
    return jsonify({'success': True, 'user': _public_user(user)})


@auth_bp.post('/logout')
@login_required
def logout():
    logout_user()
    return jsonify({'success': True, 'message': 'Sesión cerrada correctamente.'})
