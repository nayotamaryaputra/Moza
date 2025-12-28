from django.contrib import admin
from django.utils.html import format_html
from django.db.models import Count, Avg
from .models import Profile, Materi, Kuis, Soal, RiwayatKuis, DetailJawaban, Inventory

# --- 1. CONFIG HALAMAN UTAMA ADMIN ---
admin.site.site_header = "MOZZA COMMAND CENTER"
admin.site.site_title = "Mozza Admin Portal"
admin.site.index_title = "Welcome, Commander"

# --- 2. PROFILE ADMIN (Monitor Pilot) ---
@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'tier_badge', 'level_info', 'total_xp', 'coins', 'streak_info')
    list_filter = ('tier', 'streak_count')
    search_fields = ('user__username',)
    ordering = ('-total_xp',)

    # Badge Tier Keren
    def tier_badge(self, obj):
        colors = {
            'Bronze': '#cd7f32',
            'Silver': '#c0c0c0',
            'Gold': '#ffd700',
            'Platinum': '#e5e4e2',
            'Diamond': '#b9f2ff'
        }
        color = colors.get(obj.tier, '#333')
        return format_html(
            '<span style="color:{}; font-weight:bold;">⬤ {}</span>',
            color, obj.tier
        )
    tier_badge.short_description = 'Rank Tier'

    # Info Level
    def level_info(self, obj):
        return f"Lv. {obj.level}"
    level_info.short_description = 'Level'

    # Info Streak dengan Api
    def streak_info(self, obj):
        if obj.streak_count > 0:
            return format_html('<span style="color:orange;">🔥 {} Days</span>', obj.streak_count)
        return "No Streak"
    streak_info.short_description = 'Daily Streak'

# --- 3. INLINE SOAL (Agar bisa edit soal langsung di dalam Kuis) ---
class SoalInline(admin.StackedInline):
    model = Soal
    extra = 1

@admin.register(Kuis)
class KuisAdmin(admin.ModelAdmin):
    list_display = ('judul', 'tingkat_kesulitan', 'xp_reward', 'total_soal')
    inlines = [SoalInline]
    
    def total_soal(self, obj):
        return obj.soal_soal.count()

# --- 4. ANALYTICS HEATMAP (Fitur Inti: Soal Difficulty) ---
@admin.register(Soal)
class SoalAdmin(admin.ModelAdmin):
    list_display = ('preview_pertanyaan', 'kuis', 'heatmap_difficulty')
    list_filter = ('kuis',)
    
    def preview_pertanyaan(self, obj):
        return obj.pertanyaan[:50] + "..." if len(obj.pertanyaan) > 50 else obj.pertanyaan

    # ALGORITMA HEATMAP
    # Menghitung persentase user yang menjawab SALAH
    def heatmap_difficulty(self, obj):
        # Ambil semua jawaban user untuk soal ini
        total_attempts = DetailJawaban.objects.filter(soal=obj).count()
        if total_attempts == 0:
            return format_html('<span style="color:gray;">Belum ada data</span>')
        
        # Hitung yang benar
        correct_count = DetailJawaban.objects.filter(soal=obj, is_correct=True).count()
        accuracy = (correct_count / total_attempts) * 100
        
        # Tentukan Warna Heatmap
        # Merah = Bahaya (Banyak yang salah, Akurasi < 40%)
        # Kuning = Sedang (Akurasi 40% - 70%)
        # Hijau = Aman (Materi dikuasai, Akurasi > 70%)
        if accuracy < 40:
            color = "#ef4444" # Red
            status = "HARD / DANGER"
        elif accuracy < 70:
            color = "#f59e0b" # Amber
            status = "MEDIUM"
        else:
            color = "#10b981" # Emerald
            status = "EASY"

        # Tampilkan Bar Visual
        return format_html(
            '''
            <div style="width: 100%; background-color: #e5e7eb; border-radius: 4px;">
                <div style="width: {}%; background-color: {}; color: white; text-align: center; border-radius: 4px; font-size: 10px; padding: 2px;">
                    {:.1f}% ({})
                </div>
            </div>
            ''',
            accuracy, color, accuracy, status
        )
    heatmap_difficulty.short_description = "Tingkat Penguasaan Siswa (Heatmap)"

# --- 5. MONITOR RIWAYAT (Read Only) ---
@admin.register(RiwayatKuis)
class RiwayatKuisAdmin(admin.ModelAdmin):
    list_display = ('user', 'kuis', 'score', 'selesai_pada')
    list_filter = ('selesai_pada', 'score')
    readonly_fields = ('user', 'kuis', 'score', 'xp_earned', 'coins_earned')

# --- 6. LAIN-LAIN ---
admin.site.register(Materi)
admin.site.register(Inventory)