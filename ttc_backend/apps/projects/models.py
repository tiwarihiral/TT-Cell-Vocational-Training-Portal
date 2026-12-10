import datetime
from mongoengine import Document, StringField, IntField, BooleanField, ListField, ReferenceField, DateTimeField, CASCADE, NULLIFY
from core.mixins import AuditLogMixin, SoftDeleteMixin
from apps.trainees.models import Trainee, Batch
from apps.mentors.models import Mentor

PROJECT_STATUSES = ['planning', 'in_progress', 'submitted', 'completed']

class Project(AuditLogMixin, SoftDeleteMixin, Document):
    """Project Document representing Capstone Projects."""
    project_code = StringField(unique=True, required=True, regex=r'^[a-zA-Z0-9_\-\/\\: ]{1,20}$')
    title = StringField(required=True)
    description = StringField(required=True)
    domain = StringField(required=True)
    system_domain = StringField(choices=['Hardware', 'Software'], default='Software')
    team = IntField(default=1)  # Recommended team size
    progress = IntField(default=0, min_value=0, max_value=100)
    status = StringField(choices=PROJECT_STATUSES, default='planning')
    score = IntField(min_value=0, max_value=100)
    stack = ListField(StringField())
    created_by = StringField(required=True)  # User.id of admin creator
    is_archived = BooleanField(default=False)
    batch_id = ReferenceField(Batch, reverse_delete_rule=CASCADE, required=True)
    mentor_id = ReferenceField('Mentor', reverse_delete_rule=NULLIFY, null=True, required=False)

    meta = {
        'collection': 'projects',
        'indexes': [
            'project_code',
            'status',
            'domain',
            'is_archived',
            {
                'fields': ['$title', '$description'],
                'default_language': 'english'
            },
            ('is_archived', 'status'),
            ('is_archived', 'domain')
        ]
    }

    def __str__(self):
        return f"{self.project_code} - {self.title}"

class ProjectAssignment(Document):
    """Document storing associations of Trainees assigned to Projects."""
    project_id = ReferenceField(Project, reverse_delete_rule=CASCADE)  # CASCADE
    trainee_id = ReferenceField(Trainee, reverse_delete_rule=CASCADE)  # CASCADE
    deadline_override = DateTimeField()
    is_leader = BooleanField(default=False)

    meta = {
        'collection': 'project_assignments',
        'indexes': [
            'project_id',
            'trainee_id',
            # Compound unique index to prevent duplicate assignments
            {'fields': ['project_id', 'trainee_id'], 'unique': True}
        ]
    }

class Milestone(AuditLogMixin, Document):
    """Milestone Document tracking project milestones."""
    project_id = ReferenceField(Project, reverse_delete_rule=CASCADE, required=True)
    title = StringField(required=True, max_length=200)
    description = StringField(max_length=1000)
    due_date = DateTimeField()
    status = StringField(default='pending', choices=['pending', 'in_progress', 'pending_verification', 'completed', 'overdue'])
    progress = IntField(default=0, min_value=0, max_value=100)
    feedback = StringField(max_length=1000)

    meta = {
        'collection': 'milestones',
        'indexes': [
            'project_id',
            ('project_id', 'status')
        ]
    }

class ProjectMessage(Document):
    """ProjectMessage Document representing group messages."""
    project_id = ReferenceField(Project, reverse_delete_rule=CASCADE, required=True)
    sender_id = StringField(required=True)
    sender_name = StringField(required=True)
    sender_role = StringField(choices=['admin', 'trainee'], required=True)
    message = StringField(required=True, max_length=2000)
    created_at = DateTimeField(default=datetime.datetime.utcnow)

    meta = {
        'collection': 'project_messages',
        'indexes': [
            'project_id',
            ('project_id', 'created_at')
        ]
    }

