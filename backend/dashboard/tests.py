from datetime import datetime, time, timedelta
from unittest.mock import patch
from zoneinfo import ZoneInfo

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from calls.models import Call
from customers.models import Customer
from pipelines.models import CustomerPipeline, Pipeline


class DashboardStatsAPITests(TestCase):
    url = '/api/dashboard/stats/'
    report_timezone = ZoneInfo('Asia/Kolkata')
    fixed_now = datetime(2026, 12, 22, 12, 0, tzinfo=report_timezone)

    def setUp(self):
        self.client = APIClient()
        self.now_patch = patch('dashboard.views.timezone.now', return_value=self.fixed_now)
        self.now_patch.start()
        self.addCleanup(self.now_patch.stop)

    def local_datetime(self, day_offset=0, hour=12, minute=0):
        today = self.fixed_now.date() + timedelta(days=day_offset)
        return datetime.combine(today, time(hour, minute), self.report_timezone)

    def create_call(self, received_at, customer=None):
        call = Call.objects.create(
            phone_number=customer.phone_number if customer else '+919000000001',
            customer=customer,
            status=(
                Call.Status.EXISTING_CUSTOMER if customer
                else Call.Status.NEW_CUSTOMER
            ),
        )
        Call.objects.filter(pk=call.pk).update(received_at=received_at)
        call.refresh_from_db()
        return call

    def create_customer(self, name, phone, created_at):
        customer = Customer.objects.create(full_name=name, phone_number=phone)
        Customer.objects.filter(pk=customer.pk).update(created_at=created_at)
        customer.refresh_from_db()
        return customer

    def test_returns_all_time_counts_and_active_pipeline_count(self):
        self.create_customer(
            'Asha Rao', '+919876543210', self.local_datetime(-20),
        )
        self.create_customer(
            'Neha Shah', '+919876543211', self.local_datetime(-20),
        )
        Pipeline.objects.create(name='Sales', is_active=True)
        Pipeline.objects.create(name='Renewals', is_active=True)
        Pipeline.objects.create(name='Archived', is_active=False)
        self.create_call(self.local_datetime(-20))
        self.create_call(self.local_datetime(-1))

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['summary'], {
            'total_calls': 2,
            'total_customers': 2,
            'active_pipelines': 2,
            'new_customers_in_period': 0,
        })

    def test_new_customer_period_includes_seven_local_days_and_excludes_outside(self):
        start = self.local_datetime(-6, 0, 0)
        end_exclusive = self.local_datetime(1, 0, 0)
        self.create_customer('At start', '+919876543210', start)
        self.create_customer('Today', '+919876543211', self.local_datetime())
        self.create_customer(
            'Before start', '+919876543212', start - timedelta(microseconds=1),
        )
        self.create_customer('Tomorrow', '+919876543213', end_exclusive)

        response = self.client.get(self.url)

        self.assertEqual(response.data['summary']['new_customers_in_period'], 2)
        self.assertEqual(response.data['period'], {
            'start_date': '2026-12-16',
            'end_date': '2026-12-22',
            'timezone': 'Asia/Kolkata',
        })

    def test_groups_calls_by_india_calendar_day_including_zero_days_and_previous_period(self):
        # This instant falls on Dec 15 in UTC but Dec 16 in India.
        self.create_call(datetime(2026, 12, 15, 18, 40, tzinfo=ZoneInfo('UTC')))
        self.create_call(self.local_datetime(-4, 9))
        self.create_call(self.local_datetime(-4, 17))
        self.create_call(self.local_datetime(-7, 23, 59))

        response = self.client.get(self.url)

        activity = response.data['call_activity']
        self.assertEqual(activity['total'], 3)
        self.assertEqual(activity['previous_period_total'], 1)
        self.assertEqual(activity['by_day'], [
            {'date': '2026-12-16', 'count': 1},
            {'date': '2026-12-17', 'count': 0},
            {'date': '2026-12-18', 'count': 2},
            {'date': '2026-12-19', 'count': 0},
            {'date': '2026-12-20', 'count': 0},
            {'date': '2026-12-21', 'count': 0},
            {'date': '2026-12-22', 'count': 0},
        ])

    def test_returns_latest_five_calls_with_customer_and_current_pipeline_names(self):
        customer = Customer.objects.create(
            full_name='Asha Rao',
            phone_number='+919876543210',
            email='asha@example.com',
        )
        sales = Pipeline.objects.create(name='Sales')
        renewals = Pipeline.objects.create(name='Renewals')
        CustomerPipeline.objects.create(customer=customer, pipeline=sales)
        CustomerPipeline.objects.create(customer=customer, pipeline=renewals)

        calls = [
            self.create_call(self.local_datetime(-index, 10), customer if index == 0 else None)
            for index in range(7)
        ]

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        recent = response.data['recent_calls']
        self.assertEqual([call['id'] for call in recent], [call.id for call in calls[:5]])
        linked = next(call for call in recent if call['customer'] is not None)
        self.assertEqual(linked['customer']['id'], customer.id)
        self.assertEqual(linked['customer']['full_name'], 'Asha Rao')
        self.assertEqual(linked['customer']['phone_number'], '+919876543210')
        self.assertEqual(linked['customer']['email'], 'asha@example.com')
        self.assertCountEqual(
            linked['customer']['pipelines'],
            ['Sales', 'Renewals'],
        )
        self.assertTrue(any(call['customer'] is None for call in recent))

    def test_empty_database_returns_zero_counts_seven_empty_day_buckets_and_no_calls(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['summary'], {
            'total_calls': 0,
            'total_customers': 0,
            'active_pipelines': 0,
            'new_customers_in_period': 0,
        })
        self.assertEqual(response.data['call_activity']['total'], 0)
        self.assertEqual(response.data['call_activity']['previous_period_total'], 0)
        self.assertEqual(len(response.data['call_activity']['by_day']), 7)
        self.assertTrue(all(day['count'] == 0 for day in response.data['call_activity']['by_day']))
        self.assertEqual(response.data['recent_calls'], [])
