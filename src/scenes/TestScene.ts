/**
 * 测试场景 - 用于调试基本功能
 */

import Phaser from 'phaser';

export class TestScene extends Phaser.Scene {
  constructor() {
    super({ key: 'TestScene' });
  }

  create() {
    console.log('TestScene 创建成功');
    
    // 添加一些简单的图形来测试渲染
    const graphics = this.add.graphics();
    
    // 绘制一个简单的矩形
    graphics.fillStyle(0x00ff00);
    graphics.fillRect(100, 100, 200, 100);
    
    // 绘制一个圆形
    graphics.fillStyle(0xff0000);
    graphics.fillCircle(400, 200, 50);
    
    // 添加文本
    const text = this.add.text(100, 300, 'Phaser 游戏运行正常！', {
      fontSize: '24px',
      color: '#ffffff'
    });
    
    // 添加一个可点击的按钮
    const button = this.add.text(100, 400, '点击测试', {
      fontSize: '20px',
      color: '#ffffff',
      backgroundColor: '#0000ff',
      padding: { x: 20, y: 10 }
    });
    
    button.setInteractive();
    button.on('pointerdown', () => {
      console.log('按钮被点击了！');
      text.setText('按钮点击成功！');
    });
    
    console.log('TestScene 初始化完成');
  }
}
