from django import forms
from django.contrib.auth.models import User
from .models import Profile, Kuis, Soal, Materi

# --- CONSTANT STYLING (STYLE REGISTER.HTML) ---
# Input dengan border kiri tebal, background gelap transparan, font mono, dan clip-path sudut
TECH_INPUT = "w-full bg-slate-900/50 border-l-2 border-white/10 px-5 py-4 text-white font-mono text-sm focus:outline-none focus:bg-slate-800 focus:border-indigo-500 transition-all placeholder-gray-600"
TECH_SELECT = "w-full bg-slate-900/50 border-l-2 border-white/10 px-5 py-4 text-white font-mono text-sm focus:outline-none focus:bg-slate-800 focus:border-indigo-500 transition-all cursor-pointer appearance-none"

# --- FORM UPDATE DATA AKUN ---
class UserUpdateForm(forms.ModelForm):
    email = forms.EmailField(widget=forms.TextInput(attrs={'class': 'bg-transparent border-none text-white w-full focus:outline-none'}))
    first_name = forms.CharField(required=False, widget=forms.TextInput(attrs={'class': 'bg-transparent border-none text-white w-full focus:outline-none'}))
    last_name = forms.CharField(required=False, widget=forms.TextInput(attrs={'class': 'bg-transparent border-none text-white w-full focus:outline-none'}))

    class Meta:
        model = User
        fields = ['email', 'first_name', 'last_name']

class ProfileUpdateForm(forms.ModelForm):
    bio = forms.CharField(widget=forms.Textarea(attrs={'rows': 3, 'class': 'w-full bg-slate-900/50 border-l-2 border-white/10 p-4 text-white focus:border-cyan-500 focus:outline-none'}))
    class Meta:
        model = Profile
        fields = ['bio']

# --- [UPGRADED] FORM MISI (KUIS) ---
class KuisForm(forms.ModelForm):
    class Meta:
        model = Kuis
        fields = ['judul', 'deskripsi', 'tingkat_kesulitan', 'xp_reward', 'coin_reward', 'waktu_pengerjaan']
        # Kita tambahkan style clip-path inline di widget attributes
        widgets = {
            'judul': forms.TextInput(attrs={'class': TECH_INPUT, 'placeholder': 'MISSION CODENAME', 'style': 'clip-path: polygon(0 0, 100% 0, 100% 85%, 97% 100%, 0 100%);'}),
            'deskripsi': forms.Textarea(attrs={'class': TECH_INPUT, 'rows': 3, 'placeholder': 'OPERATIONAL BRIEFING...', 'style': 'clip-path: polygon(0 0, 100% 0, 100% 90%, 98% 100%, 0 100%);'}),
            'tingkat_kesulitan': forms.Select(attrs={'class': TECH_SELECT, 'style': 'clip-path: polygon(0 0, 100% 0, 100% 85%, 97% 100%, 0 100%);'}),
            'xp_reward': forms.NumberInput(attrs={'class': TECH_INPUT, 'placeholder': '0', 'style': 'clip-path: polygon(0 0, 100% 0, 100% 85%, 97% 100%, 0 100%);'}),
            'coin_reward': forms.NumberInput(attrs={'class': TECH_INPUT, 'placeholder': '0', 'style': 'clip-path: polygon(0 0, 100% 0, 100% 85%, 97% 100%, 0 100%);'}),
            'waktu_pengerjaan': forms.NumberInput(attrs={'class': TECH_INPUT, 'placeholder': 'SECONDS', 'style': 'clip-path: polygon(0 0, 100% 0, 100% 85%, 97% 100%, 0 100%);'}),
        }

# --- [UPGRADED] FORM SOAL ---
class SoalForm(forms.ModelForm):
    class Meta:
        model = Soal
        fields = ['pertanyaan', 'pilihan_a', 'pilihan_b', 'pilihan_c', 'pilihan_d', 'kunci_jawaban']
        widgets = {
            'pertanyaan': forms.Textarea(attrs={'class': TECH_INPUT, 'rows': 3, 'placeholder': 'TARGET DATA (QUESTION)...', 'style': 'clip-path: polygon(0 0, 100% 0, 100% 90%, 98% 100%, 0 100%);'}),
            'pilihan_a': forms.TextInput(attrs={'class': TECH_INPUT.replace('focus:border-indigo-500', 'focus:border-cyan-400'), 'placeholder': 'PARAMETER A', 'style': 'clip-path: polygon(0 0, 100% 0, 100% 85%, 97% 100%, 0 100%);'}),
            'pilihan_b': forms.TextInput(attrs={'class': TECH_INPUT.replace('focus:border-indigo-500', 'focus:border-emerald-400'), 'placeholder': 'PARAMETER B', 'style': 'clip-path: polygon(0 0, 100% 0, 100% 85%, 97% 100%, 0 100%);'}),
            'pilihan_c': forms.TextInput(attrs={'class': TECH_INPUT.replace('focus:border-indigo-500', 'focus:border-amber-400'), 'placeholder': 'PARAMETER C', 'style': 'clip-path: polygon(0 0, 100% 0, 100% 85%, 97% 100%, 0 100%);'}),
            'pilihan_d': forms.TextInput(attrs={'class': TECH_INPUT.replace('focus:border-indigo-500', 'focus:border-rose-400'), 'placeholder': 'PARAMETER D', 'style': 'clip-path: polygon(0 0, 100% 0, 100% 85%, 97% 100%, 0 100%);'}),
            'kunci_jawaban': forms.Select(attrs={'class': TECH_SELECT, 'style': 'clip-path: polygon(0 0, 100% 0, 100% 85%, 97% 100%, 0 100%);'}),
        }

# --- [BARU] FORM MATERI (LIBRARY) ---
class MateriForm(forms.ModelForm):
    class Meta:
        model = Materi
        fields = ['judul', 'kategori', 'deskripsi_singkat', 'isi_materi', 'cover_image', 'xp_bonus']
        widgets = {
            'judul': forms.TextInput(attrs={
                'class': TECH_INPUT, 
                'placeholder': 'MODULE TITLE', 
                'style': 'clip-path: polygon(0 0, 100% 0, 100% 85%, 97% 100%, 0 100%);'
            }),
            'kategori': forms.Select(attrs={
                'class': TECH_SELECT, 
                'style': 'clip-path: polygon(0 0, 100% 0, 100% 85%, 97% 100%, 0 100%);'
            }),
            'deskripsi_singkat': forms.Textarea(attrs={
                'class': TECH_INPUT, 
                'rows': 2, 
                'placeholder': 'SHORT SUMMARY...', 
                'style': 'clip-path: polygon(0 0, 100% 0, 100% 90%, 98% 100%, 0 100%);'
            }),
            'isi_materi': forms.Textarea(attrs={
                'class': TECH_INPUT, 
                'rows': 12, 
                'placeholder': 'FULL DATA CONTENT (HTML SUPPORTED)...', 
                'style': 'clip-path: polygon(0 0, 100% 0, 100% 98%, 99% 100%, 0 100%);'
            }),
            'cover_image': forms.URLInput(attrs={
                'class': TECH_INPUT, 
                'placeholder': 'IMAGE URL (HTTPS://...)', 
                'style': 'clip-path: polygon(0 0, 100% 0, 100% 85%, 97% 100%, 0 100%);'
            }),
            'xp_bonus': forms.NumberInput(attrs={
                'class': TECH_INPUT, 
                'placeholder': 'XP REWARD', 
                'style': 'clip-path: polygon(0 0, 100% 0, 100% 85%, 97% 100%, 0 100%);'
            }),
        }