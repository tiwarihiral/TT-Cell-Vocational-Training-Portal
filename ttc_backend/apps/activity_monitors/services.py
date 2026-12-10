from apps.activity_monitors.models import ActivityMonitor
from apps.authentication.models import User, AuditLog
from apps.authentication.services import AuthService
from core.exceptions import ValidationError, ConflictError, NotFoundError
from mongoengine.errors import DoesNotExist, ValidationError as MongoValidationError

class ActivityMonitorService:
    """Service class handling Activity Monitor CRUD operations and user account provisioning."""

    @staticmethod
    def _generate_activity_monitor_id() -> str:
        """Generate a sequential 4-digit am_id, starting at 1001."""
        base = 1000 + ActivityMonitor.objects.count() + 1
        while True:
            am_id = str(base)
            if not ActivityMonitor.objects(am_id=am_id).first():
                return am_id
            base += 1

    @classmethod
    def create_activity_monitor(cls, actor_id: str, data: dict) -> ActivityMonitor:
        """Create a new Activity Monitor and auto-provision their login account."""
        email = data.get('email').strip().lower()
        first_name = data.get('first_name').strip()
        last_name = data.get('last_name', '').strip()
        phone_no = data.get('phone_no').strip()
        department = data.get('department').strip()
        designation = data.get('designation').strip()

        # Check unique constraints
        if ActivityMonitor.objects(email=email, is_active=True).first():
            raise ConflictError("Email already exists.", {"email": "An activity monitor with this email address already exists."})
        if User.objects(email=email, is_active=True).first():
            raise ConflictError("Email already exists in users.", {"email": "A user with this email address already exists."})

        am_id = cls._generate_activity_monitor_id()

        activity_monitor = ActivityMonitor(
            am_id=am_id,
            first_name=first_name,
            last_name=last_name,
            phone_no=phone_no,
            email=email,
            department=department,
            designation=designation
        )
        activity_monitor.save()

        # Build default password: first_name capitalized + am_id (e.g. Rahul1045)
        name_part = first_name.split()[0].capitalize()
        default_pwd = f"{name_part}{am_id}"

        try:
            AuthService.create_user(
                email=email,
                password_raw=default_pwd,
                role='activity_monitor',
                full_name=activity_monitor.full_name,
                activity_monitor_id=am_id
            )
        except Exception as e:
            activity_monitor.delete()
            raise ValidationError(f"Failed to create auth user: {str(e)}")

        AuditLog(
            actor_id=actor_id,
            action="CREATE_ACTIVITY_MONITOR",
            target_type="ActivityMonitor",
            target_id=am_id,
            after_state={
                "am_id": am_id,
                "first_name": first_name,
                "last_name": last_name,
                "phone_no": phone_no,
                "email": email,
                "department": department,
                "designation": designation
            }
        ).save()

        return activity_monitor

    @classmethod
    def update_activity_monitor(cls, actor_id: str, am_id: str, data: dict) -> ActivityMonitor:
        """Update activity monitor details, syncing with linked User credentials."""
        try:
            activity_monitor = ActivityMonitor.objects.get(pk=am_id)
        except (DoesNotExist, MongoValidationError):
            raise NotFoundError("Activity Monitor not found.")

        before_state = {
            "first_name": activity_monitor.first_name,
            "last_name": activity_monitor.last_name,
            "phone_no": activity_monitor.phone_no,
            "email": activity_monitor.email,
            "department": activity_monitor.department,
            "designation": activity_monitor.designation,
            "is_active": activity_monitor.is_active
        }

        # Update fields
        if 'first_name' in data:
            activity_monitor.first_name = data['first_name'].strip()
        if 'last_name' in data:
            activity_monitor.last_name = data['last_name'].strip()
        if 'phone_no' in data:
            activity_monitor.phone_no = data['phone_no'].strip()
        if 'department' in data:
            activity_monitor.department = data['department'].strip()
        if 'designation' in data:
            activity_monitor.designation = data['designation'].strip()

        email_changed = False
        if 'email' in data:
            new_email = data['email'].strip().lower()
            if new_email != activity_monitor.email:
                if ActivityMonitor.objects(email=new_email, is_active=True).first():
                    raise ConflictError("Email already exists.", {"email": "An activity monitor with this email address already exists."})
                if User.objects(email=new_email, is_active=True).first():
                    raise ConflictError("Email already exists in users.", {"email": "A user with this email address already exists."})
                activity_monitor.email = new_email
                email_changed = True

        is_active_changed = False
        if 'is_active' in data:
            new_is_active = bool(data['is_active'])
            if new_is_active != activity_monitor.is_active:
                activity_monitor.is_active = new_is_active
                is_active_changed = True

        activity_monitor.save()

        # Update linked user
        user = User.objects(activity_monitor_id=am_id).first()
        if user:
            user.full_name = activity_monitor.full_name
            if email_changed:
                user.email = activity_monitor.email
            if is_active_changed:
                user.is_active = activity_monitor.is_active
            user.save()

        AuditLog(
            actor_id=actor_id,
            action="UPDATE_ACTIVITY_MONITOR",
            target_type="ActivityMonitor",
            target_id=am_id,
            before_state=before_state,
            after_state={
                "first_name": activity_monitor.first_name,
                "last_name": activity_monitor.last_name,
                "phone_no": activity_monitor.phone_no,
                "email": activity_monitor.email,
                "department": activity_monitor.department,
                "designation": activity_monitor.designation,
                "is_active": activity_monitor.is_active
            }
        ).save()

        return activity_monitor

    @classmethod
    def delete_activity_monitor(cls, actor_id: str, am_id: str):
        """Soft delete an activity monitor and deactivate their login account."""
        try:
            activity_monitor = ActivityMonitor.objects.get(pk=am_id, is_active=True)
        except (DoesNotExist, MongoValidationError):
            raise NotFoundError("Activity Monitor not found.")

        # Soft delete
        activity_monitor.is_active = False
        activity_monitor.save()

        # Disable user login
        User.objects(activity_monitor_id=am_id).update(is_active=False)

        AuditLog(
            actor_id=actor_id,
            action="DELETE_ACTIVITY_MONITOR",
            target_type="ActivityMonitor",
            target_id=am_id
        ).save()
