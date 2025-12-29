from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.contrib.auth.forms import UserCreationForm
from django.contrib.admin.views.decorators import staff_member_required 
from .forms import UserUpdateForm, ProfileUpdateForm, KuisForm, SoalForm
from django.contrib.auth import login
from django.contrib import messages
from django.utils import timezone
from datetime import timedelta
from django.db.models import Sum

from django.http import JsonResponse
import json

# Import Model & Forms (BARU)
from .models import Materi, Kuis, Soal, Profile, Inventory, RiwayatKuis, DetailJawaban
from .forms import UserUpdateForm, ProfileUpdateForm, KuisForm, SoalForm, MateriForm

# --- KONFIGURASI HANGAR (DATABASE ITEM) ---
# Definisi item, harga, dan visual di sini agar mudah dikelola
SHOP_CATALOG = {
    # --- POWER UPS ---
    'shield': {
        'name': 'Energy Shield',
        'type': 'PowerUp',
        'price': 50,
        'description': 'Melindungi dari 1 jawaban salah. Sekali pakai.',
        'icon': 'shield',
        'rarity': 'Common',
        'style': 'blue'
    },
    'time_freeze': {
        'name': 'Cryo Stasis',
        'type': 'PowerUp',
        'price': 100,
        'description': 'Membekukan waktu misi selama 30 detik. Pasif.',
        'icon': 'snowflake',
        'rarity': 'Rare',
        'style': 'cyan'
    },
    'neural_hack': {
        'name': 'Neural Hack',
        'type': 'PowerUp',
        'price': 75,
        'description': 'Menghilangkan 2 jawaban salah (50:50).',
        'icon': 'scissors', 
        'rarity': 'Rare',
        'style': 'purple'
    },
    'warp_drive': {
        'name': 'Warp Drive',
        'type': 'PowerUp',
        'price': 150,
        'description': 'Skip 1 soal sulit. Dianggap benar otomatis.',
        'icon': 'fast-forward',
        'rarity': 'Epic',
        'style': 'cyan'
    },
    'oracle_ai': {
        'name': 'Oracle AI',
        'type': 'PowerUp',
        'price': 300,
        'description': 'AI menunjukkan kunci jawaban yang benar.',
        'icon': 'eye',
        'rarity': 'Legendary',
        'style': 'gold'
    },

    # --- COSMETICS (FRAMES) ---
    'frame_gold': {
        'name': 'Golden Horizon',
        'type': 'Cosmetic',
        'price': 500,
        'description': 'Bingkai avatar emas murni. Simbol kekayaan galaksi.',
        'icon': 'frame',
        'rarity': 'Legendary',
        'style': 'amber'
    },
    'frame_neon': {
        'name': 'Neon Cyber',
        'type': 'Cosmetic',
        'price': 300,
        'description': 'Bingkai holografik dengan efek glitch futuristik.',
        'icon': 'zap',
        'rarity': 'Epic',
        'style': 'purple'
    }
}

# --- HELPER: CEK STREAK HARIAN ---
def check_daily_streak(user):
    if not hasattr(user, 'profile'): return
    
    profile = user.profile
    today = timezone.now().date()
    yesterday = today - timedelta(days=1)

    if profile.last_activity_date != today:
        if profile.last_activity_date == yesterday:
            profile.streak_count += 1
            messages.success(user._request, f"🔥 STREAK ON FIRE! {profile.streak_count} Hari Berturut-turut!")
        else:
            if profile.last_activity_date is not None:
                profile.streak_count = 1
                messages.warning(user._request, "Streak terputus! Mulai lagi dari hari ke-1.")
            else:
                profile.streak_count = 1 
        
        profile.last_activity_date = today
        profile.save()

# --- 1. AUTHENTICATION (REGISTER) ---
def register(request):
    if request.user.is_authenticated:
        return redirect('index')

    if request.method == 'POST':
        form = UserCreationForm(request.POST)
        if form.is_valid():
            user = form.save()
            login(request, user)
            messages.success(request, f"Welcome aboard, Cadet {user.username}!")
            return redirect('index')
        else:
            messages.error(request, "Registrasi gagal. Cek form kembali.")
    else:
        form = UserCreationForm()
    
    return render(request, 'register.html', {'form': form})

# --- 2. PROFILE DASHBOARD ---
@login_required(login_url='login')
def profile_view(request):
    profile = request.user.profile
    recent_history = RiwayatKuis.objects.filter(user=request.user).order_by('-selesai_pada')[:5]
    
    context = {
        'profile': profile,
        'recent_history': recent_history
    }
    return render(request, 'profile.html', context)

