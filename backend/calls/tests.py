from datetime import date, datetime, time

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from calls.models import Call
from customers.models import Customer
from pipelines.models import CustomerPipeline, Pipeline


class IdentifyCallAPITests(TestCase):
    url = '/api/calls/identify/'

    def setUp(self):
        self.client = APIClient()

    def test_identifies_existing_customer_and_creates_linked_call(self):
        customer = Customer.objects.create(
            full_name='Asha Rao',
            phone_number='+919876543210',
            email='asha@example.com',
        )

        response = self.client.post(
            self.url,
            {'phone_number': '9876543210'},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['status'], Call.Status.EXISTING_CUSTOMER)
        self.assertEqual(response.data['phone_number'], '+919876543210')
        self.assertEqual(response.data['customer']['id'], customer.id)
        self.assertEqual(response.data['customer']['full_name'], 'Asha Rao')
        self.assertEqual(response.data['customer']['email'], 'asha@example.com')
        self.assertEqual(response.data['customer']['pipelines'], [])

        call = Call.objects.get()
        self.assertEqual(call.customer, customer)
        self.assertEqual(call.status, Call.Status.EXISTING_CUSTOMER)
        self.assertEqual(call.phone_number, '+919876543210')

    def test_identifies_new_customer_and_creates_unlinked_call(self):
        response = self.client.post(
            self.url,
            {'phone_number': '9876543210'},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, {
            'status': Call.Status.NEW_CUSTOMER,
            'phone_number': '+919876543210',
            'customer': None,
        })
        call = Call.objects.get()
        self.assertIsNone(call.customer)
        self.assertEqual(call.status, Call.Status.NEW_CUSTOMER)

    def test_rejects_invalid_phone_number_without_creating_call(self):
        response = self.client.post(
            self.url,
            {'phone_number': '12345'},
            format='json',
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('phone_number', response.data)
        self.assertEqual(Call.objects.count(), 0)

    def test_returns_all_customer_pipelines(self):
        customer = Customer.objects.create(
            full_name='Asha Rao',
            phone_number='+919876543210',
        )
        pipelines = [
            Pipeline.objects.create(name='Sales'),
            Pipeline.objects.create(name='Renewals'),
        ]
        CustomerPipeline.objects.bulk_create([
            CustomerPipeline(customer=customer, pipeline=pipeline)
            for pipeline in pipelines
        ])

        response = self.client.post(
            self.url,
            {'phone_number': '+91 98765 43210'},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        self.assertCountEqual(
            response.data['customer']['pipelines'],
            ['Sales', 'Renewals'],
        )
        self.assertEqual(Call.objects.count(), 1)


class CallHistoryAPITests(TestCase):
    url = '/api/calls/'

    def setUp(self):
        self.client = APIClient()

    def create_call(self, status, phone_number, customer=None, received_at=None):
        call = Call.objects.create(
            status=status,
            phone_number=phone_number,
            customer=customer,
        )
        if received_at is not None:
            Call.objects.filter(pk=call.pk).update(received_at=received_at)
            call.refresh_from_db()
        return call

    def aware_datetime(self, day, hour=12, minute=0, second=0):
        current_timezone = timezone.get_current_timezone()
        return timezone.make_aware(
            datetime.combine(day, time(hour, minute, second)),
            current_timezone,
        )

    def test_lists_call_history(self):
        existing_call = self.create_call(
            Call.Status.EXISTING_CUSTOMER,
            '+919876543210',
        )
        new_call = self.create_call(
            Call.Status.NEW_CUSTOMER,
            '+919123456789',
        )

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 2)
        self.assertEqual(
            {item['id'] for item in response.data},
            {existing_call.id, new_call.id},
        )
        self.assertIn('received_at', response.data[0])

    def test_retrieves_one_call(self):
        call = self.create_call(Call.Status.NEW_CUSTOMER, '+919876543210')

        response = self.client.get(f'{self.url}{call.id}/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['id'], call.id)
        self.assertEqual(response.data['phone_number'], '+919876543210')

    def test_returns_linked_customer_details(self):
        customer = Customer.objects.create(
            full_name='Asha Rao',
            phone_number='+919876543210',
            email='asha@example.com',
        )
        call = self.create_call(
            Call.Status.EXISTING_CUSTOMER,
            customer.phone_number,
            customer=customer,
        )

        response = self.client.get(f'{self.url}{call.id}/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['customer'], {
            'id': customer.id,
            'full_name': 'Asha Rao',
            'phone_number': '+919876543210',
            'email': 'asha@example.com',
        })

    def test_returns_null_customer_for_new_caller(self):
        call = self.create_call(Call.Status.NEW_CUSTOMER, '+919876543210')

        response = self.client.get(f'{self.url}{call.id}/')

        self.assertEqual(response.status_code, 200)
        self.assertIsNone(response.data['customer'])

    def test_filters_by_status(self):
        existing_call = self.create_call(
            Call.Status.EXISTING_CUSTOMER,
            '+919876543210',
        )
        self.create_call(Call.Status.NEW_CUSTOMER, '+919123456789')

        response = self.client.get(self.url, {'status': 'existing_customer'})

        self.assertEqual(response.status_code, 200)
        self.assertEqual([item['id'] for item in response.data], [existing_call.id])

    def test_searches_by_phone_number(self):
        matching_call = self.create_call(
            Call.Status.NEW_CUSTOMER,
            '+919876543210',
        )
        self.create_call(Call.Status.NEW_CUSTOMER, '+919123456789')

        response = self.client.get(self.url, {'search': '9876543210'})

        self.assertEqual(response.status_code, 200)
        self.assertEqual([item['id'] for item in response.data], [matching_call.id])

    def test_filters_from_start_date_inclusive(self):
        day_before = date(2025, 4, 9)
        start_day = date(2025, 4, 10)
        day_after = date(2025, 4, 11)
        self.create_call(
            Call.Status.NEW_CUSTOMER,
            '+919000000001',
            received_at=self.aware_datetime(day_before, 23, 59, 59),
        )
        start_call = self.create_call(
            Call.Status.NEW_CUSTOMER,
            '+919000000002',
            received_at=self.aware_datetime(start_day, 0, 0, 0),
        )
        after_call = self.create_call(
            Call.Status.NEW_CUSTOMER,
            '+919000000003',
            received_at=self.aware_datetime(day_after),
        )

        response = self.client.get(self.url, {'start_date': '2025-04-10'})

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            {item['id'] for item in response.data},
            {start_call.id, after_call.id},
        )

    def test_filters_through_end_date_inclusive(self):
        end_day = date(2025, 4, 10)
        before_call = self.create_call(
            Call.Status.NEW_CUSTOMER,
            '+919000000001',
            received_at=self.aware_datetime(date(2025, 4, 9)),
        )
        end_call = self.create_call(
            Call.Status.NEW_CUSTOMER,
            '+919000000002',
            received_at=self.aware_datetime(end_day, 23, 59, 59),
        )
        self.create_call(
            Call.Status.NEW_CUSTOMER,
            '+919000000003',
            received_at=self.aware_datetime(date(2025, 4, 11)),
        )

        response = self.client.get(self.url, {'end_date': '2025-04-10'})

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            {item['id'] for item in response.data},
            {before_call.id, end_call.id},
        )

    def test_filters_inclusive_combined_date_range(self):
        self.create_call(
            Call.Status.NEW_CUSTOMER,
            '+919000000001',
            received_at=self.aware_datetime(date(2025, 4, 9)),
        )
        start_call = self.create_call(
            Call.Status.NEW_CUSTOMER,
            '+919000000002',
            received_at=self.aware_datetime(date(2025, 4, 10), 0, 0, 0),
        )
        end_call = self.create_call(
            Call.Status.NEW_CUSTOMER,
            '+919000000003',
            received_at=self.aware_datetime(date(2025, 4, 11), 23, 59, 59),
        )
        self.create_call(
            Call.Status.NEW_CUSTOMER,
            '+919000000004',
            received_at=self.aware_datetime(date(2025, 4, 12)),
        )

        response = self.client.get(
            self.url,
            {'start_date': '2025-04-10', 'end_date': '2025-04-11'},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            {item['id'] for item in response.data},
            {start_call.id, end_call.id},
        )

    def test_rejects_invalid_date_format(self):
        response = self.client.get(self.url, {'start_date': '10-04-2025'})

        self.assertEqual(response.status_code, 400)
        self.assertIn('start_date', response.data)

    def test_rejects_start_date_after_end_date(self):
        response = self.client.get(
            self.url,
            {'start_date': '2025-04-11', 'end_date': '2025-04-10'},
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('start_date', response.data)

    def test_combines_status_and_date_filters(self):
        match = self.create_call(
            Call.Status.NEW_CUSTOMER,
            '+919000000001',
            received_at=self.aware_datetime(date(2025, 4, 10)),
        )
        self.create_call(
            Call.Status.EXISTING_CUSTOMER,
            '+919000000002',
            received_at=self.aware_datetime(date(2025, 4, 10)),
        )
        self.create_call(
            Call.Status.NEW_CUSTOMER,
            '+919000000003',
            received_at=self.aware_datetime(date(2025, 4, 12)),
        )

        response = self.client.get(
            self.url,
            {'status': 'new_customer', 'start_date': '2025-04-10', 'end_date': '2025-04-10'},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual([item['id'] for item in response.data], [match.id])

    def test_orders_newest_calls_first(self):
        older = self.create_call(
            Call.Status.NEW_CUSTOMER,
            '+919000000001',
            received_at=self.aware_datetime(date(2025, 4, 10), 10),
        )
        newer = self.create_call(
            Call.Status.NEW_CUSTOMER,
            '+919000000002',
            received_at=self.aware_datetime(date(2025, 4, 10), 11),
        )

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            [item['id'] for item in response.data],
            [newer.id, older.id],
        )
