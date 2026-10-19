from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP

from flask import Blueprint, Response, jsonify, request, current_app
from flask_login import current_user, login_required
from sqlalchemy.exc import IntegrityError

from app import db
from app.models import (
    ProductPresentation, InventoryMovement, Supplier, Purchase, PurchaseItem,
    Sale, SaleItem, Payment,
)
from app.services import InventoryService, PurchaseService, SalesService, sanitize_csv_cell
from app.storage import upload_image

admin_bp = Blueprint('admin', __name__)


def _json_data():
    return request.get_json(silent=True) or {}


def _decimal(value, field_name: str, minimum: Decimal = Decimal('0.00')) -> Decimal:
    try:
        result = Decimal(str(value))
    except (InvalidOperation, TypeError, ValueError):
        raise ValueError(f'El campo {field_name} debe ser un importe numérico válido.')
    if not result.is_finite() or result < minimum:
        raise ValueError(f'El campo {field_name} debe ser mayor o igual a {minimum}.')
    return result.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)


def _int(value, field_name: str, minimum: int = 0) -> int:
    try:
        number = int(value)
    except (TypeError, ValueError):
        raise ValueError(f'El campo {field_name} debe ser un número entero.')
    if number < minimum:
        raise ValueError(f'El campo {field_name} debe ser como mínimo {minimum}.')
    return number


def _product_dict(p: ProductPresentation):
    return {
        'id': p.id, 'sku': p.sku, 'name': p.name, 'brand': p.brand,
        'category': p.category, 'presentation': p.presentation,
        'description': p.description or '', 'image_url': p.image_url or '',
        'sale_price': float(p.sale_price), 'current_cost': float(p.current_cost),
        'physical_stock': p.physical_stock, 'reserved_stock': p.reserved_stock,
        'available_stock': p.available_stock, 'min_stock': p.min_stock,
        'is_published': bool(p.is_published), 'is_archived': bool(p.is_archived),
        'created_at': p.created_at.isoformat() if p.created_at else '',
        'updated_at': p.updated_at.isoformat() if p.updated_at else '',
    }


def _supplier_dict(s: Supplier):
    return {
        'id': s.id, 'name': s.name, 'tax_id': s.tax_id, 'contact': s.contact or '',
        'phone': s.phone or '', 'email': s.email or '', 'address': s.address or '',
        'notes': s.notes or '', 'is_active': bool(s.is_active),
        'created_at': s.created_at.isoformat() if s.created_at else '',
    }


def _purchase_dict(p: Purchase):
    return {
        'id': p.id, 'purchase_number': p.purchase_number,
        'supplier_id': p.supplier_id, 'supplier_name': p.supplier.name if p.supplier else '',
        'date': p.date.isoformat() if p.date else '', 'status': p.status,
        'total': float(p.total), 'user_name': p.user_name, 'notes': p.notes or '',
        'created_at': p.created_at.isoformat() if p.created_at else '',
        'received_at': p.received_at.isoformat() if p.received_at else None,
        'items': [{
            'id': i.id, 'purchase_id': i.purchase_id, 'product_id': i.product_id,
            'product_name': i.product.name if i.product else '',
            'sku': i.product.sku if i.product else '',
            'presentation': i.product.presentation if i.product else '',
            'quantity': i.quantity, 'unit_cost': float(i.unit_cost), 'subtotal': float(i.subtotal),
        } for i in p.items],
    }


