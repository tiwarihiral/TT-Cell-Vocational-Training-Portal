import os
import uuid
from rest_framework.views import APIView
from rest_framework import status
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.conf import settings
from django.urls import reverse
from core.responses import success_response, error_response
from core.permissions import IsAuthenticatedUser, IsAdminUser, IsMentorUser, IsTraineeUser
from core.exceptions import ValidationError, NotFoundError, Forbidden
from apps.leaves.models import LeaveRequest, LeaveNotification
from apps.leaves.serializers import (
    LeaveRequestSerializer, LeaveApplySerializer, LeaveReviewSerializer, LeaveNotificationSerializer
)
from apps.leaves.services import LeaveService
from apps.trainees.models import Trainee
from apps.projects.models import Project, ProjectAssignment

class LeaveListCreateView(APIView):
    """View to list leave requests or apply for a leave request."""
    permission_classes = [IsAuthenticatedUser]
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def get(self, request):
        user = request.user
        query_filters = {'is_active': True}

        # Query Filters
        status_filter = request.query_params.get('status')
        if status_filter:
            query_filters['status'] = status_filter

        leave_type_filter = request.query_params.get('leave_type')
        if leave_type_filter:
            query_filters['leave_type'] = leave_type_filter

        # RBAC Filtering
        if user.role in ('admin', 'activity_monitor'):
            # Admin and Activity Monitor view all
            trainee_id = request.query_params.get('trainee_id')
            if trainee_id:
                query_filters['trainee_id'] = trainee_id
            
            batch_id = request.query_params.get('batch_id')
            if batch_id:
                # Find trainees in batch
                trainee_ids = [t.id for t in Trainee.objects(batch_id=batch_id, is_active=True)]
                query_filters['trainee_id__in'] = trainee_ids

            queryset = LeaveRequest.objects(**query_filters).order_by('-created_at')
        
        elif user.role == 'mentor':
            # Mentor views only assigned trainees
            projects = Project.objects(mentor_id=user.mentor_id, is_active=True)
            assignments = ProjectAssignment.objects(project_id__in=projects)
            assigned_trainee_ids = [a.trainee_id.id for a in assignments if a.trainee_id]

            trainee_id = request.query_params.get('trainee_id')
            if trainee_id:
                if Trainee.objects.get(pk=trainee_id).id in assigned_trainee_ids:
                    query_filters['trainee_id'] = trainee_id
                else:
                    query_filters['trainee_id__in'] = []
            else:
                query_filters['trainee_id__in'] = assigned_trainee_ids

            queryset = LeaveRequest.objects(**query_filters).order_by('-created_at')
        
        else: # trainee
            query_filters['trainee_id'] = user.trainee_id
            queryset = LeaveRequest.objects(**query_filters).order_by('-created_at')

        serializer = LeaveRequestSerializer(queryset, many=True)
        return success_response(data=serializer.data)

    def post(self, request):
        if request.user.role != 'trainee':
            raise Forbidden("Only trainees/students can apply for leaves.")

        serializer = LeaveApplySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # Handle file upload attachment
        attachment_path = None
        if 'attachment' in request.FILES:
            attachment_file = request.FILES['attachment']
            ext = os.path.splitext(attachment_file.name)[1].lower()
            if ext not in ['.pdf', '.png', '.jpg', '.jpeg']:
                raise ValidationError("Only PDF, PNG, JPG, JPEG files are allowed.")
            if attachment_file.size > 5 * 1024 * 1024:
                raise ValidationError("File size must be under 5MB.")
            
            # Save file
            media_dir = os.path.join(settings.MEDIA_ROOT, 'leaves')
            os.makedirs(media_dir, exist_ok=True)
            unique_filename = f"{uuid.uuid4()}{ext}"
            file_path = os.path.join(media_dir, unique_filename)
            
            with open(file_path, 'wb+') as destination:
                for chunk in attachment_file.chunks():
                    destination.write(chunk)
            
            attachment_path = f"/media/leaves/{unique_filename}"

        req = LeaveService.create_leave_request(
            actor_id=request.user.id,
            trainee_id=request.user.trainee_id,
            data=serializer.validated_data,
            attachment_path=attachment_path
        )

        return success_response(
            data=LeaveRequestSerializer(req).data,
            message="Leave application submitted successfully.",
            status_code=status.HTTP_201_CREATED
        )

