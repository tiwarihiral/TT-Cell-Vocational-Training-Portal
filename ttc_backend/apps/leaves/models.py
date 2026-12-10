import datetime
from mongoengine import Document, StringField, ReferenceField, DateTimeField, BooleanField, CASCADE
from core.mixins import AuditLogMixin, SoftDeleteMixin
from apps.trainees.models import Trainee

LEAVE_TYPES = ['medical', 'casual', 'earned', 'other']
LEAVE_STATUSES = ['pending', 'approved', 'rejected', 'needs_revision']

class LeaveRequest(AuditLogMixin, SoftDeleteMixin, Document):
    """LeaveRequest Document tracking trainee leave requests."""
    trainee_id = ReferenceField(Trainee, reverse_delete_rule=CASCADE, required=True)
    leave_type = StringField(choices=LEAVE_TYPES, required=True)
    start_date = DateTimeField(required=True)
    end_date = DateTimeField(required=True)
    duration_type = StringField(choices=['full_day', 'half_day'], default='full_day')
    half_day_session = StringField(choices=['forenoon', 'afternoon'], null=True)
    reason = StringField(required=True)
    attachment_path = StringField()  # e.g., '/media/leaves/filename.pdf'
    status = StringField(choices=LEAVE_STATUSES, default='pending')
    
    # Review details
    reviewer_id = StringField()  # User.id of reviewer (StringField to avoid direct auth circular reference)
    reviewed_at = DateTimeField()
    reviewer_remarks = StringField()

    meta = {
        'collection': 'leave_requests',
        'indexes': [
            'trainee_id',
            'status',
            ('start_date', 'end_date'),
            'is_active'
        ]
    }

    def __str__(self):
        return f"{self.trainee_id.roll_number} - {self.leave_type} ({self.status})"

class LeaveNotification(Document):
    """Document for tracking in-app notifications for leave events."""
    user_id = StringField(required=True)  # User.id of recipient
    title = StringField(required=True)
    message = StringField(required=True)
    is_read = BooleanField(default=False)
    created_at = DateTimeField(default=datetime.datetime.utcnow)

    meta = {
        'collection': 'leave_notifications',
        'indexes': [
            'user_id',
            'is_read',
            '-created_at'
        ]
    }

    def __str__(self):
        return f"Notify User {self.user_id} - {self.title} (Read: {self.is_read})"
