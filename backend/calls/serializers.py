from rest_framework import serializers
from rest_framework.exceptions import ValidationError

from calls.models import Call
from calls.phone_numbers import normalize_phone_number


class IdentifyCallRequestSerializer(serializers.Serializer):
    phone_number = serializers.CharField(max_length=50, trim_whitespace=True)

    def validate_phone_number(self, value):
        return normalize_phone_number(value)


class IdentifiedCustomerSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    full_name = serializers.CharField()
    phone_number = serializers.CharField()
    email = serializers.EmailField(allow_null=True, allow_blank=True)
    pipelines = serializers.ListField(child=serializers.CharField())


class IdentifyCallResponseSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Call.Status.choices)
    phone_number = serializers.CharField()
    customer = IdentifiedCustomerSerializer(allow_null=True)


class CallHistoryCustomerSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    full_name = serializers.CharField()
    phone_number = serializers.CharField()
    email = serializers.EmailField(allow_null=True, allow_blank=True)


class CallHistorySerializer(serializers.ModelSerializer):
    customer = CallHistoryCustomerSerializer(read_only=True, allow_null=True)

    class Meta:
        model = Call
        fields = ['id', 'phone_number', 'status', 'received_at', 'customer']


class CallHistoryQuerySerializer(serializers.Serializer):
    status = serializers.ChoiceField(
        choices=Call.Status.choices,
        required=False,
    )
    search = serializers.CharField(required=False, allow_blank=True, max_length=50)
    start_date = serializers.DateField(
        required=False,
        input_formats=['%Y-%m-%d'],
    )
    end_date = serializers.DateField(
        required=False,
        input_formats=['%Y-%m-%d'],
    )
    ordering = serializers.ChoiceField(
        choices=[
            '-received_at',
            'received_at',
            'phone_number',
            '-phone_number',
            'status',
            '-status',
        ],
        required=False,
    )

    def validate_search(self, value):
        value = value.strip()
        if not value:
            return value
        try:
            return normalize_phone_number(value)
        except ValidationError:
            # Preserve partial-number search while ignoring common formatting.
            normalized_partial = ''.join(
                character
                for character in value
                if character.isdigit() or character == '+'
            )
            return normalized_partial or value

    def validate(self, attrs):
        start_date = attrs.get('start_date')
        end_date = attrs.get('end_date')
        if start_date and end_date and start_date > end_date:
            raise serializers.ValidationError({
                'start_date': 'Start date must be on or before end date.',
            })
        return attrs