# --- 3. SETTINGS ---
@login_required(login_url='login')
def settings_view(request):
    if request.method == 'POST':
        u_form = UserUpdateForm(request.POST, instance=request.user)
        p_form = ProfileUpdateForm(request.POST, instance=request.user.profile)

        if u_form.is_valid() and p_form.is_valid():
            u_form.save()
            p_form.save()
            messages.success(request, f"Data profil berhasil diperbarui, Kapten!")
            return redirect('profile')
    else:
        u_form = UserUpdateForm(instance=request.user)
        p_form = ProfileUpdateForm(instance=request.user.profile)

    context = {
        'u_form': u_form,
        'p_form': p_form
    }
    return render(request, 'settings.html', context)

# --- 4. HOMEPAGE ---
def index(request):
    if request.user.is_authenticated:
        request.user._request = request 
        check_daily_streak(request.user)
    return render(request, 'index.html')

# --- 5. LIBRARY ---
def library(request):
    materi_list = Materi.objects.all().order_by('-dibuat_pada')
    return render(request, 'library.html', {'materi_list': materi_list})

@login_required(login_url='login')
def library_detail(request, slug):
    materi = get_object_or_404(Materi, slug=slug)
    profile = request.user.profile
    
    session_key = f"read_materi_{materi.id}"
    if not request.session.get(session_key):
        profile.total_xp += materi.xp_bonus
        profile.update_tier()
        profile.save()
        request.session[session_key] = True
        messages.success(request, f"Data Downloaded! +{materi.xp_bonus} XP")

    return render(request, 'library_detail.html', {'materi': materi})

# --- 6. HANGAR (SHOP & INVENTORY) [UPGRADED] ---
@login_required(login_url='login')
def hangar(request):
    # Ambil inventory user dari database
    inventory_qs = Inventory.objects.filter(user=request.user)
    user_inventory = {item.item_name: item for item in inventory_qs}
    
    # Gabungkan data Katalog Statis + Data Inventory User
    display_items = []
    for item_id, data in SHOP_CATALOG.items():
        user_item = user_inventory.get(item_id)
        
        owned_qty = user_item.quantity if user_item else 0
        is_owned = owned_qty > 0
        
        # Cek apakah sedang dipakai (Khusus Cosmetic)
        is_equipped = False
        if data['type'] == 'Cosmetic':
            is_equipped = (request.user.profile.current_frame == item_id)

        display_items.append({
            'id': item_id,
            'data': data,
            'quantity': owned_qty,
            'is_owned': is_owned,
            'is_equipped': is_equipped
        })

    context = {
        'display_items': display_items,
        'coins': request.user.profile.coins
    }
    return render(request, 'hangar.html', context)

@login_required(login_url='login')
def buy_item(request, item_name):
    if request.method == 'POST':
        # 1. Validasi Item ada di Katalog
        if item_name not in SHOP_CATALOG:
            messages.error(request, "Item unknown. Transaction aborted.")
            return redirect('hangar')

        item_info = SHOP_CATALOG[item_name]
        price = item_info['price']
        profile = request.user.profile

        # 2. Cek Saldo
        if profile.coins >= price:
            # Potong Saldo
            profile.coins -= price
            profile.save()
            
            # Tambah Item ke Inventory
            inv_item, created = Inventory.objects.get_or_create(
                user=request.user, 
                item_name=item_name,
                defaults={'item_type': item_info['type']}
            )
            inv_item.quantity += 1
            inv_item.save()
            
            messages.success(request, f"Acquired: {item_info['name']}")
        else:
            messages.error(request, "Insufficient Funds. Mission rewards required.")
    
    return redirect('hangar')

@login_required(login_url='login')
def equip_item(request, item_name):
    """Fitur Baru: Memakai Frame/Kosmetik"""
    if request.method == 'POST':
        # Cek kepemilikan
        inv_item = Inventory.objects.filter(user=request.user, item_name=item_name, quantity__gt=0).first()
        
        if inv_item and inv_item.item_type == 'Cosmetic':
            profile = request.user.profile
            profile.current_frame = item_name
            profile.save()
            messages.success(request, f"Equipped: {SHOP_CATALOG[item_name]['name']}")
        else:
            messages.error(request, "Access Denied. Item not available.")
            
    return redirect('hangar')

# --- 7. GAMEPLAY KUIS ---
@login_required(login_url='login')
def mission_list(request):
    kuis_list = Kuis.objects.all().order_by('tingkat_kesulitan', 'judul')
    passed_kuis_ids = RiwayatKuis.objects.filter(
        user=request.user, score__gte=70
    ).values_list('kuis_id', flat=True)

    final_list = []
    for kuis in kuis_list:
        is_locked = False
        if kuis.syarat_kuis and kuis.syarat_kuis.id not in passed_kuis_ids:
            is_locked = True
        
        is_completed = kuis.id in passed_kuis_ids
        kuis.is_locked = is_locked
        kuis.is_completed = is_completed
        final_list.append(kuis)

    return render(request, 'mission_list.html', {'kuis_list': final_list})

