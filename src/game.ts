import Phaser from 'phaser';
import { GameScene } from './scenes/GameScene';

// 游戏配置
const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 1400,
  height: 1200,
  backgroundColor: '#2c3e50',
  parent: 'root', // 指定父容器
  scene: [GameScene],
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0, x: 0 },
      debug: false
    }
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  }
};

// 等待 DOM 加载完成后启动游戏
let game: Phaser.Game | undefined;
document.addEventListener('DOMContentLoaded', () => {
  game = new Phaser.Game(config);
  console.log('Phaser 游戏已启动');
});

export default game;
