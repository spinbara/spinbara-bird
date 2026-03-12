const RAD = Math.PI / 180;
const scrn = document.getElementById("canvas");
const sctx = scrn.getContext("2d");

scrn.tabIndex = 1;

// --- config ---
const GAME_SPEED = 2;
const PIPE_SPAWN_INTERVAL = 100;
const PIPE_VERTICAL_OFFSET = -210;
const PIPE_MIN_RANDOM = 1;
const PIPE_MAX_RANDOM = 1.8;
const PIPE_GAP = 85;

let frames = 0;

const state = {
    curr: 0,
    getReady: 0,
    Play: 1,
    gameOver: 2
};

const SFX = {
    start: new Audio(),
    flap: new Audio(),
    score: new Audio(),
    hit: new Audio(),
    die: new Audio(),
    played: false
};

const gnd = {
    sprite: new Image(),
    x: 0,
    y: 0,
    draw() {
        this.y = scrn.height - this.sprite.height;
        sctx.drawImage(this.sprite, this.x, this.y);
    },
    update() {
        if (state.curr !== state.Play) return;
        this.x -= GAME_SPEED;
        this.x %= this.sprite.width / 2;
    }
};

const bg = {
    sprite: new Image(),
    x: 0,
    y: 0,
    draw() {
        const y = scrn.height - this.sprite.height;
        sctx.drawImage(this.sprite, this.x, y);
    }
};

const pipe = {
    top: { sprite: new Image() },
    bot: { sprite: new Image() },
    gap: PIPE_GAP,
    moved: true,
    pipes: [],
    draw() {
        for (let i = 0; i < this.pipes.length; i++) {
            const p = this.pipes[i];
            sctx.drawImage(this.top.sprite, p.x, p.y);
            sctx.drawImage(
                this.bot.sprite,
                p.x,
                p.y + this.top.sprite.height + this.gap
            );
        }
    },
    update() {
        if (state.curr !== state.Play) return;

        if (frames % PIPE_SPAWN_INTERVAL === 0) {
            const randomFactor = Math.min(
                Math.random() + PIPE_MIN_RANDOM,
                PIPE_MAX_RANDOM
            );
            this.pipes.push({
                x: scrn.width,
                y: PIPE_VERTICAL_OFFSET * randomFactor
            });
        }

        this.pipes.forEach((p) => {
            p.x -= GAME_SPEED;
        });

        if (this.pipes.length && this.pipes[0].x < -this.top.sprite.width) {
            this.pipes.shift();
            this.moved = true;
        }
    }
};

const bird = {
    // pojedynczy sprite 
    animations: [{ sprite: new Image() }],
    rotation: 0,
    x: 50,
    y: 100,
    speed: 0,
    gravity: 0.125,
    thrust: 3.6,
    frame: 0,
    draw() {
        const h = this.animations[this.frame].sprite.height;
        const w = this.animations[this.frame].sprite.width;
        sctx.save();
        sctx.translate(this.x, this.y);
        sctx.rotate(this.rotation * RAD);
        sctx.drawImage(this.animations[this.frame].sprite, -w / 2, -h / 2);
        sctx.restore();
    },
    update() {
        const r = this.animations[0].sprite.width / 2;

        switch (state.curr) {
            case state.getReady:
                this.rotation = 0;
                if (frames % 10 === 0) {
                    this.y += Math.sin(frames * RAD);
                    this.frame += 1;
                }
                break;
            case state.Play:
                if (frames % 5 === 0) {
                    this.frame += 1;
                }
                this.y += this.speed;
                this.setRotation();
                this.speed += this.gravity;

                if (this.y + r >= gnd.y || this.hasCollided()) {
                    state.curr = state.gameOver;
                }
                break;
            case state.gameOver:
                this.frame = 1;
                if (this.y + r < gnd.y) {
                    this.y += this.speed;
                    this.setRotation();
                    this.speed += this.gravity * 2;
                } else {
                    this.speed = 0;
                    this.y = gnd.y - r;
                    this.rotation = 90;
                    if (!SFX.played) {
                        SFX.die.play();
                        SFX.played = true;
                    }
                }
                break;
        }

        this.frame %= this.animations.length;
    },
    flap() {
        if (this.y <= 0) return;
        SFX.flap.play();
        this.speed = -this.thrust;
    },
    setRotation() {
        if (this.speed <= 0) {
            this.rotation = Math.max(-25, (-25 * this.speed) / -this.thrust);
        } else {
            this.rotation = Math.min(
                90,
                (90 * this.speed) / (this.thrust * 2)
            );
        }
    },
    hasCollided() {
        if (!pipe.pipes.length) return false;

        const sprite = this.animations[0].sprite;
        const firstPipe = pipe.pipes[0];

        const r = sprite.height / 4 + sprite.width / 4;
        const roof = firstPipe.y + pipe.top.sprite.height;
        const floor = roof + pipe.gap;
        const w = pipe.top.sprite.width;

        if (this.x + r >= firstPipe.x) {
            if (this.x + r < firstPipe.x + w) {
                if (this.y - r <= roof || this.y + r >= floor) {
                    SFX.hit.play();
                    return true;
                }
            } else if (pipe.moved) {
                UI.score.curr += 1;
                SFX.score.play();
                pipe.moved = false;
            }
        }

        return false;
    }
};

const intellijLogo = new Image();
intellijLogo.src =
    "https://resources.jetbrains.com/storage/products/company/brand/logos/IntelliJ_IDEA_icon.svg";

