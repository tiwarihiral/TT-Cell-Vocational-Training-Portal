from rest_framework.views import APIView
from rest_framework import status
from rest_framework.exceptions import PermissionDenied
from core.responses import success_response, error_response
from core.permissions import IsAdminUser, IsAuthenticatedUser, IsMentorUser, IsTraineeUser, IsActivityMonitorUser
from core.pagination import StandardPagination
from apps.projects.models import Project
from apps.projects.serializers import (
    ProjectSerializer, ProjectAssignSerializer, ProjectAssignmentListSerializer,
    MilestoneSerializer, ProjectMessageSerializer
)
from apps.projects.services import ProjectService
from core.exceptions import ValidationError, NotFoundError

class TraineeProjectStatusUpdateView(APIView):
    """View to allow a project leader (trainee) to update their project status."""
    permission_classes = [IsTraineeUser]

    def patch(self, request, pk):
        status_val = request.data.get('status')
        if not status_val:
            raise ValidationError("Status is required.")
        
        updated = ProjectService.update_project_status_by_trainee(
            trainee_id=request.user.trainee_id,
            project_id=pk,
            new_status=status_val
        )
        return success_response(data=ProjectSerializer(updated).data, message="Project status updated successfully.")

class ProjectListCreateView(APIView):
    """View to list projects (paginated & filtered) and create a project."""
    permission_classes = [IsAdminUser | IsMentorUser | IsActivityMonitorUser]
    pagination_class = StandardPagination

    def get(self, request):
        q = request.query_params.get('q', '').strip()
        domain = request.query_params.get('domain', '').strip()
        status_filter = request.query_params.get('status', '').strip()
        is_archived_str = request.query_params.get('is_archived', 'false').lower()
        batch_id = request.query_params.get('batch_id', '').strip()
        ordering = request.query_params.get('ordering', '-created_at').strip()

        # Build filter query
        query_filters = {}
        if is_archived_str == 'true':
            query_filters['is_archived'] = True
        elif is_archived_str == 'false':
            query_filters['is_archived'] = False

        if domain:
            query_filters['domain'] = domain
        if status_filter:
            query_filters['status'] = status_filter

        query_filters['is_active'] = True
        queryset = Project.objects(**query_filters)

        if request.user.role == 'mentor':
            queryset = queryset.filter(mentor_id=request.user.mentor_id)

        # Batch filtering
        if not batch_id:
            from apps.authentication.models import PortalSettings
            settings = PortalSettings.objects.first()
            if settings and settings.batch_identifier:
                batch_id = settings.batch_identifier

        if batch_id and batch_id != 'all':
            from apps.trainees.models import Batch
            try:
                batch_obj = Batch.objects.get(batch_id=batch_id)
                queryset = queryset.filter(batch_id=batch_obj)
            except Batch.DoesNotExist:
                # If batch doesn't exist, return empty queryset
                queryset = queryset.filter(id=None)

        # Full-text search
        if q:
            queryset = queryset.search_text(q)

        # Ordering
        allowed_ordering = ['title', '-title', 'project_code', '-project_code', 'created_at', '-created_at']
        if ordering not in allowed_ordering:
            ordering = '-created_at'
        queryset = queryset.order_by(ordering)

        # Paginate
        paginator = self.pagination_class()
        page = paginator.paginate_queryset(queryset, request, view=self)
        if page is not None:
            serializer = ProjectSerializer(page, many=True)
            return paginator.get_paginated_response(serializer.data)

        serializer = ProjectSerializer(queryset, many=True)
        return success_response(data=serializer.data)

    def post(self, request):
        if request.user.role != 'admin':
            raise PermissionDenied("Only administrators can create projects.")
        serializer = ProjectSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        project = ProjectService.create_project(
            actor_id=request.user.id,
            data=serializer.validated_data
        )

        output_data = ProjectSerializer(project).data
        return success_response(
            data=output_data,
            message="Project created successfully.",
            status_code=status.HTTP_201_CREATED
        )

