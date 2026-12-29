from django.contrib import admin
from django.urls import path

from . import views

urlpatterns = [
    path("", views.game_page, name="fortune-game"),
    path("api/draw/", views.api_draw, name="fortune-draw"),
    path("staff/", views.staff_lookup, name="fortune-staff"),
    path("admin/", admin.site.urls),
]
