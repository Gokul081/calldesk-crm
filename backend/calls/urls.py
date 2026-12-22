from django.urls import path

from calls.views import (
    CallHistoryDetailView,
    CallHistoryListView,
    IdentifyCallView,
)


urlpatterns = [
    path('identify/', IdentifyCallView.as_view(), name='identify-call'),
    path('', CallHistoryListView.as_view(), name='call-history-list'),
    path('<int:pk>/', CallHistoryDetailView.as_view(), name='call-history-detail'),
]