class ProjectDetailView(APIView):
    """View to retrieve, update, or delete a project."""
    
    def get_permissions(self):
        if self.request.method == 'GET':
            from core.permissions import IsAuthenticatedUser
            return [IsAuthenticatedUser()]
        from core.permissions import IsAdminUser
        return [IsAdminUser()]

    def get_object(self, pk):
        try:
            return Project.objects.get(id=pk, is_active=True)
        except Exception:
            raise NotFoundError("Project not found.")

    def get(self, request, pk):
        project = self.get_object(pk)
        
        if request.user.role == 'trainee':
            from apps.projects.models import ProjectAssignment
            from apps.trainees.models import Trainee
            try:
                trainee = Trainee.objects.get(pk=request.user.trainee_id)
                assigned = ProjectAssignment.objects(project_id=pk, trainee_id=trainee).first()
                if not assigned:
                    raise PermissionDenied("You are not assigned to this project.")
            except Exception:
                raise PermissionDenied("You are not assigned to this project.")
        elif request.user.role == 'mentor':
            if not project.mentor_id or str(project.mentor_id.id if hasattr(project.mentor_id, 'id') else project.mentor_id) != request.user.mentor_id:
                raise PermissionDenied("You are not assigned as the mentor for this project.")
                
        serializer = ProjectSerializer(project)
        return success_response(data=serializer.data)

    def put(self, request, pk):
        project = self.get_object(pk)
        serializer = ProjectSerializer(data=request.data, partial=False)
        serializer.is_valid(raise_exception=True)

        updated = ProjectService.update_project(
            actor_id=request.user.id,
            project_id=pk,
            data=serializer.validated_data
        )
        return success_response(data=ProjectSerializer(updated).data, message="Project updated successfully.")

    def patch(self, request, pk):
        project = self.get_object(pk)
        serializer = ProjectSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)

        updated = ProjectService.update_project(
            actor_id=request.user.id,
            project_id=pk,
            data=serializer.validated_data
        )
        return success_response(data=ProjectSerializer(updated).data, message="Project partially updated successfully.")

    def delete(self, request, pk):
        # We don't hard delete; we soft-delete
        project = self.get_object(pk)
        project.soft_delete()
        
        # Soft delete triggers cascade deletes on assignments automatically if needed
        # Or we do it manually. Let's keep assignments unless we need to archive.
        return success_response(message="Project soft-deleted successfully.")

class ProjectArchiveView(APIView):
    """View to archive a project."""
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        project = ProjectService.archive_project(request.user.id, pk)
        return success_response(data=ProjectSerializer(project).data, message="Project archived successfully.")

class ProjectUnarchiveView(APIView):
    """View to unarchive a project."""
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        project = ProjectService.unarchive_project(request.user.id, pk)
        return success_response(data=ProjectSerializer(project).data, message="Project unarchived successfully.")

class ProjectAssignmentView(APIView):
    """View to list or add assignments for a project."""
    
    def get_permissions(self):
        if self.request.method == 'GET':
            from core.permissions import IsAuthenticatedUser
            return [IsAuthenticatedUser()]
        from core.permissions import IsAdminUser
        return [IsAdminUser()]

    def get(self, request, pk):
        if request.user.role == 'trainee':
            from apps.projects.models import ProjectAssignment
            from apps.trainees.models import Trainee
            try:
                trainee = Trainee.objects.get(pk=request.user.trainee_id)
                assigned = ProjectAssignment.objects(project_id=pk, trainee_id=trainee).first()
                if not assigned:
                    raise PermissionDenied("You are not assigned to this project.")
            except Exception:
                raise PermissionDenied("You are not assigned to this project.")

        assignments = ProjectService.list_assignments(pk)
        serializer = ProjectAssignmentListSerializer(assignments, many=True)
        return success_response(data=serializer.data)

    def post(self, request, pk):
        serializer = ProjectAssignSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        result = ProjectService.assign_trainees(
            actor_id=request.user.id,
            project_id=pk,
            trainee_ids=serializer.validated_data['resolved_trainee_ids'],
            deadline_override=serializer.validated_data.get('deadline_override')
        )
        return success_response(data=result, message="Assignment completed.")

class ProjectRemoveAssignmentView(APIView):
    """View to remove an assigned trainee from a project."""
    permission_classes = [IsAdminUser]

    def delete(self, request, pk, trainee_id):
        ProjectService.remove_assignment(
            actor_id=request.user.id,
            project_id=pk,
            trainee_id=trainee_id
        )
        return success_response(message="Trainee assignment removed successfully.")

class AssignmentPermissionView(APIView):
    permission_classes = [IsAdminUser]

    def patch(self, request, pk, trainee_id):
        laptop = request.data.get('laptop_permission')
        mobile = request.data.get('mobile_permission')
        
        if laptop is None and mobile is None:
            raise ValidationError("Either laptop_permission or mobile_permission must be provided.")

        if laptop is not None:
            ProjectService.update_assignment_permissions(pk, trainee_id, 'Laptop', laptop)
        if mobile is not None:
            ProjectService.update_assignment_permissions(pk, trainee_id, 'Mobile', mobile)

        # Retrieve the updated assignment
        from apps.projects.models import ProjectAssignment
        from apps.trainees.models import Trainee
        try:
            trainee = Trainee.objects.get(pk=trainee_id)
            assignment = ProjectAssignment.objects(project_id=pk, trainee_id=trainee).first()
            if not assignment:
                raise NotFoundError("Assignment not found.")
        except Exception:
            raise NotFoundError("Assignment not found.")
        
        return success_response(
            data=ProjectAssignmentListSerializer(assignment).data,
            message="Permissions updated successfully."
        )

