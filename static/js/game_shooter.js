/**
 * MODULE: STAR DEFENDER
 * Interstellar Combat Simulation
 */

const ShooterGame = {
    // Metadata
    title: "STAR DEFENDER",
    controls: "[ ARROW KEYS ] Move • [ SPACE ] Fire",
    
    // Config
    playerSpeed: 300, 
    bulletSpeed: 800,
    fireRate: 200, 
    
    // State
    width: 0,
    height: 0,
    player: {},
    bullets: [],
    enemies: [],
    stars: [],
    spawnTimer: 0,
    lastFireTime: 0,

    // --- 1. INITIALIZATION ---

    init: function(w, h) {
        this.width = w;
        this.height = h;
        
        this.player = {
            x: w / 2,
            y: h - 80,
            w: 40,
            h: 40,
            color: '#22d3ee',
            hp: 3 
        };

        this.bullets = [];
        this.enemies = [];
        this.spawnTimer = 0;
        
        if (!this.stars.length) {
            for(let i=0; i<60; i++) {
                this.stars.push({
                    x: Math.random() * w,
                    y: Math.random() * h,
                    size: Math.random() * 2,
                    speed: Math.random() * 100 + 50 
                });
            }
        }
        
        console.log(">> SHOOTER MODULE: INITIALIZED");
    },

    // --- 2. UPDATE LOOP ---

    update: function(dt) {
        const deltaTime = dt / 1000;

        // A. Background Stars
        this.stars.forEach(s => {
            s.y += s.speed * deltaTime;
            if (s.y > this.height) {
                s.y = 0;
                s.x = Math.random() * this.width;
            }
        });

        // B. Bullets
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            let b = this.bullets[i];
            b.y -= this.bulletSpeed * deltaTime;
            if (b.y < -20) this.bullets.splice(i, 1);
        }

        // C. Spawn Enemies
        this.spawnTimer += dt;
        let spawnRate = Math.max(300, 1000 - (MainEngine.score * 5));
        
        if (this.spawnTimer > spawnRate) {
            this.spawnEnemy();
            this.spawnTimer = 0;
        }

        // D. Update Enemies
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            let e = this.enemies[i];
            e.y += e.speed * deltaTime;

            // 1. Tabrakan Player (Game Over)
            const dist = Math.hypot(e.x - this.player.x, e.y - this.player.y);
            if (dist < (e.size/2 + 20)) {
                this.playerHit();
                return;
            }

            // 2. Kena Tembak (+20 Poin)
            let destroyed = false;
            for (let j = this.bullets.length - 1; j >= 0; j--) {
                let b = this.bullets[j];
                if (Math.abs(b.x - e.x) < e.size/2 && Math.abs(b.y - e.y) < e.size/2) {
                    MainEngine.addScore(20); // KILL SCORE
                    MainEngine.spawnParticle(e.x, e.y, '#ef4444', 15, 8);
                    
                    this.enemies.splice(i, 1);
                    this.bullets.splice(j, 1);
                    destroyed = true;
                    break; 
                }
            }
            if (destroyed) continue;

            // 3. Musuh Lewat / Menghindar (+5 Poin)
            // Logic Baru: Jika musuh lewat batas bawah, berarti kita berhasil menghindar
            if (e.y > this.height + 50) {
                MainEngine.addScore(5); // EVASION SCORE (Bonus Menghindar)
                // Optional: Kasih visual feedback kecil kalau mau
                this.enemies.splice(i, 1); 
            }
        }
    },

    spawnEnemy: function() {
        const size = 30;
        this.enemies.push({
            x: Math.random() * (this.width - size * 2) + size,
            y: -50,
            size: size,
            speed: Math.random() * 100 + 150 + (MainEngine.score / 2),
            color: '#ef4444'
        });
    },

    playerHit: function() {
        MainEngine.spawnParticle(this.player.x, this.player.y, '#22d3ee', 50, 10);
        MainEngine.gameOver();
    },

    // --- 3. DRAW LOOP ---

    draw: function(ctx) {
        // Stars
        ctx.fillStyle = 'white';
        this.stars.forEach(s => {
            ctx.globalAlpha = Math.random() * 0.8 + 0.2;
            ctx.fillRect(s.x, s.y, s.size, s.size);
        });
        ctx.globalAlpha = 1.0;

        // Player
        const p = this.player;
        ctx.shadowBlur = 20;
        ctx.shadowColor = p.color;
        ctx.fillStyle = p.color;
        
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - 20);
        ctx.lineTo(p.x - 20, p.y + 20);
        ctx.lineTo(p.x, p.y + 10);
        ctx.lineTo(p.x + 20, p.y + 20);
        ctx.closePath();
        ctx.fill();

        // Trail
        const trailX = p.x + (Math.random() - 0.5) * 10;
        const trailY = p.y + 25;
        MainEngine.spawnParticle(trailX, trailY, '#3b82f6', 1, 2);

        // Bullets
        ctx.shadowColor = '#fbbf24';
        ctx.fillStyle = '#fbbf24';
        this.bullets.forEach(b => {
            ctx.fillRect(b.x - 2, b.y - 10, 4, 15);
        });

        // Enemies
        ctx.shadowColor = '#ef4444';
        ctx.fillStyle = '#ef4444';
        this.enemies.forEach(e => {
            ctx.beginPath();
            ctx.moveTo(e.x, e.y - e.size/2);
            ctx.lineTo(e.x + e.size/2, e.y);
            ctx.lineTo(e.x, e.y + e.size/2);
            ctx.lineTo(e.x - e.size/2, e.y);
            ctx.closePath();
            ctx.fill();
        });

        ctx.shadowBlur = 0;
    },

    // --- 4. INPUT ---

    onKeyDown: function(e) {
        const step = 20;
        
        if (e.key === 'ArrowLeft' && this.player.x > 30) {
            this.player.x -= step;
        }
        if (e.key === 'ArrowRight' && this.player.x < this.width - 30) {
            this.player.x += step;
        }
        
        if (e.key === ' ') {
            const now = performance.now();
            if (now - this.lastFireTime > this.fireRate) {
                this.bullets.push({ x: this.player.x, y: this.player.y - 30 });
                this.lastFireTime = now;
            }
        }

        if(['ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    },

    onMouseMove: function(x, y) {
        this.player.x = Math.max(20, Math.min(this.width - 20, x));
    },
    
    onMouseDown: function(x, y) {
        const now = performance.now();
        if (now - this.lastFireTime > this.fireRate) {
            this.bullets.push({ x: this.player.x, y: this.player.y - 30 });
            this.lastFireTime = now;
        }
    }
};

// Register
if (typeof MainEngine !== 'undefined') {
    MainEngine.registerGame('shooter', ShooterGame);
}