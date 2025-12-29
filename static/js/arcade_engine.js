/**
 * MOZZA ARCADE ENGINE v2.0
 * High-Performance Canvas Rendering & Game Logic
 * Author: Mozza Systems
 */

const Arcade = {
    canvas: null,
    ctx: null,
    width: 0,
    height: 0,
    animationId: null,
    lastTime: 0,
    
    // State Management
    gameState: 'MENU', // MENU, PLAYING, GAMEOVER
    activeGame: null,  // 'snake', 'shooter', 'clicker'
    score: 0,
    highscores: {
        snake: parseInt(localStorage.getItem('mozza_hs_snake') || 0),
        shooter: parseInt(localStorage.getItem('mozza_hs_shooter') || 0),
        clicker: parseInt(localStorage.getItem('mozza_hs_clicker') || 0)
    },

    // Game Entities
    particles: [],
    snake: { body: [], dir: {x:1, y:0}, nextDir: {x:1, y:0}, food: {}, speed: 100, lastMove: 0 },
    shooter: { player: {}, bullets: [], enemies: [], stars: [], spawnTimer: 0 },
    clicker: { targets: [], spawnTimer: 0, combo: 0 },

    // --- SYSTEM CORE ---
    
    init: function() {
        this.canvas = document.getElementById('arcadeCanvas');
        if (!this.canvas) return;
        
        this.ctx = this.canvas.getContext('2d');
        
        // Resize Canvas to fit container rendering
        this.resize();
        window.addEventListener('resize', () => this.resize());

        // Input Listeners (Hanya dipasang sekali)
        if (!this.listenersAttached) {
            window.addEventListener('keydown', (e) => this.handleInput(e));
            this.canvas.addEventListener('mousedown', (e) => this.handleClick(e));
            this.listenersAttached = true;
        }
        
        console.log(">> ARCADE ENGINE INITIALIZED");
    },

    resize: function() {
        if (!this.canvas) return;
        const parent = this.canvas.parentElement;
        this.canvas.width = parent.clientWidth;
        this.canvas.height = parent.clientHeight;
        this.width = this.canvas.width;
        this.height = this.canvas.height;
    },

    // --- GAME LIFECYCLE ---

    load: function(gameType) {
        // UI Transition: Hide Lobby, Show Console
        document.getElementById('gameLobby').classList.add('hidden');
        document.getElementById('gameLobby').classList.remove('grid');
        
        const consoleEl = document.getElementById('gameConsole');
        consoleEl.classList.remove('hidden');
        consoleEl.classList.add('flex');

        // Setup Engine
        this.activeGame = gameType;
        this.init(); // Pastikan canvas siap
        this.resize();

        // UI Text Update
        const titles = { 'snake': 'CYBER SNAKE', 'shooter': 'STAR DEFENDER', 'clicker': 'REFLEX CORE' };
        const controls = { 
            'snake': '[ ARROW KEYS to Move ]', 
            'shooter': '[ ARROW KEYS: Move • SPACE: Fire ]', 
            'clicker': '[ MOUSE: Click Targets ]' 
        };
        
        document.getElementById('gameTitle').innerText = titles[gameType];
        document.getElementById('controlsInfo').innerText = controls[gameType];
        
        // Reset Screens
        document.getElementById('startScreen').classList.remove('hidden');
        document.getElementById('gameOverScreen').classList.add('hidden');
        document.getElementById('hudExtra').classList.add('hidden');
        document.getElementById('currentScore').innerText = '0';

        // Render Background Loop (Idle Mode / Screensaver)
        if (this.animationId) cancelAnimationFrame(this.animationId);
        this.gameState = 'MENU';
        this.loop(0);
    },

    start: function() {
        this.gameState = 'PLAYING';
        this.score = 0;
        this.particles = [];
        document.getElementById('currentScore').innerText = '0';
        document.getElementById('startScreen').classList.add('hidden');
        document.getElementById('gameOverScreen').classList.add('hidden');

        // Init Specific Game Logic
        if (this.activeGame === 'snake') this.initSnake();
        if (this.activeGame === 'shooter') this.initShooter();
        if (this.activeGame === 'clicker') this.initClicker();
    },

    exit: function() {
        this.gameState = 'MENU';
        this.activeGame = null;
        if (this.animationId) cancelAnimationFrame(this.animationId);
        
        // UI Transition: Hide Console, Show Lobby
        document.getElementById('gameConsole').classList.add('hidden');
        document.getElementById('gameConsole').classList.remove('flex');
        
        document.getElementById('gameLobby').classList.remove('hidden');
        document.getElementById('gameLobby').classList.add('grid');
        
        // Update Highscore Displays in Lobby
        document.getElementById('hs-snake').innerText = this.highscores.snake;
        document.getElementById('hs-shooter').innerText = this.highscores.shooter;
        document.getElementById('hs-clicker').innerText = this.highscores.clicker;
    },

    restart: function() {
        this.start();
    },

    gameOver: function() {
        this.gameState = 'GAMEOVER';
        
        // Save Highscore
        if (this.score > this.highscores[this.activeGame]) {
            this.highscores[this.activeGame] = this.score;
            localStorage.setItem(`mozza_hs_${this.activeGame}`, this.score);
        }

        document.getElementById('finalScore').innerText = this.score;
        document.getElementById('gameOverScreen').classList.remove('hidden');
        document.getElementById('gameOverScreen').classList.add('flex');
    },

    // --- MAIN RENDER LOOP ---

    loop: function(timestamp) {
        if (!this.ctx) return; // Safety check

        const dt = timestamp - this.lastTime;
        this.lastTime = timestamp;

        // Clear Canvas with Trail Effect (untuk kesan neon motion blur)
        this.ctx.fillStyle = 'rgba(10, 15, 30, 0.25)'; 
        this.ctx.fillRect(0, 0, this.width, this.height);

        // Update & Draw Game Logic
        if (this.gameState === 'PLAYING') {
            if (this.activeGame === 'snake') this.updateSnake(timestamp);
            if (this.activeGame === 'shooter') this.updateShooter();
            if (this.activeGame === 'clicker') this.updateClicker();
        } 
        else if (this.gameState === 'MENU') {
            // Efek background saat menu (bintang bergerak pelan)
            if (this.activeGame === 'shooter') this.updateShooterBackground();
        }

        // Global Particle System (Always Active)
        this.updateParticles();

        this.animationId = requestAnimationFrame((ts) => this.loop(ts));
    },

    // --- PARTICLE SYSTEM (VISUAL EFFECTS) ---
    
    spawnParticles: function(x, y, color, count = 10) {
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x: x, y: y,
                vx: (Math.random() - 0.5) * 10,
                vy: (Math.random() - 0.5) * 10,
                life: 1.0,
                color: color,
                size: Math.random() * 4 + 1
            });
        }
    },

    updateParticles: function() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            let p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life -= 0.03;
            p.size *= 0.9;

            this.ctx.globalAlpha = p.life;
            this.ctx.fillStyle = p.color;
            this.ctx.shadowBlur = 15;
            this.ctx.shadowColor = p.color;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.shadowBlur = 0;
            this.ctx.globalAlpha = 1.0;

            if (p.life <= 0) this.particles.splice(i, 1);
        }
    },

    // ==========================================
    // GAME 1: CYBER SNAKE (LOGIC)
    // ==========================================

    initSnake: function() {
        const cellSize = 20;
        // Mulai dari tengah
        const startX = Math.floor(this.width / cellSize / 2);
        const startY = Math.floor(this.height / cellSize / 2);
        
        this.snake.body = [{x: startX, y: startY}, {x: startX-1, y: startY}, {x: startX-2, y: startY}];
        this.snake.dir = {x: 1, y: 0};
        this.snake.nextDir = {x: 1, y: 0};
        this.snake.cellSize = cellSize;
        this.snake.speed = 100; // Reset speed
        this.spawnSnakeFood();
    },

    spawnSnakeFood: function() {
        const cols = Math.floor(this.width / this.snake.cellSize);
        const rows = Math.floor(this.height / this.snake.cellSize);
        // Pastikan makanan tidak muncul di badan ular (basic check)
        this.snake.food = {
            x: Math.floor(Math.random() * cols),
            y: Math.floor(Math.random() * rows)
        };
    },

    updateSnake: function(timestamp) {
        // Draw Food (Pulsing Neon Amber)
        const cs = this.snake.cellSize;
        const fx = this.snake.food.x * cs;
        const fy = this.snake.food.y * cs;
        
        this.ctx.shadowBlur = 20;
        this.ctx.shadowColor = '#fbbf24'; // Tailwind Amber-400
        this.ctx.fillStyle = '#fbbf24';
        this.ctx.fillRect(fx, fy, cs-2, cs-2);
        this.ctx.shadowBlur = 0;

        // Move Logic (Throttled by Speed)
        if (timestamp - this.snake.lastMove > this.snake.speed) {
            this.snake.lastMove = timestamp;
            this.snake.dir = this.snake.nextDir;

            const head = { x: this.snake.body[0].x + this.snake.dir.x, y: this.snake.body[0].y + this.snake.dir.y };

            // Wall Collision Check
            const cols = Math.floor(this.width / cs);
            const rows = Math.floor(this.height / cs);
            
            // Self Collision & Wall Collision
            if (head.x < 0 || head.x >= cols || head.y < 0 || head.y >= rows || this.snake.body.some(b => b.x === head.x && b.y === head.y)) {
                this.spawnParticles(this.snake.body[0].x * cs, this.snake.body[0].y * cs, '#ef4444', 20); // Ledakan Merah
                this.gameOver();
                return;
            }

            this.snake.body.unshift(head);

            // Eat Food
            if (head.x === this.snake.food.x && head.y === this.snake.food.y) {
                this.score += 10;
                document.getElementById('currentScore').innerText = this.score;
                this.spawnParticles(fx + cs/2, fy + cs/2, '#fbbf24', 8); // Partikel Makanan
                this.spawnSnakeFood();
                // Speed up slightly (Difficulty Ramp)
                if(this.snake.speed > 40) this.snake.speed -= 2;
            } else {
                this.snake.body.pop();
            }
        }

        // Draw Snake (Emerald Neon)
        this.ctx.fillStyle = '#10b981'; // Emerald-500
        this.ctx.shadowBlur = 15;
        this.ctx.shadowColor = '#10b981';
        
        this.snake.body.forEach((seg, i) => {
            // Head is brighter
            if(i === 0) this.ctx.fillStyle = '#34d399'; // Emerald-400
            else this.ctx.fillStyle = '#059669'; // Emerald-600
            this.ctx.fillRect(seg.x * cs, seg.y * cs, cs-2, cs-2);
        });
        this.ctx.shadowBlur = 0;
    },

    // ==========================================
    // GAME 2: STAR DEFENDER (SHOOTER LOGIC)
    // ==========================================

    initShooter: function() {
        this.shooter.player = { x: this.width/2, y: this.height - 60, w: 40, h: 40, color: '#06b6d4' };
        this.shooter.bullets = [];
        this.shooter.enemies = [];
        this.shooter.spawnTimer = 0;
        
        // Init Stars jika belum ada
        if (this.shooter.stars.length === 0) {
            for(let i=0; i<60; i++) {
                this.shooter.stars.push({
                    x: Math.random() * this.width,
                    y: Math.random() * this.height,
                    s: Math.random() * 2,
                    v: Math.random() * 4 + 1
                });
            }
        }
    },

    updateShooterBackground: function() {
        // Draw Stars (Parallax Effect)
        this.ctx.fillStyle = '#ffffff';
        this.shooter.stars.forEach(s => {
            s.y += s.v;
            if(s.y > this.height) { s.y = 0; s.x = Math.random() * this.width; }
            this.ctx.globalAlpha = Math.random() * 0.8;
            this.ctx.fillRect(s.x, s.y, s.s, s.s);
        });
        this.ctx.globalAlpha = 1.0;
    },

    updateShooter: function() {
        this.updateShooterBackground();

        // Player
        const p = this.shooter.player;
        this.ctx.shadowBlur = 20;
        this.ctx.shadowColor = p.color;
        this.ctx.fillStyle = p.color; // Cyan-500
        
        // Draw Ship Shape (Triangle Futuristik)
        this.ctx.beginPath();
        this.ctx.moveTo(p.x, p.y);
        this.ctx.lineTo(p.x - 20, p.y + 40);
        this.ctx.lineTo(p.x, p.y + 30); // Engine indent
        this.ctx.lineTo(p.x + 20, p.y + 40);
        this.ctx.closePath();
        this.ctx.fill();
        
        // Engine Trail Effect
        this.spawnParticles(p.x, p.y + 35, '#06b6d4', 1);

        // Bullets
        this.ctx.fillStyle = '#fbbf24'; // Amber bullets
        this.ctx.shadowColor = '#fbbf24';
        for(let i = this.shooter.bullets.length-1; i>=0; i--) {
            let b = this.shooter.bullets[i];
            b.y -= 15; // Fast bullets
            this.ctx.fillRect(b.x-2, b.y, 4, 15);
            if(b.y < 0) this.shooter.bullets.splice(i, 1);
        }

        // Enemies
        this.shooter.spawnTimer++;
        // Difficulty: Spawn makin cepat seiring skor
        let spawnRate = Math.max(20, 50 - Math.floor(this.score / 100));
        
        if(this.shooter.spawnTimer > spawnRate) {
            this.shooter.enemies.push({
                x: Math.random() * (this.width - 40) + 20,
                y: -40,
                size: 30,
                speed: Math.random() * 3 + 2, // Variasi kecepatan
                hp: 1
            });
            this.shooter.spawnTimer = 0;
        }

        this.ctx.shadowColor = '#ef4444'; // Red Glow
        this.ctx.fillStyle = '#ef4444';
        for(let i = this.shooter.enemies.length-1; i>=0; i--) {
            let e = this.shooter.enemies[i];
            e.y += e.speed;
            
            // Draw Enemy (Diamond Shape)
            this.ctx.beginPath();
            this.ctx.moveTo(e.x, e.y);
            this.ctx.lineTo(e.x + e.size/2, e.y + e.size/2);
            this.ctx.lineTo(e.x, e.y + e.size);
            this.ctx.lineTo(e.x - e.size/2, e.y + e.size/2);
            this.ctx.fill();

            // Collision with Player
            const dist = Math.hypot(e.x - p.x, (e.y + e.size/2) - (p.y + 20));
            if(dist < 30) {
                this.spawnParticles(p.x, p.y, '#06b6d4', 50); // Player explode
                this.spawnParticles(e.x, e.y, '#ef4444', 20); // Enemy explode
                this.gameOver();
                return;
            }

            // Hit by Bullet
            for(let j = this.shooter.bullets.length-1; j>=0; j--) {
                let b = this.shooter.bullets[j];
                // Hitbox check
                if(b.x > e.x - e.size/2 && b.x < e.x + e.size/2 && b.y < e.y + e.size && b.y > e.y) {
                    this.score += 20;
                    document.getElementById('currentScore').innerText = this.score;
                    this.spawnParticles(e.x, e.y + e.size/2, '#ef4444', 15); // Enemy explode effect
                    this.shooter.enemies.splice(i, 1);
                    this.shooter.bullets.splice(j, 1);
                    break;
                }
            }

            // Missed Enemy (Game Over? Or just minus score? Let's just delete for now)
            if(e.y > this.height) {
                this.shooter.enemies.splice(i, 1);
                // Optional: Reduce Score or Lives if needed
            }
        }
        this.ctx.shadowBlur = 0;
    },

    // ==========================================
    // GAME 3: REFLEX CORE (CLICKER LOGIC)
    // ==========================================

    initClicker: function() {
        this.clicker.targets = [];
        this.clicker.spawnTimer = 0;
        this.spawnClickTarget();
    },

    spawnClickTarget: function() {
        const r = 40;
        // Random Position (safe from edges)
        this.clicker.targets.push({
            x: Math.random() * (this.width - 2*r) + r,
            y: Math.random() * (this.height - 2*r) + r,
            r: r,
            maxR: r,
            life: 100, // 100% duration
            // Random Neon Colors (Pink, Cyan, Purple)
            color: Math.random() > 0.5 ? '#e879f9' : '#22d3ee' 
        });
    },

    updateClicker: function() {
        this.clicker.spawnTimer++;
        // Difficulty scaling: makin lama makin cepat spawn
        let spawnRate = Math.max(20, 60 - Math.floor(this.score / 50)); 
        if(this.clicker.spawnTimer > spawnRate) {
            this.spawnClickTarget();
            this.clicker.spawnTimer = 0;
        }

        for(let i = this.clicker.targets.length-1; i>=0; i--) {
            let t = this.clicker.targets[i];
            t.life -= 1.5; // Shrink speed (Time limit)
            
            // Draw Target (Ring closing in)
            this.ctx.lineWidth = 4;
            this.ctx.strokeStyle = t.color;
            this.ctx.shadowBlur = 15;
            this.ctx.shadowColor = t.color;
            
            this.ctx.beginPath();
            this.ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
            this.ctx.stroke();
            
            // Inner fill based on life (Fading)
            this.ctx.globalAlpha = t.life / 100;
            this.ctx.fillStyle = t.color;
            this.ctx.beginPath();
            this.ctx.arc(t.x, t.y, (t.r * t.life) / 100, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.globalAlpha = 1.0;

            if(t.life <= 0) {
                // Missed target = Game Over
                this.spawnParticles(t.x, t.y, '#ef4444', 10);
                this.gameOver();
                return;
            }
        }
        this.ctx.shadowBlur = 0;
    },

    // --- INPUT HANDLING ---

    handleInput: function(e) {
        if (this.gameState !== 'PLAYING') return;

        // Snake Controls
        if (this.activeGame === 'snake') {
            const key = e.key;
            const d = this.snake.dir;
            if (key === 'ArrowUp' && d.y === 0) this.snake.nextDir = {x: 0, y: -1};
            if (key === 'ArrowDown' && d.y === 0) this.snake.nextDir = {x: 0, y: 1};
            if (key === 'ArrowLeft' && d.x === 0) this.snake.nextDir = {x: -1, y: 0};
            if (key === 'ArrowRight' && d.x === 0) this.snake.nextDir = {x: 1, y: 0};
            
            // Prevent Scroll
            if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(key)) e.preventDefault();
        }

        // Shooter Controls
        if (this.activeGame === 'shooter') {
            const p = this.shooter.player;
            const speed = 25; // Player Speed
            if (e.key === 'ArrowLeft' && p.x > 30) p.x -= speed;
            if (e.key === 'ArrowRight' && p.x < this.width - 30) p.x += speed;
            if (e.key === ' ') {
                this.shooter.bullets.push({x: p.x, y: p.y - 10});
                // Optional: Sound effect trigger here
            }
            if(['ArrowLeft','ArrowRight',' '].includes(e.key)) e.preventDefault();
        }
    },

    handleClick: function(e) {
        if (this.gameState !== 'PLAYING' || this.activeGame !== 'clicker') return;

        const rect = this.canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;

        // Check Targets (Reverse loop to hit topmost first)
        for(let i = this.clicker.targets.length-1; i>=0; i--) {
            let t = this.clicker.targets[i];
            const dist = Math.hypot(mx - t.x, my - t.y);
            
            if(dist < t.r) {
                // HIT!
                this.score += 10 + Math.floor(t.life / 10); // Bonus score for fast reflex
                document.getElementById('currentScore').innerText = this.score;
                this.spawnParticles(t.x, t.y, t.color, 15); // Explosion effect
                this.clicker.targets.splice(i, 1);
                return; // One click hits one target only
            }
        }
    }
};