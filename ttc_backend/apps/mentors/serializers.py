from rest_framework import serializers
import re
from apps.mentors.models import Mentor

class MentorSerializer(serializers.Serializer):
    m_id = serializers.CharField(read_only=True)
    first_name = serializers.CharField(required=True, max_length=100)
    last_name = serializers.CharField(required=False, allow_blank=True, max_length=100)
    phone_no = serializers.CharField(required=True)
    email = serializers.EmailField(required=True)
    department = serializers.CharField(required=True, max_length=100)
    expertise_domains = serializers.ListField(child=serializers.CharField(), required=False, default=[])
    full_name = serializers.CharField(read_only=True)
    assigned_projects_count = serializers.SerializerMethodField()

    def validate_phone_no(self, value):
        if not re.match(r'^\d{10}$', value):
            raise serializers.ValidationError("Phone number must be exactly 10 digits.")
        return value

    def get_assigned_projects_count(self, obj):
        from apps.projects.models import Project
        try:
            return Project.objects(mentor_id=obj.pk, is_active=True).count()
        except Exception:
            return 0