@login_required(login_url='login')
def mission_detail(request, slug):
    kuis = get_object_or_404(Kuis, slug=slug)
    soal_list = kuis.soal_soal.all()
    profile = request.user.profile

    # --- LOGIKA POST (SAAT USER SUBMIT JAWABAN) ---
    if request.method == 'POST':
        correct_count = 0
        wrong_answers = 0
        total_soal = soal_list.count()
        
        riwayat = RiwayatKuis.objects.create(user=request.user, kuis=kuis, score=0)

        for soal in soal_list:
            jawaban_user = request.POST.get(f'soal_{soal.id}')
            is_correct = (jawaban_user == soal.kunci_jawaban)
            
            # Cek apakah soal ini di-skip pakai Warp Drive (Logic Frontend mengirim value khusus)
            if jawaban_user == 'WARP_SKIP': 
                is_correct = True # Dianggap benar
            
            if is_correct:
                correct_count += 1
            else:
                wrong_answers += 1
            
            DetailJawaban.objects.create(
                riwayat=riwayat, soal=soal,
                jawaban_user=jawaban_user if jawaban_user else '-', is_correct=is_correct
            )

        # Logic Shield (Otomatis Aktif jika salah)
        shield = Inventory.objects.filter(user=request.user, item_name='shield', quantity__gt=0).first()
        if wrong_answers > 0 and shield:
            messages.info(request, "🛡️ SHIELD ACTIVATED! Damage mitigated.")
            shield.quantity -= 1
            shield.save()
            correct_count += 1 # Tambah 1 poin benar karena diselamatkan shield

        score = int((correct_count / total_soal) * 100) if total_soal > 0 else 0
        riwayat.score = score
        
        passed = score >= 70
        earned_xp = 0
        earned_coins = 0

        if passed:
            earned_xp = kuis.xp_reward
            earned_coins = kuis.coin_reward
            profile.total_xp += earned_xp
            profile.coins += earned_coins
            if profile.update_tier():
                messages.success(request, f"🎖️ PROMOTION! Rank promoted to {profile.tier}!")
            profile.save()
            
            riwayat.xp_earned = earned_xp
            riwayat.coins_earned = earned_coins
            messages.success(request, f"Mission Accomplished! +{earned_xp} XP | +{earned_coins} Coins")
        else:
            messages.error(request, "Mission Failed. Critical damage sustained.")

        riwayat.save()

        context = {
            'kuis': kuis, 'score': score, 'passed': passed,
            'earned_xp': earned_xp, 'earned_coins': earned_coins,
            'riwayat_id': riwayat.id
        }
        return render(request, 'mission_result.html', context)

    # --- LOGIKA GET (SAAT USER BUKA HALAMAN MISI) ---
    # Cek Power Up apa saja yang dimiliki user
    user_inventory = Inventory.objects.filter(user=request.user, quantity__gt=0)
    
    context = {
        'kuis': kuis, 
        'soal_list': soal_list,
        # Kirim status kepemilikan item ke HTML
        'has_shield': user_inventory.filter(item_name='shield').exists(),
        'has_time_freeze': user_inventory.filter(item_name='time_freeze').exists(),
        'has_neural': user_inventory.filter(item_name='neural_hack').exists(),
        'has_warp': user_inventory.filter(item_name='warp_drive').exists(),
        'has_oracle': user_inventory.filter(item_name='oracle_ai').exists(),
    }
    return render(request, 'mission_play.html', context)

@login_required(login_url='login')
def mission_review(request, riwayat_id):
    riwayat = get_object_or_404(RiwayatKuis, id=riwayat_id, user=request.user)
    detail_jawaban = riwayat.detail_jawaban.all()
    return render(request, 'mission_review.html', {
        'riwayat': riwayat,
        'detail_jawaban': detail_jawaban
    })

# --- API UNTUK POWER UP (AJAX CALL) ---
@login_required
def use_powerup(request):
    """
    Fungsi ini dipanggil oleh Javascript saat user klik tombol Power Up.
    Tugasnya: Cek stok -> Kurangi stok -> Beri respon sukses.
    """
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            item_name = data.get('item_name')
            
            # Cari item di inventory user
            item = Inventory.objects.filter(user=request.user, item_name=item_name, quantity__gt=0).first()
            
            if item:
                # Kurangi stok
                item.quantity -= 1
                item.save()
                return JsonResponse({
                    'status': 'success', 
                    'message': f'{item_name} activated!', 
                    'remaining': item.quantity
                })
            else:
                return JsonResponse({'status': 'error', 'message': 'Item out of stock!'}, status=400)
                
        except Exception as e:
            return JsonResponse({'status': 'error', 'message': str(e)}, status=500)
            
    return JsonResponse({'status': 'error', 'message': 'Invalid request'}, status=400)

