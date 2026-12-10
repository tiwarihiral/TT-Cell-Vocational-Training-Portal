from django.urls import path
from apps.trainees.views import TraineeListCreateView, TraineeDetailView

urlpatterns = [
    path('', TraineeListCreateView.as_view(), name='trainees_list_create'),

    path('<str:pk>/', TraineeDetailView.as_view(), name='trainees_detail'),
]
