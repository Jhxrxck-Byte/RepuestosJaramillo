import pytest
from decimal import Decimal
from app import create_app, db
from app.models import User, ProductPresentation, InventoryMovement, Sale, Purchase
from app.services import calculate_weighted_average_cost, sanitize_csv_cell, InventoryService, SalesService

@pytest.fixture
def app():
    app = create_app('testing')
    with app.app_context():
        db.create_all()
        yield app
        db.session.remove()
        db.drop_all()

@pytest.fixture
def client(app):
    return app.test_client()

def test_weighted_average_cost_calculation():
    # 10 unidades a S/ 50.00 + 10 unidades a S/ 70.00 => S/ 60.00
    cost = calculate_weighted_average_cost(10, Decimal('50.00'), 10, Decimal('70.00'))
    assert cost == Decimal('60.00')

    # Stock anterior 0 => nuevo costo igual al de compra
    initial_cost = calculate_weighted_average_cost(0, Decimal('0.00'), 5, Decimal('85.50'))
    assert initial_cost == Decimal('85.50')

def test_sanitize_csv_cell_neutralization():
    assert sanitize_csv_cell('=1+1') == '"\'=1+1"'
    assert sanitize_csv_cell('+cmd|...') == '"\'+cmd|..."'
    assert sanitize_csv_cell('@SUM(A1:A10)') == '"\'@SUM(A1:A10)"'
    assert sanitize_csv_cell('Aceite Castrol 1L') == '"Aceite Castrol 1L"'

def test_independent_presentations_rule_5(app):
    with app.app_context():
        # Registrar 1L y 4L de Castrol como productos completamente independientes
        p1 = ProductPresentation(
            sku='CAS-1L',
            name='Aceite Castrol 20W-50',
            brand='Castrol',
            category='Aceites',
            presentation='Envase 1 Litro',
            sale_price=Decimal('32.00'),
            current_cost=Decimal('22.00'),
            physical_stock=20
        )
        p4 = ProductPresentation(
            sku='CAS-4L',
            name='Aceite Castrol 20W-50',
            brand='Castrol',
            category='Aceites',
            presentation='Galón 4 Litros',
            sale_price=Decimal('115.00'),
            current_cost=Decimal('78.00'),
            physical_stock=5
        )
        db.session.add_all([p1, p4])
        db.session.commit()

        assert p1.id != p4.id
        assert p1.sku != p4.sku
        assert p1.available_stock == 20
        assert p4.available_stock == 5

def test_inventory_movement_traceability(app):
    with app.app_context():
        p = ProductPresentation(
            sku='NGK-01',
            name='Bujía NGK',
            brand='NGK',
            category='Motor',
            presentation='Unidad',
            sale_price=Decimal('35.00'),
            current_cost=Decimal('20.00'),
            physical_stock=10
        )
        db.session.add(p)
        db.session.commit()

        # Ajuste positivo
        InventoryService.adjust_stock(p.id, 'positivo', 5, 'Inventario físico anual', 'Admin')
        updated = ProductPresentation.query.get(p.id)
        assert updated.physical_stock == 15

        # Verificar movimiento registrado
        mov = InventoryMovement.query.filter_by(product_id=p.id).first()
        assert mov is not None
        assert mov.movement_type == 'Ajuste positivo'
        assert mov.previous_stock == 10
        assert mov.resulting_stock == 15
