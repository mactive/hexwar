/**
 * 游戏状态管理
 */

import type { HexCoordinate } from '../utils/HexGrid';
import { Unit, Player } from './Unit';

export const GamePhase = {
  DEPLOYMENT: 'deployment',  // 部署阶段
  COMBAT: 'combat'          // 战斗阶段
} as const;

export const TurnPhase = {
  START: 'start',           // 回合开始
  ACTION: 'action',         // 行动阶段
  END: 'end'               // 回合结束
} as const;

export interface GameState {
  currentPlayer: Player;
  currentPhase: string;
  currentTurnPhase: string;
  turnNumber: number;
  player1SP: number;         // 玩家1的战略点数
  player2SP: number;         // 玩家2的战略点数
  units: Unit[];
  selectedUnit: Unit | null;
  selectedHex: HexCoordinate | null;
  gameOver: boolean;
  winner: Player | null;
}

export class GameStateManager {
  private state: GameState;

  constructor() {
    this.state = this.initializeGame();
  }

  /**
   * 初始化游戏状态
   */
  private initializeGame(): GameState {
    return {
      currentPlayer: Player.PLAYER_1,
      currentPhase: GamePhase.DEPLOYMENT,
      currentTurnPhase: TurnPhase.START,
      turnNumber: 1,
      player1SP: 100,
      player2SP: 100,
      units: [],
      selectedUnit: null,
      selectedHex: null,
      gameOver: false,
      winner: null
    };
  }

  /**
   * 获取当前游戏状态
   */
  getState(): GameState {
    return { ...this.state };
  }

  /**
   * 获取当前玩家的SP
   */
  getCurrentPlayerSP(): number {
    return this.state.currentPlayer === Player.PLAYER_1 
      ? this.state.player1SP 
      : this.state.player2SP;
  }

  /**
   * 消耗SP
   */
  spendSP(amount: number): boolean {
    if (this.getCurrentPlayerSP() >= amount) {
      if (this.state.currentPlayer === Player.PLAYER_1) {
        this.state.player1SP -= amount;
      } else {
        this.state.player2SP -= amount;
      }
      return true;
    }
    return false;
  }

  /**
   * 添加单位
   */
  addUnit(unit: Unit): void {
    this.state.units.push(unit);
  }

  /**
   * 移除单位
   */
  removeUnit(unitId: string): void {
    this.state.units = this.state.units.filter(unit => unit.id !== unitId);
  }

  /**
   * 获取指定位置的单位
   */
  getUnitAt(position: HexCoordinate): Unit | null {
    return this.state.units.find(unit => 
      unit.position.q === position.q && unit.position.r === position.r
    ) || null;
  }

  /**
   * 获取指定玩家的所有单位
   */
  getPlayerUnits(player: Player): Unit[] {
    return this.state.units.filter(unit => unit.player === player);
  }

  /**
   * 选择单位
   */
  selectUnit(unit: Unit | null): void {
    // 取消之前选中单位的高亮
    if (this.state.selectedUnit) {
      this.state.selectedUnit.isSelected = false;
    }
    
    this.state.selectedUnit = unit;
    if (unit) {
      unit.isSelected = true;
    }
  }

  /**
   * 选择六边形
   */
  selectHex(hex: HexCoordinate | null): void {
    this.state.selectedHex = hex;
  }

  /**
   * 切换当前玩家
   */
  switchPlayer(): void {
    // 重置所有单位的回合状态
    this.state.units.forEach(unit => unit.resetTurn());
    
    // 切换玩家
    this.state.currentPlayer = this.state.currentPlayer === Player.PLAYER_1 
      ? Player.PLAYER_2 
      : Player.PLAYER_1;
    
    // 清除选择
    this.selectUnit(null);
    this.selectHex(null);
    
    // 增加回合数
    if (this.state.currentPlayer === Player.PLAYER_1) {
      this.state.turnNumber++;
    }
    
    // 每回合开始时增加SP
    this.addTurnSP();
    
    // 检查游戏结束条件
    this.checkGameEnd();
  }

  /**
   * 每回合开始时增加SP
   */
  private addTurnSP(): void {
    const baseSP = 50;
    
    // 简单的SP增长逻辑，可以根据据点控制等扩展
    this.state.player1SP += baseSP;
    this.state.player2SP += baseSP;
  }

  /**
   * 检查游戏是否结束
   */
  private checkGameEnd(): void {
    const player1Alive = this.getPlayerUnits(Player.PLAYER_1).filter(unit => unit.isAlive());
    const player2Alive = this.getPlayerUnits(Player.PLAYER_2).filter(unit => unit.isAlive());
    
    if (player1Alive.length === 0) {
      this.state.gameOver = true;
      this.state.winner = Player.PLAYER_2;
    } else if (player2Alive.length === 0) {
      this.state.gameOver = true;
      this.state.winner = Player.PLAYER_1;
    } else if (this.state.turnNumber > 20) {
      // 回合数限制
      this.state.gameOver = true;
      this.state.winner = player1Alive.length > player2Alive.length 
        ? Player.PLAYER_1 
        : Player.PLAYER_2;
    }
  }

  /**
   * 检查位置是否被占用
   */
  isPositionOccupied(position: HexCoordinate): boolean {
    return this.getUnitAt(position) !== null;
  }

  /**
   * 获取可移动的位置
   */
  getMovablePositions(unit: Unit, hexGrid: { getHexesInRange: (center: HexCoordinate, range: number) => HexCoordinate[]; isValidHex: (hex: HexCoordinate) => boolean }): HexCoordinate[] {
    if (!unit.canMove()) {
      return [];
    }
    
    const positions = hexGrid.getHexesInRange(unit.position, unit.stats.moveRange);
    return positions.filter((pos: HexCoordinate) => 
      !this.isPositionOccupied(pos) && 
      hexGrid.isValidHex(pos)
    );
  }

  /**
   * 获取可攻击的位置
   */
  getAttackablePositions(unit: Unit, hexGrid: { getHexesInRange: (center: HexCoordinate, range: number) => HexCoordinate[]; isValidHex: (hex: HexCoordinate) => boolean }): HexCoordinate[] {
    if (!unit.canAttack()) {
      return [];
    }
    
    const positions = hexGrid.getHexesInRange(unit.position, unit.stats.attackRange);
    return positions.filter((pos: HexCoordinate) => {
      const targetUnit = this.getUnitAt(pos);
      return targetUnit && 
             targetUnit.player !== unit.player && 
             targetUnit.isAlive() &&
             hexGrid.isValidHex(pos);
    });
  }

  /**
   * 重置游戏
   */
  resetGame(): void {
    this.state = this.initializeGame();
  }
}
