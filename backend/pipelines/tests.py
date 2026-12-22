from django.test import TestCase
from rest_framework.test import APIClient

from calls.models import Call
from customers.models import Customer
from pipelines.models import CustomerPipeline, Pipeline


class PipelineAPITests(TestCase):
    url = '/api/pipelines/'

    def setUp(self):
        self.client = APIClient()

    def test_creates_pipeline_active_by_default(self):
        response = self.client.post(
            self.url,
            {'name': 'Sales', 'description': 'Sales pipeline'},
            format='json',
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['name'], 'Sales')
        self.assertEqual(response.data['description'], 'Sales pipeline')
        self.assertTrue(response.data['is_active'])

    def test_lists_pipelines(self):
        Pipeline.objects.create(name='Sales')
        Pipeline.objects.create(name='Renewals')

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual({item['name'] for item in response.data}, {'Sales', 'Renewals'})

    def test_retrieves_pipeline(self):
        pipeline = Pipeline.objects.create(name='Sales')

        response = self.client.get(f'{self.url}{pipeline.id}/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['id'], pipeline.id)
        self.assertEqual(response.data['name'], 'Sales')

    def test_fully_updates_pipeline(self):
        pipeline = Pipeline.objects.create(name='Sales')

        response = self.client.put(
            f'{self.url}{pipeline.id}/',
            {
                'name': 'Enterprise Sales',
                'description': 'Large accounts',
                'is_active': False,
            },
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['name'], 'Enterprise Sales')
        self.assertEqual(response.data['description'], 'Large accounts')
        self.assertFalse(response.data['is_active'])

    def test_partially_updates_pipeline(self):
        pipeline = Pipeline.objects.create(
            name='Sales',
            description='Current description',
            is_active=True,
        )

        response = self.client.patch(
            f'{self.url}{pipeline.id}/',
            {'is_active': False},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.data['is_active'])
        self.assertEqual(response.data['name'], 'Sales')
        self.assertEqual(response.data['description'], 'Current description')

    def test_rejects_duplicate_pipeline_name(self):
        Pipeline.objects.create(name='Sales')

        response = self.client.post(
            self.url,
            {'name': 'Sales'},
            format='json',
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('name', response.data)
        self.assertEqual(Pipeline.objects.count(), 1)

    def test_deactivation_and_reactivation_preserve_customer_association(self):
        customer = Customer.objects.create(
            full_name='Asha Rao',
            phone_number='+919876543210',
        )
        pipeline = Pipeline.objects.create(name='Sales')
        CustomerPipeline.objects.create(customer=customer, pipeline=pipeline)

        deactivate_response = self.client.patch(
            f'{self.url}{pipeline.id}/',
            {'is_active': False},
            format='json',
        )

        self.assertEqual(deactivate_response.status_code, 200)
        self.assertFalse(deactivate_response.data['is_active'])
        self.assertTrue(customer.pipelines.filter(pk=pipeline.pk).exists())

        identify_response = self.client.post(
            '/api/calls/identify/',
            {'phone_number': '9876543210'},
            format='json',
        )
        self.assertEqual(identify_response.status_code, 200)
        self.assertEqual(
            identify_response.data['customer']['pipelines'],
            ['Sales'],
        )
        self.assertEqual(Call.objects.get().customer, customer)

        reactivate_response = self.client.patch(
            f'{self.url}{pipeline.id}/',
            {'is_active': True},
            format='json',
        )
        self.assertEqual(reactivate_response.status_code, 200)
        self.assertTrue(reactivate_response.data['is_active'])
        self.assertTrue(customer.pipelines.filter(pk=pipeline.pk).exists())

    def test_prevents_deletion_when_customers_are_associated(self):
        customer = Customer.objects.create(
            full_name='Asha Rao',
            phone_number='+919876543210',
        )
        pipeline = Pipeline.objects.create(name='Sales')
        CustomerPipeline.objects.create(customer=customer, pipeline=pipeline)

        response = self.client.delete(f'{self.url}{pipeline.id}/')

        self.assertEqual(response.status_code, 400)
        self.assertIn('deactivate it instead', response.data['detail'].lower())
        self.assertTrue(Pipeline.objects.filter(pk=pipeline.pk).exists())
        self.assertTrue(
            CustomerPipeline.objects.filter(
                customer=customer,
                pipeline=pipeline,
            ).exists()
        )

    def test_deletes_pipeline_without_customers(self):
        pipeline = Pipeline.objects.create(name='Unused')

        response = self.client.delete(f'{self.url}{pipeline.id}/')

        self.assertEqual(response.status_code, 204)
        self.assertFalse(Pipeline.objects.filter(pk=pipeline.pk).exists())

    def test_customer_registration_rejects_inactive_pipeline(self):
        pipeline = Pipeline.objects.create(name='Inactive', is_active=False)

        response = self.client.post(
            '/api/customers/',
            {
                'full_name': 'Asha Rao',
                'phone_number': '9876543210',
                'pipeline_ids': [pipeline.pk],
            },
            format='json',
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('pipeline_ids', response.data)
        self.assertEqual(Customer.objects.count(), 0)
