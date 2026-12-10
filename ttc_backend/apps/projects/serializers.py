from rest_framework import serializers
from django.core.validators import RegexValidator
from apps.projects.models import Project, PROJECT_STATUSES
from apps.trainees.serializers import TraineeSerializer

class ProjectSerializer(serializers.Serializer):
    id = serializers.CharField(read_only=True)
    project_code = serializers.CharField(
        required=True,
        max_length=20,
        validators=[RegexValidator(
            regex=r'^[a-zA-Z0-9_\-\/\\: ]{1,20}$',
            message='Project code must be 1-20 alphanumeric characters, spaces, hyphens, slashes, backslashes, or colons.'
        )]
    )
    title = serializers.CharField(required=True)
    description = serializers.CharField(required=True)
    domain = serializers.CharField(required=True)
    team = serializers.IntegerField(default=1, min_value=1)
    progress = serializers.IntegerField(default=0, min_value=0, max_value=100)
    status = serializers.ChoiceField(choices=PROJECT_STATUSES, default='planning')
    score = serializers.IntegerField(required=False, allow_null=True, min_value=0, max_value=100)
    stack = serializers.ListField(child=serializers.CharField(), required=False, default=[])
    created_by = serializers.CharField(read_only=True)
    is_archived = serializers.BooleanField(read_only=True)
    batch_id = serializers.SerializerMethodField(read_only=True)
    created_at = serializers.DateTimeField(read_only=True)
    updated_at = serializers.DateTimeField(read_only=True)
    mentor_id = serializers.CharField(required=False, allow_null=True, allow_blank=True)
    mentor = serializers.SerializerMethodField(read_only=True)
    is_overdue = serializers.SerializerMethodField(read_only=True)

    def get_is_overdue(self, obj):
        from apps.projects.models import Milestone
        import datetime
        now_utc = datetime.datetime.now(datetime.UTC).replace(tzinfo=None)
        overdue_milestones = Milestone.objects(
            project_id=obj.id,
            due_date__lt=now_utc,
            status__ne='completed'
        )
        return overdue_milestones.count() > 0

    def get_mentor(self, obj):
        try:
            if obj.mentor_id:
                from apps.mentors.serializers import MentorSerializer
                from apps.mentors.models import Mentor
                if isinstance(obj.mentor_id, Mentor):
                    mentor_obj = obj.mentor_id
                else:
                    mentor_obj = Mentor.objects.get(pk=obj.mentor_id)
                if mentor_obj and getattr(mentor_obj, 'is_active', True):
                    return MentorSerializer(mentor_obj).data
        except Exception:
            return None
        return None

    def get_batch_id(self, obj):
        try:
            if obj.batch_id:
                from apps.trainees.models import Batch
                if isinstance(obj.batch_id, Batch):
                    return obj.batch_id.batch_id
                else:
                    batch_obj = Batch.objects.get(pk=obj.batch_id)
                    return batch_obj.batch_id
        except Exception:
            return None
        return None

class ProjectAssignSerializer(serializers.Serializer):
    student_ids = serializers.ListField(child=serializers.CharField(), required=False)
    trainee_ids = serializers.ListField(child=serializers.CharField(), required=False)
    student_id = serializers.CharField(required=False)
    trainee_id = serializers.CharField(required=False)
    deadline_override = serializers.DateTimeField(required=False, allow_null=True)

    def validate(self, data):
        # Merge student_ids and trainee_ids for full compatibility
        trainee_ids = data.get('trainee_ids', [])
        student_ids = data.get('student_ids', [])
        
        if 'trainee_id' in data:
            trainee_ids.append(data['trainee_id'])
        if 'student_id' in data:
            student_ids.append(data['student_id'])
            
        combined_ids = list(set(trainee_ids + student_ids))
        if not combined_ids:
            raise serializers.ValidationError("At least one trainee/student ID must be specified.")
            
        data['resolved_trainee_ids'] = combined_ids
        return data

class ProjectAssignmentListSerializer(serializers.Serializer):
    id = serializers.SerializerMethodField()
    trainee = serializers.SerializerMethodField(read_only=True)
    deadline_override = serializers.DateTimeField(allow_null=True)
    is_leader = serializers.BooleanField()
    laptop_permission = serializers.SerializerMethodField()
    mobile_permission = serializers.SerializerMethodField()
    devices = serializers.SerializerMethodField()

    def get_id(self, obj):
        return str(obj.id)

    def get_trainee(self, obj):
        try:
            if obj.trainee_id:
                from apps.trainees.serializers import TraineeSerializer
                from apps.trainees.models import Trainee
                if isinstance(obj.trainee_id, Trainee):
                    trainee_obj = obj.trainee_id
                else:
                    trainee_obj = Trainee.objects.get(pk=obj.trainee_id)
                return TraineeSerializer(trainee_obj).data
        except Exception:
            return None
        return None

    def _get_user_for_assignment(self, obj):
        trainee = obj.trainee_id
        if not trainee:
            return None
        from apps.authentication.models import User
        return User.objects(trainee_id=str(trainee.id), is_active=True).first()

    def _get_device_permission(self, obj, device_type):
        user = self._get_user_for_assignment(obj)
        if not user:
            return 'not_allowed'
        from apps.devices.models import Device, PermissionRequest
        device = Device.objects(owner_id=user.id, device_type=device_type).first()
        if not device:
            return 'not_allowed'
        req = PermissionRequest.objects(device_id=device.id).first()
        if not req:
            return 'not_allowed'
        if req.status == 'Approved':
            return 'allowed'
        elif req.status == 'Pending':
            return 'pending'
        return 'not_allowed'

    def get_laptop_permission(self, obj):
        return self._get_device_permission(obj, 'Laptop')

    def get_mobile_permission(self, obj):
        return self._get_device_permission(obj, 'Mobile')

    def get_devices(self, obj):
        user = self._get_user_for_assignment(obj)
        if not user:
            return []
        from apps.devices.models import Device, PermissionRequest
        devices = Device.objects(owner_id=user.id)
        res = []
        for dev in devices:
            req = PermissionRequest.objects(device_id=dev.id).first()
            res.append({
                "id": str(dev.id),
                "device_type": dev.device_type,
                "brand": dev.brand,
                "model": dev.model,
                "serial_number": dev.serial_number,
                "status": dev.status,
                "permission_status": req.status if req else 'Pending'
            })
        return res

class MilestoneSerializer(serializers.Serializer):
    id = serializers.CharField(read_only=True)
    title = serializers.CharField(required=True, max_length=200)
    description = serializers.CharField(required=False, allow_blank=True, max_length=1000)
    due_date = serializers.DateTimeField(required=False, allow_null=True)
    status = serializers.ChoiceField(choices=['pending', 'in_progress', 'pending_verification', 'completed', 'overdue'], default='pending')
    progress = serializers.IntegerField(default=0, min_value=0, max_value=100)
    feedback = serializers.CharField(required=False, allow_blank=True, max_length=1000)

class ProjectMessageSerializer(serializers.Serializer):
    id = serializers.CharField(read_only=True)
    sender_id = serializers.CharField(read_only=True)
    sender_name = serializers.CharField(read_only=True)
    sender_role = serializers.CharField(read_only=True)
    message = serializers.CharField(required=True, max_length=2000)
    created_at = serializers.DateTimeField(read_only=True)