class ProjectLeaderToggleView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk, trainee_id):
        is_leader = request.data.get('is_leader', False)
        
        # Clear leader status for all other trainees assigned to this project first
        from apps.projects.models import ProjectAssignment
        ProjectAssignment.objects(project_id=pk).update(is_leader=False)

        assignment = ProjectService.set_assignment_leader(pk, trainee_id, is_leader)
        return success_response(
            data=ProjectAssignmentListSerializer(assignment).data,
            message="Project leader updated."
        )

class MilestoneListCreateView(APIView):
    def get_permissions(self):
        if self.request.method == 'GET':
            return [IsAuthenticatedUser()]
        return [IsMentorUser()]

    def get(self, request, pk):
        if request.user.role == 'trainee':
            from apps.projects.models import ProjectAssignment
            from apps.trainees.models import Trainee
            try:
                trainee = Trainee.objects.get(pk=request.user.trainee_id)
                assigned = ProjectAssignment.objects(project_id=pk, trainee_id=trainee).first()
                if not assigned:
                    raise PermissionDenied("You are not assigned to this project.")
            except Exception:
                raise PermissionDenied("You are not assigned to this project.")
        elif request.user.role == 'mentor':
            from apps.projects.models import Project
            try:
                project = Project.objects.get(id=pk, is_active=True)
                if not project.mentor_id or str(project.mentor_id.id if hasattr(project.mentor_id, 'id') else project.mentor_id) != request.user.mentor_id:
                    raise PermissionDenied("You are not assigned to this project.")
            except Exception:
                raise PermissionDenied("You are not assigned to this project.")

        milestones = ProjectService.list_milestones(pk)
        serializer = MilestoneSerializer(milestones, many=True)
        return success_response(data=serializer.data)

    def post(self, request, pk):
        # Verify mentor is assigned to project
        from apps.projects.models import Project
        try:
            project = Project.objects.get(id=pk, is_active=True)
            if not project.mentor_id or str(project.mentor_id.id if hasattr(project.mentor_id, 'id') else project.mentor_id) != request.user.mentor_id:
                raise PermissionDenied("You are not assigned as the mentor for this project.")
        except Exception as e:
            if isinstance(e, PermissionDenied):
                raise e
            raise PermissionDenied("Project not found or access denied.")

        serializer = MilestoneSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        milestone = ProjectService.create_milestone(pk, serializer.validated_data)
        return success_response(
            data=MilestoneSerializer(milestone).data,
            message="Milestone created successfully.",
            status_code=status.HTTP_201_CREATED
        )

