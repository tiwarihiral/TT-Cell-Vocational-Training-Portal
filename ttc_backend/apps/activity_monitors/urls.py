from django.urls import path
from apps.activity_monitors.views import ActivityMonitorListCreateView, ActivityMonitorDetailView

urlpatterns = [
    path('', ActivityMonitorListCreateView.as_view(), name='activity_monitor_list_create'),
    path('<str:pk>/', ActivityMonitorDetailView.as_view(), name='activity_monitor_detail'),
]
