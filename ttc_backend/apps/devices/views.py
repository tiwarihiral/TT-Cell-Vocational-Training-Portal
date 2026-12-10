from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from core.responses import success_response
from core.permissions import IsAuthenticatedUser, IsAdminUser
from apps.devices.models import Device, PermissionRequest
from apps.devices.serializers import DeviceSerializer
from core.exceptions import ValidationError, ConflictError, NotFoundError

class TraineeDeviceListCreateView(APIView):
    permission_classes = [IsAuthenticatedUser]

    def get(self, request):
        # List devices owned by current user
        devices = Device.objects(owner_id=request.user.id)
        serializer = DeviceSerializer(devices, many=True)
        return success_response(data=serializer.data)

    def post(self, request):
        serializer = DeviceSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        serial_num = serializer.validated_data['serial_number']
        # Check uniqueness
        if Device.objects(serial_number=serial_num).first():
            raise ConflictError("A device with this serial number is already registered.")

        # Save Device
        device = Device(
            serial_number=serial_num,
            device_type=serializer.validated_data['device_type'],
            brand=serializer.validated_data['brand'],
            model=serializer.validated_data['model'],
            owner_id=request.user.id  # References User._id
        )
        device.save()

        # Create PermissionRequest
        perm_req = PermissionRequest(
            device_id=device,
            status='Pending'
        )
        perm_req.save()

        return success_response(
            data=DeviceSerializer(device).data,
            message="Device registered successfully. Permission request is pending approval.",
            status_code=status.HTTP_201_CREATED
        )
