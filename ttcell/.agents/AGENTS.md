# Project-Specific Rules for TT-CELL Vocational Training

## Student Project Detail Navigation
- **Issue**: Student/Trainee dashboards or projects pages fails to navigate to the specific project detail page (`/trainee/projects/:projectId`).
- **Diagnosis**: 
  - Check the backend `TraineeDashboardStatsView` API response (`/dashboard/trainee-stats/`). Ensure the `project_scores` items returned by the backend include the `id` field (which must be mapped to `str(project.id)`).
  - Check `TraineePages.jsx` in the frontend. Ensure that:
    1. The Current Project card on the Trainee Dashboard handles click navigation (`onClick`) to `/trainee/projects/${current_project.id}` and has `cursor-pointer`.
    2. The project list items under "My Projects" page use `p.id` to navigate to `/trainee/projects/${p.id}`.
    3. The project standings list rows on the Trainee Dashboard also handle click navigation (`onClick`) to `/trainee/projects/${p.id}` and have a `pointer` cursor.