def _sale_dict(s: Sale):
    return {
        'id': s.id, 'sale_number': s.sale_number, 'customer_name': s.customer_name,
        'customer_doc': s.customer_doc or '', 'date': s.date.isoformat() if s.date else '',
        'subtotal': float(s.subtotal), 'discount': float(s.discount), 'total': float(s.total),
        'status': s.status, 'payment_status': s.payment_status,
        'pending_balance': float(s.pending_balance), 'user_name': s.user_name,
        'notes': s.notes or '', 'created_at': s.created_at.isoformat() if s.created_at else '',
        'items': [{
            'id': i.id, 'sale_id': i.sale_id, 'product_id': i.product_id,
            'product_name': i.product.name if i.product else '',
            'sku': i.product.sku if i.product else '',
            'presentation': i.product.presentation if i.product else '',
            'quantity': i.quantity, 'unit_price': float(i.unit_price),
            'historical_cost': float(i.historical_cost), 'subtotal': float(i.subtotal),
        } for i in s.items],
        'payments': [{
            'id': p.id, 'sale_id': p.sale_id, 'sale_number': s.sale_number,
            'amount': float(p.amount), 'payment_method': p.payment_method,
            'reference': p.reference or '', 'user_name': p.user_name,
            'created_at': p.created_at.isoformat() if p.created_at else '',
        } for p in s.payments],
    }


def _rollback_error(message: str, status: int = 400):
    db.session.rollback()
    return jsonify({'error': message}), status


@admin_bp.get('/metrics')
@login_required
def metrics():
    products = ProductPresentation.query.filter_by(is_archived=False).all()
    total_value = sum((Decimal(p.physical_stock) * p.current_cost for p in products), Decimal('0.00'))
    sales_total = db.session.query(db.func.coalesce(db.func.sum(Sale.total), 0)).filter_by(status='confirmada').scalar()
    pending_credit = db.session.query(db.func.coalesce(db.func.sum(Sale.pending_balance), 0)).filter_by(status='confirmada').scalar()
    return jsonify({
        'totalPresentations': len(products),
        'publishedProducts': sum(1 for p in products if p.is_published),
        'hiddenProducts': sum(1 for p in products if not p.is_published),
        'lowStockCount': sum(1 for p in products if 0 < p.available_stock <= p.min_stock),
        'outOfStockCount': sum(1 for p in products if p.available_stock <= 0),
        'totalValuation': float(total_value),
        'recentSalesTotal': float(sales_total or 0),
        'totalPendingCredit': float(pending_credit or 0),
    })


@admin_bp.get('/products')
@login_required
def get_products():
    products = ProductPresentation.query.order_by(ProductPresentation.id.desc()).all()
    return jsonify([_product_dict(p) for p in products])


@admin_bp.post('/products')
@login_required
def create_product():
    data = _json_data()
    try:
        sku = str(data.get('sku') or '').strip().upper()
        name = str(data.get('name') or '').strip()
        brand = str(data.get('brand') or '').strip()
        category = str(data.get('category') or '').strip()
        presentation = str(data.get('presentation') or '').strip()
        if not all([sku, name, brand, category, presentation]):
            return jsonify({'error': 'SKU, nombre, marca, categoría y presentación son obligatorios.'}), 400
        if ProductPresentation.query.filter_by(sku=sku).first():
            return jsonify({'error': f"El SKU '{sku}' ya está registrado."}), 409
        initial_stock = _int(data.get('initial_stock', 0), 'stock inicial')
        min_stock = _int(data.get('min_stock', 5), 'stock mínimo')
        sale_price = _decimal(data.get('sale_price', 0), 'precio de venta')
        current_cost = _decimal(data.get('current_cost', 0), 'costo actual')
    except ValueError as exc:
        return jsonify({'error': str(exc)}), 400

    product = ProductPresentation(
        sku=sku, name=name, brand=brand, category=category, presentation=presentation,
        description=str(data.get('description') or '').strip(),
        image_url=str(data.get('image_url') or '').strip() or None,
        sale_price=sale_price, current_cost=current_cost,
        physical_stock=initial_stock, reserved_stock=0, min_stock=min_stock,
        is_published=bool(data.get('is_published', True)), is_archived=False,
    )
    try:
        db.session.add(product)
        db.session.flush()
        if initial_stock:
            db.session.add(InventoryMovement(
                product_id=product.id, movement_type='Stock inicial', quantity=initial_stock,
                previous_stock=0, resulting_stock=initial_stock,
                reason='Stock inicial de presentación', user_name=current_user.full_name,
                reference_id=f'ALTA-{sku}',
            ))
        db.session.commit()
        return jsonify({'success': True, 'id': product.id}), 201
    except IntegrityError:
        return _rollback_error('No se pudo registrar el producto; compruebe que el SKU sea único.', 409)
    except Exception:
        current_app.logger.exception('Error al crear producto')
        return _rollback_error('Ocurrió un error al registrar el producto.', 500)