class MilestoneDetailView(APIView):
    permission_classes = [IsAuthenticatedUser]

    def check_permissions_and_get_project(self, request, pk):
        from apps.projects.models import Project
        try:
            project = Project.objects.get(id=pk, is_active=True)
        except Exception:
            raise NotFoundError("Project not found.")

        if request.user.role == 'trainee':
            from apps.projects.models import ProjectAssignment
            from apps.trainees.models import Trainee
            try:
                trainee = Trainee.objects.get(pk=request.user.trainee_id)
                assigned = ProjectAssignment.objects(project_id=project, trainee_id=trainee).first()
                if not assigned:
                    raise PermissionDenied("You are not assigned to this project.")
            except Exception as e:
                if isinstance(e, PermissionDenied):
                    raise e
                raise PermissionDenied("Access denied.")
        elif request.user.role == 'mentor':
            if not project.mentor_id or str(project.mentor_id.id if hasattr(project.mentor_id, 'id') else project.mentor_id) != request.user.mentor_id:
                raise PermissionDenied("You are not assigned as the mentor for this project.")
        else:
            raise PermissionDenied("Access denied.")
        return project

    def patch(self, request, pk, milestone_id):
        project = self.check_permissions_and_get_project(request, pk)
        from apps.projects.models import Milestone
        try:
            milestone = Milestone.objects.get(id=milestone_id, project_id=project)
        except Exception:
            raise NotFoundError("Milestone not found.")

        if request.user.role == 'trainee':
            # Lock check: trainee can only edit if status is pending or in_progress
            if milestone.status not in ['pending', 'in_progress']:
                raise ValidationError("Milestone is locked and cannot be edited by the trainee.")

            # Filter data to progress only
            progress_val = request.data.get('progress')
            if progress_val is None:
                raise ValidationError("Progress is required.")
            
            try:
                progress_val = int(progress_val)
            except (ValueError, TypeError):
                raise ValidationError("Progress must be an integer.")

            if not (0 <= progress_val <= 100):
                raise ValidationError("Progress must be between 0% and 100%.")

            # Trainees can only submit at 100% via the submit API.
            # If they just save progress at 100% here, it is allowed, but let's keep status pending_verification or in_progress?
            # Actually, the requirement: "Trainee can update progress 0-100% at any time. Mapping: 0% -> Pending, 1-99% -> In Progress, 100% -> Pending Verification (if submitted? Or does progress = 100% directly transition to Pending Verification?)"
            # Wait! Let's check Section 3: "Submit Milestone button disabled unless progress == 100%. When trainee clicks Submit: Status automatically becomes Pending Verification".
            # This means if they change progress to 100% (without submitting), its status is... wait, if progress is 100%, does it auto-transition, or is it In Progress until submitted?
            # Actually, to make it simple and bulletproof, if trainee sets progress to 100% but has not submitted yet, we can keep status as "in_progress" or let the submit button transition it to "pending_verification". But wait! "100% -> Pending Verification" under "Progress -> Status Mapping".
            # If progress = 100% must map to Pending Verification, then saving progress at 100% directly transitions to Pending Verification. Let's support both: saving at 100% or clicking Submit will transition it to Pending Verification.
            
            payload = {'progress': progress_val}
            if progress_val == 0:
                payload['status'] = 'pending'
            elif 1 <= progress_val <= 99:
                payload['status'] = 'in_progress'
            elif progress_val == 100:
                # If they set progress to 100%, it automatically becomes pending_verification
                payload['status'] = 'pending_verification'
            
        else:
            # Mentor
            payload = request.data

        serializer = MilestoneSerializer(data=payload, partial=True)
        serializer.is_valid(raise_exception=True)

        milestone = ProjectService.update_milestone(milestone_id, serializer.validated_data)
        return success_response(
            data=MilestoneSerializer(milestone).data,
            message="Milestone updated successfully."
        )

    def delete(self, request, pk, milestone_id):
        if request.user.role != 'mentor':
            raise PermissionDenied("Only mentors can delete milestones.")
        self.check_permissions_and_get_project(request, pk)
        ProjectService.delete_milestone(milestone_id)
        return success_response(message="Milestone deleted successfully.")

class ProjectAssignMentorView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        mentor_id = request.data.get('mentor_id')
        project = ProjectService.assign_mentor(request.user.id, pk, mentor_id)
        return success_response(
            data=ProjectSerializer(project).data,
            message="Mentor assigned successfully."
        )

class StudentMilestoneSubmitView(APIView):
    permission_classes = [IsTraineeUser]

    def post(self, request, pk, milestone_id):
        milestone = ProjectService.submit_milestone(
            trainee_id=request.user.trainee_id,
            project_id=pk,
            milestone_id=milestone_id
        )
        return success_response(
            data=MilestoneSerializer(milestone).data,
            message="Milestone marked as pending verification."
        )

class MentorMilestoneVerifyView(APIView):
    permission_classes = [IsMentorUser]

    def post(self, request, pk, milestone_id):
        action = request.data.get('action')
        if action not in ['approve', 'reject']:
            raise ValidationError("Action must be either 'approve' or 'reject'.")

        progress = request.data.get('progress')
        feedback = request.data.get('feedback', '')

        milestone = ProjectService.verify_milestone(
            mentor_id=request.user.mentor_id,
            project_id=pk,
            milestone_id=milestone_id,
            action=action,
            progress=progress,
            feedback=feedback
        )
        return success_response(
            data=MilestoneSerializer(milestone).data,
            message=f"Milestone {'approved' if action == 'approve' else 'rejected'} successfully."
        )

