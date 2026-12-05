
from django.contrib import admin
from django.utils.html import format_html

from .models import Product, ProductImage


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 2
    fields = ('image', 'image_preview')
    readonly_fields = ('image_preview',)

    @admin.display(description='Preview')
    def image_preview(self, obj):
        if obj and obj.image:
            return format_html(
                '<img src="{}" width="80" height="100" '
                'style="object-fit: cover; border-radius: 6px;" />',
                obj.image.url
            )
        return 'No image uploaded'


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):

    class Media:
        js = ('products/js/product_size.js',)

    inlines = [ProductImageInline]

    list_display = (
        'name',
        'image_preview',
        'price',
        'category',
        'size_display',
        'is_available',
        'created_at',
    )

    list_filter = (
        'category',
        'size_type',
        'is_available',
        'created_at',
    )

    search_fields = ('name',)

    list_editable = (
        'price',
        'is_available',
    )

    ordering = ('-created_at',)

    readonly_fields = (
        'created_at',
        'image_preview',
    )

    fields = (
        'name',
        'price',
        'category',
        'size_type',
        'min_size',
        'max_size',
        'image',
        'image_preview',
        'is_available',
        'created_at',
    )

    @admin.display(description='Product Image')
    def image_preview(self, obj):
        if obj and obj.image:
            return format_html(
                '<img src="{}" width="80" height="100" '
                'style="object-fit: cover; border-radius: 6px;" />',
                obj.image.url
            )

        return 'No image'
