import datetime
from mongoengine import Q
from mongoengine.errors import ValidationError as MongoValidationError
from django.conf import settings
from apps.leaves.models import LeaveRequest, LeaveNotification
from apps.trainees.models import Trainee
from apps.projects.models import Project, ProjectAssignment
from apps.authentication.models import User, AuditLog
from apps.attendance.services import AttendanceService
from core.exceptions import ValidationError, NotFoundError, ConflictError, Forbidden

class LeaveService:
    """Service class for Leave Request lifecycle operations."""

    @staticmethod
    def _normalize_date(dt) -> datetime.datetime:
        """Helper to normalize date to midnight UTC."""
        if isinstance(dt, str):
            try:
                dt = datetime.datetime.strptime(dt.split('T')[0], "%Y-%m-%d")
            except ValueError:
                raise ValidationError("Invalid date format. Expected YYYY-MM-DD.")
        return datetime.datetime(dt.year, dt.month, dt.day)

    @classmethod
    def create_leave_request(cls, actor_id: str, trainee_id: str, data: dict, attachment_path: str = None) -> LeaveRequest:
        """Create a new trainee leave request with validation and notifications."""
        try:
            trainee = Trainee.objects.get(pk=trainee_id, is_active=True)
        except (Trainee.DoesNotExist, MongoValidationError):
            raise NotFoundError("Trainee profile not found.")

        start_date = cls._normalize_date(data['start_date'])
        end_date = cls._normalize_date(data['end_date'])

        # Overlap validation
        overlapping = LeaveRequest.objects(
            trainee_id=trainee,
            is_active=True,
            status__in=['pending', 'approved', 'needs_revision'],
            start_date__lte=end_date,
            end_date__gte=start_date
        ).first()

        if overlapping:
            raise ConflictError("An active leave request already overlaps with this date range.")

        req = LeaveRequest(
            trainee_id=trainee,
            leave_type=data['leave_type'],
            start_date=start_date,
            end_date=end_date,
            duration_type=data.get('duration_type', 'full_day'),
            half_day_session=data.get('half_day_session') if data.get('duration_type') == 'half_day' else None,
            reason=data['reason'],
            attachment_path=attachment_path,
            status='pending'
        )
        req.save()

        # Audit Log
        AuditLog(
            actor_id=actor_id,
            action="APPLY_LEAVE",
            target_type="LeaveRequest",
            target_id=str(req.id),
            after_state={
                "trainee_id": trainee_id,
                "leave_type": data['leave_type'],
                "start_date": start_date.isoformat(),
                "end_date": end_date.isoformat(),
                "status": "pending"
            }
        ).save()

        # Notify Reviewers
        cls._notify_reviewers_for_request(req, is_resubmission=False)

        return req

    @classmethod
    def update_leave_request(cls, actor_id: str, request_id: str, data: dict, attachment_path: str = None) -> LeaveRequest:
        """Update a leave request. Only allowed when pending or needs_revision."""
        try:
            req = LeaveRequest.objects.get(id=request_id, is_active=True)
        except (LeaveRequest.DoesNotExist, MongoValidationError):
            raise NotFoundError("Leave request not found.")

        # Check permission: Only owner trainee can update
        user = User.objects.get(id=actor_id)
        if user.role == 'trainee' and str(req.trainee_id.id) != user.trainee_id:
            raise Forbidden("You do not have permission to update this leave request.")

        if req.status not in ['pending', 'needs_revision']:
            raise ValidationError("You can only modify pending requests or requests needing revision.")

        start_date = cls._normalize_date(data['start_date'])
        end_date = cls._normalize_date(data['end_date'])

        # Overlap check excluding current request
        overlapping = LeaveRequest.objects(
            id__ne=req.id,
            trainee_id=req.trainee_id,
            is_active=True,
            status__in=['pending', 'approved', 'needs_revision'],
            start_date__lte=end_date,
            end_date__gte=start_date
        ).first()

        if overlapping:
            raise ConflictError("An active leave request already overlaps with this date range.")

        was_revision = (req.status == 'needs_revision')

        req.leave_type = data['leave_type']
        req.start_date = start_date
        req.end_date = end_date
        req.duration_type = data.get('duration_type', 'full_day')
        req.half_day_session = data.get('half_day_session') if data.get('duration_type') == 'half_day' else None
        req.reason = data['reason']
        if attachment_path:
            req.attachment_path = attachment_path
        
        req.status = 'pending'  # Revert back to pending
        req.save()

        # Audit Log
        AuditLog(
            actor_id=actor_id,
            action="UPDATE_LEAVE",
            target_type="LeaveRequest",
            target_id=str(req.id),
            after_state={
                "leave_type": data['leave_type'],
                "start_date": start_date.isoformat(),
                "end_date": end_date.isoformat(),
                "status": "pending"
            }
        ).save()

        # Notify Reviewers of resubmission/update
        cls._notify_reviewers_for_request(req, is_resubmission=was_revision)

        return req

    @classmethod
    def review_leave_request(cls, actor_id: str, request_id: str, reviewer_id: str, action: str, remarks: str = None) -> LeaveRequest:
        """Approve, Reject, or Request Modification for a Leave request."""
        try:
            req = LeaveRequest.objects.get(id=request_id, is_active=True)
        except (LeaveRequest.DoesNotExist, MongoValidationError):
            raise NotFoundError("Leave request not found.")

        if req.status != 'pending':
            raise ValidationError(f"This leave request is already reviewed (Current status: {req.status}).")

        # Map actions
        status_map = {
            'approve': 'approved',
            'reject': 'rejected',
            'request_modification': 'needs_revision'
        }
        
        if action not in status_map:
            raise ValidationError("Invalid review action.")

        target_status = status_map[action]

        req.status = target_status
        req.reviewer_id = reviewer_id
        req.reviewed_at = datetime.datetime.now(datetime.UTC)
        req.reviewer_remarks = remarks
        req.save()

        # Audit Log
        AuditLog(
            actor_id=actor_id,
            action=f"REVIEW_LEAVE_{action.upper()}",
            target_type="LeaveRequest",
            target_id=str(req.id),
            after_state={
                "status": target_status,
                "reviewer_id": reviewer_id,
                "remarks": remarks
            }
        ).save()

        # Trainee recipient user lookup
        try:
            trainee_user = User.objects.get(trainee_id=str(req.trainee_id.id))
            recipient_id = str(trainee_user.id)
        except Exception:
            recipient_id = None

        # 1. Approval flow: Integrate with Attendance
        if action == 'approve':
            cls._create_attendance_records_for_approved_leave(actor_id, req)
            if recipient_id:
                LeaveNotification(
                    user_id=recipient_id,
                    title="Leave Request Approved",
                    message=f"Your leave request for {req.start_date.strftime('%d %b %Y')} to {req.end_date.strftime('%d %b %Y')} has been approved."
                ).save()

        # 2. Rejection flow
        elif action == 'reject':
            if recipient_id:
                LeaveNotification(
                    user_id=recipient_id,
                    title="Leave Request Rejected",
                    message=f"Your leave request for {req.start_date.strftime('%d %b %Y')} has been rejected. Remarks: {remarks or 'None'}"
                ).save()

        # 3. Request modification flow
        elif action == 'request_modification':
            if recipient_id:
                LeaveNotification(
                    user_id=recipient_id,
                    title="Leave Modification Requested",
                    message=f"Changes requested on your leave request for {req.start_date.strftime('%d %b %Y')}. Remarks: {remarks or 'None'}"
                ).save()

        return req

    @classmethod
    def cancel_leave_request(cls, actor_id: str, request_id: str) -> LeaveRequest:
        """Cancel a pending/needs_revision leave request."""
        try:
            req = LeaveRequest.objects.get(id=request_id, is_active=True)
        except (LeaveRequest.DoesNotExist, MongoValidationError):
            raise NotFoundError("Leave request not found.")

        # Ensure permission
        user = User.objects.get(id=actor_id)
        if user.role == 'trainee' and str(req.trainee_id.id) != user.trainee_id:
            raise Forbidden("You do not have permission to cancel this leave request.")

        if req.status not in ['pending', 'needs_revision']:
            raise ValidationError("You can only cancel pending requests or requests needing revision.")

        req.soft_delete()

        # Audit Log
        AuditLog(
            actor_id=actor_id,
            action="CANCEL_LEAVE",
            target_type="LeaveRequest",
            target_id=str(req.id),
            after_state={"is_active": False}
        ).save()

        return req

    @classmethod
    def _create_attendance_records_for_approved_leave(cls, actor_id: str, req: LeaveRequest):
        """Automatically write leave records into attendance registry."""
        current_date = req.start_date
        end_date = req.end_date
        
        while current_date <= end_date:
            session_name = "Excused Leave"
            if req.duration_type == 'half_day':
                session_name = f"Excused Leave ({req.half_day_session.capitalize()} Session)"

            AttendanceService.mark_attendance(
                actor_id=actor_id,
                trainee_id=str(req.trainee_id.id),
                date=current_date,
                status='leave',
                session_name=session_name,
                leave_type=req.leave_type.capitalize(),
                notes=req.reason
            )
            current_date += datetime.timedelta(days=1)

    @classmethod
    def _notify_reviewers_for_request(cls, req: LeaveRequest, is_resubmission: bool = False):
        """Notify assigned Mentor and all Administrators of a leave request."""
        title = "New Leave Request Submitted" if not is_resubmission else "Leave Request Resubmitted"
        message = f"Trainee {req.trainee_id.full_name} ({req.trainee_id.roll_number}) has applied for leave from {req.start_date.strftime('%d %b %Y')} to {req.end_date.strftime('%d %b %Y')}."

        # 1. Notify Admins
        admins = User.objects(role='admin', is_active=True)
        for admin in admins:
            LeaveNotification(
                user_id=str(admin.id),
                title=title,
                message=message
            ).save()

        # 2. Notify assigned Mentor
        # Find projects where this trainee is assigned
        assignments = ProjectAssignment.objects(trainee_id=req.trainee_id.id)
        project_ids = [a.project_id.id for a in assignments if a.project_id]
        
        # Get all unique mentor ids on these projects
        projects = Project.objects(id__in=project_ids, is_active=True)
        mentor_user_ids = set()
        for p in projects:
            try:
                if p.mentor_id:
                    # Find User where mentor_id matches
                    mentor_user = User.objects(mentor_id=str(p.mentor_id.m_id), is_active=True).first()
                    if mentor_user:
                        mentor_user_ids.add(str(mentor_user.id))
            except Exception:
                pass


        for mentor_uid in mentor_user_ids:
            LeaveNotification(
                user_id=mentor_uid,
                title=title,
                message=message
            ).save()
