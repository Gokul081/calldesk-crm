from rest_framework import serializers

from calls.models import Call
from customers.models import Customer
from pipelines.models import Pipeline


class DashboardSummarySerializer(serializers.Serializer):
    total_calls = serializers.IntegerField()
    total_customers = serializers.IntegerField()
    active_pipelines = serializers.IntegerField()
    new_customers_in_period = serializers.IntegerField()


class DashboardDaySerializer(serializers.Serializer):
    date = serializers.DateField()
    count = serializers.IntegerField()


class DashboardCallActivitySerializer(serializers.Serializer):
    total = serializers.IntegerField()
    previous_period_total = serializers.IntegerField()
    by_day = DashboardDaySerializer(many=True)


class DashboardCustomerSerializer(serializers.ModelSerializer):
    pipelines = serializers.SerializerMethodField()

    class Meta:
        model = Customer
        fields = ['id', 'full_name', 'phone_number', 'email', 'pipelines']

    def get_pipelines(self, customer):
        # The view prefetches this relation, so iterating it does not issue
        # one additional query per recent call.
        return [pipeline.name for pipeline in customer.pipelines.all()]


class DashboardRecentCallSerializer(serializers.ModelSerializer):
    customer = DashboardCustomerSerializer(allow_null=True, read_only=True)

    class Meta:
        model = Call
        fields = ['id', 'phone_number', 'status', 'received_at', 'customer']


class DashboardStatsSerializer(serializers.Serializer):
    summary = DashboardSummarySerializer()
    period = serializers.DictField(child=serializers.CharField())
    call_activity = DashboardCallActivitySerializer()
    recent_calls = DashboardRecentCallSerializer(many=True)
