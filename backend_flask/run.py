import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent / '.env')

from app import create_app, db
from app.models import User, ProductPresentation, Supplier, Purchase, Sale

app = create_app(os.environ.get('FLASK_ENV', 'development'))


@app.shell_context_processor
def make_shell_context():
    return {
        'db': db,
        'User': User,
        'ProductPresentation': ProductPresentation,
        'Supplier': Supplier,
        'Purchase': Purchase,
        'Sale': Sale,
    }


if __name__ == '__main__':
    app.run(host='127.0.0.1', port=int(os.environ.get('PORT', '5000')), debug=bool(app.config.get('DEBUG', False)))