class ProjectMessageListCreateView(APIView):
    permission_classes = [IsAuthenticatedUser]

    def get(self, request, pk):
        if request.user.role == 'trainee':
            from apps.projects.models import ProjectAssignment, Project
            from apps.trainees.models import Trainee
            try:
                project_obj = Project.objects.get(id=pk)
                trainee = Trainee.objects.get(pk=request.user.trainee_id)
                assigned = ProjectAssignment.objects(project_id=project_obj, trainee_id=trainee).first()
                if not assigned:
                    raise PermissionDenied("You are not assigned to this project.")
            except Exception:
                raise PermissionDenied("You are not assigned to this project.")

        messages = ProjectService.list_messages(pk)
        serializer = ProjectMessageSerializer(messages, many=True)
        return success_response(data=serializer.data)

    def post(self, request, pk):
        if request.user.role == 'activity_monitor':
            raise PermissionDenied("Activity Monitors are not allowed to send messages.")
        if request.user.role == 'trainee':
            from apps.projects.models import ProjectAssignment, Project
            from apps.trainees.models import Trainee
            try:
                project_obj = Project.objects.get(id=pk)
                trainee = Trainee.objects.get(pk=request.user.trainee_id)
                assigned = ProjectAssignment.objects(project_id=project_obj, trainee_id=trainee).first()
                if not assigned:
                    raise PermissionDenied("You are not assigned to this project.")
                if not assigned.is_leader:
                    raise PermissionDenied("Only the project leader can send messages in this project.")
            except Exception as e:
                if isinstance(e, PermissionDenied):
                    raise e
                raise PermissionDenied("You are not assigned to this project.")

        serializer = ProjectMessageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        from apps.authentication.models import User
        real_user = User.objects.get(id=request.user.id)
        
        msg = ProjectService.send_message(
            project_id=pk,
            sender_id=request.user.trainee_id if request.user.role == 'trainee' else str(request.user.id),
            sender_name=real_user.full_name,
            sender_role=request.user.role,
            message_text=serializer.validated_data['message']
        )
        return success_response(
            data=ProjectMessageSerializer(msg).data,
            message="Message sent successfully.",
            status_code=status.HTTP_201_CREATED
        )


class ProjectSidebarView(APIView):
    """View to fetch projects for the sidebar navigation, filtered by role and permissions."""
    permission_classes = [IsAuthenticatedUser]

    def get(self, request):
        user = request.user
        projects = []

        # Determine the batch_id to filter by
        batch_id = request.query_params.get('batch_id', '').strip()
        if not batch_id:
            if user.role == 'trainee' and user.trainee_id:
                from apps.trainees.models import Trainee
                try:
                    trainee = Trainee.objects.get(pk=user.trainee_id)
                    if trainee.batch_id:
                        batch_id = trainee.batch_id.batch_id
                except Trainee.DoesNotExist:
                    pass
            
            if not batch_id:
                from apps.authentication.models import PortalSettings
                settings_obj = PortalSettings.objects.first()
                if settings_obj and settings_obj.batch_identifier:
                    batch_id = settings_obj.batch_identifier

        # Resolve batch object
        batch_obj = None
        if batch_id and batch_id != 'all':
            from apps.trainees.models import Batch
            try:
                batch_obj = Batch.objects.get(batch_id=batch_id)
            except Batch.DoesNotExist:
                return success_response(data=[])

        if user.role in ('admin', 'activity_monitor'):
            # Admin / Master / Activity Monitor: View all active, unarchived projects
            projects_qs = Project.objects(is_active=True, is_archived=False)
            if batch_obj:
                projects_qs = projects_qs.filter(batch_id=batch_obj)
            projects = list(projects_qs.order_by('project_code'))
        elif user.role == 'mentor':
            # Mentor: View only assigned projects
            if user.mentor_id:
                projects_qs = Project.objects(mentor_id=user.mentor_id, is_active=True, is_archived=False)
                if batch_obj:
                    projects_qs = projects_qs.filter(batch_id=batch_obj)
                projects = list(projects_qs.order_by('project_code'))
        elif user.role == 'trainee':
            # Student / Trainee: View only assigned project(s)
            if user.trainee_id:
                from apps.projects.models import ProjectAssignment
                from apps.trainees.models import Trainee
                try:
                    trainee = Trainee.objects.get(pk=user.trainee_id)
                    assignments = ProjectAssignment.objects(trainee_id=trainee.id)
                    for assignment in assignments:
                        project = assignment.project_id
                        if project and project.is_active and not project.is_archived:
                            if batch_obj and project.batch_id != batch_obj:
                                continue
                            projects.append(project)
                    # Sort by project_code ascending
                    projects.sort(key=lambda p: p.project_code)
                except Trainee.DoesNotExist:
                    pass

        # Serialize
        data = []
        for project in projects:
            data.append({
                "_id": str(project.id),
                "projectId": project.project_code,
                "projectName": project.title
            })

        return success_response(data=data)


