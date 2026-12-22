from datetime import timedelta

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from customers.models import Customer
from pipelines.models import Pipeline


class CustomerRegistrationAPITests(TestCase):
    url = '/api/customers/'

    def setUp(self):
        self.client = APIClient()

    def test_registers_customer_and_normalizes_phone_number(self):
        response = self.client.post(
            self.url,
            {
                'full_name': 'Asha Rao',
                'phone_number': '9876543210',
                'email': 'asha@example.com',
            },
            format='json',
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['full_name'], 'Asha Rao')
        self.assertEqual(response.data['phone_number'], '+919876543210')
        self.assertEqual(response.data['email'], 'asha@example.com')
        self.assertEqual(response.data['pipelines'], [])
        self.assertTrue(Customer.objects.filter(
            id=response.data['id'],
            phone_number='+919876543210',
        ).exists())

    def test_rejects_invalid_phone_number(self):
        response = self.client.post(
            self.url,
            {'full_name': 'Asha Rao', 'phone_number': '12345'},
            format='json',
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('phone_number', response.data)
        self.assertEqual(Customer.objects.count(), 0)

    def test_rejects_blank_full_name(self):
        response = self.client.post(
            self.url,
            {'full_name': '   ', 'phone_number': '9876543210'},
            format='json',
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('full_name', response.data)
        self.assertEqual(Customer.objects.count(), 0)

    def test_rejects_duplicate_phone_number_after_normalization(self):
        Customer.objects.create(
            full_name='Existing Customer',
            phone_number='+919876543210',
        )

        response = self.client.post(
            self.url,
            {'full_name': 'Asha Rao', 'phone_number': '9876543210'},
            format='json',
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('phone_number', response.data)
        self.assertEqual(Customer.objects.count(), 1)

    def test_registers_customer_without_optional_pipelines_or_email(self):
        response = self.client.post(
            self.url,
            {'full_name': 'Asha Rao', 'phone_number': '+91 98765 43210'},
            format='json',
        )

        self.assertEqual(response.status_code, 201)
        self.assertIsNone(response.data['email'])
        self.assertEqual(response.data['pipelines'], [])

    def test_associates_multiple_active_pipelines(self):
        sales = Pipeline.objects.create(name='Sales')
        renewals = Pipeline.objects.create(name='Renewals')

        response = self.client.post(
            self.url,
            {
                'full_name': 'Asha Rao',
                'phone_number': '9876543210',
                'pipeline_ids': [sales.id, renewals.id],
            },
            format='json',
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(
            {pipeline['name'] for pipeline in response.data['pipelines']},
            {'Sales', 'Renewals'},
        )
        customer = Customer.objects.get(id=response.data['id'])
        self.assertCountEqual(
            list(customer.pipelines.values_list('id', flat=True)),
            [sales.id, renewals.id],
        )

    def test_rejects_inactive_or_unknown_pipelines(self):
        inactive_pipeline = Pipeline.objects.create(
            name='Inactive',
            is_active=False,
        )

        response = self.client.post(
            self.url,
            {
                'full_name': 'Asha Rao',
                'phone_number': '9876543210',
                'pipeline_ids': [inactive_pipeline.id],
            },
            format='json',
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('pipeline_ids', response.data)
        self.assertEqual(Customer.objects.count(), 0)

    def test_lists_customers_with_pipeline_details_newest_first(self):
        older = Customer.objects.create(
            full_name='Older Customer',
            phone_number='+919876543210',
        )
        newer = Customer.objects.create(
            full_name='Newer Customer',
            phone_number='+919123456789',
        )
        sales = Pipeline.objects.create(name='Sales')
        newer.pipelines.add(sales)
        Customer.objects.filter(pk=older.pk).update(
            created_at=timezone.now() - timedelta(days=1),
        )

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual([item['id'] for item in response.data], [newer.id, older.id])
        self.assertEqual(response.data[0]['pipelines'][0]['name'], 'Sales')

    def test_searches_customers_by_name_case_insensitively(self):
        matching = Customer.objects.create(
            full_name='Rahul Sharma',
            phone_number='+919876543210',
        )
        Customer.objects.create(
            full_name='Asha Rao',
            phone_number='+919123456789',
        )

        response = self.client.get(self.url, {'search': 'rahUL'})

        self.assertEqual(response.status_code, 200)
        self.assertEqual([item['id'] for item in response.data], [matching.id])

    def test_searches_customers_by_phone_number(self):
        matching = Customer.objects.create(
            full_name='Rahul Sharma',
            phone_number='+919876543210',
        )
        Customer.objects.create(
            full_name='Asha Rao',
            phone_number='+919123456789',
        )

        response = self.client.get(self.url, {'search': '9876543210'})

        self.assertEqual(response.status_code, 200)
        self.assertEqual([item['id'] for item in response.data], [matching.id])

    def test_retrieves_customer_and_returns_404_for_unknown_id(self):
        customer = Customer.objects.create(
            full_name='Rahul Sharma',
            phone_number='+919876543210',
        )

        response = self.client.get(f'{self.url}{customer.id}/')
        missing_response = self.client.get(f'{self.url}99999/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['id'], customer.id)
        self.assertEqual(response.data['full_name'], 'Rahul Sharma')
        self.assertEqual(missing_response.status_code, 404)

    def test_patch_updates_only_supplied_fields_and_preserves_pipelines(self):
        customer = Customer.objects.create(
            full_name='Rahul Sharma',
            phone_number='+919876543210',
            email='rahul@example.com',
        )
        sales = Pipeline.objects.create(name='Sales')
        customer.pipelines.add(sales)

        response = self.client.patch(
            f'{self.url}{customer.id}/',
            {'full_name': 'Rahul S.'},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['full_name'], 'Rahul S.')
        self.assertEqual(response.data['phone_number'], '+919876543210')
        self.assertEqual(response.data['email'], 'rahul@example.com')
        self.assertEqual([item['id'] for item in response.data['pipelines']], [sales.id])

    def test_patch_can_replace_pipeline_associations(self):
        customer = Customer.objects.create(
            full_name='Rahul Sharma',
            phone_number='+919876543210',
        )
        sales = Pipeline.objects.create(name='Sales')
        renewals = Pipeline.objects.create(name='Renewals')
        customer.pipelines.add(sales)

        response = self.client.patch(
            f'{self.url}{customer.id}/',
            {'pipeline_ids': [renewals.id]},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual([item['id'] for item in response.data['pipelines']], [renewals.id])

    def test_rejects_phone_number_used_by_another_customer(self):
        current = Customer.objects.create(
            full_name='Rahul Sharma',
            phone_number='+919876543210',
        )
        Customer.objects.create(
            full_name='Asha Rao',
            phone_number='+919123456789',
        )

        response = self.client.patch(
            f'{self.url}{current.id}/',
            {'phone_number': '9123456789'},
            format='json',
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('phone_number', response.data)

    def test_allows_customer_to_keep_own_phone_number(self):
        customer = Customer.objects.create(
            full_name='Rahul Sharma',
            phone_number='+919876543210',
        )

        response = self.client.patch(
            f'{self.url}{customer.id}/',
            {'phone_number': '9876543210'},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['phone_number'], '+919876543210')

    def test_put_requires_full_name_and_phone_number(self):
        customer = Customer.objects.create(
            full_name='Rahul Sharma',
            phone_number='+919876543210',
        )

        response = self.client.put(
            f'{self.url}{customer.id}/',
            {'full_name': 'Rahul S.'},
            format='json',
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('phone_number', response.data)

    def test_put_updates_customer_details(self):
        customer = Customer.objects.create(
            full_name='Rahul Sharma',
            phone_number='+919876543210',
            email='old@example.com',
        )
        sales = Pipeline.objects.create(name='Sales')
        customer.pipelines.add(sales)

        response = self.client.put(
            f'{self.url}{customer.id}/',
            {
                'full_name': 'Rahul S.',
                'phone_number': '+91 91234 56789',
                'email': 'rahul@example.com',
            },
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['full_name'], 'Rahul S.')
        self.assertEqual(response.data['phone_number'], '+919123456789')
        self.assertEqual(response.data['email'], 'rahul@example.com')
        self.assertEqual([item['id'] for item in response.data['pipelines']], [sales.id])
