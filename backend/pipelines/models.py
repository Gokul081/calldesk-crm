from django.db import models


class Pipeline(models.Model):
    name = models.CharField(max_length=150, unique=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name', 'id']

    def __str__(self):
        return self.name


class CustomerPipeline(models.Model):
    customer = models.ForeignKey(
        'customers.Customer',
        on_delete=models.CASCADE,
        related_name='pipeline_links',
    )
    pipeline = models.ForeignKey(
        Pipeline,
        on_delete=models.CASCADE,
        related_name='customer_links',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['customer', 'pipeline'],
                name='unique_customer_pipeline',
            ),
        ]
        indexes = [
            models.Index(fields=['pipeline', 'customer'], name='pipe_customer_idx'),
        ]

    def __str__(self):
        return f'{self.customer} — {self.pipeline}'
