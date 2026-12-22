from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo

from django.db.models import Count
from django.db.models.functions import TruncDate
from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView

from calls.models import Call
from customers.models import Customer
from dashboard.serializers import DashboardStatsSerializer
from pipelines.models import Pipeline


REPORT_TIMEZONE = ZoneInfo('Asia/Kolkata')


def local_midnight(day):
    return timezone.make_aware(
        datetime.combine(day, time.min),
        REPORT_TIMEZONE,
    )


class DashboardStatsView(APIView):
    """Return current CRM counts and seven-day call activity."""

    def get(self, request):
        today = timezone.localdate(timezone.now(), REPORT_TIMEZONE)
        period_start_date = today - timedelta(days=6)
        previous_start_date = today - timedelta(days=13)
        tomorrow = today + timedelta(days=1)

        period_start = local_midnight(period_start_date)
        period_end = local_midnight(tomorrow)
        previous_start = local_midnight(previous_start_date)

        current_calls = Call.objects.filter(
            received_at__gte=period_start,
            received_at__lt=period_end,
        )
        daily_counts = {
            row['day']: row['count']
            for row in current_calls.annotate(
                day=TruncDate('received_at', tzinfo=REPORT_TIMEZONE),
            ).values('day').annotate(count=Count('id')).order_by('day')
        }
        by_day = [
            {'date': period_start_date + timedelta(days=offset),
             'count': daily_counts.get(period_start_date + timedelta(days=offset), 0)}
            for offset in range(7)
        ]

        data = {
            'summary': {
                'total_calls': Call.objects.count(),
                'total_customers': Customer.objects.count(),
                'active_pipelines': Pipeline.objects.filter(is_active=True).count(),
                'new_customers_in_period': Customer.objects.filter(
                    created_at__gte=period_start,
                    created_at__lt=period_end,
                ).count(),
            },
            'period': {
                'start_date': period_start_date.isoformat(),
                'end_date': today.isoformat(),
                'timezone': 'Asia/Kolkata',
            },
            'call_activity': {
                'total': current_calls.count(),
                'previous_period_total': Call.objects.filter(
                    received_at__gte=previous_start,
                    received_at__lt=period_start,
                ).count(),
                'by_day': by_day,
            },
            'recent_calls': Call.objects.select_related('customer')
                .prefetch_related('customer__pipelines')
                .order_by('-received_at', '-id')[:5],
        }

        serializer = DashboardStatsSerializer(data)
        return Response(serializer.data)
