// Gestion du clavier : état "maintenu" et événements "appuyé une fois".
// Les touches de jeu sont capturées pour éviter le scroll de la page.

const GAME_KEYS = new Set([
  "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
  "KeyW", "KeyA", "KeyS", "KeyD",
  "Space", "Enter", "Escape", "KeyI", "KeyR", "KeyM", "KeyB",
]);

export class Input {
  constructor(target = window) {
    this.down = new Set();
    this.pressed = new Set();
    this.seen = new Set();

    this._onKeyDown = (event) => {
      if (GAME_KEYS.has(event.code)) event.preventDefault();
      if (!this.down.has(event.code)) this.pressed.add(event.code);
      this.down.add(event.code);
    };

    this._onKeyUp = (event) => {
      if (GAME_KEYS.has(event.code)) event.preventDefault();
      this.down.delete(event.code);
    };

    this._onBlur = () => {
      this.down.clear();
      this.pressed.clear();
      this.seen.clear();
    };

    target.addEventListener("keydown", this._onKeyDown);
    target.addEventListener("keyup", this._onKeyUp);
    target.addEventListener("blur", this._onBlur);
  }

  isDown(code) {
    return this.down.has(code);
  }

  wasPressed(code) {
    if (!this.pressed.has(code)) return false;
    this.seen.add(code);
    return true;
  }

  // Retire un appui "une fois" après qu'il a été traité, pour éviter qu'un
  // second pas fixe de la même frame le retraite.
  consume(code) {
    this.pressed.delete(code);
    this.seen.delete(code);
  }

  // Retourne un vecteur normalisé pour les déplacements en 8 directions.
  axis() {
    let x = 0;
    let y = 0;
    if (this.isDown("ArrowLeft") || this.isDown("KeyA")) x -= 1;
    if (this.isDown("ArrowRight") || this.isDown("KeyD")) x += 1;
    if (this.isDown("ArrowUp") || this.isDown("KeyW")) y -= 1;
    if (this.isDown("ArrowDown") || this.isDown("KeyS")) y += 1;
    const length = Math.hypot(x, y);
    return length > 0 ? { x: x / length, y: y / length } : { x: 0, y: 0 };
  }

  // Appelé une fois par frame, après tous les updates à pas fixe.
  // Seuls les appuis déjà traités sont effacés : une touche arrivée après le
  // dernier update reste disponible pour la frame suivante.
  endFrame() {
    for (const code of this.seen) this.pressed.delete(code);
    this.seen.clear();
  }
}