@admin_bp.put('/products/<int:product_id>')
@login_required
def update_product(product_id: int):
    product = db.session.get(ProductPresentation, product_id)
    if product is None:
        return jsonify({'error': 'Producto no encontrado.'}), 404
    data = _json_data()
    try:
        for field in ('name', 'brand', 'category', 'presentation'):
            value = str(data.get(field, getattr(product, field)) or '').strip()
            if not value:
                raise ValueError(f'El campo {field} es obligatorio.')
            setattr(product, field, value)
        product.description = str(data.get('description', product.description or '') or '').strip()
        product.image_url = str(data.get('image_url', product.image_url or '') or '').strip() or None
        product.sale_price = _decimal(data.get('sale_price', product.sale_price), 'precio de venta')
        product.current_cost = _decimal(data.get('current_cost', product.current_cost), 'costo actual')
        product.min_stock = _int(data.get('min_stock', product.min_stock), 'stock mínimo')
        if 'is_published' in data:
            product.is_published = bool(data['is_published'])
        db.session.commit()
        return jsonify({'success': True})
    except ValueError as exc:
        return _rollback_error(str(exc))
    except Exception:
        current_app.logger.exception('Error al actualizar producto')
        return _rollback_error('Ocurrió un error al actualizar el producto.', 500)


@admin_bp.put('/products/<int:product_id>/archive')
@login_required
def archive_product(product_id: int):
    product = db.session.get(ProductPresentation, product_id)
    if product is None:
        return jsonify({'error': 'Producto no encontrado.'}), 404
    has_history = bool(product.movements.first() or product.sale_items.first() or product.purchase_items.first())
    if has_history:
        product.is_archived = True
        product.is_published = False
    else:
        db.session.delete(product)
    db.session.commit()
    return jsonify({'success': True, 'archived': has_history})


@admin_bp.post('/products/<int:product_id>/adjust')
@login_required
def adjust_product(product_id: int):
    data = _json_data()
    try:
        quantity = _int(data.get('quantity'), 'cantidad', 1)
        new_stock = InventoryService.adjust_stock(
            product_id=product_id,
            adjustment_type=data.get('adjustment_type'), quantity=quantity,
            reason=str(data.get('reason') or ''), user_name=current_user.full_name,
        )
        return jsonify({'success': True, 'new_stock': new_stock})
    except ValueError as exc:
        return _rollback_error(str(exc), 400)
    except Exception:
        current_app.logger.exception('Error al ajustar inventario')
        return _rollback_error('No se pudo completar el ajuste de inventario.', 500)


@admin_bp.get('/movements')
@login_required
def get_movements():
    movements = InventoryMovement.query.order_by(InventoryMovement.id.desc()).limit(500).all()
    return jsonify([{
        'id': m.id, 'product_id': m.product_id,
        'sku': m.product.sku if m.product else '', 'product_name': m.product.name if m.product else '',
        'presentation': m.product.presentation if m.product else '', 'movement_type': m.movement_type,
        'quantity': m.quantity, 'previous_stock': m.previous_stock,
        'resulting_stock': m.resulting_stock, 'reason': m.reason, 'user_name': m.user_name,
        'reference_id': m.reference_id or '', 'created_at': m.created_at.isoformat() if m.created_at else '',
    } for m in movements])


@admin_bp.get('/suppliers')
@login_required
def get_suppliers():
    return jsonify([_supplier_dict(s) for s in Supplier.query.order_by(Supplier.name.asc()).all()])


