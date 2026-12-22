from rest_framework import filters, generics, status
from rest_framework.response import Response

from customers.models import Customer
from customers.serializers import CustomerRegistrationSerializer


class CustomerRegistrationView(generics.ListCreateAPIView):
    serializer_class = CustomerRegistrationSerializer
    queryset = Customer.objects.prefetch_related('pipelines').order_by(
        '-created_at',
        '-id',
    )
    filter_backends = [filters.SearchFilter]
    search_fields = ['full_name', 'phone_number']

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        customer = serializer.save()
        response_serializer = self.get_serializer(customer)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


class CustomerDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = CustomerRegistrationSerializer
    queryset = Customer.objects.prefetch_related('pipelines')
