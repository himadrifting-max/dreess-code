
from django.http import JsonResponse
from .models import Product

def product_list(request):
    products = Product.objects.all().order_by('-created_at')

    data = []

    for product in products:
        if product.size_type == 'free':
            size_label = 'FREE SIZE'
        elif product.min_size is not None and product.max_size is not None:
            size_label = f'SIZE: {product.min_size} - {product.max_size}'
        else:
            size_label = 'SIZE NOT SET'

        image_url = None
        if product.image:
            image_url = request.build_absolute_uri(product.image.url)

        data.append({
            'id': product.id,
            'name': product.name,
            'price': str(product.price),
            'category': product.category,
            'category_display': product.get_category_display(),
            'size': size_label,
            'image': image_url,
            'is_available': product.is_available,
        })

    return JsonResponse(data, safe=False)