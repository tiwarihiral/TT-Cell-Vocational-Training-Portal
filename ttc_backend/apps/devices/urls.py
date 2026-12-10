from django.urls import path
from apps.devices.views import TraineeDeviceListCreateView

urlpatterns = [
    path('', TraineeDeviceListCreateView.as_view(), name='trainee_devices_list_create'),
]
