from rest_framework import serializers
from apps.devices.models import Device, PermissionRequest

class DeviceSerializer(serializers.Serializer):
    id = serializers.CharField(read_only=True)
    serial_number = serializers.CharField(required=True, max_length=100)
    device_type = serializers.ChoiceField(choices=['Laptop', 'Mobile'], required=True)
    brand = serializers.CharField(required=True, max_length=100)
    model = serializers.CharField(required=True, max_length=100)
    status = serializers.CharField(read_only=True)
    permission_status = serializers.SerializerMethodField(read_only=True)
    created_at = serializers.DateTimeField(read_only=True)

    def get_permission_status(self, obj):
        req = PermissionRequest.objects(device_id=obj.id).first()
        return req.status if req else 'Pending'
