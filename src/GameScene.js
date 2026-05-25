class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
    }

    preload() {
        this.load.image('blue_body_circle', 'assets/blue_body_circle.png');
        this.load.image('blue_body_rhombus', 'assets/blue_body_rhombus.png');
        this.load.image('blue_body_square', 'assets/blue_body_square.png');
        this.load.image('green_body_circle', 'assets/green_body_circle.png');
        this.load.image('green_body_rhombus', 'assets/green_body_rhombus.png');
        this.load.image('green_body_square', 'assets/green_body_square.png');
        this.load.image('pink_body_circle', 'assets/pink_body_circle.png');
        this.load.image('pink_body_rhombus', 'assets/pink_body_rhombus.png');
        this.load.image('pink_body_square', 'assets/pink_body_square.png');
        this.load.image('purple_body_circle', 'assets/purple_body_circle.png');
        this.load.image('purple_body_rhombus', 'assets/purple_body_rhombus.png');
        this.load.image('purple_body_square', 'assets/purple_body_square.png');
        this.load.image('red_body_circle', 'assets/red_body_circle.png');
        this.load.image('red_body_rhombus', 'assets/red_body_rhombus.png');
        this.load.image('red_body_square', 'assets/red_body_square.png');
        this.load.image('yellow_body_circle', 'assets/yellow_body_circle.png');
        this.load.image('yellow_body_rhombus', 'assets/yellow_body_rhombus.png');
        this.load.image('yellow_body_square', 'assets/yellow_body_square.png');

        this.load.image('face_smile', 'assets/face_smile_open_eye.png');
        this.load.image('face_smile_2', 'assets/face_smile_open_eye_2.png');
        this.load.image('face_smile_3', 'assets/face_smile_open_eye_3.png');
        this.load.image('face_smile_closed', 'assets/face_smile_closed_eye.png');
        this.load.image('face_frown', 'assets/face_frown_open_eye.png');
        this.load.image('face_frown_2', 'assets/face_frown_open_eye_2.png');
        this.load.image('face_frown_closed', 'assets/face_frown_closed_eye.png');
        this.load.image('face_frown_closed_2', 'assets/face_frown_closed_eye_2.png');
        this.load.image('face_grimace', 'assets/face_grimace_open_eye.png');
    }

    create() {
        this.score = 0;
        this.lives = 3;
        this.combo = 0;
        this.bestCombo = 0;
        this.timeLeft = 45;
        this.grid = [];
        this.targetIndex = -1;
        this.isInputLocked = false;

        this.colors = ['blue', 'green', 'pink', 'purple', 'red'];
        this.shapes = ['circle', 'rhombus', 'square'];
        this.smileFaces = ['face_smile', 'face_smile_2', 'face_smile_3', 'face_smile_closed'];
        this.frownFaces = ['face_frown', 'face_frown_2', 'face_frown_closed', 'face_frown_closed_2'];
        this.allFaces = [...this.smileFaces, ...this.frownFaces, 'face_grimace'];

        this.buildGrid();
        this.createUI();
        this.timerEvent = this.time.addEvent({
            delay: 1000,
            callback: this.tick,
            callbackScope: this,
            loop: true
        });
    }

    buildGrid() {
        this.grid.forEach(c => { c.body.destroy(); c.face.destroy(); });
        this.grid = [];

        const cellW = 200;
        const cellH = 160;
        const gridW = 3 * cellW;
        const gridH = 3 * cellH;
        const offsetX = (800 - gridW) / 2 + cellW / 2;
        const offsetY = (600 - gridH) / 2 + cellH / 2 + 30;

        this.targetIndex = Phaser.Math.Between(0, 8);

        const difficultyLevel = Math.floor(this.score / 3);

        const decoyFaces = Phaser.Utils.Array.Shuffle([...this.allFaces.filter(f => f !== 'face_smile')]);
        let decoyFaceIdx = 0;

        for (let i = 0; i < 9; i++) {
            const col = i % 3;
            const row = Math.floor(i / 3);
            const x = offsetX + col * cellW;
            const y = offsetY + row * cellH;

            let bodyKey, faceKey, isTarget;

            if (i === this.targetIndex) {
                const shape = Phaser.Utils.Array.GetRandom(this.shapes);
                bodyKey = 'yellow_body_' + shape;
                faceKey = 'face_smile';
                isTarget = true;
            } else {
                let color;
                if (difficultyLevel >= 2 && Phaser.Math.Between(0, 2) === 0) {
                    color = 'yellow';
                } else {
                    color = Phaser.Utils.Array.GetRandom(this.colors);
                }
                const shape = Phaser.Utils.Array.GetRandom(this.shapes);
                bodyKey = color + '_body_' + shape;
                faceKey = decoyFaces[decoyFaceIdx++];
                isTarget = false;
            }

            const body = this.add.image(x, y, bodyKey);
            const face = this.add.image(x, y, faceKey);

            body.setInteractive();
            face.setInteractive();

            const cell = { body, face, isTarget, x, y };
            this.grid.push(cell);

            body.on('pointerdown', () => this.handleClick(cell));
            face.on('pointerdown', () => this.handleClick(cell));
        }
    }

    handleClick(cell) {
        if (this.isInputLocked) return;

        if (cell.isTarget) {
            this.combo++;
            if (this.combo > this.bestCombo) this.bestCombo = this.combo;
            const multiplier = Math.min(this.combo, 5);
            const points = 10 * multiplier;
            this.score += points;

            this.flashCell(cell, 0x00ff00);
            this.showPoints(cell.x, cell.y, '+' + points);
            this.floatUp(cell);

            this.isInputLocked = true;
            this.time.delayedCall(400, () => {
                this.buildGrid();
                this.updateUI();
                this.isInputLocked = false;
            });
        } else {
            this.combo = 0;
            this.lives--;

            this.cameras.main.shake(200, 0.01);
            this.flashCell(cell, 0xff0000);
            this.showPoints(cell.x, cell.y, 'MISS');

            if (this.lives <= 0) {
                this.endGame();
            }
        }
        this.updateUI();
    }

    flashCell(cell, color) {
        const rect = this.add.rectangle(cell.x, cell.y, 160, 140, color, 0.4);
        this.tweens.add({
            targets: rect,
            alpha: 0,
            duration: 350,
            onComplete: () => rect.destroy()
        });
    }

    showPoints(x, y, text) {
        const label = this.add.text(x, y - 50, text, {
            fontSize: '28px',
            fontFamily: 'Arial Black, Arial',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.tweens.add({
            targets: label,
            y: y - 110,
            alpha: 0,
            duration: 700,
            onComplete: () => label.destroy()
        });
    }

    floatUp(cell) {
        this.tweens.add({
            targets: [cell.body, cell.face],
            scaleX: 1.2,
            scaleY: 1.2,
            yoyo: true,
            duration: 200
        });
    }

    createUI() {
        this.scoreText = this.add.text(16, 16, '', {
            fontSize: '24px',
            fontFamily: 'Arial Black, Arial',
            fontStyle: 'bold',
            color: '#333333'
        });

        this.timerText = this.add.text(784, 16, '', {
            fontSize: '24px',
            fontFamily: 'Arial Black, Arial',
            fontStyle: 'bold',
            color: '#333333'
        }).setOrigin(1, 0);

        this.livesText = this.add.text(400, 16, '', {
            fontSize: '24px',
            fontFamily: 'Arial Black, Arial',
            fontStyle: 'bold',
            color: '#e74c3c'
        }).setOrigin(0.5, 0);

        this.comboText = this.add.text(400, 560, '', {
            fontSize: '20px',
            fontFamily: 'Arial Black, Arial',
            fontStyle: 'bold',
            color: '#f39c12'
        }).setOrigin(0.5, 0);

        this.updateUI();
    }

    updateUI() {
        this.scoreText.setText('Score: ' + this.score);
        this.timerText.setText('Time: ' + this.timeLeft + 's');

        let hearts = '';
        for (let i = 0; i < this.lives; i++) hearts += '\u2665 ';
        this.livesText.setText(hearts.trim());

        if (this.combo >= 2) {
            this.comboText.setText('Combo x' + Math.min(this.combo, 5) + '!');
        } else {
            this.comboText.setText('');
        }

        if (this.timeLeft <= 10) {
            this.timerText.setColor('#e74c3c');
        }
    }

    tick() {
        this.timeLeft--;
        this.updateUI();

        if (this.timeLeft <= 0) {
            this.endGame();
        }
    }

    endGame() {
        this.timerEvent.remove();
        this.isInputLocked = true;

        const overlay = this.add.rectangle(400, 300, 800, 600, 0x000000, 0.7);

        this.add.text(400, 180, 'GAME OVER', {
            fontSize: '52px',
            fontFamily: 'Arial Black, Arial',
            fontStyle: 'bold',
            color: '#e74c3c',
            stroke: '#000000',
            strokeThickness: 6
        }).setOrigin(0.5);

        this.add.text(400, 260, 'Final Score: ' + this.score, {
            fontSize: '32px',
            fontFamily: 'Arial Black, Arial',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.add.text(400, 310, 'Best Combo: x' + Math.min(this.bestCombo, 5), {
            fontSize: '24px',
            fontFamily: 'Arial Black, Arial',
            fontStyle: 'bold',
            color: '#f39c12'
        }).setOrigin(0.5);

        const restartBtn = this.add.text(400, 400, '[ Play Again ]', {
            fontSize: '28px',
            fontFamily: 'Arial Black, Arial',
            fontStyle: 'bold',
            color: '#2ecc71'
        }).setOrigin(0.5);

        this.tweens.add({
            targets: restartBtn,
            scaleX: 1.1,
            scaleY: 1.1,
            yoyo: true,
            repeat: -1,
            duration: 600
        });

        restartBtn.setInteractive();
        restartBtn.on('pointerdown', () => {
            overlay.destroy();
            this.scene.restart();
        });
    }
}
