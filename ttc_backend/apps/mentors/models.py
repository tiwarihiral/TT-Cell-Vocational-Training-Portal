from mongoengine import Document, StringField, ListField
from core.mixins import AuditLogMixin, SoftDeleteMixin

class Mentor(AuditLogMixin, SoftDeleteMixin, Document):
    """Mentor Document representing professional mentors tracking student projects."""
    m_id = StringField(primary_key=True)
    first_name = StringField(required=True)
    last_name = StringField(required=False)
    phone_no = StringField(required=True, regex=r'^\d{10}$')
    email = StringField(unique=True, required=True)
    department = StringField(required=True)
    expertise_domains = ListField(StringField(), default=list)

    meta = {
        'collection': 'mentors',
        'indexes': [
            'email',
            'department',
            {
                'fields': ['$first_name', '$last_name'],
                'default_language': 'english'
            }
        ]
    }

    @property
    def full_name(self):
        if self.last_name:
            return f"{self.first_name} {self.last_name}"
        return self.first_name

    def __str__(self):
        return f"{self.m_id} - {self.full_name}"
