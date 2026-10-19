from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal, ROUND_HALF_UP

from sqlalchemy import select

from app import db
from app.models import (
    ProductPresentation, InventoryMovement, Purchase, Sale, SaleItem, Payment,
)


def calculate_weighted_average_cost(previous_stock: int, previous_cost: Decimal, received_qty: int, purchase_cost: Decimal) -> Decimal:
    """Weighted average cost with decimal arithmetic and two-decimal rounding."""
    if received_qty <= 0:
        return previous_cost.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
    if previous_stock <= 0:
        return purchase_cost.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
    previous_value = Decimal(previous_stock) * Decimal(previous_cost)
    received_value = Decimal(received_qty) * Decimal(purchase_cost)
    average = (previous_value + received_value) / Decimal(previous_stock + received_qty)
    return average.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)


def sanitize_csv_cell(value) -> str:
    """Quote a CSV cell and neutralize spreadsheet formula prefixes."""
    if value is None:
        return '""'
    value = str(value).replace('"', '""')
    if value.startswith(('=', '+', '-', '@', '\t', '\r')):
        value = "'" + value
    return f'"{value}"'


class InventoryService:
    @staticmethod
    def adjust_stock(product_id: int, adjustment_type: str, quantity: int, reason: str, user_name: str):
        if quantity <= 0:
            raise ValueError('La cantidad a ajustar debe ser mayor a cero.')
        if not reason or len(reason.strip()) < 5:
            raise ValueError('La justificación del ajuste es obligatoria.')

        try:
            product = db.session.execute(
                select(ProductPresentation).where(ProductPresentation.id == product_id).with_for_update()
            ).scalar_one_or_none()
            if product is None:
                raise ValueError('Producto no encontrado.')
            previous = product.physical_stock
            if adjustment_type == 'positivo':
                updated = previous + quantity
                movement_type = 'Ajuste positivo'
            elif adjustment_type == 'negativo':
                if previous < quantity:
                    raise ValueError(f'Stock insuficiente. Stock físico actual: {previous}.')
                if previous - quantity < product.reserved_stock:
                    raise ValueError(f'El ajuste dejaría el stock por debajo de lo reservado ({product.reserved_stock}).')
                updated = previous - quantity
                movement_type = 'Ajuste negativo'
            else:
                raise ValueError('Tipo de ajuste no válido.')

            product.physical_stock = updated
            db.session.add(InventoryMovement(
                product_id=product.id, movement_type=movement_type, quantity=quantity,
                previous_stock=previous, resulting_stock=updated, reason=reason.strip(),
                user_name=user_name, reference_id=f'AJU-{product.sku}',
            ))
            db.session.commit()
            return updated
        except Exception:
            db.session.rollback()
            raise


class PurchaseService:
    @staticmethod
    def receive_purchase(purchase_id: int, user_name: str):
        try:
            purchase = db.session.execute(
                select(Purchase).where(Purchase.id == purchase_id).with_for_update()
            ).scalar_one_or_none()
            if purchase is None:
                raise ValueError('Compra no encontrada.')
            if purchase.status == 'recibida':
                raise ValueError('Esta compra ya fue recibida anteriormente.')
            if purchase.status != 'borrador':
                raise ValueError('Solo se pueden recibir compras en estado borrador.')
            if not purchase.items:
                raise ValueError('No se puede recibir una compra sin líneas de productos.')

            for item in purchase.items:
                product = db.session.execute(
                    select(ProductPresentation).where(ProductPresentation.id == item.product_id).with_for_update()
                ).scalar_one_or_none()
                if product is None:
                    raise ValueError(f'El producto asociado a la compra ya no existe (ID {item.product_id}).')
                previous_stock = product.physical_stock
                previous_cost = product.current_cost
                product.physical_stock += item.quantity
                product.current_cost = calculate_weighted_average_cost(
                    previous_stock, previous_cost, item.quantity, item.unit_cost
                )
                db.session.add(InventoryMovement(
                    product_id=product.id, movement_type='Entrada por compra recibida',
                    quantity=item.quantity, previous_stock=previous_stock,
                    resulting_stock=product.physical_stock,
                    reason=f'Recepción de compra {purchase.purchase_number}',
                    user_name=user_name, reference_id=purchase.purchase_number,
                ))

            purchase.status = 'recibida'
            purchase.received_at = datetime.now()
            db.session.commit()
            return True
        except Exception:
            db.session.rollback()
            raise


