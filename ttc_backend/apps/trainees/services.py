
from apps.trainees.models import Trainee, Batch
from apps.trainees.domain_utils import resolve_domains
from apps.authentication.models import User, AuditLog, RefreshToken, PortalSettings
from apps.authentication.services import AuthService
from core.exceptions import ValidationError, ConflictError, NotFoundError
from mongoengine.errors import DoesNotExist, ValidationError as MongoValidationError

class TraineeService:
    """Service class handling Trainee operations and user account provisioning."""

    @staticmethod
    def _build_default_password(first_name: str, roll_number: str) -> str:
        """Build the initial trainee password from the trainee's first name and roll number."""
        name_part = ((first_name or '').strip().split()[0] if first_name and first_name.strip() else '').lower()
        roll_part = ''.join(roll_number.split()).lower() if roll_number else ''
        return f"{name_part}{roll_part}"

    @staticmethod
    def create_trainee(actor_id: str, data: dict) -> Trainee:
        """Create a new Trainee and auto-provision their login account."""
        roll_number = data.get('roll_number')
        email = data.get('email')
        first_name = data.get('first_name')
        last_name = data.get('last_name')
        domain = data.get('domain')
        batch_id = data.get('batch_id')
        section = data.get('section')
        phone = data.get('phone')
        
        # New fields
        college_name = data.get('college_name')
        father_name = data.get('father_name')
        father_phone = data.get('father_phone')
        mother_name = data.get('mother_name')
        mother_phone = data.get('mother_phone')
        year = data.get('year')
        branch = data.get('branch')
        enrollment_number = data.get('enrollment_number')

        batch = Batch.objects(batch_id=batch_id).first()
        if not batch:
            raise ValidationError(f"Batch {batch_id} does not exist.", {"batch_id": ["Invalid batch."]})

        valid_domains = resolve_domains(batch)
        if valid_domains and domain not in valid_domains:
            raise ValidationError(f"Invalid domain. Must be one of: {', '.join(valid_domains)}", {"domain": ["Invalid domain."]})

        if Trainee.objects(roll_number=roll_number, is_active=True).first():
            raise ConflictError("Roll number already exists.", {"roll_number": "A trainee with this roll number already exists."})
        if Trainee.objects(email=email, is_active=True).first():
            raise ConflictError("Email already exists.", {"email": "A trainee with this email address already exists."})

        trainee = Trainee(
            roll_number=roll_number,
            first_name=first_name,
            last_name=last_name,
            email=email,
            domain=domain,
            batch_id=batch,
            section=section,
            phone=phone,
            college_name=college_name,
            father_name=father_name,
            father_phone=father_phone,
            mother_name=mother_name,
            mother_phone=mother_phone,
            year=year,
            branch=branch,
            enrollment_number=enrollment_number
        )
        trainee.save()

        default_pwd = TraineeService._build_default_password(first_name, roll_number)
        try:
            AuthService.create_user(
                email=email,
                password_raw=default_pwd,
                role='trainee',
                full_name=f"{first_name or ''} {last_name or ''}".strip(),
                trainee_id=str(trainee.id)
            )
        except ValidationError:
            trainee.delete()
            raise ConflictError("A user account with this email address already exists.")

        AuditLog(
            actor_id=actor_id,
            action="CREATE_TRAINEE",
            target_type="Trainee",
            target_id=str(trainee.id),
            after_state=data
        ).save()

        return trainee

    @staticmethod
    def update_trainee(actor_id: str, trainee_id: str, data: dict) -> Trainee:
        """Update trainee details, keeping linked User credentials in sync."""
        try:
            trainee = Trainee.objects.get(pk=trainee_id, is_active=True)
        except (Trainee.DoesNotExist, MongoValidationError):
            raise NotFoundError("Trainee not found.")

        before_state = {
            "roll_number": trainee.roll_number,
            "first_name": trainee.first_name,
            "last_name": trainee.last_name,
            "email": trainee.email,
            "domain": trainee.domain,
            "batch_id": trainee.batch_id.batch_id if trainee.batch_id else None,
            "section": trainee.section,
            "phone": trainee.phone,
            "college_name": trainee.college_name,
            "father_name": trainee.father_name,
            "father_phone": trainee.father_phone,
            "mother_name": trainee.mother_name,
            "mother_phone": trainee.mother_phone,
            "year": trainee.year,
            "branch": trainee.branch,
            "enrollment_number": trainee.enrollment_number,
        }

        email = data.get('email')
        roll_number = data.get('roll_number')
        domain = data.get('domain')
        batch_id = data.get('batch_id')

        if batch_id:
            batch = Batch.objects(batch_id=batch_id).first()
            if not batch:
                raise ValidationError(f"Batch {batch_id} does not exist.", {"batch_id": ["Invalid batch."]})
            trainee.batch_id = batch
        else:
            batch = trainee.batch_id

        if domain:
            valid_domains = resolve_domains(batch)
            if valid_domains and domain not in valid_domains:
                raise ValidationError(f"Invalid domain. Must be one of: {', '.join(valid_domains)}", {"domain": ["Invalid domain."]})

        if roll_number and roll_number != trainee.roll_number:
            if Trainee.objects(roll_number=roll_number, is_active=True).first():
                raise ConflictError("Roll number already exists.")
            trainee.roll_number = roll_number

        email_changed = False
        if email and email != trainee.email:
            if Trainee.objects(email=email, is_active=True).first():
                raise ConflictError("Email already exists.")
            trainee.email = email
            email_changed = True

        if data.get('first_name') is not None:
            trainee.first_name = data.get('first_name')
        if data.get('last_name') is not None:
            trainee.last_name = data.get('last_name')
        if 'phone' in data:
            trainee.phone = data.get('phone')
        if data.get('section'):
            trainee.section = data.get('section')
        if domain:
            trainee.domain = domain
            
        for field in ['college_name', 'father_name', 'father_phone', 'mother_name', 'mother_phone', 'year', 'branch', 'enrollment_number']:
            if field in data:
                setattr(trainee, field, data.get(field))

        trainee.save()

        user = User.objects(trainee_id=str(trainee.id), is_active=True).first()
        if user:
            if email_changed:
                user.email = trainee.email
            if data.get('first_name') or data.get('last_name'):
                user.full_name = f"{trainee.first_name or ''} {trainee.last_name or ''}".strip()
            user.save()

        AuditLog(
            actor_id=actor_id,
            action="UPDATE_TRAINEE",
            target_type="Trainee",
            target_id=str(trainee.id),
            before_state=before_state,
            after_state=data
        ).save()

        return trainee

    @staticmethod
    def soft_delete_trainee(actor_id: str, trainee_id: str):
        """Soft delete trainee and deactivate linked User credentials."""
        try:
            trainee = Trainee.objects.get(pk=trainee_id, is_active=True)
        except Exception:
            raise NotFoundError("Trainee not found.")

        trainee.soft_delete()

        user = User.objects(trainee_id=str(trainee.id), is_active=True).first()
        if user:
            user.soft_delete()
            RefreshToken.objects(user_id=str(user.id)).delete()

        AuditLog(
            actor_id=actor_id,
            action="DELETE_TRAINEE",
            target_type="Trainee",
            target_id=str(trainee.id)
        ).save()




