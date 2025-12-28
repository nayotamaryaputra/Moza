/**
 * MODULE: REFLEX CORE v2.0 (Overpower Edition)
 * Neural Reaction & Precision Test
 * Features: Screen Shake, Floating Text, Rotating HUD
 */

const ClickerGame = {
    // Metadata
    title: "REFLEX CORE",
    controls: "[ MOUSE ] Click Targets Fast!",
    
    // Config
    baseRadius: 45,
    shrinkSpeed: 30, // Pixel per second (Ditununkan dikit biar fair)
    spawnRateBase: 0.8, // Detik
    
    // State
    width: 0,
    height: 0,
    targets: [],
    popups: [], // Array untuk teks melayang
    spawnTimer: 0,
    combo: 0,
    shake: 0, // Nilai getaran layar
    rotation: 0, // Animasi rotasi ring

    // --- 1. INITIALIZATION ---

    init: function(w, h) {
        this.width = w;
        this.height = h;
        this.targets = [];
        this.popups = [];
        this.spawnTimer = 0;
        this.combo = 0;
        this.shake = 0;
        
        // Spawn target pertama langsung
        this.spawnTarget();
        
        console.log(">> CLICKER MODULE: INITIALIZED v2.0");
    },

    spawnTarget: function() {
        const r = this.baseRadius;
        // Posisi random (padding 50px dari pinggir)
        const margin = 60;
        const x = Math.random() * (this.width - margin * 2) + margin;
        const y = Math.random() * (this.height - margin * 2) + margin;
        
        // Warna Random Neon (Palette Cyberpunk)
        const colors = ['#e879f9', '#22d3ee', '#fbbf24', '#34d399', '#f472b6'];
        const color = colors[Math.floor(Math.random() * colors.length)];

        this.targets.push({
            x: x, 
            y: y,
            radius: r,
            maxRadius: r,
            color: color,
            life: 1.0, // 100%
            id: Math.random() // Unique ID
        });
    },

    // --- 2. UPDATE LOOP ---

    update: function(dt, currentScore) {
        const deltaTime = dt / 1000;
        this.rotation += 2 * deltaTime; // Rotasi konstan

        // A. Spawn Management
        this.spawnTimer += dt;
        
        // Difficulty: Spawn makin cepat seiring skor (Cap di 400ms)
        let difficultyMultiplier = Math.min(MainEngine.score / 500, 0.6); // Max reduce 60%
        let currentSpawnRate = (1000 * this.spawnRateBase) * (1 - difficultyMultiplier);
        currentSpawnRate = Math.max(400, currentSpawnRate);
        
        if (this.spawnTimer > currentSpawnRate && this.targets.length < 6) {
            this.spawnTarget();
            this.spawnTimer = 0;
        }

        // B. Update Targets (Shrink Logic)
        // Kecepatan mengecil bertambah pelan-pelan
        const speedBoost = Math.min(MainEngine.score / 10, 50); 
        const currentShrink = this.shrinkSpeed + speedBoost;

        for (let i = this.targets.length - 1; i >= 0; i--) {
            let t = this.targets[i];
            
            // Kurangi radius
            t.radius -= currentShrink * deltaTime;

            // Update Life % untuk visual
            t.life = t.radius / t.maxRadius;

            // Cek Mati (Waktu Habis)
            if (t.radius <= 0) {
                MainEngine.spawnParticle(t.x, t.y, '#ef4444', 20, 5);
                MainEngine.gameOver();
                return;
            }
        }

        // C. Update Popups (Floating Text)
        for (let i = this.popups.length - 1; i >= 0; i--) {
            let p = this.popups[i];
            p.y -= 50 * deltaTime; // Float up
            p.life -= 2 * deltaTime; // Fade out
            if (p.life <= 0) this.popups.splice(i, 1);
        }

        // D. Update Screen Shake
        if (this.shake > 0) this.shake *= 0.9; // Decay
        if (this.shake < 0.5) this.shake = 0;
    },

    // --- 3. DRAW LOOP ---

    draw: function(ctx) {
        // Apply Screen Shake
        ctx.save();
        if (this.shake > 0) {
            const dx = (Math.random() - 0.5) * this.shake;
            const dy = (Math.random() - 0.5) * this.shake;
            ctx.translate(dx, dy);
        }

        // Draw Connection Lines (Visual Tech)
        if (this.targets.length > 1) {
            ctx.beginPath();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
            ctx.lineWidth = 2;
            for (let i = 0; i < this.targets.length - 1; i++) {
                ctx.moveTo(this.targets[i].x, this.targets[i].y);
                ctx.lineTo(this.targets[i+1].x, this.targets[i+1].y);
            }
            ctx.stroke();
        }

        // Draw Targets
        this.targets.forEach(t => {
            // 1. Tech Ring (Rotating)
            ctx.save();
            ctx.translate(t.x, t.y);
            ctx.rotate(this.rotation);
            
            ctx.beginPath();
            ctx.arc(0, 0, t.maxRadius + 5, 0, Math.PI * 1.5); // Cincin putus-putus
            ctx.strokeStyle = `rgba(255, 255, 255, 0.2)`;
            ctx.lineWidth = 2;
            ctx.stroke();
            
            ctx.restore();

            // 2. Inner Circle (Timer/Fill)
            ctx.shadowBlur = 20;
            ctx.shadowColor = t.color;
            ctx.fillStyle = t.color;
            
            ctx.beginPath();
            ctx.arc(t.x, t.y, Math.max(0, t.radius), 0, Math.PI * 2);
            ctx.fill();
            
            // 3. Core Highlight
            ctx.shadowBlur = 0;
            ctx.fillStyle = 'rgba(255,255,255,0.8)';
            ctx.beginPath();
            ctx.arc(t.x - t.radius*0.3, t.y - t.radius*0.3, t.radius*0.2, 0, Math.PI * 2);
            ctx.fill();
        });

        // Draw Popups (Text)
        this.popups.forEach(p => {
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.font = "bold 20px 'Share Tech Mono', monospace";
            ctx.shadowBlur = 5;
            ctx.shadowColor = 'black';
            ctx.fillText(p.text, p.x, p.y);
            ctx.shadowBlur = 0;
        });
        ctx.globalAlpha = 1.0;

        // Draw Combo Overlay (Center Screen if high)
        if (this.combo > 5) {
            ctx.fillStyle = `rgba(255, 255, 255, 0.05)`;
            ctx.font = 'bold 150px "Share Tech Mono", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(`${this.combo}x`, this.width / 2, this.height / 2);
        }

        ctx.restore(); // Restore Shake
    },

    // --- 4. INPUT HANDLING ---

    onMouseDown: function(x, y) {
        this.checkHit(x, y);
    },

    checkHit: function(inputX, inputY) {
        let hit = false;

        // Loop terbalik (Cek target paling atas dulu)
        for (let i = this.targets.length - 1; i >= 0; i--) {
            let t = this.targets[i];
            
            // MERCY HITBOX: Radius + 10px tolerance
            const dist = Math.hypot(inputX - t.x, inputY - t.y);
            
            if (dist < (t.radius + 10)) {
                hit = true;
                
                // Kalkulasi Skor (Speed Bonus)
                // Makin besar sisa radius, makin cepat reaksi = makin besar skor
                const speedBonus = Math.floor((t.radius / t.maxRadius) * 20);
                const comboBonus = this.combo * 2;
                const points = 10 + speedBonus + comboBonus;
                
                MainEngine.addScore(points);
                
                // Visual Effects
                MainEngine.spawnParticle(t.x, t.y, t.color, 15, 8);
                MainEngine.spawnParticle(t.x, t.y, '#ffffff', 5, 12);
                
                // Add Popup Text
                this.popups.push({
                    x: t.x,
                    y: t.y,
                    text: `+${points}`,
                    life: 1.0,
                    color: '#ffffff'
                });

                // Trigger Screen Shake
                this.shake = 10;

                // Remove Target
                this.targets.splice(i, 1);
                
                // Increase Combo
                this.combo++;
                this.updateComboHUD();
                
                return; // One click one kill
            }
        }

        // MISS!
        if (!hit) {
            this.combo = 0; // Reset Combo
            this.updateComboHUD();
            // Penalty Shake (Kecil)
            this.shake = 5;
        }
    },

    getExtraInfo: function() {
        return {
            label: 'COMBO CHAIN',
            value: `${this.combo}x`,
            color: this.combo > 10 ? '#fbbf24' : (this.combo > 5 ? '#22d3ee' : '#ffffff')
        };
    },

    updateComboHUD: function() {
        if (typeof MainEngine !== 'undefined') MainEngine.updateHUD();
    },

    onKeyDown: function(e) {}
};

// Register
if (typeof MainEngine !== 'undefined') {
    MainEngine.registerGame('clicker', ClickerGame);
}