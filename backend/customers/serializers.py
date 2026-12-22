from django.db import IntegrityError, transaction
from rest_framework import serializers

from calls.phone_numbers import normalize_phone_number
from customers.models import Customer
from pipelines.models import Pipeline


class CustomerPipelineSerializer(serializers.ModelSerializer):
    class Meta:
        model = Pipeline
        fields = ['id', 'name', 'description', 'is_active']


class CustomerRegistrationSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(max_length=255, trim_whitespace=True)
    phone_number = serializers.CharField(max_length=50, trim_whitespace=True)
    email = serializers.EmailField(
        required=False,
        allow_null=True,
        allow_blank=True,
    )
    pipeline_ids = serializers.ListField(
        child=serializers.PrimaryKeyRelatedField(
            queryset=Pipeline.objects.filter(is_active=True),
        ),
        required=False,
        write_only=True,
    )
    pipelines = CustomerPipelineSerializer(many=True, read_only=True)

    class Meta:
        model = Customer
        fields = [
            'id',
            'full_name',
            'phone_number',
            'email',
            'pipeline_ids',
            'pipelines',
        ]
        read_only_fields = ['id', 'pipelines']

    def validate_phone_number(self, value):
        normalized_number = normalize_phone_number(value)
        customers = Customer.objects.filter(phone_number=normalized_number)
        if self.instance is not None:
            customers = customers.exclude(pk=self.instance.pk)
        if customers.exists():
            raise serializers.ValidationError(
                'A customer with this phone number already exists.'
            )
        return normalized_number

    def validate_pipeline_ids(self, pipelines):
        pipeline_ids = [pipeline.id for pipeline in pipelines]
        if len(pipeline_ids) != len(set(pipeline_ids)):
            raise serializers.ValidationError(
                'Each pipeline may only be selected once.'
            )
        return pipelines

    @transaction.atomic
    def create(self, validated_data):
        pipelines = validated_data.pop('pipeline_ids', [])
        try:
            # A savepoint lets a concurrent duplicate request become a clean
            # validation error while keeping the surrounding transaction usable.
            with transaction.atomic():
                customer = Customer.objects.create(**validated_data)
        except IntegrityError as exc:
            if Customer.objects.filter(
                phone_number=validated_data['phone_number'],
            ).exists():
                raise serializers.ValidationError({
                    'phone_number': 'A customer with this phone number already exists.',
                }) from exc
            raise

        if pipelines:
            customer.pipelines.set(pipelines)
        return customer

    @transaction.atomic
    def update(self, instance, validated_data):
        pipelines = validated_data.pop('pipeline_ids', serializers.empty)
        for field, value in validated_data.items():
            setattr(instance, field, value)

        try:
            with transaction.atomic():
                instance.save()
        except IntegrityError as exc:
            duplicate_phone = Customer.objects.filter(
                phone_number=instance.phone_number,
            ).exclude(pk=instance.pk)
            if duplicate_phone.exists():
                raise serializers.ValidationError({
                    'phone_number': 'A customer with this phone number already exists.',
                }) from exc
            raise

        if pipelines is not serializers.empty:
            instance.pipelines.set(pipelines)
        return instance