class SalesService:
    @staticmethod
    def confirm_sale(customer_name: str, customer_doc: str, items_data: list,
                     payment_method: str, initial_payment: Decimal, notes: str, user_name: str):
        if not items_data:
            raise ValueError('La venta debe contener al menos un producto.')

        try:
            # Aggregate quantities for availability checks so duplicated product lines cannot bypass stock checks.
            totals_by_product: dict[int, int] = {}
            checked_items = []
            total = Decimal('0.00')
            for item in items_data:
                try:
                    product_id = int(item['product_id'])
                    quantity = int(item['quantity'])
                    unit_price = Decimal(str(item['unit_price'])).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
                except (KeyError, TypeError, ValueError, ArithmeticError):
                    raise ValueError('Cada línea de venta debe tener producto, cantidad y precio válidos.')
                if quantity <= 0:
                    raise ValueError('La cantidad vendida debe ser mayor a cero.')
                if not unit_price.is_finite() or unit_price < 0:
                    raise ValueError('El precio de venta no puede ser negativo.')
                product = db.session.execute(
                    select(ProductPresentation).where(ProductPresentation.id == product_id).with_for_update()
                ).scalar_one_or_none()
                if product is None or product.is_archived:
                    raise ValueError(f'No existe un producto activo con ID {product_id}.')
                totals_by_product[product_id] = totals_by_product.get(product_id, 0) + quantity
                checked_items.append((product, quantity, unit_price))
                total += Decimal(quantity) * unit_price

            for product_id, quantity in totals_by_product.items():
                product = db.session.get(ProductPresentation, product_id)
                if quantity > product.available_stock:
                    raise ValueError(
                        f'Stock disponible insuficiente para {product.name} ({product.presentation}). '
                        f'Disponible: {product.available_stock}; solicitado: {quantity}.'
                    )

            initial_payment = Decimal(str(initial_payment)).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
            total = total.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
            if initial_payment < 0 or initial_payment > total:
                raise ValueError('El pago inicial debe estar entre S/ 0.00 y el total de la venta.')

            next_number = (db.session.query(db.func.max(Sale.id)).scalar() or 0) + 1
            sale_number = f'VTA-{date.today().year}-{next_number:06d}'
            pending = (total - initial_payment).quantize(Decimal('0.01'))
            payment_status = 'pagada' if pending == 0 else ('parcial' if initial_payment > 0 else 'pendiente')
            sale = Sale(
                sale_number=sale_number, customer_name=customer_name or 'Cliente Mostrador',
                customer_doc=customer_doc or '', date=date.today(), subtotal=total,
                discount=Decimal('0.00'), total=total, status='confirmada',
                payment_status=payment_status, pending_balance=pending,
                user_name=user_name, notes=notes or '',
            )
            db.session.add(sale)
            db.session.flush()

            for product, quantity, unit_price in checked_items:
                # Re-fetch in-session object in case multiple lines reference the same product.
                product = db.session.get(ProductPresentation, product.id)
                previous_stock = product.physical_stock
                product.physical_stock -= quantity
                line_total = (Decimal(quantity) * unit_price).quantize(Decimal('0.01'))
                db.session.add(SaleItem(
                    sale_id=sale.id, product_id=product.id, quantity=quantity,
                    unit_price=unit_price, historical_cost=product.current_cost,
                    subtotal=line_total,
                ))
                db.session.add(InventoryMovement(
                    product_id=product.id, movement_type='Salida por venta', quantity=quantity,
                    previous_stock=previous_stock, resulting_stock=product.physical_stock,
                    reason=f'Venta confirmada {sale_number}', user_name=user_name,
                    reference_id=sale_number,
                ))

            if initial_payment > 0:
                db.session.add(Payment(
                    sale_id=sale.id, amount=initial_payment,
                    payment_method=payment_method or 'Efectivo',
                    reference='Pago inicial / mostrador', user_name=user_name,
                ))
            db.session.commit()
            return sale
        except Exception:
            db.session.rollback()
            raise
