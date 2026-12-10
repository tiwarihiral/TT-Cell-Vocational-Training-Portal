from rest_framework.views import APIView
from rest_framework import status
from core.responses import success_response
from core.permissions import IsAdminUser, IsAdminOrOwnActivityMonitor
from apps.activity_monitors.models import ActivityMonitor
from apps.activity_monitors.serializers import ActivityMonitorSerializer
from apps.activity_monitors.services import ActivityMonitorService
from core.exceptions import NotFoundError, ValidationError

class ActivityMonitorListCreateView(APIView):
    """View to list activity monitors and create a new activity monitor. Restricted to Admins."""
    permission_classes = [IsAdminUser]

    def get(self, request):
        is_active_str = request.query_params.get('is_active')
        query_filters = {}
        if is_active_str == 'true':
            query_filters['is_active'] = True
        elif is_active_str == 'false':
            query_filters['is_active'] = False

        queryset = ActivityMonitor.objects(**query_filters).order_by('am_id')
        serializer = ActivityMonitorSerializer(queryset, many=True)
        return success_response(data=serializer.data)

    def post(self, request):
        serializer = ActivityMonitorSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        activity_monitor = ActivityMonitorService.create_activity_monitor(
            actor_id=request.user.id,
            data=serializer.validated_data
        )

        return success_response(
            data=ActivityMonitorSerializer(activity_monitor).data,
            message="Activity Monitor created successfully.",
            status_code=status.HTTP_201_CREATED
        )

class ActivityMonitorDetailView(APIView):
    """View to retrieve, update, or delete an activity monitor."""
    permission_classes = [IsAdminOrOwnActivityMonitor]

    def get_object(self, pk):
        try:
            obj = ActivityMonitor.objects.get(pk=pk)
            self.check_object_permissions(self.request, obj)
            return obj
        except ActivityMonitor.DoesNotExist:
            raise NotFoundError("Activity Monitor not found.")

    def get(self, request, pk):
        activity_monitor = self.get_object(pk)
        return success_response(data=ActivityMonitorSerializer(activity_monitor).data)

    def put(self, request, pk):
        activity_monitor = self.get_object(pk)
        serializer = ActivityMonitorSerializer(data=request.data, partial=False)
        serializer.is_valid(raise_exception=True)

        updated = ActivityMonitorService.update_activity_monitor(
            actor_id=request.user.id,
            am_id=pk,
            data=serializer.validated_data
        )
        return success_response(
            data=ActivityMonitorSerializer(updated).data,
            message="Activity Monitor updated successfully."
        )

    def patch(self, request, pk):
        activity_monitor = self.get_object(pk)
        
        # Add support for modifying is_active directly (Deactivate/Activate)
        data = request.data.copy()
        
        # If the user is not an admin, they should not be allowed to change is_active!
        if request.user.role != 'admin' and 'is_active' in data:
            raise ValidationError("You do not have permission to change active status.")
            
        serializer = ActivityMonitorSerializer(data=data, partial=True)
        serializer.is_valid(raise_exception=True)

        # Retrieve validated data and manually append is_active if it exists in raw payload
        validated_data = serializer.validated_data
        if 'is_active' in data and request.user.role == 'admin':
            validated_data['is_active'] = bool(data['is_active'])

        updated = ActivityMonitorService.update_activity_monitor(
            actor_id=request.user.id,
            am_id=pk,
            data=validated_data
        )
        return success_response(
            data=ActivityMonitorSerializer(updated).data,
            message="Activity Monitor updated successfully."
        )

    def delete(self, request, pk):
        # Only admin can delete
        if request.user.role != 'admin':
            raise ValidationError("Only administrators can delete activity monitor records.")
        ActivityMonitorService.delete_activity_monitor(actor_id=request.user.id, am_id=pk)
        return success_response(message="Activity Monitor deleted successfully.")
