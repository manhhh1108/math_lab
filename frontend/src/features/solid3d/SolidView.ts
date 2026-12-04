import {
  BufferGeometry,
  Float32BufferAttribute,
  GreaterDepth,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  Scene,
  WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js'
import type { Solid, Vec3, Viewpoint } from '../../core/solid/solid.ts'

const COLORS = { lateral: [0.8, 0.76, 0.96], base: [1, 0.83, 0.5], line: 0x2b2350 } as const

/** Góc nhìn ban đầu: hơi lệch phải và từ trên xuống, như hình vẽ trong SGK. */
export const VIEWPOINT: Viewpoint = { yaw: 0.42, pitch: 0.36 }

const CAMERA_DISTANCE = 100

/**
 * Vẽ khối bằng Three.js theo quy ước SGK: cạnh thấy nét liền, cạnh khuất nét đứt.
 *
 * Chỉ vẽ lại khi hình hoặc góc nhìn đổi, để máy yếu không phải chạy liên tục.
 */
export class SolidView {
  private readonly renderer = new WebGLRenderer({ antialias: true, alpha: true })
  private readonly scene = new Scene()
  /** Phép chiếu song song như SGK: hai cạnh song song vẽ ra vẫn song song. */
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 1, 2 * CAMERA_DISTANCE)
  private readonly controls: OrbitControls
  private readonly resizeObserver: ResizeObserver

  private readonly faces = new BufferGeometry()
  private readonly materials = [
    // Lượt 1 chỉ ghi độ sâu, để lượt sau biết phần nào bị che.
    new MeshBasicMaterial({ colorWrite: false, side: 2, ...PUSH_BACK }),
    new MeshBasicMaterial({ vertexColors: true, side: 2, ...PUSH_BACK }),
  ]
  private readonly solidLine = new LineMaterial({ color: COLORS.line, linewidth: 2.5 })
  private readonly hiddenLine = new LineMaterial({
    color: COLORS.line,
    linewidth: 1.5,
    dashed: true,
    // Chỉ tô điểm ảnh nằm SAU một mặt nào đó: đó chính là cạnh khuất.
    depthFunc: GreaterDepth,
    depthWrite: false,
  })
  private readonly lines = [this.solidLine, this.hiddenLine].map(
    (material) => new LineSegments2(new LineSegmentsGeometry(), material),
  )
  /** Bán kính mà máy quay đang lấy vừa khung. */
  private fitted = 0
  private smallest = 0
  private aspect = 1

  constructor(container: HTMLElement) {
    const { domElement } = this.renderer
    domElement.style.cssText = 'display:block;width:100%;height:100%'
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    container.append(domElement)

    this.materials.forEach((material, order) => {
      const mesh = new Mesh(this.faces, material)
      mesh.renderOrder = order
      mesh.frustumCulled = false
      this.scene.add(mesh)
    })
    this.lines.forEach((line, order) => {
      line.renderOrder = 2 + order
      line.frustumCulled = false
      this.scene.add(line)
    })

    // Lăn chuột phải cuộn trang như bình thường; giữ Ctrl (hoặc chụm hai ngón) mới thu phóng.
    container.addEventListener('wheel', this.keepPageScroll, { capture: true })
    this.controls = new OrbitControls(this.camera, domElement)
    this.controls.enablePan = false
    this.controls.addEventListener('change', this.render)
    this.camera.position.setFromSphericalCoords(
      CAMERA_DISTANCE,
      Math.PI / 2 - VIEWPOINT.pitch,
      VIEWPOINT.yaw,
    )

    this.resizeObserver = new ResizeObserver(() => {
      const { clientWidth: width, clientHeight: height } = container
      if (!width || !height) return
      this.renderer.setSize(width, height, false)
      this.aspect = width / height
      this.frameCamera()
      this.render()
    })
    this.resizeObserver.observe(container)
  }

  draw(solid: Solid, placed: Vec3[][]): void {
    const positions: number[] = []
    const colors: number[] = []
    const segments: number[] = []
    const drawn = new Set<string>()

    placed.forEach((points, index) => {
      const { part } = solid.faces[index]!
      for (let i = 1; i + 1 < points.length; i++) {
        positions.push(...points[0]!, ...points[i]!, ...points[i + 1]!)
        for (let corner = 0; corner < 3; corner++) colors.push(...COLORS[part])
      }
    })

    // Vẽ vành đáy trước: các cạnh của nó nối tiếp nhau nên nét đứt mới đều.
    const order = solid.faces.map((_, index) => index)
    order.sort((a, b) => Number(solid.faces[b]!.part === 'base') - Number(solid.faces[a]!.part === 'base'))
    for (const index of order) {
      const points = placed[index]!
      solid.faces[index]!.outline.forEach((visible, i) => {
        if (!visible) return
        const ends = [points[i]!, points[(i + 1) % points.length]!]
        // Cạnh chung của hai mặt chỉ vẽ một lần, nếu không hai nét đứt chồng thành nét liền.
        const key = ends.map((end) => end.map((n) => Math.round(n * 1e4)).join()).sort().join(';')
        if (drawn.has(key)) return
        drawn.add(key)
        segments.push(...ends.flat())
      })
    }

    this.faces.setAttribute('position', new Float32BufferAttribute(positions, 3))
    this.faces.setAttribute('color', new Float32BufferAttribute(colors, 3))
    this.faces.computeBoundingSphere()
    for (const line of this.lines) {
      line.geometry.dispose()
      line.geometry = new LineSegmentsGeometry().setPositions(segments)
      line.computeLineDistances()
    }
    this.fit()
    this.render()
  }

  dispose(): void {
    this.resizeObserver.disconnect()
    this.controls.dispose()
    this.renderer.domElement.parentElement?.removeEventListener('wheel', this.keepPageScroll, {
      capture: true,
    })
    this.faces.dispose()
    for (const { geometry } of this.lines) geometry.dispose()
    for (const material of [...this.materials, this.solidLine, this.hiddenLine]) material.dispose()
    this.renderer.dispose()
    // Trình duyệt chỉ cho khoảng 16 ngữ cảnh WebGL; phải trả ngay khi đổi bài.
    this.renderer.forceContextLoss()
    this.renderer.domElement.remove()
  }

  /** Mở rộng khung nhìn khi hình trải ra, nhưng giữ nguyên góc xoay của học sinh. */
  private fit(): void {
    const { center, radius } = this.faces.boundingSphere!
    // Chừa chỗ để khối to lên thấy rõ, không bị thu nhỏ lại ngay.
    if (this.smallest === 0) this.smallest = radius * 1.4
    this.fitted = Math.max(radius * 1.05, this.smallest)
    this.hiddenLine.dashSize = this.fitted / 14
    this.hiddenLine.gapSize = this.fitted / 18
    this.frameCamera()

    const offset = this.camera.position.clone().sub(this.controls.target)
    this.controls.target.copy(center)
    this.camera.position.copy(center).add(offset)
    this.controls.update()
  }

  private frameCamera(): void {
    const halfHeight = this.fitted * Math.max(1, 1 / this.aspect)
    this.camera.top = halfHeight
    this.camera.bottom = -halfHeight
    this.camera.right = halfHeight * this.aspect
    this.camera.left = -halfHeight * this.aspect
    this.camera.updateProjectionMatrix()
  }

  private readonly render = (): void => {
    this.renderer.render(this.scene, this.camera)
  }

  private readonly keepPageScroll = (event: WheelEvent): void => {
    if (!event.ctrlKey) event.stopPropagation()
  }
}

/** Đẩy mặt lùi lại một chút để cạnh nằm trên mặt không bị nhấp nháy. */
const PUSH_BACK = { polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }
