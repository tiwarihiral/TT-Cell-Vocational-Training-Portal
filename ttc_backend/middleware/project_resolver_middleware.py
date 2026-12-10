from apps.projects.models import Project
from bson import ObjectId

class ProjectResolverMiddleware:
    """Middleware to automatically resolve a project code or ID in URL parameters."""
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        return self.get_response(request)

    def process_view(self, request, view_func, view_args, view_kwargs):
        if 'pk' in view_kwargs:
            pk = view_kwargs['pk']
            resolved_pk = None
            try:
                if ObjectId.is_valid(pk):
                    project = Project.objects.get(id=pk, is_active=True)
                    resolved_pk = str(project.id)
            except Exception:
                pass
            
            if not resolved_pk:
                try:
                    project = Project.objects.get(project_code=pk, is_active=True)
                    resolved_pk = str(project.id)
                except Exception:
                    pass
            
            if resolved_pk:
                view_kwargs['pk'] = resolved_pk
