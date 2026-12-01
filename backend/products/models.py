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

    name = models.CharField(max_length=200)

    description = models.TextField()

    price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
    )

    category = models.CharField(
        max_length=20,
        choices=CATEGORY_CHOICES,
    )

    image = models.ImageField(
        upload_to='products/',
        blank=True,
        null=True,
    )

    is_available = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name
