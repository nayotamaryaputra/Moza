from django.db import models
from django.contrib.auth.models import User
from django.db.models.signals import post_save
from django.dispatch import receiver
from django.utils.text import slugify
from django.utils import timezone
import math

# --- 1. MODEL PROFIL ASTRONOT (Overpower Edition) ---
class Profile(models.Model):
    TIER_CHOICES = [
        ('Bronze', 'Bronze Pilot'),
        ('Silver', 'Silver Guardian'),
        ('Gold', 'Gold Commander'),
        ('Platinum', 'Platinum Legend'),
        ('Diamond', 'Diamond God'),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    
    # Statistik Utama
    total_xp = models.IntegerField(default=0)
    coins = models.IntegerField(default=0)
    
    # Sistem Streak (Login Harian)
    streak_count = models.IntegerField(default=0, help_text="Jumlah hari login berturut-turut")
    last_activity_date = models.DateField(null=True, blank=True) # Untuk validasi streak harian

    # Kosmetik & Prestasi
    bio = models.TextField(blank=True, default="Ready for takeoff.")
    tier = models.CharField(max_length=20, choices=TIER_CHOICES, default='Bronze')
    
    # Inventory Frame (Disimpan sebagai kode, misal: 'frame_gold')
    current_frame = models.CharField(max_length=50, default="default")

    def __str__(self):
        return f"Astronot {self.user.username} [{self.tier}]"

    # Logika Level: Semakin tinggi level, semakin butuh banyak XP
    @property
    def level(self):
        if self.total_xp <= 0:
            return 1
        # Rumus: 1 + Akar(XP / 100).
        # Contoh: 110 XP -> 1.1 -> Akar = 1.04 -> Level 2 (Lebih wajar)
        return int(1 + (self.total_xp / 100) ** 0.5)

    # Fungsi Update Tier Otomatis
    def update_tier(self):
        lvl = self.level
        old_tier = self.tier
        
        if lvl >= 50: self.tier = 'Diamond'
        elif lvl >= 30: self.tier = 'Platinum'
        elif lvl >= 20: self.tier = 'Gold'
        elif lvl >= 10: self.tier = 'Silver'
        else: self.tier = 'Bronze'
        
        if old_tier != self.tier:
            self.save()
            return True
        return False

# --- 2. MODEL PERPUSTAKAAN GALAKSI (Materi) ---
class Materi(models.Model):
    KATEGORI_CHOICES = [
        ('Programming', 'Programming'),
        ('Design', 'UI/UX Design'),
        ('Softskill', 'Soft Skills'),
        ('Space', 'Space Knowledge'),
    ]

    judul = models.CharField(max_length=200)
    slug = models.SlugField(unique=True, blank=True)
    kategori = models.CharField(max_length=20, choices=KATEGORI_CHOICES, default='Programming')
    deskripsi_singkat = models.TextField(max_length=300)
    isi_materi = models.TextField(help_text="Support HTML")
    cover_image = models.URLField(default="https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=1472&auto=format&fit=crop")
    xp_bonus = models.IntegerField(default=50)
    dibuat_pada = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.judul)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.judul

# --- 3. MODEL MISI UTAMA (Kuis) ---
class Kuis(models.Model):
    LEVEL_CHOICES = [('Easy', 'Mudah'), ('Medium', 'Sedang'), ('Hard', 'Sulit')]
    
    judul = models.CharField(max_length=200)
    slug = models.SlugField(unique=True, blank=True)
    deskripsi = models.TextField()
    tingkat_kesulitan = models.CharField(max_length=10, choices=LEVEL_CHOICES, default='Easy')
    xp_reward = models.IntegerField(default=100)
    coin_reward = models.IntegerField(default=50)
    waktu_pengerjaan = models.IntegerField(default=60, help_text="Detik")
    
    # Unlock Condition (Misi B butuh Misi A)
    syarat_kuis = models.ForeignKey('self', null=True, blank=True, on_delete=models.SET_NULL, help_text="Kuis yang harus diselesaikan dulu")
    
    dibuat_pada = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.judul)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.judul

# --- 4. MODEL SOAL (Pertanyaan) ---
class Soal(models.Model):
    kuis = models.ForeignKey(Kuis, on_delete=models.CASCADE, related_name='soal_soal')
    pertanyaan = models.TextField()
    pilihan_a = models.CharField(max_length=200)
    pilihan_b = models.CharField(max_length=200)
    pilihan_c = models.CharField(max_length=200)
    pilihan_d = models.CharField(max_length=200)
    
    JAWABAN_CHOICES = [('A', 'A'), ('B', 'B'), ('C', 'C'), ('D', 'D')]
    kunci_jawaban = models.CharField(max_length=1, choices=JAWABAN_CHOICES)

    def __str__(self):
        return f"{self.kuis.judul}: {self.pertanyaan[:50]}..."

# --- 5. MODEL RIWAYAT & ANALYTICS (NEW CORE) ---
# Ini untuk menyimpan sejarah user mengerjakan kuis (Penting untuk History & Heatmap)
class RiwayatKuis(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='riwayat_kuis')
    kuis = models.ForeignKey(Kuis, on_delete=models.CASCADE)
    score = models.IntegerField()
    xp_earned = models.IntegerField(default=0)
    coins_earned = models.IntegerField(default=0)
    selesai_pada = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"{self.user.username} - {self.kuis.judul} ({self.score})"

# Ini untuk menyimpan detail jawaban per soal (Untuk Heatmap Admin)
class DetailJawaban(models.Model):
    riwayat = models.ForeignKey(RiwayatKuis, on_delete=models.CASCADE, related_name='detail_jawaban')
    soal = models.ForeignKey(Soal, on_delete=models.CASCADE)
    jawaban_user = models.CharField(max_length=1)
    is_correct = models.BooleanField(default=False)

# --- 6. MODEL INVENTORY (Power-Ups) ---
class Inventory(models.Model):
    ITEM_TYPES = [('PowerUp', 'Power Up'), ('Cosmetic', 'Cosmetic')]
    
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='inventory')
    item_name = models.CharField(max_length=50) # shield, time_freeze, frame_gold
    item_type = models.CharField(max_length=20, choices=ITEM_TYPES, default='PowerUp')
    quantity = models.IntegerField(default=0)
    is_active = models.BooleanField(default=False) # Khusus kosmetik (sedang dipakai/tidak)

    def __str__(self):
        return f"{self.user.username} - {self.item_name} ({self.quantity})"

# --- SIGNALS ---
@receiver(post_save, sender=User)
def create_user_profile(sender, instance, created, **kwargs):
    if created:
        Profile.objects.create(user=instance)

@receiver(post_save, sender=User)
def save_user_profile(sender, instance, **kwargs):
    instance.profile.save()