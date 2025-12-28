/**
 * MODULE: CYBER SNAKE
 * Tactical Navigation Simulation
 */

const SnakeGame = {
    // Metadata
    title: "CYBER SNAKE",
    controls: "[ ARROW KEYS ] Change Direction",
    
    // Game Config
    cellSize: 20,
    speed: 100, // ms per move (Makin kecil makin cepat)
    
    // State
    width: 0,
    height: 0,
    cols: 0,
    rows: 0,
    snake: [],
    dir: {x: 1, y: 0},
    nextDir: {x: 1, y: 0},
    food: {},
    lastMoveTime: 0,
    pulse: 0, // Untuk animasi makanan

    // --- 1. INITIALIZATION ---
    
    init: function(w, h) {
        this.width = w;
        this.height = h;
        this.cols = Math.floor(w / this.cellSize);
        this.rows = Math.floor(h / this.cellSize);
        
        // Reset State
        const startX = Math.floor(this.cols / 2);
        const startY = Math.floor(this.rows / 2);
        
        this.snake = [
            {x: startX, y: startY},
            {x: startX-1, y: startY},
            {x: startX-2, y: startY}
        ];
        this.dir = {x: 1, y: 0};
        this.nextDir = {x: 1, y: 0};
        this.speed = 100;
        this.lastMoveTime = 0;
        
        this.spawnFood();
        console.log(">> SNAKE MODULE: INITIALIZED");
    },

    spawnFood: function() {
        // Cari posisi aman (tidak di badan ular)
        let safe = false;
        while (!safe) {
            this.food = {
                x: Math.floor(Math.random() * this.cols),
                y: Math.floor(Math.random() * this.rows)
            };
            safe = !this.snake.some(s => s.x === this.food.x && s.y === this.food.y);
        }
    },

    // --- 2. UPDATE LOOP ---

    update: function(dt) {
        // Animasi Pulse Makanan
        this.pulse += 0.1;

        // Logic Gerak (Throttled by speed)
        const now = performance.now();
        if (now - this.lastMoveTime > this.speed) {
            this.lastMoveTime = now;
            this.move();
        }
    },

    move: function() {
        // Update Arah
        this.dir = this.nextDir;
        const head = { x: this.snake[0].x + this.dir.x, y: this.snake[0].y + this.dir.y };

        // 1. Cek Tabrakan Tembok
        if (head.x < 0 || head.x >= this.cols || head.y < 0 || head.y >= this.rows) {
            this.crash();
            return;
        }

        // 2. Cek Tabrakan Diri Sendiri
        if (this.snake.some(s => s.x === head.x && s.y === head.y)) {
            this.crash();
            return;
        }

        // Gerak Maju
        this.snake.unshift(head);

        // 3. Cek Makan
        if (head.x === this.food.x && head.y === this.food.y) {
            // Tambah Score di Engine Utama
            MainEngine.addScore(10);
            
            // Efek Partikel
            const px = (head.x * this.cellSize) + (this.cellSize/2);
            const py = (head.y * this.cellSize) + (this.cellSize/2);
            MainEngine.spawnParticle(px, py, '#fbbf24', 8, 3); // Amber particles
            
            // Spawn Makanan Baru & Percepat
            this.spawnFood();
            if(this.speed > 40) this.speed -= 2;
        
        } else {
            // Kalau tidak makan, ekor hilang (gerak normal)
            this.snake.pop();
        }
    },

    crash: function() {
        // Efek Ledakan di Kepala
        const head = this.snake[0];
        const px = head.x * this.cellSize;
        const py = head.y * this.cellSize;
        MainEngine.spawnParticle(px, py, '#ef4444', 20, 5); // Red explosion
        MainEngine.gameOver();
    },

    // --- 3. DRAW LOOP ---

    draw: function(ctx) {
        const cs = this.cellSize;

        // Draw Food (Pulsing Effect)
        const fx = this.food.x * cs;
        const fy = this.food.y * cs;
        const glow = 15 + Math.sin(this.pulse) * 5; // 10-20px blur
        
        ctx.shadowBlur = glow;
        ctx.shadowColor = '#fbbf24'; // Amber
        ctx.fillStyle = '#fbbf24';
        
        // Bentuk Makanan (Lingkaran)
        ctx.beginPath();
        ctx.arc(fx + cs/2, fy + cs/2, cs/2 - 2, 0, Math.PI*2);
        ctx.fill();
        
        ctx.shadowBlur = 0; // Reset

        // Draw Snake
        this.snake.forEach((seg, i) => {
            const sx = seg.x * cs;
            const sy = seg.y * cs;

            if (i === 0) {
                // KEPALA (Lebih Terang)
                ctx.fillStyle = '#34d399'; // Emerald-400
                ctx.shadowBlur = 15;
                ctx.shadowColor = '#10b981';
            } else {
                // BADAN
                ctx.fillStyle = '#059669'; // Emerald-600
                ctx.shadowBlur = 0;
            }

            // Gambar Kotak (Sedikit kecil biar ada gap antar segmen)
            ctx.fillRect(sx + 1, sy + 1, cs - 2, cs - 2);
            
            // Reset Shadow (Penting buat performa)
            ctx.shadowBlur = 0;
        });
    },

    // --- 4. INPUT HANDLING ---

    onKeyDown: function(e) {
        const key = e.key;
        
        // Cegah putar balik 180 derajat
        if (key === 'ArrowUp' && this.dir.y === 0) this.nextDir = {x: 0, y: -1};
        if (key === 'ArrowDown' && this.dir.y === 0) this.nextDir = {x: 0, y: 1};
        if (key === 'ArrowLeft' && this.dir.x === 0) this.nextDir = {x: -1, y: 0};
        if (key === 'ArrowRight' && this.dir.x === 0) this.nextDir = {x: 1, y: 0};

        // Cegah scrolling browser
        if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(key)) {
            e.preventDefault();
        }
    }
};

// Register Module ke Main Engine
if (typeof MainEngine !== 'undefined') {
    MainEngine.registerGame('snake', SnakeGame);
}