@admin_bp.post('/suppliers')
@login_required
def create_supplier():
    data = _json_data()
    name = str(data.get('name') or '').strip()
    tax_id = str(data.get('tax_id') or '').strip()
    if not name or not tax_id:
        return jsonify({'error': 'La razón social y el RUC/DNI son obligatorios.'}), 400
    supplier = Supplier(
        name=name, tax_id=tax_id, contact=str(data.get('contact') or '').strip() or None,
        phone=str(data.get('phone') or '').strip() or None,
        email=str(data.get('email') or '').strip() or None,
        address=str(data.get('address') or '').strip() or None,
        notes=str(data.get('notes') or '').strip() or None, is_active=True,
    )
    try:
        db.session.add(supplier)
        db.session.commit()
        return jsonify({'success': True, 'id': supplier.id}), 201
    except IntegrityError:
        return _rollback_error('Ya existe un proveedor con ese RUC/DNI.', 409)
    except Exception:
        current_app.logger.exception('Error al registrar proveedor')
        return _rollback_error('No se pudo registrar el proveedor.', 500)


@admin_bp.get('/purchases')
@login_required
def get_purchases():
    purchases = Purchase.query.order_by(Purchase.id.desc()).all()
    return jsonify([_purchase_dict(p) for p in purchases])


@admin_bp.post('/purchases')
@login_required
def create_purchase():
    data = _json_data()
    items_data = data.get('items')
    if not isinstance(items_data, list) or not items_data:
        return jsonify({'error': 'La compra debe contener al menos un producto.'}), 400
    number = str(data.get('purchase_number') or '').strip().upper()
    if not number:
        return jsonify({'error': 'El número de compra es obligatorio.'}), 400
    if Purchase.query.filter_by(purchase_number=number).first():
        return jsonify({'error': f'El documento {number} ya está registrado.'}), 409
    supplier = db.session.get(Supplier, data.get('supplier_id'))
    if supplier is None:
        return jsonify({'error': 'Seleccione un proveedor válido.'}), 400
    try:
        purchase_date = date.fromisoformat(str(data.get('date') or date.today().isoformat()))
        checked_items = []
        total = Decimal('0.00')
        for entry in items_data:
            pid = _int(entry.get('product_id'), 'producto', 1)
            qty = _int(entry.get('quantity'), 'cantidad', 1)
            cost = _decimal(entry.get('unit_cost'), 'costo unitario')
            product = db.session.get(ProductPresentation, pid)
            if product is None or product.is_archived:
                raise ValueError(f'El producto {pid} no existe o está archivado.')
            subtotal = (Decimal(qty) * cost).quantize(Decimal('0.01'))
            checked_items.append((product, qty, cost, subtotal))
            total += subtotal
    except (ValueError, TypeError) as exc:
        return jsonify({'error': str(exc)}), 400

    purchase = Purchase(
        purchase_number=number, supplier_id=supplier.id, date=purchase_date,
        status='borrador', total=total, user_name=current_user.full_name,
        notes=str(data.get('notes') or '').strip() or None,
    )
    try:
        db.session.add(purchase)
        db.session.flush()
        for product, qty, cost, subtotal in checked_items:
            db.session.add(PurchaseItem(
                purchase_id=purchase.id, product_id=product.id,
                quantity=qty, unit_cost=cost, subtotal=subtotal,
            ))
        db.session.commit()
        return jsonify({'success': True, 'id': purchase.id}), 201
    except IntegrityError:
        return _rollback_error('No se pudo guardar la compra porque el número ya existe.', 409)
    except Exception:
        current_app.logger.exception('Error al registrar compra')
        return _rollback_error('No se pudo registrar la compra.', 500)


