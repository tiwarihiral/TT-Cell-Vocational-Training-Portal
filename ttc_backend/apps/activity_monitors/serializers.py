from rest_framework import serializers
import re
from apps.activity_monitors.models import ActivityMonitor

class ActivityMonitorSerializer(serializers.Serializer):
    am_id = serializers.CharField(read_only=True)
    first_name = serializers.CharField(required=True, max_length=100)
    last_name = serializers.CharField(required=False, allow_blank=True, max_length=100)
    phone_no = serializers.CharField(required=True)
    email = serializers.EmailField(required=True)
    department = serializers.CharField(required=True, max_length=100)
    designation = serializers.CharField(required=True, max_length=100)
    is_active = serializers.BooleanField(read_only=True)
    created_at = serializers.DateTimeField(read_only=True)
    updated_at = serializers.DateTimeField(read_only=True)
    full_name = serializers.CharField(read_only=True)
    user_id = serializers.SerializerMethodField(read_only=True)

    def validate_phone_no(self, value):
        if not re.match(r'^\d{10}$', value):
            raise serializers.ValidationError("Phone number must be exactly 10 digits.")
        return value

    def get_user_id(self, obj):
        from apps.authentication.models import User
        try:
            user = User.objects(activity_monitor_id=obj.pk).first()
            return str(user.id) if user else None
        except Exception:
            return None
