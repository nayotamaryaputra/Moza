/**
 * MOZZA ARCADE CORE v3.1 (Fix Re-Deploy & Loop)
 * Central Processing Unit for Modular Games
 */

const MainEngine = {
    canvas: null,
    ctx: null,
    width: 0,
    height: 0,
    animationId: null,
    lastTime: 0,
    
    // System State
    gameState: 'MENU', 
    activeGameId: null,
    currentGameModule: null,
    score: 0,
    
    // Entities
    particles: [],
    
    // Registry
    modules: {}, 

    // --- 1. SYSTEM INITIALIZATION ---
    
    init: function() {
        this.canvas = document.getElementById('arcadeCanvas');
        if (!this.canvas) return;
        
        this.ctx = this.canvas.getContext('2d', { alpha: false });
        
        this.resize();
        window.addEventListener('resize', () => this.resize());

        window.addEventListener('keydown', (e) => this.handleInput(e));
        this.canvas.addEventListener('mousedown', (e) => this.handleClick(e));
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));

        this.updateLobbyHighscores();
        console.log(">> NEON CORE: SYSTEM ONLINE");
    },

    resize: function() {
        if (!this.canvas) return;
        const parent = this.canvas.parentElement;
        this.canvas.width = parent.clientWidth;
        this.canvas.height = parent.clientHeight;
        this.width = this.canvas.width;
        this.height = this.canvas.height;
    },

    registerGame: function(id, module) {
        this.modules[id] = module;
    },

    // --- 2. GAME FLOW CONTROL ---

    loadGame: function(gameId) {
        if (!this.modules[gameId]) return;

        this.activeGameId = gameId;
        this.currentGameModule = this.modules[gameId];

        // UI Transitions
        document.getElementById('gameLobby').classList.add('hidden');
        document.getElementById('gameLobby').classList.remove('grid');
        
        const consoleEl = document.getElementById('gameConsole');
        consoleEl.classList.remove('hidden');
        consoleEl.classList.add('flex');

        // Setup Console UI
        document.getElementById('gameTitle').innerText = this.currentGameModule.title;
        document.getElementById('controlsInfo').innerText = this.currentGameModule.controls;
        
        // Reset Screens
        this.resetUI();
        
        // Start Loop (Idle)
        this.init(); 
        this.gameState = 'MENU';
        this.lastTime = performance.now(); // Reset waktu agar tidak loncat
        this.loop(this.lastTime);
    },

    // FUNGSI INI YANG DIPERBAIKI UNTUK RE-DEPLOY
    start: function() {
        this.gameState = 'PLAYING';
        this.score = 0;
        this.particles = [];
        this.updateHUD();

        // 1. Bersihkan UI Game Over dengan Benar
        const goScreen = document.getElementById('gameOverScreen');
        goScreen.classList.add('hidden');
        goScreen.classList.remove('flex'); // PENTING: Hapus flex agar tidak memblokir

        document.getElementById('startScreen').classList.add('hidden');

        // 2. Reset Waktu Loop
        this.lastTime = performance.now();

        // 3. Init Module Game (Reset Musuh/Ular/Target)
        if (this.currentGameModule.init) {
            this.currentGameModule.init(this.width, this.height);
        }
    },

    exit: function() {
        this.gameState = 'MENU';
        this.activeGameId = null;
        this.currentGameModule = null;
        
        if (this.animationId) cancelAnimationFrame(this.animationId);

        document.getElementById('gameConsole').classList.add('hidden');
        document.getElementById('gameConsole').classList.remove('flex');
        
        document.getElementById('gameLobby').classList.remove('hidden');
        document.getElementById('gameLobby').classList.add('grid');
        
        this.updateLobbyHighscores();
    },

    restart: function() {
        // Panggil start lagi untuk reset total
        this.start();
    },

    gameOver: function() {
        this.gameState = 'GAMEOVER';
        
        // Save Highscore
        const key = `mozza_hs_${this.activeGameId}`;
        const currentHS = parseInt(localStorage.getItem(key) || 0);
        if (this.score > currentHS) {
            localStorage.setItem(key, this.score);
        }

        document.getElementById('finalScore').innerText = this.score;
        
        // Tampilkan Layar Game Over
        const goScreen = document.getElementById('gameOverScreen');
        goScreen.classList.remove('hidden');
        goScreen.classList.add('flex'); // Pastikan Flex aktif untuk centering
    },

    // --- 3. MAIN RENDER LOOP ---

    loop: function(timestamp) {
        if (!this.ctx) return;

        // Hitung Delta Time (Waktu antar frame)
        // Batasi dt maksimal 50ms agar jika lag/tab pindah, game tidak loncat jauh
        let dt = timestamp - this.lastTime;
        if (dt > 50) dt = 50; 
        this.lastTime = timestamp;

        // A. Clear Screen
        this.ctx.fillStyle = 'rgba(10, 15, 30, 0.25)'; 
        this.ctx.fillRect(0, 0, this.width, this.height);

        // B. Update Game
        if (this.gameState === 'PLAYING' && this.currentGameModule) {
            this.currentGameModule.update(dt, this.score);
            this.currentGameModule.draw(this.ctx);
        }

        // C. Particles
        this.updateParticles();
        this.drawParticles();

        this.animationId = requestAnimationFrame((ts) => this.loop(ts));
    },

    // --- 4. GLOBAL SYSTEMS ---

    spawnParticle: function(x, y, color, count = 5, speed = 5) {
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x: x, y: y,
                vx: (Math.random() - 0.5) * speed,
                vy: (Math.random() - 0.5) * speed,
                life: 1.0,
                color: color,
                size: Math.random() * 3 + 1
            });
        }
    },

    updateParticles: function() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            let p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life -= 0.02;
            p.size *= 0.95;
            if (p.life <= 0) this.particles.splice(i, 1);
        }
    },

    drawParticles: function() {
        this.ctx.globalCompositeOperation = 'lighter';
        for (let p of this.particles) {
            this.ctx.globalAlpha = p.life;
            this.ctx.fillStyle = p.color;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fill();
        }
        this.ctx.globalAlpha = 1.0;
        this.ctx.globalCompositeOperation = 'source-over';
    },

    addScore: function(amount) {
        this.score += amount;
        this.updateHUD();
    },

    updateHUD: function() {
        document.getElementById('currentScore').innerText = this.score;
        
        if (this.currentGameModule && this.currentGameModule.getExtraInfo) {
            const info = this.currentGameModule.getExtraInfo();
            if (info) {
                document.getElementById('hudExtra').classList.remove('hidden');
                document.getElementById('extraLabel').innerText = info.label;
                document.getElementById('extraValue').innerText = info.value;
                document.getElementById('extraValue').style.color = info.color || '#22d3ee';
            } else {
                document.getElementById('hudExtra').classList.add('hidden');
            }
        }
    },

    resetUI: function() {
        document.getElementById('startScreen').classList.remove('hidden');
        
        // Pastikan Game Over benar-benar hilang
        const goScreen = document.getElementById('gameOverScreen');
        goScreen.classList.add('hidden');
        goScreen.classList.remove('flex');

        document.getElementById('hudExtra').classList.add('hidden');
        document.getElementById('currentScore').innerText = '0';
    },

    updateLobbyHighscores: function() {
        const games = ['snake', 'shooter', 'clicker'];
        games.forEach(g => {
            const el = document.getElementById(`hs-${g}`);
            if(el) el.innerText = localStorage.getItem(`mozza_hs_${g}`) || 0;
        });
    },

    // --- 5. INPUT ---

    handleInput: function(e) {
        if (this.gameState === 'PLAYING' && this.currentGameModule && this.currentGameModule.onKeyDown) {
            this.currentGameModule.onKeyDown(e);
        }
    },

    handleClick: function(e) {
        if (this.gameState === 'PLAYING' && this.currentGameModule && this.currentGameModule.onMouseDown) {
            const rect = this.canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            this.currentGameModule.onMouseDown(x, y);
        }
    },
    
    handleMouseMove: function(e) {
        if (this.gameState === 'PLAYING' && this.currentGameModule && this.currentGameModule.onMouseMove) {
            const rect = this.canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            this.currentGameModule.onMouseMove(x, y);
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    MainEngine.init();
});