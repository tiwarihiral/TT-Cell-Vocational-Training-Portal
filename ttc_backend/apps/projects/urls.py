from django.urls import path
from apps.projects.views import (
    ProjectListCreateView, ProjectDetailView, ProjectArchiveView, ProjectUnarchiveView,
    ProjectAssignmentView, ProjectRemoveAssignmentView, AssignmentPermissionView,
    ProjectLeaderToggleView, MilestoneListCreateView, MilestoneDetailView,
    ProjectMessageListCreateView, ProjectAssignMentorView, StudentMilestoneSubmitView,
    MentorMilestoneVerifyView, TraineeProjectStatusUpdateView, ProjectSidebarView
)

urlpatterns = [
    path('', ProjectListCreateView.as_view(), name='projects_list_create'),
    path('sidebar/', ProjectSidebarView.as_view(), name='projects_sidebar'),
    path('<str:pk>/', ProjectDetailView.as_view(), name='projects_detail'),
    path('<str:pk>/status/', TraineeProjectStatusUpdateView.as_view(), name='projects_status_update'),
    path('<str:pk>/archive/', ProjectArchiveView.as_view(), name='projects_archive'),
    path('<str:pk>/unarchive/', ProjectUnarchiveView.as_view(), name='projects_unarchive'),
    path('<str:pk>/assignments/', ProjectAssignmentView.as_view(), name='projects_list_assignments'),
    path('<str:pk>/assign/', ProjectAssignmentView.as_view(), name='projects_assign'),
    path('<str:pk>/assign-mentor/', ProjectAssignMentorView.as_view(), name='projects_assign_mentor'),
    path('<str:pk>/assign/<str:trainee_id>/', ProjectRemoveAssignmentView.as_view(), name='projects_remove_assignment'),
    path('<str:pk>/assignments/<str:trainee_id>/permissions/', AssignmentPermissionView.as_view(), name='projects_assignment_permissions'),
    path('<str:pk>/assignments/<str:trainee_id>/leader/', ProjectLeaderToggleView.as_view(), name='projects_assignment_leader'),
    path('<str:pk>/milestones/', MilestoneListCreateView.as_view(), name='projects_milestones_list_create'),
    path('<str:pk>/milestones/<str:milestone_id>/', MilestoneDetailView.as_view(), name='projects_milestone_detail'),
    path('<str:pk>/milestones/<str:milestone_id>/submit/', StudentMilestoneSubmitView.as_view(), name='projects_milestone_submit'),
    path('<str:pk>/milestones/<str:milestone_id>/verify/', MentorMilestoneVerifyView.as_view(), name='projects_milestone_verify'),
    path('<str:pk>/messages/', ProjectMessageListCreateView.as_view(), name='projects_messages_list_create'),
]