class LeaveDetailView(APIView):
    """View to retrieve or update a leave request."""
    permission_classes = [IsAuthenticatedUser]
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def _get_object(self, pk):
        try:
            return LeaveRequest.objects.get(id=pk, is_active=True)
        except Exception:
            raise NotFoundError("Leave request not found.")

    def _check_permission(self, request, req):
        user = request.user
        if user.role in ('admin', 'activity_monitor'):
            return
        elif user.role == 'mentor':
            # Check if trainee is assigned to mentor
            projects = Project.objects(mentor_id=user.mentor_id, is_active=True)
            assignments = ProjectAssignment.objects(project_id__in=projects)
            assigned_trainee_ids = [str(a.trainee_id.id) for a in assignments if a.trainee_id]
            if str(req.trainee_id.id) not in assigned_trainee_ids:
                raise Forbidden("You are not authorized to view this request.")
        else: # trainee
            if str(req.trainee_id.id) != user.trainee_id:
                raise Forbidden("You are not authorized to view this request.")

    def get(self, request, pk):
        req = self._get_object(pk)
        self._check_permission(request, req)
        return success_response(data=LeaveRequestSerializer(req).data)

    def put(self, request, pk):
        req = self._get_object(pk)
        if request.user.role != 'trainee':
            raise Forbidden("Only trainees/students can update leave requests.")

        self._check_permission(request, req)

        serializer = LeaveApplySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        attachment_path = None
        if 'attachment' in request.FILES:
            attachment_file = request.FILES['attachment']
            ext = os.path.splitext(attachment_file.name)[1].lower()
            if ext not in ['.pdf', '.png', '.jpg', '.jpeg']:
                raise ValidationError("Only PDF, PNG, JPG, JPEG files are allowed.")
            if attachment_file.size > 5 * 1024 * 1024:
                raise ValidationError("File size must be under 5MB.")
            
            media_dir = os.path.join(settings.MEDIA_ROOT, 'leaves')
            os.makedirs(media_dir, exist_ok=True)
            unique_filename = f"{uuid.uuid4()}{ext}"
            file_path = os.path.join(media_dir, unique_filename)
            
            with open(file_path, 'wb+') as destination:
                for chunk in attachment_file.chunks():
                    destination.write(chunk)
            
            attachment_path = f"/media/leaves/{unique_filename}"

        updated = LeaveService.update_leave_request(
            actor_id=request.user.id,
            request_id=pk,
            data=serializer.validated_data,
            attachment_path=attachment_path
        )
        return success_response(data=LeaveRequestSerializer(updated).data, message="Leave request updated successfully.")

class LeaveReviewView(APIView):
    """View to review (approve/reject/needs revision) a leave request."""
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        serializer = LeaveReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        reviewed = LeaveService.review_leave_request(
            actor_id=request.user.id,
            request_id=pk,
            reviewer_id=str(request.user.id),
            action=serializer.validated_data['action'],
            remarks=serializer.validated_data.get('remarks')
        )
        return success_response(data=LeaveRequestSerializer(reviewed).data, message="Leave request reviewed successfully.")


class LeaveCancelView(APIView):
    """View to cancel a pending/needs_revision leave request."""
    permission_classes = [IsTraineeUser]

    def post(self, request, pk):
        cancelled = LeaveService.cancel_leave_request(
            actor_id=request.user.id,
            request_id=pk
        )
        return success_response(message="Leave request cancelled successfully.")

class LeaveNotificationView(APIView):
    """View to manage in-app notifications for leave actions."""
    permission_classes = [IsAuthenticatedUser]

    def get(self, request):
        queryset = LeaveNotification.objects(user_id=str(request.user.id), is_read=False).order_by('-created_at')
        serializer = LeaveNotificationSerializer(queryset, many=True)
        return success_response(data=serializer.data)

    def post(self, request):
        # Mark all as read
        LeaveNotification.objects(user_id=str(request.user.id), is_read=False).update(is_read=True)
        return success_response(message="All notifications marked as read.")
