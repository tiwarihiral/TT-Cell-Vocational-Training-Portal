from django.urls import path
from apps.mentors.views import MentorListCreateView, MentorDetailView

urlpatterns = [
    path('', MentorListCreateView.as_view(), name='mentor_list_create'),
    path('<str:pk>/', MentorDetailView.as_view(), name='mentor_detail'),
]