# --- 8. FITUR TAMBAHAN ---
@login_required(login_url='login')
def games(request):
    return render(request, 'games.html')

def leaderboard(request):
    # 1. Ambil Data Real (Top 10)
    top_pilots = list(Profile.objects.select_related('user').order_by('-total_xp')[:10])
    
    # 2. Logika "Always 10 Slots"
    # Jika pilot kurang dari 10, isi sisanya dengan None (Kosong)
    # Ini agar Podium & List di HTML tetap tergambar lengkap
    while len(top_pilots) < 10:
        top_pilots.append(None)

    # Kirim ke template
    return render(request, 'leaderboard.html', {'top_pilots': top_pilots})

# --- COMMAND CENTER (ADMIN) ---
@staff_member_required(login_url='index')
def admin_dashboard(request):
    kuis_list = Kuis.objects.all().order_by('-dibuat_pada')
    materi_list = Materi.objects.all().order_by('-dibuat_pada')
    return render(request, 'admin_dashboard.html', {'kuis_list': kuis_list, 'materi_list': materi_list})

@staff_member_required(login_url='index')
def admin_create_mission(request):
    if request.method == 'POST':
        form = KuisForm(request.POST)
        if form.is_valid():
            kuis = form.save()
            messages.success(request, "Mission Blueprint Created!")
            return redirect('admin_edit_mission', kuis_id=kuis.id)
    else:
        form = KuisForm()
    return render(request, 'admin_mission_form.html', {'form': form, 'title': 'Create New Mission'})

@staff_member_required(login_url='index')
def admin_edit_mission(request, kuis_id):
    kuis = get_object_or_404(Kuis, id=kuis_id)
    soal_list = kuis.soal_soal.all()
    if request.method == 'POST':
        form = KuisForm(request.POST, instance=kuis)
        if form.is_valid():
            form.save()
            messages.success(request, "Mission Data Updated!")
            return redirect('admin_dashboard')
    else:
        form = KuisForm(instance=kuis)
    return render(request, 'admin_mission_form.html', {'form': form, 'kuis': kuis, 'soal_list': soal_list, 'title': 'Edit Mission Configuration'})

@staff_member_required(login_url='index')
def admin_delete_mission(request, kuis_id):
    kuis = get_object_or_404(Kuis, id=kuis_id)
    kuis.delete()
    messages.success(request, "Mission Deleted.")
    return redirect('admin_dashboard')

@staff_member_required(login_url='index')
def admin_add_question(request, kuis_id):
    kuis = get_object_or_404(Kuis, id=kuis_id)
    if request.method == 'POST':
        form = SoalForm(request.POST)
        if form.is_valid():
            soal = form.save(commit=False)
            soal.kuis = kuis
            soal.save()
            messages.success(request, "Target Added!")
        else:
            messages.error(request, "Failed to add question.")
    return redirect('admin_edit_mission', kuis_id=kuis.id)

@staff_member_required(login_url='index')
def admin_delete_question(request, soal_id):
    soal = get_object_or_404(Soal, id=soal_id)
    kuis_id = soal.kuis.id
    soal.delete()
    messages.success(request, "Target Removed.")
    return redirect('admin_edit_mission', kuis_id=kuis_id)

@staff_member_required(login_url='index')
def admin_create_materi(request):
    if request.method == 'POST':
        form = MateriForm(request.POST)
        if form.is_valid():
            form.save()
            messages.success(request, "Module Uploaded.")
            return redirect('admin_dashboard')
    else:
        form = MateriForm()
    return render(request, 'admin_materi_form.html', {'form': form, 'title': 'Upload New Module'})

@staff_member_required(login_url='index')
def admin_edit_materi(request, materi_id):
    materi = get_object_or_404(Materi, id=materi_id)
    if request.method == 'POST':
        form = MateriForm(request.POST, instance=materi)
        if form.is_valid():
            form.save()
            messages.success(request, "Module Updated.")
            return redirect('admin_dashboard')
    else:
        form = MateriForm(instance=materi)
    return render(request, 'admin_materi_form.html', {'form': form, 'title': 'Update Module Data'})

@staff_member_required(login_url='index')
def admin_delete_materi(request, materi_id):
    materi = get_object_or_404(Materi, id=materi_id)
    materi.delete()
    messages.success(request, "Module Deleted.")
    return redirect('admin_dashboard')