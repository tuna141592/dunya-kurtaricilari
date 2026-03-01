/** Düşman can barını world koordinatlarında çizer */
export function drawHealthBar(
    gr: Phaser.GameObjects.Graphics,
    x: number, y: number,
    can: number, maxCan = 100,
): void {
    gr.clear();
    const W = 28, H = 5;
    const pct = Math.max(0, Math.min(1, can / maxCan));
    // Arka plan
    gr.fillStyle(0x000000, 0.7);
    gr.fillRoundedRect(x - W / 2, y - 26, W, H, 2);
    // Dolgu — can durumuna göre renk
    const color = pct > 0.55 ? 0x44dd44 : pct > 0.25 ? 0xddcc00 : 0xff3333;
    gr.fillStyle(color, 1);
    gr.fillRoundedRect(x - W / 2, y - 26, Math.max(1, Math.ceil(W * pct)), H, 2);
}
