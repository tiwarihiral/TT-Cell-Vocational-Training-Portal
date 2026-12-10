from apps.mentors.models import Mentor
from apps.authentication.models import User, AuditLog
from apps.authentication.services import AuthService
from core.exceptions import ValidationError, ConflictError, NotFoundError
from mongoengine.errors import DoesNotExist, ValidationError as MongoValidationError

class MentorService:
    """Service class handling Mentor CRUD operations and user account provisioning."""

    @staticmethod
    def _generate_mentor_id() -> str:
        """Generate a sequential 4-digit m_id, starting at 1001."""
        base = 1000 + Mentor.objects.count() + 1
        while True:
            m_id = str(base)
            if not Mentor.objects(m_id=m_id).first():
                return m_id
            base += 1

    @classmethod
    def create_mentor(cls, actor_id: str, data: dict) -> Mentor:
        """Create a new Mentor and auto-provision their login account."""
        email = data.get('email').strip().lower()
        first_name = data.get('first_name').strip()
        last_name = data.get('last_name', '').strip()
        phone_no = data.get('phone_no').strip()
        department = data.get('department').strip()
        expertise_domains = data.get('expertise_domains', [])

        # Check unique constraints
        if Mentor.objects(email=email, is_active=True).first():
            raise ConflictError("Email already exists.", {"email": "A mentor with this email address already exists."})
        if User.objects(email=email, is_active=True).first():
            raise ConflictError("Email already exists in users.", {"email": "A user with this email address already exists."})

        m_id = cls._generate_mentor_id()

        mentor = Mentor(
            m_id=m_id,
            first_name=first_name,
            last_name=last_name,
            phone_no=phone_no,
            email=email,
            department=department,
            expertise_domains=expertise_domains
        )
        mentor.save()

        # Build default password: first_name capitalized + m_id (e.g. Rahul1001)
        name_part = first_name.split()[0].capitalize()
        default_pwd = f"{name_part}{m_id}"

        try:
            AuthService.create_user(
                email=email,
                password_raw=default_pwd,
                role='mentor',
                full_name=mentor.full_name,
                mentor_id=m_id
            )
        except Exception as e:
            mentor.delete()
            raise ValidationError(f"Failed to create auth user: {str(e)}")

        AuditLog(
            actor_id=actor_id,
            action="CREATE_MENTOR",
            target_type="Mentor",
            target_id=m_id,
            after_state={
                "m_id": m_id,
                "first_name": first_name,
                "last_name": last_name,
                "phone_no": phone_no,
                "email": email,
                "department": department,
                "expertise_domains": expertise_domains
            }
        ).save()

        return mentor

    @classmethod
    def update_mentor(cls, actor_id: str, mentor_id: str, data: dict) -> Mentor:
        """Update mentor details, syncing with linked User credentials."""
        try:
            mentor = Mentor.objects.get(pk=mentor_id, is_active=True)
        except (DoesNotExist, MongoValidationError):
            raise NotFoundError("Mentor not found.")

        before_state = {
            "first_name": mentor.first_name,
            "last_name": mentor.last_name,
            "phone_no": mentor.phone_no,
            "email": mentor.email,
            "department": mentor.department,
            "expertise_domains": mentor.expertise_domains
        }

        # Update Mentor
        if 'first_name' in data:
            mentor.first_name = data['first_name'].strip()
        if 'last_name' in data:
            mentor.last_name = data['last_name'].strip()
        if 'phone_no' in data:
            mentor.phone_no = data['phone_no'].strip()
        if 'department' in data:
            mentor.department = data['department'].strip()
        if 'expertise_domains' in data:
            mentor.expertise_domains = data['expertise_domains']

        email_changed = False
        if 'email' in data:
            new_email = data['email'].strip().lower()
            if new_email != mentor.email:
                if Mentor.objects(email=new_email, is_active=True).first():
                    raise ConflictError("Email already exists.", {"email": "A mentor with this email address already exists."})
                if User.objects(email=new_email, is_active=True).first():
                    raise ConflictError("Email already exists in users.", {"email": "A user with this email address already exists."})
                mentor.email = new_email
                email_changed = True

        mentor.save()

        # Update linked user
        user = User.objects(mentor_id=mentor_id, is_active=True).first()
        if user:
            user.full_name = mentor.full_name
            if email_changed:
                user.email = mentor.email
            user.save()

        AuditLog(
            actor_id=actor_id,
            action="UPDATE_MENTOR",
            target_type="Mentor",
            target_id=mentor_id,
            before_state=before_state,
            after_state={
                "first_name": mentor.first_name,
                "last_name": mentor.last_name,
                "phone_no": mentor.phone_no,
                "email": mentor.email,
                "department": mentor.department,
                "expertise_domains": mentor.expertise_domains
            }
        ).save()

        return mentor

    @classmethod
    def delete_mentor(cls, actor_id: str, mentor_id: str):
        """Soft delete a mentor and deactivate their login account."""
        try:
            mentor = Mentor.objects.get(pk=mentor_id, is_active=True)
        except (DoesNotExist, MongoValidationError):
            raise NotFoundError("Mentor not found.")

        # Soft delete mentor
        mentor.is_active = False
        mentor.save()

        # Disable user login
        User.objects(mentor_id=mentor_id).update(is_active=False)

        AuditLog(
            actor_id=actor_id,
            action="DELETE_MENTOR",
            target_type="Mentor",
            target_id=mentor_id
        ).save()
