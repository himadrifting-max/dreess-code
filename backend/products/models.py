from django.db import models


class Product(models.Model):

    CATEGORY_CHOICES = [
        ('Kurti', 'Kurti'),
        ('dress', 'Dress'),
        ('top', 'Top'),
        ('pant', 'Pant'),
        ('skirt', 'Skirt'),
        ('bodycon', 'Bodycon'),
        ('winter', 'Winter'),
        ('jeans', 'Jeans'),
        ('Velvet', 'Velvet'),
        ('jacket', 'Jacket'),
        ('party_wear', 'Party Wear'),
        ('other', 'Other'),
    ]

    SIZE_TYPE_CHOICES = [
        ('range', 'Size Range'),
        ('free', 'Free Size'),
    ]

    name = models.CharField(max_length=200)

    price = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    category = models.CharField(
        max_length=20,
        choices=CATEGORY_CHOICES
    )

    size_type = models.CharField(
        max_length=10,
        choices=SIZE_TYPE_CHOICES,
        null=True,
        blank=True
    )

    min_size = models.PositiveSmallIntegerField(
        blank=True,
        null=True
    )

    max_size = models.PositiveSmallIntegerField(
        blank=True,
        null=True
    )

    # Keeping the original image field for existing products.
    image = models.ImageField(
        upload_to='products/',
        blank=True,
        null=True
    )

    is_available = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def size_display(self):
        if self.size_type == 'free':
            return 'FREE SIZE'

        if self.min_size is not None and self.max_size is not None:
            return f'{self.min_size} - {self.max_size}'

        return 'SIZE NOT SET'

    def __str__(self):
        return self.name


class ProductImage(models.Model):

    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name='images'
    )

    image = models.ImageField(
        upload_to='products/'
    )

    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Image for {self.product.name}"