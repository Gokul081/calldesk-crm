from django.db import models


class Call(models.Model):
    class Status(models.TextChoices):
        EXISTING_CUSTOMER = 'existing_customer', 'Existing customer'
        NEW_CUSTOMER = 'new_customer', 'New customer'

    phone_number = models.CharField(max_length=20, db_index=True)
    customer = models.ForeignKey(
        'customers.Customer',
        on_delete=models.SET_NULL,
        related_name='calls',
        blank=True,
        null=True,
    )
    status = models.CharField(max_length=20, choices=Status.choices)
    received_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-received_at', '-id']

    def __str__(self):
        return f'{self.get_status_display()} call from {self.phone_number}'
