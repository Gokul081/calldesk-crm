from django.db import transaction
from rest_framework import status, viewsets
from rest_framework.response import Response

from pipelines.models import Pipeline
from pipelines.serializers import PipelineSerializer


class PipelineViewSet(viewsets.ModelViewSet):
    queryset = Pipeline.objects.all()
    serializer_class = PipelineSerializer

    @transaction.atomic
    def destroy(self, request, *args, **kwargs):
        pipeline = self.get_object()
        pipeline = Pipeline.objects.select_for_update().get(pk=pipeline.pk)
        if pipeline.customer_links.exists():
            return Response(
                {
                    'detail': (
                        'This pipeline has associated customers and cannot be '
                        'deleted. Deactivate it instead.'
                    ),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        pipeline.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
