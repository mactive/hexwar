/**
 * 游戏单位系统
 */

import type { HexCoordinate } from '../utils/HexGrid';

export const UnitType = {
  INFANTRY: 'infantry',      // 步兵
  ARMORED: 'armored',        // 装甲兵
  ANTI_VEHICLE: 'anti_vehicle', // 反载具兵
  ARTILLERY: 'artillery'     // 炮兵
} as const;

export const Player = {
  PLAYER_1: 1,
  PLAYER_2: 2
} as const;

export type UnitType = typeof UnitType[keyof typeof UnitType];
export type Player = typeof Player[keyof typeof Player];

export interface UnitStats {
  hp: number;        // 生命值
  maxHp: number;     // 最大生命值
  attack: number;    // 攻击力
  cost: number;      // 部署费用
  moveRange: number; // 移动范围
  attackRange: number; // 攻击范围
  hasMoved: boolean; // 是否已移动
  hasAttacked: boolean; // 是否已攻击
}

export class Unit {
  public id: string;
  public type: UnitType;
  public player: Player;
  public position: HexCoordinate;
  public stats: UnitStats;
  public isSelected: boolean = false;

  constructor(
    id: string,
    type: UnitType,
    player: Player,
    position: HexCoordinate,
    stats: UnitStats
  ) {
    this.id = id;
    this.type = type;
    this.player = player;
    this.position = position;
    this.stats = stats;
  }

  /**
   * 获取单位类型的基础属性
   */
  static getUnitStats(type: UnitType): Omit<UnitStats, 'hp' | 'hasMoved' | 'hasAttacked'> {
    switch (type) {
      case UnitType.INFANTRY:
        return {
          maxHp: 100,
          attack: 30,
          cost: 10,
          moveRange: 2,
          attackRange: 1
        };
      case UnitType.ARMORED:
        return {
          maxHp: 200,
          attack: 50,
          cost: 30,
          moveRange: 3,
          attackRange: 2
        };
      case UnitType.ANTI_VEHICLE:
        return {
          maxHp: 80,
          attack: 60,
          cost: 20,
          moveRange: 2,
          attackRange: 2
        };
      case UnitType.ARTILLERY:
        return {
          maxHp: 70,
          attack: 40,
          cost: 40,
          moveRange: 2,
          attackRange: 4
        };
      default:
        throw new Error(`Unknown unit type: ${type}`);
    }
  }

  /**
   * 获取单位颜色
   */
  getColor(): number {
    return this.player === Player.PLAYER_1 ? 0x3498db : 0xe74c3c;
  }

  /**
   * 获取单位名称
   */
  getName(): string {
    switch (this.type) {
      case UnitType.INFANTRY:
        return '步兵';
      case UnitType.ARMORED:
        return '装甲兵';
      case UnitType.ANTI_VEHICLE:
        return '反载具兵';
      case UnitType.ARTILLERY:
        return '炮兵';
      default:
        return '未知';
    }
  }

  /**
   * 检查是否克制目标单位
   */
  isEffectiveAgainst(target: Unit): boolean {
    switch (this.type) {
      case UnitType.ARMORED:
        return target.type === UnitType.INFANTRY;
      case UnitType.INFANTRY:
        return target.type === UnitType.ANTI_VEHICLE || target.type === UnitType.ARTILLERY;
      case UnitType.ANTI_VEHICLE:
        return target.type === UnitType.ARMORED;
      case UnitType.ARTILLERY:
        return target.type === UnitType.ARMORED;
      default:
        return false;
    }
  }

  /**
   * 检查是否被目标单位克制
   */
  isWeakAgainst(target: Unit): boolean {
    return target.isEffectiveAgainst(this);
  }

  /**
   * 计算对目标单位的伤害
   */
  calculateDamage(target: Unit): number {
    let damage = this.stats.attack;
    
    if (this.isEffectiveAgainst(target)) {
      damage *= 1.5; // 克制时伤害提高50%
    } else if (this.isWeakAgainst(target)) {
      damage *= 0.75; // 被克制时伤害降低25%
    }
    
    return Math.floor(damage);
  }

  /**
   * 攻击目标单位
   */
  attack(target: Unit): number {
    if (this.stats.hasAttacked) {
      return 0; // 已经攻击过了
    }
    
    const damage = this.calculateDamage(target);
    target.takeDamage(damage);
    this.stats.hasAttacked = true;
    
    return damage;
  }

  /**
   * 受到伤害
   */
  takeDamage(damage: number): void {
    this.stats.hp = Math.max(0, this.stats.hp - damage);
  }

  /**
   * 检查单位是否存活
   */
  isAlive(): boolean {
    return this.stats.hp > 0;
  }

  /**
   * 检查单位是否可以移动
   */
  canMove(): boolean {
    return !this.stats.hasMoved && this.isAlive();
  }

  /**
   * 检查单位是否可以攻击
   */
  canAttack(): boolean {
    return !this.stats.hasAttacked && this.isAlive();
  }

  /**
   * 重置回合状态
   */
  resetTurn(): void {
    this.stats.hasMoved = false;
    this.stats.hasAttacked = false;
  }

  /**
   * 移动到新位置
   */
  moveTo(newPosition: HexCoordinate): void {
    if (this.canMove()) {
      this.position = newPosition;
      this.stats.hasMoved = true;
    }
  }
}
