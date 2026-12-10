from apps.projects.models import Project, ProjectAssignment
from apps.trainees.models import Trainee, Batch
from apps.trainees.domain_utils import resolve_domains
from apps.authentication.models import AuditLog, PortalSettings
from core.exceptions import ValidationError, ConflictError, NotFoundError
from mongoengine.errors import DoesNotExist, ValidationError as MongoValidationError

class ProjectService:
    """Service class encapsulating Project CRUD and assignment lifecycle management."""

    @staticmethod
    def create_project(actor_id: str, data: dict) -> Project:
        """Create a new Capstone Project."""
        project_code = data.get('project_code')
        
        # Check uniqueness
        if Project.objects(project_code=project_code, is_active=True).first():
            raise ConflictError("Project code already exists.")

        # Determine Batch
        batch_id = data.get('batch_id')
        if not batch_id:
            settings = PortalSettings.objects.first()
            if settings and settings.batch_identifier:
                batch_id = settings.batch_identifier
            else:
                batch_id = 'B_01'
        
        try:
            batch_obj = Batch.objects.get(batch_id=batch_id)
        except Batch.DoesNotExist:
            raise ValidationError(f"Batch {batch_id} does not exist.")

        if batch_obj.batch_status == 'completed':
            raise ValidationError("Cannot add a project to a completed batch.")

        domain = data.get('domain')
        
        valid_domains = resolve_domains(batch_obj)
        if domain and valid_domains and domain not in valid_domains:
            raise ValidationError(f"Invalid domain. Must be one of: {', '.join(valid_domains)}")

        project = Project(
            project_code=project_code,
            title=data.get('title'),
            description=data.get('description'),
            domain=domain,
            team=data.get('team', 1),
            progress=0,
            status=data.get('status', 'planning'),
            score=data.get('score'),
            stack=data.get('stack', []),
            created_by=actor_id,
            batch_id=batch_obj
        )
        project.save()

        # Audit Log
        AuditLog(
            actor_id=actor_id,
            action="CREATE_PROJECT",
            target_type="Project",
            target_id=str(project.id),
            after_state=data
        ).save()

        return project

    @staticmethod
    def update_project(actor_id: str, project_id: str, data: dict) -> Project:
        """Update project details."""
        try:
            project = Project.objects.get(id=project_id, is_active=True)
        except (Project.DoesNotExist, MongoValidationError):
            raise NotFoundError("Project not found.")

        before_state = {
            "project_code": project.project_code,
            "title": project.title,
            "description": project.description,
            "domain": project.domain,
            "team": project.team,
            "progress": project.progress,
            "status": project.status,
            "score": project.score,
            "stack": project.stack,
            "mentor_id": str(project.mentor_id.id if hasattr(project.mentor_id, 'id') else project.mentor_id) if project.mentor_id else None
        }

        # Check unique constraint on project_code
        project_code = data.get('project_code')
        if project_code and project_code != project.project_code:
            if Project.objects(project_code=project_code, is_active=True).first():
                raise ConflictError("Project code already exists.")
            project.project_code = project_code

        # Update fields
        if data.get('title'):
            project.title = data.get('title')
        if data.get('description'):
            project.description = data.get('description')
        if data.get('domain'):
            domain = data.get('domain')
            batch_obj = project.batch_id
            valid_domains = resolve_domains(batch_obj)
            if domain and valid_domains and domain not in valid_domains:
                raise ValidationError(f"Invalid domain. Must be one of: {', '.join(valid_domains)}")
            project.domain = domain
        if 'team' in data:
            project.team = data.get('team')

        if data.get('status'):
            project.status = data.get('status')
        if 'score' in data:
            project.score = data.get('score')
        if 'stack' in data:
            project.stack = data.get('stack')
        if 'mentor_id' in data:
            mentor_id = data.get('mentor_id')
            if mentor_id:
                from apps.mentors.models import Mentor
                try:
                    mentor_obj = Mentor.objects.get(pk=mentor_id, is_active=True)
                    project.mentor_id = mentor_obj
                except Mentor.DoesNotExist:
                    raise ValidationError("Assigned mentor not found.")
            else:
                project.mentor_id = None

        project.save()

        # Audit Log
        AuditLog(
            actor_id=actor_id,
            action="UPDATE_PROJECT",
            target_type="Project",
            target_id=str(project.id),
            before_state=before_state,
            after_state=data
        ).save()

        return project

    @staticmethod
    def update_project_status_by_trainee(trainee_id: str, project_id: str, new_status: str) -> Project:
        """Update project status (by trainee leader)."""
        from apps.trainees.models import Trainee
        
        if new_status not in ['planning', 'in_progress', 'completed']:
            raise ValidationError("Invalid project status. Must be planning, in_progress, or completed.")

        try:
            project = Project.objects.get(id=project_id, is_active=True)
        except (Project.DoesNotExist, MongoValidationError):
            raise NotFoundError("Project not found.")

        try:
            trainee = Trainee.objects.get(pk=trainee_id)
        except Exception:
            raise NotFoundError("Trainee not found.")

        # Verify trainee is assigned to project and is leader
        assigned = ProjectAssignment.objects(project_id=project, trainee_id=trainee).first()
        if not assigned:
            raise ValidationError("You are not assigned to this project.")
        if not assigned.is_leader:
            raise ValidationError("Only the Project Leader can update the project status.")

        before_state = {"status": project.status}
        project.status = new_status
        project.save()

        # Audit Log
        AuditLog(
            actor_id=str(trainee.id),
            action="UPDATE_PROJECT_STATUS",
            target_type="Project",
            target_id=str(project.id),
            before_state=before_state,
            after_state={"status": new_status}
        ).save()

        return project


    @staticmethod
    def archive_project(actor_id: str, project_id: str) -> Project:
        """Set project is_archived to True."""
        try:
            project = Project.objects.get(id=project_id, is_active=True)
        except (Project.DoesNotExist, MongoValidationError):
            raise NotFoundError("Project not found.")

        project.is_archived = True
        project.save()

        # Audit Log
        AuditLog(
            actor_id=actor_id,
            action="ARCHIVE_PROJECT",
            target_type="Project",
            target_id=str(project.id)
        ).save()

        return project

    @staticmethod
    def unarchive_project(actor_id: str, project_id: str) -> Project:
        """Set project is_archived to False."""
        try:
            project = Project.objects.get(id=project_id, is_active=True)
        except (Project.DoesNotExist, MongoValidationError):
            raise NotFoundError("Project not found.")

        project.is_archived = False
        project.save()

        # Audit Log
        AuditLog(
            actor_id=actor_id,
            action="UNARCHIVE_PROJECT",
            target_type="Project",
            target_id=str(project.id)
        ).save()

        return project

    @staticmethod
    def assign_trainees(actor_id: str, project_id: str, trainee_ids: list, deadline_override=None) -> dict:
        """Assign one or multiple trainees to a project."""
        try:
            project = Project.objects.get(id=project_id, is_active=True)
        except (Project.DoesNotExist, MongoValidationError):
            raise NotFoundError("Project not found.")

        # Business Rule: Cannot assign to archived project
        if project.is_archived:
            raise ConflictError("Cannot assign trainees to an archived project.")

        created_count = 0
        skipped_count = 0
        warnings = []

        for tid in trainee_ids:
            try:
                trainee = Trainee.objects.get(pk=tid, is_active=True)
            except (Trainee.DoesNotExist, MongoValidationError):
                warnings.append(f"Trainee ID '{tid}' not found or inactive. Skipping.")
                skipped_count += 1
                continue

            # Manual check-then-create (get_or_create is unreliable with ReferenceField)
            existing = ProjectAssignment.objects(project_id=project, trainee_id=trainee).first()
            if existing:
                skipped_count += 1
                warnings.append(f"Trainee {trainee.full_name} is already assigned to this project.")
            else:
                try:
                    assignment = ProjectAssignment(
                        project_id=project,
                        trainee_id=trainee,
                        deadline_override=deadline_override
                    )
                    assignment.save()
                    created_count += 1
                except Exception as e:
                    skipped_count += 1
                    warnings.append(f"Failed to assign trainee {trainee.full_name}: {str(e)}")

        # Audit Log
        if created_count > 0:
            AuditLog(
                actor_id=actor_id,
                action="ASSIGN_TRAINEES",
                target_type="Project",
                target_id=project_id,
                after_state={"assigned_trainee_ids": trainee_ids, "deadline_override": str(deadline_override)}
            ).save()

        return {
            "created": created_count,
            "skipped": skipped_count,
            "warnings": warnings
        }

    @staticmethod
    def remove_assignment(actor_id: str, project_id: str, trainee_id: str):
        """Remove a trainee assignment from a project."""
        try:
            project = Project.objects.get(id=project_id, is_active=True)
        except (Project.DoesNotExist, MongoValidationError):
            raise NotFoundError("Project not found.")

        try:
            trainee = Trainee.objects.get(pk=trainee_id)
        except (Trainee.DoesNotExist, MongoValidationError):
            raise NotFoundError("Trainee not found.")

        deleted_count = ProjectAssignment.objects(project_id=project, trainee_id=trainee).delete()
        if deleted_count == 0:
            raise NotFoundError("Assignment not found.")

        # Audit Log
        AuditLog(
            actor_id=actor_id,
            action="REMOVE_TRAINEE_ASSIGNMENT",
            target_type="Project",
            target_id=project_id,
            after_state={"removed_trainee_id": trainee_id}
        ).save()

    @staticmethod
    def list_assignments(project_id: str) -> list:
        """List all trainees assigned to a project."""
        try:
            project = Project.objects.get(id=project_id, is_active=True)
        except (Project.DoesNotExist, MongoValidationError):
            raise NotFoundError("Project not found.")

        assignments = ProjectAssignment.objects(project_id=project)
        # Return assignment objects directly
        return [ass for ass in assignments if ass.trainee_id and ass.trainee_id.is_active]

    @staticmethod
    def update_assignment_permissions(project_id: str, trainee_id: str, device_type: str, status_val: str):
        """Toggle device permission status for a student in a project."""
        from bson import ObjectId
        from apps.trainees.models import Trainee
        from apps.authentication.models import User
        from apps.devices.models import Device, PermissionRequest

        try:
            project = Project.objects.get(id=project_id, is_active=True)
        except Exception:
            raise NotFoundError("Project not found.")

        try:
            trainee = Trainee.objects.get(pk=trainee_id)
        except Exception:
            raise NotFoundError("Trainee not found.")

        user = User.objects(trainee_id=str(trainee.id), is_active=True).first()
        if not user:
            raise ValidationError("Trainee does not have a linked active User account.")

        # Find or create device for this trainee
        device = Device.objects(owner_id=user.id, device_type=device_type).first()
        if not device:
            # Create a placeholder device
            device = Device(
                serial_number=f"{device_type[:3].upper()}-{trainee.roll_number}",
                device_type=device_type,
                brand="Generic",
                model=f"Generic {device_type}",
                owner_id=user
            )
            device.save()

        # Find or create permission request
        req = PermissionRequest.objects(device_id=device.id).first()
        if not req:
            req = PermissionRequest(device_id=device)
        
        # Set status: allowed/Approved -> Approved, not_allowed/Rejected -> Rejected, pending/Pending -> Pending
        clean_status = status_val.lower()
        if clean_status in ['allowed', 'approved']:
            req.status = 'Approved'
        elif clean_status in ['not_allowed', 'rejected']:
            req.status = 'Rejected'
        else:
            req.status = 'Pending'
        req.save()

        return req

    @staticmethod
    def set_assignment_leader(project_id: str, trainee_id: str, is_leader: bool):
        try:
            project = Project.objects.get(id=project_id, is_active=True)
        except Exception:
            raise NotFoundError("Project not found.")
        
        from apps.trainees.models import Trainee
        try:
            trainee = Trainee.objects.get(pk=trainee_id)
        except Exception:
            raise NotFoundError("Trainee not found.")

        assignment = ProjectAssignment.objects(project_id=project, trainee_id=trainee).first()
        if not assignment:
            raise NotFoundError("Assignment not found.")

        assignment.is_leader = is_leader
        assignment.save()
        return assignment

    @staticmethod
    def _sync_project_progress(project_id: str):
        """Recalculate and update the overall project progress based on its milestones.
        Formula: progress = (completed milestones / total milestones) × 100
        """
        from apps.projects.models import Project, Milestone
        milestones = list(Milestone.objects(project_id=project_id))
        if milestones:
            completed = sum(1 for m in milestones if m.status == 'completed')
            new_progress = int((completed / len(milestones)) * 100)
        else:
            new_progress = 0
        Project.objects(id=project_id).update(set__progress=new_progress)

    @staticmethod
    def list_milestones(project_id: str):
        from apps.projects.models import Milestone
        return list(Milestone.objects(project_id=project_id).order_by('due_date'))

    @staticmethod
    def create_milestone(project_id: str, data: dict):
        try:
            project = Project.objects.get(id=project_id, is_active=True)
        except Exception:
            raise NotFoundError("Project not found.")

        from apps.projects.models import Milestone
        due_date = data.get('due_date')
        if isinstance(due_date, str) and due_date:
            from django.utils.dateparse import parse_datetime
            due_date = parse_datetime(due_date)

        progress_val = data.get('progress', 0)
        status_val = data.get('status', 'pending')

        # Sync on creation
        if progress_val == 0:
            status_val = 'pending'
        elif 1 <= progress_val <= 99:
            status_val = 'in_progress'
        elif progress_val == 100:
            if status_val not in ['completed', 'pending_verification']:
                status_val = 'pending_verification'

        milestone = Milestone(
            project_id=project,
            title=data.get('title'),
            description=data.get('description', ''),
            due_date=due_date,
            status=status_val,
            progress=progress_val,
            feedback=data.get('feedback', '')
        )
        milestone.save()
        ProjectService._sync_project_progress(project.id)
        return milestone

    @staticmethod
    def update_milestone(milestone_id: str, data: dict):
        from apps.projects.models import Milestone
        try:
            milestone = Milestone.objects.get(id=milestone_id)
        except Exception:
            raise NotFoundError("Milestone not found.")

        if 'title' in data:
            milestone.title = data['title']
        if 'description' in data:
            milestone.description = data['description']
        if 'due_date' in data:
            due_date = data['due_date']
            if isinstance(due_date, str) and due_date:
                from django.utils.dateparse import parse_datetime
                due_date = parse_datetime(due_date)
            milestone.due_date = due_date
        
        # Defensive progress/status sync:
        progress_val = data.get('progress')
        status_val = data.get('status')

        if progress_val is not None and status_val is None:
            progress_val = int(progress_val)
            if progress_val == 0:
                status_val = 'pending'
            elif 1 <= progress_val <= 99:
                status_val = 'in_progress'
            # If 100, do not override status, keep current milestone.status (e.g. pending_verification)
        elif status_val is not None and progress_val is None:
            if status_val == 'pending':
                progress_val = 0
            elif status_val == 'in_progress':
                if not (1 <= milestone.progress <= 99):
                    progress_val = 50
                else:
                    progress_val = milestone.progress
            elif status_val in ['completed', 'pending_verification']:
                progress_val = 100
        elif status_val is not None and progress_val is not None:
            progress_val = int(progress_val)
            if progress_val == 0:
                status_val = 'pending'
            elif 1 <= progress_val <= 99:
                status_val = 'in_progress'
            elif progress_val == 100:
                if status_val not in ['completed', 'pending_verification']:
                    status_val = 'pending_verification'

        if progress_val is not None:
            milestone.progress = progress_val
        if status_val is not None:
            milestone.status = status_val

        if 'feedback' in data:
            milestone.feedback = data['feedback']

        milestone.save()
        ProjectService._sync_project_progress(milestone.project_id.id)
        return milestone

    @staticmethod
    def delete_milestone(milestone_id: str):
        from apps.projects.models import Milestone
        try:
            milestone = Milestone.objects.get(id=milestone_id)
        except Exception:
            raise NotFoundError("Milestone not found.")
        project_id = milestone.project_id.id
        milestone.delete()
        ProjectService._sync_project_progress(project_id)

    @staticmethod
    def list_messages(project_id: str):
        from apps.projects.models import ProjectMessage
        try:
            project = Project.objects.get(id=project_id)
        except Exception:
            return []
        return list(ProjectMessage.objects(project_id=project).order_by('created_at'))

    @staticmethod
    def send_message(project_id: str, sender_id: str, sender_name: str, sender_role: str, message_text: str):
        try:
            project = Project.objects.get(id=project_id, is_active=True)
        except Exception:
            raise NotFoundError("Project not found.")

        from apps.projects.models import ProjectMessage
        msg = ProjectMessage(
            project_id=project,
            sender_id=sender_id,
            sender_name=sender_name,
            sender_role=sender_role,
            message=message_text
        )
        msg.save()
        return msg

    @staticmethod
    def assign_mentor(actor_id: str, project_id: str, mentor_id: str) -> Project:
        """Assign or change the mentor for a project."""
        try:
            project = Project.objects.get(id=project_id, is_active=True)
        except (Project.DoesNotExist, MongoValidationError):
            raise NotFoundError("Project not found.")

        # Business Rule: Cannot assign to archived project
        if project.is_archived:
            raise ConflictError("Cannot assign a mentor to an archived project.")

        from apps.mentors.models import Mentor
        mentor = None
        if mentor_id:
            try:
                mentor = Mentor.objects.get(pk=mentor_id, is_active=True)
            except (Mentor.DoesNotExist, MongoValidationError):
                raise NotFoundError("Mentor not found.")

        before_state = {"mentor_id": str(project.mentor_id.id if hasattr(project.mentor_id, 'id') else project.mentor_id) if project.mentor_id else None}
        project.mentor_id = mentor
        project.save()

        # Audit Log
        AuditLog(
            actor_id=actor_id,
            action="ASSIGN_MENTOR",
            target_type="Project",
            target_id=project_id,
            before_state=before_state,
            after_state={"mentor_id": mentor_id}
        ).save()

        return project

    @staticmethod
    def submit_milestone(trainee_id: str, project_id: str, milestone_id: str):
        """Mark milestone as pending_verification (by trainee)."""
        from apps.projects.models import Milestone, ProjectAssignment
        from apps.trainees.models import Trainee

        try:
            project = Project.objects.get(id=project_id, is_active=True)
        except Exception:
            raise NotFoundError("Project not found.")

        try:
            trainee = Trainee.objects.get(pk=trainee_id)
        except Exception:
            raise NotFoundError("Trainee not found.")

        # Verify trainee is assigned to project
        assigned = ProjectAssignment.objects(project_id=project, trainee_id=trainee).first()
        if not assigned:
            raise ValidationError("You are not assigned to this project.")

        try:
            milestone = Milestone.objects.get(id=milestone_id, project_id=project)
        except Exception:
            raise NotFoundError("Milestone not found.")

        # Enforce that submission requires 100% progress
        if milestone.progress != 100:
            raise ValidationError("Submit Milestone requires completion progress of 100%.")

        before_state = {"status": milestone.status}
        milestone.status = 'pending_verification'
        milestone.progress = 100
        milestone.save()

        # Audit Log
        AuditLog(
            actor_id=str(trainee.id),
            action="SUBMIT_MILESTONE",
            target_type="Milestone",
            target_id=milestone_id,
            before_state=before_state,
            after_state={"status": "pending_verification"}
        ).save()

        ProjectService._sync_project_progress(project.id)
        return milestone

    @staticmethod
    def verify_milestone(mentor_id: str, project_id: str, milestone_id: str, action: str, progress: int = None, feedback: str = None):
        """Approve or Reject a milestone submission (by mentor)."""
        from apps.projects.models import Milestone

        try:
            project = Project.objects.get(id=project_id, is_active=True)
        except Exception:
            raise NotFoundError("Project not found.")

        # Verify mentor is assigned to project
        if not project.mentor_id or str(project.mentor_id.id if hasattr(project.mentor_id, 'id') else project.mentor_id) != mentor_id:
            raise ValidationError("You are not assigned as the mentor for this project.")

        try:
            milestone = Milestone.objects.get(id=milestone_id, project_id=project)
        except Exception:
            raise NotFoundError("Milestone not found.")

        if milestone.status != 'pending_verification':
            raise ValidationError("Milestone is not pending verification.")

        before_state = {"status": milestone.status, "progress": milestone.progress, "feedback": milestone.feedback}
        if action == 'approve':
            milestone.status = 'completed'
            milestone.progress = 100
            # Keep feedback unchanged or clear it? Keeping it or storing review feedback is good.
            if feedback:
                milestone.feedback = feedback
        elif action == 'reject':
            if progress is None:
                progress = 50
            try:
                progress = int(progress)
            except (ValueError, TypeError):
                raise ValidationError("Progress must be an integer.")

            if not (0 <= progress <= 99):
                raise ValidationError("Rejection progress must be between 0% and 99%.")

            milestone.progress = progress
            if progress == 0:
                milestone.status = 'pending'
            else:
                milestone.status = 'in_progress'
            milestone.feedback = feedback if feedback else 'Changes requested.'
        else:
            raise ValidationError("Invalid verification action. Must be 'approve' or 'reject'.")

        milestone.save()

        # Audit Log
        AuditLog(
            actor_id=str(mentor_id),
            action="VERIFY_MILESTONE",
            target_type="Milestone",
            target_id=milestone_id,
            before_state=before_state,
            after_state={"status": milestone.status, "progress": milestone.progress, "action": action, "feedback": feedback}
        ).save()

        ProjectService._sync_project_progress(project.id)
        return milestone

