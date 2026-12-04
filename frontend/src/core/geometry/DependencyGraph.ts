/** Một đối tượng hình học và các đối tượng "cha" mà nó được dựng từ đó. */
export interface GraphNode {
  id: string
  parents: readonly string[]
}

/**
 * Đồ thị phụ thuộc có hướng, không chu trình (ADR-0002 §2.2).
 *
 * Khi học sinh kéo một điểm, chỉ các đối tượng phụ thuộc vào nó phải tính lại,
 * mỗi đối tượng đúng **một** lần và sau mọi cha của nó. Ý tưởng học từ
 * JSXGraph (cập nhật theo phụ thuộc) và `AlgorithmSet` của GeoGebra.
 */
export class DependencyGraph {
  private readonly children = new Map<string, string[]>()

  constructor(nodes: readonly GraphNode[]) {
    for (const { id } of nodes) this.children.set(id, [])
    for (const { id, parents } of nodes) {
      // `Set`: hai cha trùng nhau chỉ tính là một cạnh.
      for (const parent of new Set(parents)) {
        const siblings = this.children.get(parent)
        if (!siblings) {
          throw new Error(`Đối tượng "${id}" phụ thuộc "${parent}" không tồn tại.`)
        }
        siblings.push(id)
      }
    }

    const sorted = new Set(this.sort(new Set(this.children.keys())))
    const stuck = nodes.filter(({ id }) => !sorted.has(id)).map(({ id }) => id)
    if (stuck.length > 0) {
      throw new Error(`Hình có phụ thuộc vòng giữa: ${stuck.join(', ')}.`)
    }
  }

  /** `id` và mọi đối tượng phụ thuộc nó, theo thứ tự phải tính lại. */
  affectedBy(id: string): string[] {
    const affected = new Set([id])
    // `Set` trong JavaScript duyệt luôn cả phần tử được thêm giữa chừng, nên
    // vòng lặp này chính là duyệt theo chiều rộng (BFS).
    for (const current of affected) {
      for (const child of this.children.get(current) ?? []) affected.add(child)
    }
    return this.sort(affected)
  }

  /**
   * Thuật toán Kahn trên tập con: liên tục lấy ra đối tượng không còn cha nào
   * đang chờ. Đối tượng nằm trong chu trình sẽ không bao giờ được lấy ra.
   */
  private sort(subset: ReadonlySet<string>): string[] {
    const waiting = new Map<string, number>()
    for (const id of subset) waiting.set(id, 0)
    for (const id of subset) {
      for (const child of this.children.get(id) ?? []) {
        if (subset.has(child)) waiting.set(child, waiting.get(child)! + 1)
      }
    }

    const order = [...subset].filter((id) => waiting.get(id) === 0)
    // Mảng dài thêm trong lúc duyệt: vừa là kết quả, vừa là hàng đợi.
    for (const id of order) {
      for (const child of this.children.get(id) ?? []) {
        if (!subset.has(child)) continue
        const remaining = waiting.get(child)! - 1
        waiting.set(child, remaining)
        if (remaining === 0) order.push(child)
      }
    }
    return order
  }
}
