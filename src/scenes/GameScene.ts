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
  private unitTexts: Map<string, Phaser.GameObjects.Text> = new Map();
  private deployMode: UnitType | null = null; // 部署模式

  constructor() {
    super({ key: 'GameScene' });
  }
  private GRID_WIDTH = 12;
  private GRID_HEIGHT = 12;

  create() {
    console.log('GameScene create() 被调用');
    
    // 初始化游戏系统
    this.hexGrid = new HexGrid(25, this.GRID_WIDTH, this.GRID_HEIGHT);
    this.gameState = new GameStateManager();
    
    console.log('游戏系统初始化完成');

    // 创建图形对象
    this.hexGraphics = this.add.graphics();
    this.unitGraphics = this.add.graphics();

    // 创建UI文本
    this.createUI();

    // 绘制六边形网格
    console.log('开始绘制六边形网格');
    this.drawHexGrid();

    // 设置输入事件
    console.log('设置输入事件');
    this.setupInput();

    // 初始化游戏单位
    console.log('初始化游戏单位');
    this.initializeUnits();

    // 更新显示
    console.log('更新显示');
    this.updateDisplay();
    
    console.log('GameScene 初始化完成');
    
    // 调试信息：显示网格边界和玩家位置
    const bounds = this.hexGrid.getGridBounds();
    console.log(`网格边界: ${bounds.width}x${bounds.height}`);
    console.log(`玩家1位置: (2,2), (1,3), (3,1)`);
    console.log(`玩家2位置: (${this.GRID_WIDTH - 1},${this.GRID_HEIGHT - 1}), (${this.GRID_WIDTH},${this.GRID_HEIGHT - 2}), (${this.GRID_WIDTH - 2},${this.GRID_HEIGHT})`);
    
    // 计算玩家2位置的像素坐标
    const player2Pos1 = this.hexGrid.hexToPixel({ q: this.GRID_WIDTH - 1, r: this.GRID_HEIGHT - 1 });
    const player2Pos2 = this.hexGrid.hexToPixel({ q: this.GRID_WIDTH, r: this.GRID_HEIGHT - 2 });
    const player2Pos3 = this.hexGrid.hexToPixel({ q: this.GRID_WIDTH - 2, r: this.GRID_HEIGHT });
    console.log(`玩家2像素位置:`, {
      pos1: { x: player2Pos1.x + 200, y: player2Pos1.y + 150 },
      pos2: { x: player2Pos2.x + 200, y: player2Pos2.y + 150 },
      pos3: { x: player2Pos3.x + 200, y: player2Pos3.y + 150 }
    });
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
    this.actionText = this.add.text(180, 10, '', {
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
   * 获取单位类型缩写
   */
  private getUnitAbbreviation(unitType: UnitType): string {
    switch (unitType) {
      case UnitType.INFANTRY: return 'IN';  // Infantry
      case UnitType.ARMORED: return 'AR';   // Armored
      case UnitType.ANTI_VEHICLE: return 'AV'; // Anti-Vehicle
      case UnitType.ARTILLERY: return 'AT'; // Artillery
      default: return '??';
    }
  }

  /**
   * 绘制六边形网格
   */
  private drawHexGrid(): void {
    console.log('drawHexGrid 被调用');
    this.hexGraphics.clear();
    
    const gridWidth = this.hexGrid.getGridWidth();
    const gridHeight = this.hexGrid.getGridHeight();
    console.log(`网格大小: ${gridWidth}x${gridHeight}`);
    
    for (let q = 0; q < gridWidth; q++) {
      for (let r = 0; r < gridHeight; r++) {
        const hex: HexCoordinate = { q, r };
        this.drawHex(hex, 0x34495e, 1, 0x2c3e50);
      }
    }
    
    console.log('六边形网格绘制完成');
  }

  /**
   * 绘制单个六边形
   */
  private drawHex(hex: HexCoordinate, fillColor: number, lineWidth: number, lineColor: number): void {
    const vertices = this.hexGrid.getHexVertices(hex);
    
    // 调整到屏幕中心 - 增加偏移量以显示完整网格
    const offsetX = 200;
    const offsetY = 150;
    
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
    
    // 只在第一个六边形绘制时输出调试信息
    if (hex.q === 0 && hex.r === 0) {
      console.log(`第一个六边形顶点:`, vertices);
      console.log(`偏移后位置:`, vertices.map(v => ({ x: v.x + offsetX, y: v.y + offsetY })));
    }
  }

  /**
   * 高亮六边形
   */
  private highlightHex(hex: HexCoordinate, color: number): void {
    this.drawHex(hex, color, 2, 0xffffff);
  }

  /**
   * 高亮可部署区域
   */
  private highlightDeployableAreas(currentPlayer: Player): void {
    for (let q = 0; q < this.GRID_WIDTH; q++) {
      for (let r = 0; r < this.GRID_HEIGHT; r++) {
        const hex: HexCoordinate = { q, r };
        const unitAtHex = this.gameState.getUnitAt(hex);
        
        // 只高亮空位置
        if (!unitAtHex) {
          // 检查是否在己方半场
          const isPlayer1Area = currentPlayer === Player.PLAYER_1 && q < this.GRID_WIDTH / 2;
          const isPlayer2Area = currentPlayer === Player.PLAYER_2 && q >= this.GRID_WIDTH / 2;
          
          if (isPlayer1Area || isPlayer2Area) {
            this.highlightHex(hex, 0x27ae60); // 绿色表示可部署
          }
        }
      }
    }
  }

  /**
   * 设置输入事件
   */
  private setupInput(): void {
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const hex = this.hexGrid.pixelToHex({
        x: pointer.x - 200,
        y: pointer.y - 150
      });
      
      if (this.hexGrid.isValidHex(hex)) {
        this.hoveredHex = hex;
        this.updateHoverDisplay();
      }
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const hex = this.hexGrid.pixelToHex({
        x: pointer.x - 200,
        y: pointer.y - 150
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
    
    if (this.deployMode) {
      // 部署模式
      this.handleDeploy(hex, this.deployMode);
    } else if (state.selectedUnit) {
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
   * 处理部署
   */
  private handleDeploy(hex: HexCoordinate, unitType: UnitType): void {
    const state = this.gameState.getState();
    const unitAtHex = this.gameState.getUnitAt(hex);
    
    // 检查位置是否被占用
    if (unitAtHex) {
      this.actionText.setText('该位置已被占用！');
      return;
    }
    
    // 检查是否在己方起始区域（简化版本：检查是否在己方半场）
    const isPlayer1Area = state.currentPlayer === Player.PLAYER_1 && hex.q < this.GRID_WIDTH / 2;
    const isPlayer2Area = state.currentPlayer === Player.PLAYER_2 && hex.q >= this.GRID_WIDTH / 2;
    
    if (!isPlayer1Area && !isPlayer2Area) {
      this.actionText.setText('只能在己方半场部署单位！');
      return;
    }
    
    // 获取单位属性
    const stats = Unit.getUnitStats(unitType);
    const currentSP = this.gameState.getCurrentPlayerSP();
    
    // 检查SP是否足够
    if (currentSP < stats.cost) {
      this.actionText.setText('战略点数不足！');
      return;
    }
    
    // 创建新单位
    const newUnit = new Unit(
      `${state.currentPlayer}_${Date.now()}`, // 使用时间戳确保唯一ID
      unitType,
      state.currentPlayer,
      hex,
      { ...stats, hp: stats.maxHp, hasMoved: false, hasAttacked: false }
    );
    
    // 添加到游戏状态
    this.gameState.addUnit(newUnit);
    
    // 消耗SP
    this.gameState.spendSP(stats.cost);
    
    // 退出部署模式
    this.deployMode = null;
    
    // 更新显示
    this.updateDisplay();
    
    this.actionText.setText(`成功部署 ${this.getUnitTypeName(unitType)}！`);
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
    const damageText = this.add.text(pixelPos.x + 200, pixelPos.y + 150, `-${damage}`, {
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
      // 取消之前选中的单位
      this.gameState.selectUnit(null);
      // 设置部署模式
      this.deployMode = unitType;
      this.actionText.setText(`点击地图部署 ${this.getUnitTypeName(unitType)} (费用: ${stats.cost}SP)`);
    } else {
      this.actionText.setText('战略点数不足！');
    }
  }

  /**
   * 结束回合
   */
  private endTurn(): void {
    // 清除部署模式
    this.deployMode = null;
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
    // 玩家1的初始单位（左上角区域）
    const player1Units = [
      { type: UnitType.INFANTRY, position: { q: 1, r: 1 } },
      { type: UnitType.ARMORED, position: { q: 0, r: 1 } },
      { type: UnitType.ANTI_VEHICLE, position: { q: 2, r: 0 } }
    ];

    // 玩家2的初始单位（右小角区域）
    const player2Units = [
      { type: UnitType.INFANTRY, position: { q: this.GRID_WIDTH - 2, r: this.GRID_HEIGHT - 2 } },
      { type: UnitType.ARMORED, position: { q: this.GRID_WIDTH - 1, r: this.GRID_HEIGHT - 3 } },
      { type: UnitType.ANTI_VEHICLE, position: { q: this.GRID_WIDTH - 1, r: this.GRID_HEIGHT - 2 } }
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
      
      const state = this.gameState.getState();
      
      if (this.deployMode) {
        // 部署模式：高亮可部署区域
        this.highlightDeployableAreas(state.currentPlayer);
      } else if (state.selectedUnit) {
        // 如果有选中的单位，显示移动和攻击范围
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
    const aliveUnitIds = new Set<string>();
    
    state.units.forEach(unit => {
      if (unit.isAlive()) {
        this.drawUnit(unit);
        aliveUnitIds.add(unit.id);
      }
    });
    
    // 清理已死亡单位的文本对象
    this.unitTexts.forEach((text, unitId) => {
      if (!aliveUnitIds.has(unitId)) {
        text.destroy();
        this.unitTexts.delete(unitId);
      }
    });
  }

  /**
   * 绘制单个单位
   */
  private drawUnit(unit: Unit): void {
    const center = this.hexGrid.hexToPixel(unit.position);
    const offsetX = 200;
    const offsetY = 150;
    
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
    
    // 绘制兵种缩写
    const unitAbbreviation = this.getUnitAbbreviation(unit.type);
    let unitText = this.unitTexts.get(unit.id);
    
    if (!unitText) {
      // 创建新的文本对象
      unitText = this.add.text(center.x + offsetX, center.y + offsetY, unitAbbreviation, {
        fontSize: '12px',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 2,
        fontStyle: 'bold'
      });
      unitText.setOrigin(0.5, 0.5); // 居中对齐
      this.unitTexts.set(unit.id, unitText);
    } else {
      // 更新现有文本对象的位置和内容
      unitText.setPosition(center.x + offsetX, center.y + offsetY);
      unitText.setText(unitAbbreviation);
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
    } else if (this.deployMode) {
      const stats = Unit.getUnitStats(this.deployMode);
      this.actionText.setText(`点击绿色区域部署 ${this.getUnitTypeName(this.deployMode)} (费用: ${stats.cost}SP)`);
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
