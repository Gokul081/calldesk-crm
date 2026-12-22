from datetime import datetime, time, timedelta

from django.utils import timezone
from rest_framework import generics
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from calls.serializers import (
    CallHistoryQuerySerializer,
    CallHistorySerializer,
    IdentifyCallRequestSerializer,
    IdentifyCallResponseSerializer,
)
from calls.services import identify_incoming_call
from calls.models import Call


class IdentifyCallView(APIView):
    def post(self, request):
        request_serializer = IdentifyCallRequestSerializer(data=request.data)
        request_serializer.is_valid(raise_exception=True)

        call, customer = identify_incoming_call(
            request_serializer.validated_data['phone_number']
        )

        response_data = {
            'status': call.status,
            'phone_number': call.phone_number,
            'customer': None,
        }
        if customer is not None:
            response_data['customer'] = {
                'id': customer.id,
                'full_name': customer.full_name,
                'phone_number': customer.phone_number,
                'email': customer.email,
                'pipelines': [pipeline.name for pipeline in customer.pipelines.all()],
            }

        response_serializer = IdentifyCallResponseSerializer(data=response_data)
        response_serializer.is_valid(raise_exception=True)
        return Response(response_serializer.data, status=status.HTTP_200_OK)


class CallHistoryListView(generics.ListAPIView):
    serializer_class = CallHistorySerializer

    def get_queryset(self):
        query_serializer = CallHistoryQuerySerializer(data=self.request.query_params)
        query_serializer.is_valid(raise_exception=True)
        filters = query_serializer.validated_data

        queryset = Call.objects.select_related('customer')
        if 'status' in filters:
            queryset = queryset.filter(status=filters['status'])
        if filters.get('search'):
            queryset = queryset.filter(
                phone_number__icontains=filters['search'].strip(),
            )

        current_timezone = timezone.get_current_timezone()
        if 'start_date' in filters:
            start_datetime = timezone.make_aware(
                datetime.combine(filters['start_date'], time.min),
                current_timezone,
            )
            queryset = queryset.filter(received_at__gte=start_datetime)
        if 'end_date' in filters:
            day_after_end = filters['end_date'] + timedelta(days=1)
            end_datetime = timezone.make_aware(
                datetime.combine(day_after_end, time.min),
                current_timezone,
            )
            queryset = queryset.filter(received_at__lt=end_datetime)

        ordering = filters.get('ordering', '-received_at')
        if ordering == '-received_at':
            return queryset.order_by('-received_at', '-id')
        return queryset.order_by(ordering, '-id')


class CallHistoryDetailView(generics.RetrieveAPIView):
    queryset = Call.objects.select_related('customer')
    serializer_class = CallHistorySerializer
