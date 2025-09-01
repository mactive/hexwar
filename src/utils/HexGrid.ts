/**
 * 六边形网格工具类
 * 处理六边形坐标转换和网格计算
 */

export interface HexCoordinate {
  q: number; // 列坐标
  r: number; // 行坐标
}

export interface PixelCoordinate {
  x: number;
  y: number;
}

export class HexGrid {
  private hexSize: number; // 六边形大小（半径）
  private hexWidth: number;
  private hexHeight: number;
  private gridWidth: number;
  private gridHeight: number;

  constructor(hexSize: number = 30, gridWidth: number = 16, gridHeight: number = 16) {
    this.hexSize = hexSize;
    this.hexWidth = hexSize * 2;
    this.hexHeight = hexSize * Math.sqrt(3);
    this.gridWidth = gridWidth;
    this.gridHeight = gridHeight;
  }

  /**
   * 将六边形坐标转换为像素坐标
   */
  hexToPixel(hex: HexCoordinate): PixelCoordinate {
    const x = this.hexSize * (3/2 * hex.q);
    const y = this.hexSize * (Math.sqrt(3)/2 * hex.q + Math.sqrt(3) * hex.r);
    return { x, y };
  }

  /**
   * 将像素坐标转换为六边形坐标
   */
  pixelToHex(pixel: PixelCoordinate): HexCoordinate {
    const q = (2/3 * pixel.x) / this.hexSize;
    const r = (-1/3 * pixel.x + Math.sqrt(3)/3 * pixel.y) / this.hexSize;
    return this.hexRound({ q, r });
  }

  /**
   * 六边形坐标取整
   */
  private hexRound(hex: HexCoordinate): HexCoordinate {
    let q = Math.round(hex.q);
    let r = Math.round(hex.r);
    const s = Math.round(-hex.q - hex.r);

    const qDiff = Math.abs(q - hex.q);
    const rDiff = Math.abs(r - hex.r);
    const sDiff = Math.abs(s - (-hex.q - hex.r));

    if (qDiff > rDiff && qDiff > sDiff) {
      q = -r - s;
    } else if (rDiff > sDiff) {
      r = -q - s;
    }

    return { q, r };
  }

  /**
   * 计算两个六边形之间的距离
   */
  hexDistance(hexA: HexCoordinate, hexB: HexCoordinate): number {
    return (Math.abs(hexA.q - hexB.q) + Math.abs(hexA.q + hexA.r - hexB.q - hexB.r) + Math.abs(hexA.r - hexB.r)) / 2;
  }

  /**
   * 获取指定范围内的所有六边形坐标
   */
  getHexesInRange(center: HexCoordinate, range: number): HexCoordinate[] {
    const hexes: HexCoordinate[] = [];
    
    for (let q = -range; q <= range; q++) {
      const r1 = Math.max(-range, -q - range);
      const r2 = Math.min(range, -q + range);
      
      for (let r = r1; r <= r2; r++) {
        const hex = { q: center.q + q, r: center.r + r };
        if (this.isValidHex(hex)) {
          hexes.push(hex);
        }
      }
    }
    
    return hexes;
  }

  /**
   * 检查六边形坐标是否在有效范围内
   */
  isValidHex(hex: HexCoordinate): boolean {
    return hex.q >= 0 && hex.q < this.gridWidth && 
           hex.r >= 0 && hex.r < this.gridHeight;
  }

  /**
   * 获取六边形的六个顶点坐标（用于绘制）
   */
  getHexVertices(hex: HexCoordinate): PixelCoordinate[] {
    const center = this.hexToPixel(hex);
    const vertices: PixelCoordinate[] = [];
    
    for (let i = 0; i < 6; i++) {
      const angle = Math.PI / 3 * i;
      const x = center.x + this.hexSize * Math.cos(angle);
      const y = center.y + this.hexSize * Math.sin(angle);
      vertices.push({ x, y });
    }
    
    return vertices;
  }

  /**
   * 获取网格的边界框
   */
  getGridBounds(): { width: number; height: number } {
    const width = this.hexWidth * this.gridWidth * 0.75;
    const height = this.hexHeight * this.gridHeight;
    return { width, height };
  }

  getHexSize(): number {
    return this.hexSize;
  }

  getGridWidth(): number {
    return this.gridWidth;
  }

  getGridHeight(): number {
    return this.gridHeight;
  }
}
