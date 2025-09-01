/**
 * 主游戏场景
 */

import Phaser from 'phaser';
import { HexGrid } from '../utils/HexGrid';
import type { HexCoordinate } from '../utils/HexGrid';
import { GameStateManager } from '../game/GameState';
import { Unit, UnitType, Player } from '../game/Unit';

export class GameScene extends Phaser.Scene {
  private hexGrid!: HexGrid;
  private gameState!: GameStateManager;
  private hexGraphics!: Phaser.GameObjects.Graphics;
  private unitGraphics!: Phaser.GameObjects.Graphics;
  private uiText!: Phaser.GameObjects.Text;
  private actionText!: Phaser.GameObjects.Text;
  private hoveredHex: HexCoordinate | null = null;

  constructor() {
    super({ key: 'GameScene' });
  }

  create() {
    // 初始化游戏系统
    this.hexGrid = new HexGrid(25, 16, 16);
    this.gameState = new GameStateManager();

    // 创建图形对象
    this.hexGraphics = this.add.graphics();
    this.unitGraphics = this.add.graphics();

    // 创建UI文本
    this.createUI();

    // 绘制六边形网格
    this.drawHexGrid();

    // 设置输入事件
    this.setupInput();

    // 初始化游戏单位
    this.initializeUnits();

    // 更新显示
    this.updateDisplay();
  }

  /**
   * 创建UI界面
   */
  private createUI(): void {
    // 游戏状态文本
    this.uiText = this.add.text(10, 10, '', {
      fontSize: '16px',
      color: '#ffffff',
      backgroundColor: '#000000',
      padding: { x: 10, y: 5 }
    });

    // 操作提示文本
    this.actionText = this.add.text(10, 50, '', {
      fontSize: '14px',
      color: '#ffffff',
      backgroundColor: '#000000',
      padding: { x: 10, y: 5 }
    });

    // 结束回合按钮
    const endTurnButton = this.add.text(10, 100, '结束回合', {
      fontSize: '16px',
      color: '#ffffff',
      backgroundColor: '#e74c3c',
      padding: { x: 15, y: 8 }
    });
    endTurnButton.setInteractive();
    endTurnButton.on('pointerdown', () => this.endTurn());

    // 部署单位按钮
    this.createDeployButtons();
  }

  /**
   * 创建部署按钮
   */
  private createDeployButtons(): void {
    const buttonY = 150;
    const buttonSpacing = 80;

    Object.values(UnitType).forEach((unitType, index) => {
      const stats = Unit.getUnitStats(unitType);
      const button = this.add.text(10, buttonY + index * buttonSpacing, 
        `${this.getUnitTypeName(unitType)}\n费用: ${stats.cost}SP`, {
        fontSize: '12px',
        color: '#ffffff',
        backgroundColor: '#3498db',
        padding: { x: 10, y: 5 },
        align: 'center'
      });
      
      button.setInteractive();
      button.on('pointerdown', () => this.selectDeployUnit(unitType));
    });
  }

  /**
   * 获取单位类型名称
   */
  private getUnitTypeName(unitType: UnitType): string {
    switch (unitType) {
      case UnitType.INFANTRY: return '步兵';
      case UnitType.ARMORED: return '装甲兵';
      case UnitType.ANTI_VEHICLE: return '反载具兵';
      case UnitType.ARTILLERY: return '炮兵';
      default: return '未知';
    }
  }

  /**
   * 绘制六边形网格
   */
  private drawHexGrid(): void {
    this.hexGraphics.clear();
    
    for (let q = 0; q < this.hexGrid.getGridWidth(); q++) {
      for (let r = 0; r < this.hexGrid.getGridHeight(); r++) {
        const hex: HexCoordinate = { q, r };
        this.drawHex(hex, 0x34495e, 1, 0x2c3e50);
      }
    }
  }

  /**
   * 绘制单个六边形
   */
  private drawHex(hex: HexCoordinate, fillColor: number, lineWidth: number, lineColor: number): void {
    const vertices = this.hexGrid.getHexVertices(hex);
    
    // 调整到屏幕中心
    const offsetX = 100;
    const offsetY = 100;
    
    this.hexGraphics.fillStyle(fillColor);
    this.hexGraphics.lineStyle(lineWidth, lineColor);
    this.hexGraphics.beginPath();
    
    this.hexGraphics.moveTo(vertices[0].x + offsetX, vertices[0].y + offsetY);
    for (let i = 1; i < vertices.length; i++) {
      this.hexGraphics.lineTo(vertices[i].x + offsetX, vertices[i].y + offsetY);
    }
    this.hexGraphics.closePath();
    this.hexGraphics.fillPath();
    this.hexGraphics.strokePath();
  }

