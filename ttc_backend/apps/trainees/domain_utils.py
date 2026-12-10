def resolve_domains(batch=None, settings=None):
    if batch and getattr(batch, 'domains', None):
        return list(batch.domains)
    if settings and getattr(settings, 'domains', None):
        return list(settings.domains)
    return []


def resolve_departments(batch=None, settings=None):
    if batch and getattr(batch, 'departments', None):
        return list(batch.departments)
    if settings and getattr(settings, 'departments', None):
        return list(settings.departments)
    return []