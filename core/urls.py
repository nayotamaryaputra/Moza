from django.urls import path
from django.contrib.auth import views as auth_views
from . import views

urlpatterns = [
    # --- HALAMAN UTAMA ---
    path('', views.index, name='index'),

    # --- OTENTIKASI ---
    path('login/', auth_views.LoginView.as_view(template_name='login.html'), name='login'),
    path('logout/', auth_views.LogoutView.as_view(next_page='index'), name='logout'),
    path('register/', views.register, name='register'),
    
    # --- FITUR PERSONAL ---
    path('profile/', views.profile_view, name='profile'),
    path('settings/', views.settings_view, name='settings'),

    # --- FITUR UTAMA ---
    path('library/', views.library, name='library'),
    path('library/<slug:slug>/', views.library_detail, name='library_detail'),
    path('missions/', views.mission_list, name='mission_list'),
    path('missions/<slug:slug>/', views.mission_detail, name='mission_detail'),
    path('missions/<slug:slug>/start/', views.mission_detail, name='mission_start'),
    path('missions/review/<int:riwayat_id>/', views.mission_review, name='mission_review'),
    
    # --- FITUR TAMBAHAN (HANGAR & GAMES) ---
    path('hangar/', views.hangar, name='hangar'),
    path('hangar/buy/<str:item_name>/', views.buy_item, name='buy_item'),
    path('hangar/equip/<str:item_name>/', views.equip_item, name='equip_item'), # <--- BARU (JANGAN LEWAT)
    # --- JALUR KABEL BARU UNTUK POWER UP (WAJIB ADA) ---
    path('use_powerup/', views.use_powerup, name='use_powerup'),
    
    path('games/', views.games, name='games'),
    path('leaderboard/', views.leaderboard, name='leaderboard'),

    # --- COMMAND CENTER ---
    path('command-center/', views.admin_dashboard, name='admin_dashboard'),
    path('command-center/create/', views.admin_create_mission, name='admin_create_mission'),
    path('command-center/edit/<int:kuis_id>/', views.admin_edit_mission, name='admin_edit_mission'),
    path('command-center/delete/<int:kuis_id>/', views.admin_delete_mission, name='admin_delete_mission'),
    
    # --- LIBRARY MODULE ---
    path('command-center/library/create/', views.admin_create_materi, name='admin_create_materi'),
    path('command-center/library/edit/<int:materi_id>/', views.admin_edit_materi, name='admin_edit_materi'),
    path('command-center/library/delete/<int:materi_id>/', views.admin_delete_materi, name='admin_delete_materi'),
    
    # --- SOAL MANAGEMENT ---
    path('command-center/mission/<int:kuis_id>/add-question/', views.admin_add_question, name='admin_add_question'),
    path('command-center/question/delete/<int:soal_id>/', views.admin_delete_question, name='admin_delete_question'),
]