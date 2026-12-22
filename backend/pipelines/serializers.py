from rest_framework import serializers
from rest_framework.validators import UniqueValidator

from pipelines.models import Pipeline


class PipelineSerializer(serializers.ModelSerializer):
    name = serializers.CharField(
        max_length=150,
        trim_whitespace=True,
        validators=[
            UniqueValidator(
                queryset=Pipeline.objects.all(),
                message='A pipeline with this name already exists.',
            ),
        ],
    )
    description = serializers.CharField(required=False, allow_blank=True)
    is_active = serializers.BooleanField(required=False)

    class Meta:
        model = Pipeline
        fields = ['id', 'name', 'description', 'is_active', 'created_at']
        read_only_fields = ['id', 'created_at']

    def validate(self, attrs):
        if self.instance is not None and not self.partial:
            required_fields = {'name', 'description', 'is_active'}
            missing_fields = required_fields - attrs.keys()
            if missing_fields:
                raise serializers.ValidationError({
                    field: 'This field is required for a full update.'
                    for field in sorted(missing_fields)
                })
        return attrs
