from django.db import transaction

from calls.models import Call
from customers.models import Customer


@transaction.atomic
def identify_incoming_call(phone_number):
    customer = (
        Customer.objects.prefetch_related('pipelines')
        .filter(phone_number=phone_number)
        .first()
    )
    status = (
        Call.Status.EXISTING_CUSTOMER
        if customer
        else Call.Status.NEW_CUSTOMER
    )
    call = Call.objects.create(
        phone_number=phone_number,
        customer=customer,
        status=status,
    )
    return call, customer
