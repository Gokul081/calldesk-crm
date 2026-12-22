from django.urls import path

from customers.views import CustomerDetailView, CustomerRegistrationView


urlpatterns = [
    path('', CustomerRegistrationView.as_view(), name='customer-list-create'),
    path('<int:pk>/', CustomerDetailView.as_view(), name='customer-detail'),
]
