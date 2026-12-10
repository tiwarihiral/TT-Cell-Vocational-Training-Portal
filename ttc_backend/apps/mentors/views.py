from rest_framework.views import APIView
from rest_framework import status
from rest_framework.permissions import BasePermission
from core.responses import success_response
from core.permissions import IsAdminUser, IsAuthenticatedUser
from core.pagination import StandardPagination
from apps.mentors.models import Mentor
from apps.mentors.serializers import MentorSerializer
from apps.mentors.services import MentorService
from core.exceptions import NotFoundError, ValidationError

class IsAdminOrOwnMentor(BasePermission):
    """Allow admins, or a mentor retrieving their own record."""
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_active)

    def has_object_permission(self, request, view, obj):
        if request.user.role == 'admin':
            return True
        if request.user.role == 'mentor':
            return str(obj.m_id) == getattr(request.user, 'mentor_id', None)
        return False

class MentorListCreateView(APIView):
    """View to list mentors and create a new mentor. Restricted to Admins."""
    permission_classes = [IsAuthenticatedUser] # We will restrict POST to admin, but allow GET for other authenticated users (e.g. to list mentors for project detail/assign)
    pagination_class = StandardPagination

    def get_permissions(self):
        if self.request.method == 'GET':
            return [IsAuthenticatedUser()]
        return [IsAdminUser()]

    def get(self, request):
        q = request.query_params.get('q', '').strip()
        department = request.query_params.get('department', '').strip()
        is_active_str = request.query_params.get('is_active', 'true').lower()
        ordering = request.query_params.get('ordering', 'm_id').strip()

        query_filters = {}
        if is_active_str == 'true':
            query_filters['is_active'] = True

        if department:
            query_filters['department'] = department

        queryset = Mentor.objects(**query_filters)

        if q:
            queryset = queryset.search_text(q)

        allowed_ordering = ['m_id', '-m_id', 'first_name', '-first_name', 'department', '-department']
        if ordering not in allowed_ordering:
            ordering = 'm_id'
        queryset = queryset.order_by(ordering)

        paginator = self.pagination_class()
        page = paginator.paginate_queryset(queryset, request, view=self)
        if page is not None:
            serializer = MentorSerializer(page, many=True)
            return paginator.get_paginated_response(serializer.data)

        serializer = MentorSerializer(queryset, many=True)
        return success_response(data=serializer.data)

    def post(self, request):
        serializer = MentorSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        mentor = MentorService.create_mentor(
            actor_id=request.user.id,
            data=serializer.validated_data
        )

        return success_response(
            data=MentorSerializer(mentor).data,
            message="Mentor created successfully.",
            status_code=status.HTTP_201_CREATED
        )

class MentorDetailView(APIView):
    """View to retrieve, update, or delete a mentor."""
    permission_classes = [IsAdminOrOwnMentor]

    def get_object(self, pk):
        try:
            mentor = Mentor.objects.get(pk=pk, is_active=True)
            self.check_object_permissions(self.request, mentor)
            return mentor
        except Exception:
            raise NotFoundError("Mentor not found.")

    def get(self, request, pk):
        mentor = self.get_object(pk)
        return success_response(data=MentorSerializer(mentor).data)

    def put(self, request, pk):
        # Only admin can modify
        if request.user.role != 'admin':
            raise ValidationError("Only administrators can update mentor records.")
        
        mentor = self.get_object(pk)
        serializer = MentorSerializer(data=request.data, partial=False)
        serializer.is_valid(raise_exception=True)

        updated = MentorService.update_mentor(
            actor_id=request.user.id,
            mentor_id=pk,
            data=serializer.validated_data
        )
        return success_response(data=MentorSerializer(updated).data, message="Mentor updated successfully.")

    def patch(self, request, pk):
        # Only admin can modify
        if request.user.role != 'admin':
            raise ValidationError("Only administrators can update mentor records.")

        mentor = self.get_object(pk)
        serializer = MentorSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)

        updated = MentorService.update_mentor(
            actor_id=request.user.id,
            mentor_id=pk,
            data=serializer.validated_data
        )
        return success_response(data=MentorSerializer(updated).data, message="Mentor updated successfully.")

    def delete(self, request, pk):
        # Only admin can delete
        if request.user.role != 'admin':
            raise ValidationError("Only administrators can delete mentor records.")

        MentorService.delete_mentor(actor_id=request.user.id, mentor_id=pk)
        return success_response(message="Mentor deleted successfully.")
