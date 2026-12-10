from mongoengine import Document, StringField, ReferenceField, DateTimeField, CASCADE
from core.mixins import AuditLogMixin
from apps.authentication.models import User
import datetime

class Device(AuditLogMixin, Document):
    serial_number = StringField(required=True, unique=True, max_length=100)
    device_type = StringField(choices=['Laptop', 'Mobile'], required=True)
    brand = StringField(required=True, max_length=100)
    model = StringField(required=True, max_length=100)
    owner_id = ReferenceField(User, reverse_delete_rule=CASCADE, required=True)
    status = StringField(choices=['Active', 'Blocked', 'Lost', 'Returned'], default='Active')

    meta = {
        'collection': 'devices',
        'indexes': [
            'serial_number',
            'owner_id',
            'device_type',
        ]
    }

    def __str__(self):
        return f"{self.device_type} - {self.brand} {self.model} ({self.serial_number})"

class PermissionRequest(AuditLogMixin, Document):
    device_id = ReferenceField(Device, reverse_delete_rule=CASCADE, required=True)
    status = StringField(choices=['Pending', 'Approved', 'Rejected'], default='Pending')

    meta = {
        'collection': 'permission_requests',
        'indexes': [
            'device_id',
            'status',
        ]
    }
