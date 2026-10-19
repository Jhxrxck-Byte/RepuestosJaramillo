from decimal import Decimal
import os
from app import create_app, db
from app.models import User, ProductPresentation, InventoryMovement, Supplier, Purchase, PurchaseItem, Sale, SaleItem, Payment

app = create_app('development')

def seed_database():
    with app.app_context():
        # Demo fixtures and the known local password must never be loaded into Supabase.
        if not str(db.engine.url).startswith("sqlite:"):
            raise SystemExit(
                "Por seguridad, seed.py solo puede ejecutarse contra SQLite local. "
                "En producción use Flask-Migrate y cree el administrador con: flask --app run.py create-admin"
            )
        if os.environ.get("FLASK_ENV", "development").lower() == "production":
            raise SystemExit("No se permite cargar datos de demostración cuando FLASK_ENV=production.")
        # Schema creation and upgrades are managed exclusively by Flask-Migrate.
        from sqlalchemy import inspect
        if not inspect(db.engine).has_table('users'):
            raise SystemExit("No existe el esquema local. Primero ejecute: flask --app run.py db upgrade")

        if User.query.filter_by(username='admin').first():
            print("La base de datos ya contiene datos iniciales.")
            return

        print("Creando usuario administrador principal...")
        admin = User(
            username='admin',
            full_name='Gerencia Jaramillo',
            role='Administrador',
            email='contacto@repuestosjaramillo.pe'
        )
        admin.set_password('admin123')
        db.session.add(admin)

        print("Registrando proveedores homologados...")
        sup1 = Supplier(
            name='Distribuidora Automotriz del Centro S.A.C.',
            tax_id='20549812451',
            contact='Carlos Mendoza',
            phone='+51 987 654 321',
            email='ventas@dacparts.pe',
            address='Av. Nicolás Arriola 1420, La Victoria, Lima',
            notes='Distribuidor oficial Bosch y NGK'
        )
        sup2 = Supplier(
            name='Importadora de Lubricantes del Pacífico E.I.R.L.',
            tax_id='20601248932',
            contact='Mariana Torres',
            phone='+51 976 543 210',
            email='pedidos@lubripacifico.com',
            address='Av. Argentina 2850, Callao',
            notes='Distribuidor oficial Mobil, Castrol y Mann Filter'
        )
        db.session.add_all([sup1, sup2])
        db.session.flush()

        print("Registrando presentaciones comerciales independientes (Regla 5)...")
        seed_data = [
            {
                'sku': 'CAS-GTX-1L',
                'name': 'Aceite de Motor Castrol GTX 20W-50',
                'brand': 'Castrol',
                'category': 'Aceites y Lubricantes',
                'presentation': 'Envase 1 Litro',
                'description': 'Aceite mineral multígrado premium con fórmula de doble acción.',
                'sale_price': Decimal('32.00'),
                'current_cost': Decimal('22.00'),
                'physical_stock': 36,
                'min_stock': 10
            },
            {
                'sku': 'CAS-GTX-4L',
                'name': 'Aceite de Motor Castrol GTX 20W-50',
                'brand': 'Castrol',
                'category': 'Aceites y Lubricantes',
                'presentation': 'Galón 4 Litros',
                'description': 'Presentación en galón sellado de 4 litros para cambio completo.',
                'sale_price': Decimal('115.00'),
                'current_cost': Decimal('78.00'),
                'physical_stock': 18,
                'min_stock': 6
            },
            {
                'sku': 'NGK-BK6-PK4',
                'name': 'Bujías NGK Laser Iridium BKR6EIX',
                'brand': 'NGK',
                'category': 'Encendido y Motor',
                'presentation': 'Pack 4 Unidades',
                'description': 'Juego de 4 bujías selladas de alto rendimiento.',
                'sale_price': Decimal('135.00'),
                'current_cost': Decimal('85.00'),
                'physical_stock': 16,
                'min_stock': 5
            },
            {
                'sku': 'NGK-BK6-UNI',
                'name': 'Bujía NGK Laser Iridium BKR6EIX',
                'brand': 'NGK',
                'category': 'Encendido y Motor',
                'presentation': 'Bujía Individual',
                'description': 'Bujía sellada individual de reposición.',
                'sale_price': Decimal('36.00'),
                'current_cost': Decimal('22.00'),
                'physical_stock': 30,
                'min_stock': 10
            },
            {
                'sku': 'BOS-PF-HILUX',
                'name': 'Pastillas de Freno Cerámica Delanteras Toyota Hilux',
                'brand': 'Bosch',
                'category': 'Frenos',
                'presentation': 'Juego Delantero (4 pastillas)',
                'description': 'Pastillas cerámicas de frenado silencioso.',
                'sale_price': Decimal('165.00'),
                'current_cost': Decimal('105.00'),
                'physical_stock': 12,
                'min_stock': 4
            }
        ]

        for p_data in seed_data:
            p = ProductPresentation(
                sku=p_data['sku'],
                name=p_data['name'],
                brand=p_data['brand'],
                category=p_data['category'],
                presentation=p_data['presentation'],
                description=p_data['description'],
                sale_price=p_data['sale_price'],
                current_cost=p_data['current_cost'],
                physical_stock=p_data['physical_stock'],
                reserved_stock=0,
                min_stock=p_data['min_stock'],
                is_published=True
            )
            db.session.add(p)
            db.session.flush()

            # Movimiento trazable de stock inicial
            mov = InventoryMovement(
                product_id=p.id,
                movement_type='Stock inicial',
                quantity=p_data['physical_stock'],
                previous_stock=0,
                resulting_stock=p_data['physical_stock'],
                reason='Inventario inicial de apertura de tienda',
                user_name='Gerencia Jaramillo',
                reference_id=f"INI-{p.sku}"
            )
            db.session.add(mov)

        db.session.commit()
        print("¡Base de datos local inicializada con datos de demostración! Usuario: admin | contraseña inicial local: admin123. Cámbiela antes de usar el sistema.")

if __name__ == '__main__':
    seed_database()
