import phonenumbers
from rest_framework import serializers


def normalize_phone_number(value):
    try:
        parsed_number = phonenumbers.parse(value, 'IN')
    except phonenumbers.NumberParseException as exc:
        raise serializers.ValidationError(
            'Enter a valid phone number in Indian local or international format.'
        ) from exc

    if not phonenumbers.is_valid_number(parsed_number):
        raise serializers.ValidationError(
            'Enter a valid phone number in Indian local or international format.'
        )

    return phonenumbers.format_number(
        parsed_number,
        phonenumbers.PhoneNumberFormat.E164,
    )
