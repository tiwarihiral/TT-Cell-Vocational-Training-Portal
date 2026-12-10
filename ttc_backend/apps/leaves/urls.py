from django.urls import path
from apps.leaves.views import (
    LeaveListCreateView, LeaveDetailView, LeaveReviewView, LeaveCancelView, LeaveNotificationView
)

urlpatterns = [
    path('', LeaveListCreateView.as_view(), name='leaves_list_create'),
    path('<str:pk>/', LeaveDetailView.as_view(), name='leaves_detail'),
    path('<str:pk>/review/', LeaveReviewView.as_view(), name='leaves_review'),
    path('<str:pk>/cancel/', LeaveCancelView.as_view(), name='leaves_cancel'),
    path('notifications/unread/', LeaveNotificationView.as_view(), name='leaves_notifications_unread'),
    path('notifications/read-all/', LeaveNotificationView.as_view(), name='leaves_notifications_read_all'),
]
