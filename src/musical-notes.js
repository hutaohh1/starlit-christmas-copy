import { CanvasTexture, MathUtils, Sprite, SpriteMaterial, SRGBColorSpace } from 'three';
import { TREE_BOTTOM, TREE_HEIGHT, treeRadius } from './particles.js';

const NOTE_COUNT = 14;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function drawNote(textureKind) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  const gold = context.createLinearGradient(0, 25, 0, 104);
  gold.addColorStop(0, '#fff2cc');
  gold.addColorStop(.52, '#f3d795');
  gold.addColorStop(1, '#c89551');
  context.fillStyle = context.strokeStyle = gold;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.lineWidth = 6;
  context.shadowColor = '#e6b364a0';
  context.shadowBlur = 12;

  const head = (x, y) => {
    context.beginPath();
    context.ellipse(x, y, 14, 9, -.36, 0, Math.PI * 2);
    context.fill();
  };

  context.beginPath();
  if (textureKind === 0) {
    context.moveTo(58, 86);
    context.lineTo(58, 29);
    context.bezierCurveTo(61, 46, 94, 42, 85, 68);
    context.stroke();
    head(47, 91);
  } else {
    context.moveTo(45, 90);
    context.lineTo(45, 35);
    context.lineTo(87, 25);
    context.lineTo(87, 79);
    context.moveTo(45, 46);
    context.lineTo(87, 36);
    context.stroke();
    head(34, 96);
    head(76, 85);
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export class MusicalNotes {
  constructor(tree, reducedMotion) {
    this.reducedMotion = reducedMotion;
    this.playing = false;
    this.energy = 0;
    this.motionTime = 0;
    const textures = [drawNote(0), drawNote(1)];
    this.notes = Array.from({ length: NOTE_COUNT }, (_, i) => {
      const sprite = new Sprite(new SpriteMaterial({
        map: textures[i % textures.length], transparent: true, depthWrite: false, opacity: 0,
      }));
      tree.add(sprite);
      const height = .14 + (i / (NOTE_COUNT - 1)) * .67;
      return {
        sprite, height, angle: i * GOLDEN_ANGLE + .7,
        decorRadius: treeRadius(height) + .25 + (i % 3) * .09,
        phase: i * 1.73,
        size: .50 + (i % 4) * .05,
      };
    });
  }

  update(time, dt, spread) {
    this.energy = this.reducedMotion ? Number(this.playing) : MathUtils.damp(this.energy, Number(this.playing), 3, dt);
    if (!this.reducedMotion) this.motionTime += dt * (.04 + this.energy * .13);
    for (const { sprite, height, angle, decorRadius, phase, size } of this.notes) {
      const sway = this.reducedMotion ? 0 : Math.sin(time * 1.1 + phase);
      const radius = MathUtils.lerp(decorRadius, 2.8 + (1 - height) * .7, spread);
      const orbit = angle + this.motionTime;
      const y = TREE_BOTTOM + height * TREE_HEIGHT;
      sprite.position.set(Math.cos(orbit) * radius, y + sway * (.05 + this.energy * .12), Math.sin(orbit) * radius);
      sprite.scale.setScalar(size * (1 + this.energy * (.10 + sway * .07)));
      sprite.material.rotation = .17 * Math.sin(phase) + sway * .09;
      sprite.material.opacity = MathUtils.lerp(.91, .57, spread) + this.energy * .08;
    }
  }
}
