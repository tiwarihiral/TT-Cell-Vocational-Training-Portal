from mongoengine import Document, StringField
from core.mixins import AuditLogMixin, SoftDeleteMixin

class ActivityMonitor(AuditLogMixin, SoftDeleteMixin, Document):
    """Activity Monitor Document representing vocational tracking monitors."""
    am_id = StringField(primary_key=True)
    first_name = StringField(required=True)
    last_name = StringField(required=False)
    phone_no = StringField(required=True, regex=r'^\d{10}$')
    email = StringField(unique=True, required=True)
    department = StringField(required=True)
    designation = StringField(required=True)

    meta = {
        'collection': 'activity_monitors',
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
        return f"{self.am_id} - {self.full_name}"