@admin_bp.post('/purchases/<int:purchase_id>/receive')
@login_required
def receive_purchase(purchase_id: int):
    try:
        PurchaseService.receive_purchase(purchase_id, current_user.full_name)
        return jsonify({'success': True, 'message': 'Compra recibida; inventario y costo promedio actualizados.'})
    except ValueError as exc:
        return _rollback_error(str(exc), 400)
    except Exception:
        current_app.logger.exception('Error al recibir compra')
        return _rollback_error('No se pudo recibir la compra.', 500)


@admin_bp.get('/sales')
@login_required
def get_sales():
    sales = Sale.query.order_by(Sale.id.desc()).all()
    return jsonify([_sale_dict(s) for s in sales])


@admin_bp.post('/sales')
@login_required
def create_sale():
    data = _json_data()
    try:
        items = data.get('items')
        initial_payment = _decimal(data.get('initial_payment', 0), 'pago inicial')
        sale = SalesService.confirm_sale(
            customer_name=str(data.get('customer_name') or 'Cliente Mostrador').strip(),
            customer_doc=str(data.get('customer_doc') or '').strip(),
            items_data=items if isinstance(items, list) else [],
            payment_method=str(data.get('payment_method') or 'Efectivo'),
            initial_payment=initial_payment,
            notes=str(data.get('notes') or '').strip(),
            user_name=current_user.full_name,
        )
        return jsonify({
            'success': True, 'sale_id': sale.id, 'sale_number': sale.sale_number,
            'total': float(sale.total), 'pending_balance': float(sale.pending_balance),
        }), 201
    except ValueError as exc:
        return _rollback_error(str(exc), 400)
    except Exception:
        current_app.logger.exception('Error al procesar venta')
        return _rollback_error('No se pudo procesar la venta.', 500)


@admin_bp.post('/sales/<int:sale_id>/cancel')
@login_required
def cancel_sale(sale_id: int):
    data = _json_data()
    reason = str(data.get('reason') or '').strip()
    if len(reason) < 5:
        return jsonify({'error': 'Indique un motivo de anulación de al menos 5 caracteres.'}), 400
    sale = db.session.get(Sale, sale_id)
    if sale is None:
        return jsonify({'error': 'Venta no encontrada.'}), 404
    if sale.status == 'anulada':
        return jsonify({'error': 'Esta venta ya fue anulada.'}), 400
    try:
        for item in sale.items:
            product = db.session.execute(
                db.select(ProductPresentation).where(ProductPresentation.id == item.product_id).with_for_update()
            ).scalar_one_or_none()
            if product is None:
                raise ValueError(f'No se encontró el producto {item.product_id} para compensar la venta.')
            previous = product.physical_stock
            product.physical_stock += item.quantity
            db.session.add(InventoryMovement(
                product_id=product.id, movement_type='Entrada por devolución', quantity=item.quantity,
                previous_stock=previous, resulting_stock=product.physical_stock,
                reason=f'Anulación de venta {sale.sale_number}: {reason}',
                user_name=current_user.full_name, reference_id=sale.sale_number,
            ))
        sale.status = 'anulada'
        # Payments remain as immutable history; any refund must be registered separately.
        sale.pending_balance = Decimal('0.00')
        db.session.commit()
        return jsonify({'success': True, 'message': 'Venta anulada y stock compensado.'})
    except ValueError as exc:
        return _rollback_error(str(exc), 400)
    except Exception:
        current_app.logger.exception('Error al anular venta')
        return _rollback_error('No se pudo anular la venta.', 500)