  /**
   * 高亮六边形
   */
  private highlightHex(hex: HexCoordinate, color: number): void {
    this.drawHex(hex, color, 2, 0xffffff);
  }

  /**
   * 设置输入事件
   */
  private setupInput(): void {
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const hex = this.hexGrid.pixelToHex({
        x: pointer.x - 100,
        y: pointer.y - 100
      });
      
      if (this.hexGrid.isValidHex(hex)) {
        this.hoveredHex = hex;
        this.updateHoverDisplay();
      }
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const hex = this.hexGrid.pixelToHex({
        x: pointer.x - 100,
        y: pointer.y - 100
      });
      
      if (this.hexGrid.isValidHex(hex)) {
        this.handleHexClick(hex);
      }
    });
  }

  /**
   * 处理六边形点击
   */
  private handleHexClick(hex: HexCoordinate): void {
    const state = this.gameState.getState();
    const unitAtHex = this.gameState.getUnitAt(hex);
    
    if (state.selectedUnit) {
      // 如果有选中的单位，尝试移动或攻击
      if (unitAtHex && unitAtHex.player !== state.currentPlayer) {
        // 攻击目标
        this.attackTarget(state.selectedUnit, unitAtHex);
      } else if (!unitAtHex) {
        // 移动到空位置
        this.moveUnit(state.selectedUnit, hex);
      }
    } else if (unitAtHex && unitAtHex.player === state.currentPlayer) {
      // 选择己方单位
      this.gameState.selectUnit(unitAtHex);
      this.updateDisplay();
    }
  }

  /**
   * 移动单位
   */
  private moveUnit(unit: Unit, newPosition: HexCoordinate): void {
    const movablePositions = this.gameState.getMovablePositions(unit, this.hexGrid);
    
    if (movablePositions.some(pos => pos.q === newPosition.q && pos.r === newPosition.r)) {
      unit.moveTo(newPosition);
      this.gameState.selectUnit(null);
      this.updateDisplay();
    }
  }

  /**
   * 攻击目标
   */
  private attackTarget(attacker: Unit, target: Unit): void {
    const attackablePositions = this.gameState.getAttackablePositions(attacker, this.hexGrid);
    
    if (attackablePositions.some(pos => pos.q === target.position.q && pos.r === target.position.r)) {
      const damage = attacker.attack(target);
      
      // 显示伤害文本
      this.showDamageText(target.position, damage);
      
      // 如果目标死亡，移除单位
      if (!target.isAlive()) {
        this.gameState.removeUnit(target.id);
      }
      
      this.gameState.selectUnit(null);
      this.updateDisplay();
    }
  }

  /**
   * 显示伤害文本
   */
  private showDamageText(position: HexCoordinate, damage: number): void {
    const pixelPos = this.hexGrid.hexToPixel(position);
    const damageText = this.add.text(pixelPos.x + 100, pixelPos.y + 100, `-${damage}`, {
      fontSize: '20px',
      color: '#e74c3c',
      stroke: '#000000',
      strokeThickness: 2
    });
    
    // 动画效果
    this.tweens.add({
      targets: damageText,
      y: damageText.y - 50,
      alpha: 0,
      duration: 1000,
      onComplete: () => damageText.destroy()
    });
  }

  /**
   * 选择部署单位类型
   */
  private selectDeployUnit(unitType: UnitType): void {
    const stats = Unit.getUnitStats(unitType);
    const currentSP = this.gameState.getCurrentPlayerSP();
    
    if (currentSP >= stats.cost) {
      this.actionText.setText(`点击地图部署 ${this.getUnitTypeName(unitType)}`);
      // 这里可以设置部署模式
    } else {
      this.actionText.setText('战略点数不足！');
    }
  }

  /**
   * 结束回合
   */
  private endTurn(): void {
    this.gameState.switchPlayer();
    this.updateDisplay();
  }

  /**
   * 初始化游戏单位
   */
  private initializeUnits(): void {
    // 为每个玩家部署初始单位
    this.deployInitialUnits();
  }

  /**
   * 部署初始单位
   */
  private deployInitialUnits(): void {
    // 玩家1的初始单位（左下角区域）
    const player1Units = [
      { type: UnitType.INFANTRY, position: { q: 2, r: 2 } },
      { type: UnitType.ARMORED, position: { q: 1, r: 3 } },
      { type: UnitType.ANTI_VEHICLE, position: { q: 3, r: 1 } }
    ];

    // 玩家2的初始单位（右上角区域）
    const player2Units = [
      { type: UnitType.INFANTRY, position: { q: 13, r: 13 } },
      { type: UnitType.ARMORED, position: { q: 14, r: 12 } },
      { type: UnitType.ANTI_VEHICLE, position: { q: 12, r: 14 } }
    ];

    // 部署玩家1单位
    player1Units.forEach((unitData, index) => {
      const stats = Unit.getUnitStats(unitData.type);
      const unit = new Unit(
        `p1_${index}`,
        unitData.type,
        Player.PLAYER_1,
        unitData.position,
        { ...stats, hp: stats.maxHp, hasMoved: false, hasAttacked: false }
      );
      this.gameState.addUnit(unit);
    });

    // 部署玩家2单位
    player2Units.forEach((unitData, index) => {
      const stats = Unit.getUnitStats(unitData.type);
      const unit = new Unit(
        `p2_${index}`,
        unitData.type,
        Player.PLAYER_2,
        unitData.position,
        { ...stats, hp: stats.maxHp, hasMoved: false, hasAttacked: false }
      );
      this.gameState.addUnit(unit);
    });
  }

  /**
   * 更新悬停显示
   */
  private updateHoverDisplay(): void {
    if (this.hoveredHex) {
      // 清除之前的高亮
      this.drawHexGrid();
      
      // 高亮当前悬停的六边形
      this.highlightHex(this.hoveredHex, 0x7f8c8d);
      
      // 如果有选中的单位，显示移动和攻击范围
      const state = this.gameState.getState();
      if (state.selectedUnit) {
        const movablePositions = this.gameState.getMovablePositions(state.selectedUnit, this.hexGrid);
        const attackablePositions = this.gameState.getAttackablePositions(state.selectedUnit, this.hexGrid);
        
        movablePositions.forEach(pos => this.highlightHex(pos, 0x3498db));
        attackablePositions.forEach(pos => this.highlightHex(pos, 0xe74c3c));
      }
      
      // 重新绘制单位
      this.drawUnits();
    }
  }

  /**
   * 绘制所有单位
   */
  private drawUnits(): void {
    this.unitGraphics.clear();
    
    const state = this.gameState.getState();
    state.units.forEach(unit => {
      if (unit.isAlive()) {
        this.drawUnit(unit);
      }
    });
  }

  /**
   * 绘制单个单位
   */
  private drawUnit(unit: Unit): void {
    const center = this.hexGrid.hexToPixel(unit.position);
    const offsetX = 100;
    const offsetY = 100;
    
    // 绘制单位圆形
    this.unitGraphics.fillStyle(unit.getColor());
    this.unitGraphics.lineStyle(2, 0xffffff);
    this.unitGraphics.fillCircle(center.x + offsetX, center.y + offsetY, 15);
    this.unitGraphics.strokeCircle(center.x + offsetX, center.y + offsetY, 15);
    
    // 如果被选中，绘制选中效果
    if (unit.isSelected) {
      this.unitGraphics.lineStyle(3, 0xffff00);
      this.unitGraphics.strokeCircle(center.x + offsetX, center.y + offsetY, 18);
    }
    
    // 绘制生命值条
    const hpPercentage = unit.stats.hp / unit.stats.maxHp;
    const barWidth = 20;
    const barHeight = 4;
    const barY = center.y + offsetY + 20;
    
    // 背景
    this.unitGraphics.fillStyle(0x000000);
    this.unitGraphics.fillRect(center.x + offsetX - barWidth/2, barY, barWidth, barHeight);
    
    // 生命值
    this.unitGraphics.fillStyle(hpPercentage > 0.5 ? 0x2ecc71 : hpPercentage > 0.25 ? 0xf39c12 : 0xe74c3c);
    this.unitGraphics.fillRect(center.x + offsetX - barWidth/2, barY, barWidth * hpPercentage, barHeight);
  }

  /**
   * 更新显示
   */
  private updateDisplay(): void {
    const state = this.gameState.getState();
    
    // 更新UI文本
    this.uiText.setText([
      `回合: ${state.turnNumber}`,
      `当前玩家: ${state.currentPlayer === Player.PLAYER_1 ? '玩家1' : '玩家2'}`,
      `玩家1 SP: ${state.player1SP}`,
      `玩家2 SP: ${state.player2SP}`,
      `选中单位: ${state.selectedUnit ? state.selectedUnit.getName() : '无'}`
    ].join('\n'));

    // 更新操作提示
    if (state.gameOver) {
      this.actionText.setText(`游戏结束！${state.winner === Player.PLAYER_1 ? '玩家1' : '玩家2'} 获胜！`);
    } else if (state.selectedUnit) {
      this.actionText.setText('选择目标进行攻击，或点击空位置移动');
    } else {
      this.actionText.setText('选择一个单位或部署新单位');
    }

    // 重新绘制网格和单位
    this.drawHexGrid();
    this.drawUnits();
    
    // 如果有选中的单位，显示范围
    if (state.selectedUnit) {
      this.updateHoverDisplay();
    }
  }
}