const UI = {
    getReady: { sprite: new Image() },
    gameOver: { sprite: new Image() },
    tap: [{ sprite: new Image() }, { sprite: new Image() }],
    score: {
        curr: 0,
        best: 0
    },
    x: 0,
    y: 0,
    tx: 0,
    ty: 0,
    frame: 0,
    draw() {
        switch (state.curr) {
            case state.getReady:
                this.y = (scrn.height - this.getReady.sprite.height) / 2; 
                this.x = (scrn.width - this.getReady.sprite.width) / 2;
                this.tx = (scrn.width - this.tap[0].sprite.width) / 2;
                this.ty =
                    this.y +
                    this.getReady.sprite.height -
                    this.tap[0].sprite.height;
                sctx.drawImage(this.getReady.sprite, this.x, this.y);
                sctx.drawImage(this.tap[this.frame].sprite, this.tx, this.ty);
                break;
            case state.gameOver:
                this.y = (scrn.height - this.gameOver.sprite.height) / 2;
                this.x = (scrn.width - this.gameOver.sprite.width) / 2;
                this.tx = (scrn.width - this.tap[0].sprite.width) / 2;
                this.ty =
                    this.y +
                    this.gameOver.sprite.height -
                    this.tap[0].sprite.height;
                sctx.drawImage(this.gameOver.sprite, this.x, this.y);
                sctx.drawImage(this.tap[this.frame].sprite, this.tx, this.ty);
                break;
        }
        this.drawScore();
    },
    drawScore() {
        sctx.fillStyle = "#FFFFFF";
        sctx.strokeStyle = "#000000";
        switch (state.curr) {
            case state.Play:
                sctx.lineWidth = 2;
                sctx.font = "35px Squada One";
                sctx.fillText(this.score.curr, scrn.width / 2 - 5, 50);
                sctx.strokeText(this.score.curr, scrn.width / 2 - 5, 50);
                break;
            case state.gameOver:
                sctx.lineWidth = 2;
                sctx.font = "40px Squada One";
                const sc = `SCORE :     ${this.score.curr}`;
                try {
                    this.score.best = Math.max(
                        this.score.curr,
                        Number(localStorage.getItem("best")) || 0
                    );
                    localStorage.setItem("best", this.score.best);
                    const bs = `BEST  :     ${this.score.best}`;
                    sctx.fillText(sc, scrn.width / 2 - 80, scrn.height / 2 + 0);
                    sctx.strokeText(
                        sc,
                        scrn.width / 2 - 80,
                        scrn.height / 2 + 0
                    );
                    sctx.fillText(
                        bs,
                        scrn.width / 2 - 80,
                        scrn.height / 2 + 30
                    );
                    sctx.strokeText(
                        bs,
                        scrn.width / 2 - 80,
                        scrn.height / 2 + 30
                    );
                } catch (e) {
                    sctx.fillText(
                        sc,
                        scrn.width / 2 - 85,
                        scrn.height / 2 + 15
                    );
                    sctx.strokeText(
                        sc,
                        scrn.width / 2 - 85,
                        scrn.height / 2 + 15
                    );
                }
                break;
        }
    },
    update() {
        if (state.curr === state.Play) return;
        if (frames % 10 === 0) {
            this.frame += 1;
            this.frame %= this.tap.length;
        }
    }
};

function resetGame() {
    state.curr = state.getReady;
    bird.speed = 0;
    bird.y = 100;
    pipe.pipes = [];
    UI.score.curr = 0;
    SFX.played = false;
}

function handleInput() {
    switch (state.curr) {
        case state.getReady:
            state.curr = state.Play;
            SFX.start.play();
            break;
        case state.Play:
            bird.flap();
            break;
        case state.gameOver:
            resetGame();
            break;
    }
}

scrn.addEventListener("click", () => {
    scrn.focus();
    handleInput();
});

scrn.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.code === "KeyW" || e.code === "ArrowUp") {
        e.preventDefault();
        handleInput();
    }
});

// assets 
gnd.sprite.src = "img/ground.png";
bg.sprite.src = "img/BG.png";
pipe.top.sprite.src = "img/toppipe.png";
pipe.bot.sprite.src = "img/botpipe.png";
UI.gameOver.sprite.src = "img/go.png";
UI.getReady.sprite.src = "img/getready — kopia.png";
UI.tap[0].sprite.src = "img/tap/t0.png";
UI.tap[1].sprite.src = "img/tap/t1.png";
// ikona
bird.animations[0].sprite.src =
    "https://resources.jetbrains.com/storage/products/company/brand/logos/IntelliJ_IDEA_icon.svg";
SFX.start.src = "sfx/start.wav";
SFX.flap.src = "sfx/flap.wav";
SFX.score.src = "sfx/score.wav";
SFX.hit.src = "sfx/hit.wav";
SFX.die.src = "sfx/acha.wav";

function update() {
    bird.update();
    gnd.update();
    pipe.update();
    UI.update();
}

function draw() {
    sctx.fillStyle = "#30c0df";
    sctx.fillRect(0, 0, scrn.width, scrn.height);
    bg.draw();
    pipe.draw();
    bird.draw();
    gnd.draw();
    UI.draw();
}

function gameLoop() {
    update();
    draw();
    frames += 1;
    requestAnimationFrame(gameLoop);
}

scrn.focus();
gameLoop();
