
from django.http import JsonResponse
from .models import Product

def product_list(request):
    products = Product.objects.all().order_by("-created_at")

    product_data = []

    for product in products:
        product_data.append({
            "id": product.id,
            "name": product.name,
            "price": str(product.price),
            "category": product.category,
            "size": product.size_display,
            "is_available": product.is_available,
            "image": (
                request.build_absolute_uri(product.image.url)
                if product.image
                else None
            ),
        })

    return JsonResponse({
        "products": product_data
    })