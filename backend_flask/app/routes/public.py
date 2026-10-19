from flask import Blueprint, jsonify, request
from app.models import ProductPresentation

public_bp = Blueprint('public', __name__)


def _product_dict(product):
    # The public catalogue intentionally excludes purchase costs and private stock data.
    return {
        'id': product.id,
        'sku': product.sku,
        'name': product.name,
        'brand': product.brand,
        'category': product.category,
        'presentation': product.presentation,
        'description': product.description or '',
        'sale_price': float(product.sale_price),
        'available_stock': product.available_stock,
        'is_available': product.available_stock > 0,
        'is_published': product.is_published,
        'is_archived': product.is_archived,
        'image_url': product.image_url or '',
        'created_at': product.created_at.isoformat() if product.created_at else '',
        'updated_at': product.updated_at.isoformat() if product.updated_at else '',
    }


@public_bp.get('/products')
def products():
    query = request.args.get('q', '').strip()
    brand = request.args.get('brand', '').strip()
    category = request.args.get('category', '').strip()

    products_query = ProductPresentation.query.filter_by(is_published=True, is_archived=False)
    if query:
        term = f"%{query}%"
        products_query = products_query.filter(
            (ProductPresentation.name.ilike(term))
            | (ProductPresentation.sku.ilike(term))
            | (ProductPresentation.brand.ilike(term))
            | (ProductPresentation.presentation.ilike(term))
        )
    if brand and brand != 'Todas':
        products_query = products_query.filter_by(brand=brand)
    if category and category != 'Todas':
        products_query = products_query.filter_by(category=category)

    products = products_query.order_by(ProductPresentation.brand.asc(), ProductPresentation.name.asc()).all()
    return jsonify([_product_dict(product) for product in products])