@admin_bp.post('/sales/<int:sale_id>/payments')
@login_required
def add_payment(sale_id: int):
    data = _json_data()
    sale = db.session.get(Sale, sale_id)
    if sale is None:
        return jsonify({'error': 'Venta no encontrada.'}), 404
    if sale.status != 'confirmada':
        return jsonify({'error': 'No se pueden registrar pagos a ventas anuladas.'}), 400
    try:
        amount = _decimal(data.get('amount'), 'importe', Decimal('0.01'))
        if amount > sale.pending_balance:
            raise ValueError(f'El importe supera el saldo pendiente de S/ {sale.pending_balance:.2f}.')
        payment_method = str(data.get('payment_method') or '').strip()
        if not payment_method:
            raise ValueError('Seleccione el método de pago.')
        db.session.add(Payment(
            sale_id=sale.id, amount=amount, payment_method=payment_method,
            reference=str(data.get('reference') or '').strip() or None,
            user_name=current_user.full_name,
        ))
        sale.pending_balance = (sale.pending_balance - amount).quantize(Decimal('0.01'))
        sale.payment_status = 'pagada' if sale.pending_balance == Decimal('0.00') else 'parcial'
        db.session.commit()
        return jsonify({'success': True, 'new_pending': float(sale.pending_balance), 'payment_status': sale.payment_status})
    except ValueError as exc:
        return _rollback_error(str(exc), 400)
    except Exception:
        current_app.logger.exception('Error al registrar pago')
        return _rollback_error('No se pudo registrar el pago.', 500)


@admin_bp.get('/reports/profitability')
@login_required
def profitability_report():
    rows = []
    products = ProductPresentation.query.all()
    for product in products:
        relevant_items = SaleItem.query.join(Sale).filter(
            SaleItem.product_id == product.id, Sale.status == 'confirmada'
        ).all()
        if not relevant_items:
            continue
        units = sum(i.quantity for i in relevant_items)
        revenue = sum((i.subtotal for i in relevant_items), Decimal('0.00'))
        cost = sum((Decimal(i.quantity) * i.historical_cost for i in relevant_items), Decimal('0.00'))
        rows.append({
            'product_id': product.id, 'sku': product.sku, 'name': product.name,
            'brand': product.brand, 'presentation': product.presentation, 'units_sold': units,
            'total_revenue': float(revenue), 'total_cogs': float(cost),
            'gross_profit': float(revenue - cost),
        })
    rows.sort(key=lambda row: row['gross_profit'], reverse=True)
    return jsonify(rows)


@admin_bp.get('/reports/inventory-csv')
@admin_bp.get('/export/inventory-csv')
@login_required
def inventory_csv():
    products = ProductPresentation.query.filter_by(is_archived=False).order_by(
        ProductPresentation.brand.asc(), ProductPresentation.name.asc()
    ).all()
    lines = []
    headers = ['ID', 'SKU', 'Nombre Comercial', 'Marca', 'Categoría', 'Presentación', 'Precio Venta S/',
               'Costo Vigente S/', 'Stock Físico', 'Stock Reservado', 'Stock Disponible', 'Stock Mínimo', 'Valorizado Total S/']
    lines.append(','.join(sanitize_csv_cell(value) for value in headers))
    for p in products:
        values = [p.id, p.sku, p.name, p.brand, p.category, p.presentation,
                  f'{p.sale_price:.2f}', f'{p.current_cost:.2f}', p.physical_stock,
                  p.reserved_stock, p.available_stock, p.min_stock,
                  f'{(Decimal(p.physical_stock) * p.current_cost).quantize(Decimal("0.01")):.2f}']
        lines.append(','.join(sanitize_csv_cell(value) for value in values))
    output = '\r\n'.join(lines) + '\r\n'
    return Response(output, mimetype='text/csv; charset=utf-8', headers={
        'Content-Disposition': 'attachment; filename="inventario_repuestos_jaramillo.csv"'
    })


@admin_bp.post('/upload-image')
@login_required
def upload_product_image():
    data = _json_data()
    try:
        image_url = upload_image(str(data.get('base64_data') or ''), str(data.get('filename') or 'producto'))
        return jsonify({'success': True, 'image_url': image_url})
    except ValueError as exc:
        return jsonify({'error': str(exc)}), 400
    except Exception:
        current_app.logger.exception('Error al subir imagen')
        return jsonify({'error': 'No se pudo guardar la imagen. Revise la configuración de almacenamiento.'}), 502
