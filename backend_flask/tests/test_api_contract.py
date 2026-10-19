from decimal import Decimal

import pytest

from app import create_app, db
from app.models import User, ProductPresentation, Supplier, Purchase, PurchaseItem, InventoryMovement


@pytest.fixture

def api_app():
    app = create_app('testing')
    with app.app_context():
        db.create_all()
        yield app
        db.session.remove()
        db.drop_all()


@pytest.fixture

def client(api_app):
    return api_app.test_client()


def make_admin():
    user = User(username='admin-test', full_name='Administrador de Prueba', role='Administrador')
    user.set_password('A-password-for-testing-only-123!')
    db.session.add(user)
    db.session.commit()
    return user


def make_product(**overrides):
    values = {
        'sku': 'TEST-001', 'name': 'Filtro de aceite de prueba', 'brand': 'Bosch',
        'category': 'Filtros', 'presentation': 'Unidad',
        'sale_price': Decimal('35.00'), 'current_cost': Decimal('20.00'),
        'physical_stock': 10, 'reserved_stock': 0, 'min_stock': 2,
        'is_published': True, 'is_archived': False,
    }
    values.update(overrides)
    p = ProductPresentation(**values)
    db.session.add(p)
    db.session.commit()
    return p


def login(client):
    response = client.post('/api/auth/login', json={
        'username': 'admin-test', 'password': 'A-password-for-testing-only-123!'
    })
    assert response.status_code == 200


def test_health_endpoint(api_app, client):
    assert client.get('/api/health').status_code == 200


def test_admin_api_requires_login(api_app, client):
    response = client.get('/api/admin/products')
    assert response.status_code == 401
    assert 'error' in response.get_json()


def test_public_catalog_does_not_disclose_costs(api_app, client):
    with api_app.app_context():
        make_product()
        make_product(sku='HIDDEN-001', name='No publicado', is_published=False)
    response = client.get('/api/public/products')
    assert response.status_code == 200
    payload = response.get_json()
    assert len(payload) == 1
    assert payload[0]['sku'] == 'TEST-001'
    assert 'current_cost' not in payload[0]


def test_login_and_product_create(api_app, client):
    with api_app.app_context():
        make_admin()
    login(client)
    response = client.post('/api/admin/products', json={
        'sku': 'ACEITE-1L', 'name': 'Aceite de motor', 'brand': 'Castrol',
        'category': 'Lubricantes', 'presentation': 'Envase 1 litro',
        'sale_price': '32.50', 'current_cost': '21.25', 'initial_stock': 6,
        'min_stock': 2, 'is_published': True,
    })
    assert response.status_code == 201
    with api_app.app_context():
        product = ProductPresentation.query.filter_by(sku='ACEITE-1L').one()
        assert product.physical_stock == 6
        movement = InventoryMovement.query.filter_by(product_id=product.id).one()
        assert movement.movement_type == 'Stock inicial'
        assert movement.resulting_stock == 6


def test_purchase_receipt_updates_stock_and_weighted_cost(api_app, client):
    with api_app.app_context():
        make_admin()
        product = make_product(physical_stock=10, current_cost=Decimal('20.00'))
        supplier = Supplier(name='Proveedor de prueba', tax_id='RUC-TEST-01')
        db.session.add(supplier)
        db.session.commit()
        product_id = product.id
        supplier_id = supplier.id
    login(client)
    created = client.post('/api/admin/purchases', json={
        'purchase_number': 'COMPRA-TEST-01', 'supplier_id': supplier_id,
        'date': '2026-10-18', 'items': [{'product_id': product_id, 'quantity': 10, 'unit_cost': 30}],
    })
    assert created.status_code == 201
    purchase_id = created.get_json()['id']
    received = client.post(f'/api/admin/purchases/{purchase_id}/receive', json={'user_name': 'Ignored from client'})
    assert received.status_code == 200
    with api_app.app_context():
        product = db.session.get(ProductPresentation, product_id)
        assert product.physical_stock == 20
        assert product.current_cost == Decimal('25.00')
        purchase = db.session.get(Purchase, purchase_id)
        assert purchase.status == 'recibida'


def test_sale_decreases_stock_and_rejects_overpayment(api_app, client):
    with api_app.app_context():
        make_admin()
        product = make_product(physical_stock=5)
        product_id = product.id
    login(client)
    response = client.post('/api/admin/sales', json={
        'customer_name': 'Cliente de prueba', 'items': [{'product_id': product_id, 'quantity': 2, 'unit_price': '35.00'}],
        'initial_payment': '20.00', 'payment_method': 'Efectivo',
    })
    assert response.status_code == 201
    sale_id = response.get_json()['sale_id']
    overpayment = client.post(f'/api/admin/sales/{sale_id}/payments', json={
        'amount': '999.00', 'payment_method': 'Efectivo',
    })
    assert overpayment.status_code == 400
    with api_app.app_context():
        product = db.session.get(ProductPresentation, product_id)
        assert product.physical_stock == 3
