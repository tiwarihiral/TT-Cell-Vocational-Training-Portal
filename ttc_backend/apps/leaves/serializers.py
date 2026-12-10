from rest_framework import serializers
from apps.leaves.models import LeaveRequest, LeaveNotification, LEAVE_TYPES, LEAVE_STATUSES
from apps.trainees.models import Trainee
from apps.authentication.models import User

class LeaveRequestSerializer(serializers.Serializer):
    id = serializers.CharField(read_only=True)
    trainee_id = serializers.CharField(read_only=True)
    trainee_name = serializers.SerializerMethodField()
    trainee_roll_number = serializers.SerializerMethodField()
    trainee_domain = serializers.SerializerMethodField()
    trainee_batch = serializers.SerializerMethodField()
    leave_type = serializers.ChoiceField(choices=LEAVE_TYPES)
    start_date = serializers.DateTimeField()
    end_date = serializers.DateTimeField()
    duration_type = serializers.ChoiceField(choices=['full_day', 'half_day'])
    half_day_session = serializers.ChoiceField(choices=['forenoon', 'afternoon'], required=False, allow_null=True)
    reason = serializers.CharField()
    attachment_path = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    status = serializers.ChoiceField(choices=LEAVE_STATUSES, read_only=True)
    reviewer_id = serializers.CharField(read_only=True)
    reviewer_name = serializers.SerializerMethodField()
    reviewed_at = serializers.DateTimeField(read_only=True)
    reviewer_remarks = serializers.CharField(read_only=True)
    created_at = serializers.DateTimeField(read_only=True)

    def get_trainee_name(self, obj):
        try:
            return obj.trainee_id.full_name
        except Exception:
            return "Unknown"

    def get_trainee_roll_number(self, obj):
        try:
            return obj.trainee_id.roll_number
        except Exception:
            return "N/A"

    def get_trainee_domain(self, obj):
        try:
            return obj.trainee_id.domain
        except Exception:
            return "N/A"

    def get_trainee_batch(self, obj):
        try:
            return obj.trainee_id.batch_id.batch_id
        except Exception:
            return "N/A"

    def get_reviewer_name(self, obj):
        if not obj.reviewer_id:
            return None
        try:
            reviewer = User.objects.get(id=obj.reviewer_id)
            return reviewer.full_name
        except Exception:
            return "Reviewer"

class LeaveApplySerializer(serializers.Serializer):
    leave_type = serializers.ChoiceField(choices=LEAVE_TYPES)
    start_date = serializers.DateTimeField()
    end_date = serializers.DateTimeField()
    duration_type = serializers.ChoiceField(choices=['full_day', 'half_day'], default='full_day')
    half_day_session = serializers.ChoiceField(choices=['forenoon', 'afternoon'], required=False, allow_null=True)
    reason = serializers.CharField(max_length=1000)

    def validate(self, attrs):
        start_date = attrs.get('start_date')
        end_date = attrs.get('end_date')

        # Normalize dates to start of day for range comparison
        import datetime
        start_date_normalized = datetime.datetime(start_date.year, start_date.month, start_date.day)
        end_date_normalized = datetime.datetime(end_date.year, end_date.month, end_date.day)

        if start_date_normalized > end_date_normalized:
            raise serializers.ValidationError("Start date cannot be after end date.")

        if attrs.get('duration_type') == 'half_day':
            if start_date_normalized != end_date_normalized:
                raise serializers.ValidationError("Half-day leave must start and end on the same day.")
            if not attrs.get('half_day_session'):
                raise serializers.ValidationError("Half-day session (forenoon/afternoon) is required.")
        
        return attrs

class LeaveReviewSerializer(serializers.Serializer):
    action = serializers.ChoiceField(choices=['approve', 'reject', 'request_modification'])
    remarks = serializers.CharField(required=False, max_length=1000, allow_blank=True, allow_null=True)

class LeaveNotificationSerializer(serializers.Serializer):
    id = serializers.CharField(read_only=True)
    title = serializers.CharField(read_only=True)
    message = serializers.CharField(read_only=True)
    is_read = serializers.BooleanField(read_only=True)
    created_at = serializers.DateTimeField(read_only=True)