class BatchService:
    """Service class handling Batch operations."""

    @staticmethod
    def get_batches(status: str = None) -> list:
        query = Batch.objects(is_active=True)
        if status:
            query = query(batch_status=status)
        return list(query)

    @staticmethod
    def create_batch(actor_id: str, data: dict) -> Batch:
        batch_id = data.get('batch_id')
        batch_year = data.get('batch_year')
        batch_status = data.get('batch_status', 'active')
        min_attendance_threshold = data.get('min_attendance_threshold', 75)
        batch_startdate = data.get('batch_startdate')
        batch_enddate = data.get('batch_enddate')

        if not batch_id or not batch_year:
            raise ValidationError("batch_id and batch_year are required.")

        if Batch.objects(batch_id=batch_id).first():
            raise ConflictError(f"Batch with ID {batch_id} already exists.")

        if batch_status == 'active':
            # Set all other active batches to completed
            Batch.objects(batch_status='active').update(batch_status='completed')
            # Automatically update PortalSettings batch identifier
            from apps.authentication.models import PortalSettings
            settings = PortalSettings.objects.first()
            if settings:
                settings.batch_identifier = batch_id
                settings.save()

        batch = Batch(
            batch_id=batch_id,
            batch_year=batch_year,
            batch_status=batch_status,
            min_attendance_threshold=min_attendance_threshold,
            batch_startdate=batch_startdate,
            batch_enddate=batch_enddate
        )
        if 'domains' in data:
            batch.domains = data['domains']
        if 'branches' in data:
            batch.branches = data['branches']
        if 'departments' in data:
            batch.departments = data['departments']
        batch.save()

        AuditLog(
            actor_id=actor_id,
            action="CREATE_BATCH",
            target_type="Batch",
            target_id=str(batch.batch_id),
            after_state={"batch_id": batch_id, "batch_year": batch_year, "batch_status": batch_status, "batch_startdate": str(batch_startdate), "batch_enddate": str(batch_enddate)}
        ).save()

        return batch

    @staticmethod
    def update_batch(actor_id: str, batch_id: str, data: dict) -> Batch:
        batch = Batch.objects(batch_id=batch_id, is_active=True).first()
        if not batch:
            raise NotFoundError("Batch not found.")

        before_state = {
            "batch_year": batch.batch_year, 
            "batch_status": batch.batch_status,
            "batch_startdate": str(batch.batch_startdate) if batch.batch_startdate else None,
            "batch_enddate": str(batch.batch_enddate) if batch.batch_enddate else None
        }

        new_status = data.get('batch_status')
        if new_status == 'active' and batch.batch_status != 'active':
            # Set all other active batches to completed
            Batch.objects(batch_status='active').update(batch_status='completed')
            # Automatically update PortalSettings batch identifier
            from apps.authentication.models import PortalSettings
            settings = PortalSettings.objects.first()
            if settings:
                settings.batch_identifier = batch_id
                settings.save()

        if 'batch_year' in data:
            batch.batch_year = data['batch_year']
        if 'batch_status' in data:
            batch.batch_status = data['batch_status']
        if 'min_attendance_threshold' in data:
            batch.min_attendance_threshold = data['min_attendance_threshold']
        if 'batch_startdate' in data:
            batch.batch_startdate = data['batch_startdate']
        if 'batch_enddate' in data:
            batch.batch_enddate = data['batch_enddate']
        if 'domains' in data:
            batch.domains = data['domains']
        if 'branches' in data:
            batch.branches = data['branches']
        if 'departments' in data:
            batch.departments = data['departments']

        batch.save()

        AuditLog(
            actor_id=actor_id,
            action="UPDATE_BATCH",
            target_type="Batch",
            target_id=str(batch.batch_id),
            before_state=before_state,
            after_state={
                "batch_year": batch.batch_year, 
                "batch_status": batch.batch_status,
                "batch_startdate": str(batch.batch_startdate),
                "batch_enddate": str(batch.batch_enddate)
            }
        ).save()

        return batch

    @staticmethod
    def delete_batch(actor_id: str, batch_id: str):
        batch = Batch.objects(batch_id=batch_id, is_active=True).first()
        if not batch:
            raise NotFoundError("Batch not found.")

        # Check if any trainees are linked to this batch
        if Trainee.objects(batch_id=batch, is_active=True).count() > 0:
            raise ConflictError("Cannot delete batch as it has active trainees linked to it.")

        AuditLog(
            actor_id=actor_id,
            action="DELETE_BATCH",
            target_type="Batch",
            target_id=str(batch.batch_id),
            after_state={"hard_deleted": True}
        ).save()

        batch.delete()
