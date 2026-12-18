import { satin } from './materials.js?v=glass1'

// Top view in reference pixels, looking down the Y axis with the lens at the top.
export function addDials(THREE, body) {
  const T = THREE, px = 5.58, tau = 2 * Math.PI
  const x = u => (276 - u) / px, z = v => (89 - v) / px
  const black = 0x26262b, seam = 0x0e0e11, white = 0xf5f5f4
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const pen = canvas.getContext('2d')
  const size = 204.8
  pen.scale(5, 5)
  const atlas = new T.CanvasTexture(canvas)
  atlas.colorSpace = T.SRGBColorSpace
  atlas.anisotropy = 4

  // Consolidate static parts by finish. Keep the indices and normals of each bevel.
  function batch(name, options) {
    return { name, options, positions: [], normals: [], colors: [], uv: [], indices: [] }
  }
  const plastic = batch('Selector mouldings', { roughness: .57, metalness: .08 })
  const metal = batch('Knurls and shoe', { roughness: .34, metalness: .67 })
  const print = batch('Dial faces and markings', { roughness: .41, metalness: .25, map: atlas, alphaTest: .22 })
  function add(part, g, color) {
    const first = part.positions.length / 3
    const {position, normal, uv} = g.attributes
    const c = new T.Color(color)
    for (let i = 0; i < position.count; ++i) {
      part.positions.push(position.getX(i), position.getY(i), position.getZ(i))
      part.normals.push(normal.getX(i), normal.getY(i), normal.getZ(i))
      part.colors.push(c.r, c.g, c.b)
      if (part === print) part.uv.push(uv.getX(i), uv.getY(i))
    }
    const index = g.index?.array
    for (let i = 0; i < (index?.length ?? position.count); ++i) {
      part.indices.push(first + (index ? index[i] : i))
    }
  }
  function turn(u, v, profile, color, part = plastic, n = 64) {
    const g = new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r / px, h)), n)
    add(part, g.translate(x(u), 0, z(v)), color)
  }
  // Extrude in millimetres. The reference image runs left to right along -X.
  function slab(path, bottom, top, color, bevel = .08, part = plastic) {
    const g = new T.ExtrudeGeometry(path, {
      depth: top - bottom - 2 * bevel, bevelThickness: bevel, bevelSize: bevel,
      bevelSegments: 2, curveSegments: 3
    })
    add(part, g.rotateZ(Math.PI).rotateX(-Math.PI / 2).translate(0, bottom + bevel, 0), color)
  }
  function outline(points) {
    return new T.Shape(points.map(([u,v]) => new T.Vector2(-x(u), z(v))))
  }
  function block(u, v, w, d, r, bottom, top, color, bevel, part, angle = 0) {
    const points = []
    for (let k = 0; k < 4; ++k) {
      const a = k * tau / 4
      const cx = (k === 0 || k === 3 ? 1 : -1) * (w/2 - r)
      const cy = (k < 2 ? 1 : -1) * (d/2 - r)
      for (let j = 0; j <= 3; ++j) {
        const tx = cx + r * Math.cos(a + j * tau/12)
        const ty = cy + r * Math.sin(a + j * tau/12)
        points.push([u + tx * Math.cos(angle) - ty * Math.sin(angle),
                     v + tx * Math.sin(angle) + ty * Math.cos(angle)])
      }
    }
    slab(outline(points), bottom, top, color, bevel, part)
  }

  function decal(g, u, v, h, cx, cy, w, d) {
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; ++i) {
      uv.setXY(i, (cx + (uv.getX(i) - .5) * w) / size, 1 - (cy + (.5 - uv.getY(i)) * d) / size)
    }
    g.rotateZ(Math.PI).rotateX(-Math.PI / 2).translate(x(u), h, z(v))
    add(print, g, 0xffffff)
  }
  function wheel(u, v, r, base, top, teeth, cx) {
    const points = [], indices = [], steps = teeth * 4
    const rings = [[base, -2.2], [base + .28, 0], [top - .32, 0], [top - .09, -1.5]]
    for (const [row, [h, inset]] of rings.entries()) {
      for (let i = 0; i < steps; ++i) {
        const a = tau * i / steps
        const radius = (r + inset - (i % 4 < 2 ? 1.12 : 0)) / px
        points.push(x(u) + radius * Math.sin(a), h, z(v) + radius * Math.cos(a))
        if (row === 0) continue
        const p = (row - 1) * steps + i, q = (row - 1) * steps + (i + 1) % steps
        indices.push(p, q, p + steps, q, q + steps, p + steps)
      }
    }
    const grip = new T.BufferGeometry()
    grip.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    grip.setIndex(indices)
    grip.computeVertexNormals()
    add(metal, grip, 0x27272a)
    turn(u, v, [[r-3.8,base-.04],[r-2.2,base+.13],[r-2.2,top-.16],
      [r-2.65,top-.02],[r-3.4,top+.03],[r-4.45,top-.03],[r-5,top-.13]], 0x39393c, metal, 80)
    const radius = r - 4.06
    decal(new T.CircleGeometry(radius/px, 80), u, v, top-.048, cx, 55, radius*2, radius*2)

    // A fine circular brushed finish on the machined face.
    pen.save()
    pen.translate(cx, 55)
    const sheen = pen.createConicGradient(-1.63, 0, 0)
    for (let i = 0; i <= 2; i++) {
      sheen.addColorStop(i/2, '#68696b')
      if (i === 2) break
      sheen.addColorStop(i/2+.06, '#303034')
      sheen.addColorStop(i/2+.14, '#252529')
      sheen.addColorStop(i/2+.25, '#39393b')
      sheen.addColorStop(i/2+.36, '#29292d')
      sheen.addColorStop(i/2+.44, '#323235')
    }
    pen.fillStyle = sheen
    pen.beginPath()
    pen.arc(0,0,radius+1,0,tau)
    pen.fill()
    pen.lineWidth = .19
    for (let i = 1; i < radius/.41; ++i) {
      pen.strokeStyle = i % 3 ? '#ffffff11' : '#00000029'
      pen.beginPath()
      pen.arc(0,0,i*.41,0,tau)
      pen.stroke()
    }
    pen.restore()
  }

  // Mode dial and fixed index on the left shoulder.
  turn(462.5,258, [[58,36.6],[58,37.47],[56.8,37.66],[51,37.73],[51,38.13]], seam)
  wheel(462.5,258,54.2,37.86,41.02,68,55)
  block(397.5,258,12,4.3,2,37.1,37.55,white,.04)
  const ink = '#f8f8f6'
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  pen.lineJoin = 'round'
  function label(str, u, v, height, width, color = ink) {
    pen.font = 'bold ' + height + 'px Arial, sans-serif'
    pen.fillStyle = color
    pen.fillText(str, u, v + height * .045, width)
  }
  function box(u,v,w,h,r,color) {
    pen.beginPath()
    pen.roundRect(u,v,w,h,r)
    pen.fillStyle = color
    pen.fill()
  }
  for (const [i, mode] of ['Tv','Av','M','B','C1','C2','filter','SCN','hybrid','auto','Fv','P'].entries()) {
    pen.save()
    pen.translate(55,55)
    pen.rotate(i * tau / 12)
    pen.translate(mode === 'SCN' ? -37.3 : -40,0)
    if (mode === 'C1' || mode === 'C2') {
      box(-8,-6.6,16,13.2,1.2,ink)
      label(mode,0,0,13,14,'#29292c')
    } else if (mode === 'filter') {
      box(-9,-7,13.5,14,6.7,ink)
      pen.strokeStyle = ink
      pen.lineWidth = 2.2
      pen.beginPath()
      pen.arc(2.9,0,6.4,0,tau)
      pen.stroke()
    } else if (mode === 'hybrid') {
      box(-9,-6,10,13,1.3,ink)
      label('A',-4,0,11,9,'#27272a')
      box(2,-4,6,9,.9,ink)
      box(2,-7,2.4,2.4,1.1,ink)
      box(5,-7,2.4,2.4,1.1,ink)
    } else if (mode === 'auto') {
      const cyan = '#62d6dc'
      pen.strokeStyle = cyan
      pen.lineWidth = 1.7
      pen.beginPath()
      pen.roundRect(-8,-6.7,13,14,2.1)
      pen.stroke()
      label('A',-1.4,0,12,10,cyan)
      label('+',7.6,-5.3,13,8,cyan)
    } else {
      label(mode,0,0,mode === 'SCN' ? 13.3 : 15.7,mode === 'SCN' ? 22.5 : 20)
    }
    pen.restore()
  }
  // Focal-plane mark ahead of the index.
  turn(404,198, [[5.8,37.23],[5.8,37.51],[4.2,37.51],[4.2,37.32]], seam, plastic, 24)
  block(404,198,24,1.5,.7,37.22,37.54,seam,.02)

  // The power lever sweeps around the rear control wheel.
  slab(outline([[592,238],[618,197],[622,195],[633,198],[646,205],[658,216],
    [667,230],[666,235],[638,265]]),37.04,37.88,0x17171b,.16)
  turn(603,269, [[46.5,36.6],[46.5,37.55],[45.4,37.87],[39,37.96],[38,38.27]], seam)
  block(645.5,240,36,20,5,37.52,38.9,black,.25,plastic,-.52)
  block(650.5,236.8,24,10,4.5,38.58,40.27,0x212126,.41,metal,-.52)
  block(651,236.5,15,1.75,.8,40.19,40.34,0x9ea0a1,.035,metal,-.52)
  wheel(603,269,44.5,38.03,40.04,56,158)
  for (const [s,u,v,a,w] of [['OFF',621,189,.055,22],['LOCK',657,197,-.035,30],['ON',678,223,0,18]]) {
    pen.save()
    pen.translate(u-596,v-58)
    pen.rotate(a)
    label(s,0,0,13.4,w)
    pen.restore()
  }
  decal(new T.PlaneGeometry(96/px,56/px),644,206,37.51,48,148,96,56)

  // Still / movie switch, with a moulded fin and inset white stripe.
  turn(113.5,276, [[43,36.6],[43,37.53],[41,37.7],[37.3,37.75],[37,37.4]], seam)
  turn(113.5,276, [[38,37.39],[38,38.08],[37,38.31],[34,38.49],
    [32.7,38.46],[30,38.24],[25,38.13],[0,38.13]],0x2d2d32)
  block(113.5,276,15.6,67,7.5,38,38.42,seam,.09)
  block(113.5,276,13,64,6.3,38.25,39.32,0x303035,.34)
  block(113.5,257,3.2,15,1.5,39.26,39.41,white,.05)
  box(120,137,17,11.5,1.7,ink)
  box(124.8,134,7,4,1.1,ink)
  box(124,140,9,6.3,1.25,'#26262b')
  box(150,140,13.5,9,1.3,ink)
  pen.fillStyle = ink
  pen.fill(new Path2D('M149 142 L145 140 L145 149 L149 147 Z M155 149 L157 149 L153 155 L151 155 Z M157 149 L159 149 L163 155 L161 155 Z'))
  decal(new T.PlaneGeometry(60/px,32/px),128,219,37.51,143,144,60,32)

  // Multi-function shoe. The front bridge and the two folded rails overhang
  // the recessed spring plate, leaving an open channel for the flash foot.
  block(276,265,134,176,12,47.28,48.47,seam,.2)
  block(276,265,130,172,11,48.32,48.8,black,.13)
  block(276,258,121,151,6,48.65,49.08,seam,.12)
  const steel = 0xb8b9ba
  block(276,257,107,142,3,48.94,49.23,0x85878b,.08,metal)
  block(276,288.5,50,82,4,49.12,49.44,0x222225,.09)
  for (const sign of [-1,1]) {
    block(276+sign*54,255,6.6,137,2,49,50.59,0x888a8d,.12,metal)
    block(276+sign*39,307,22,46,1.6,49.2,49.63,steel,.09,metal)
    block(276+sign*44,275,9,100,3.5,49.44,49.79,0xa0a2a5,.08,metal)
    turn(276+sign*25.4,283, [[5,49.16],[5,49.47],[0,49.47]],seam,plastic,20)
  }
  slab(outline([[220,187],[332,187],[333,188],[333,311],[326,311],[323,308],
    [315,271],[314,222],[312,219],[241,219],[239,222],[238,271],[230,308],
    [227,311],[219,311],[219,188]]),50.32,51.06,0xd9dadc,.15,metal)
  turn(276,235, [[6.7,49.12],[6.7,49.35],[5.4,49.38],[5,49.3],[0,49.3]],seam,plastic,28)
  for (const [u,v,r] of [[276,270,10.8],[265,292,5.6],[287,292,5.6],[265,310,5.6],[287,310,5.6]]) {
    turn(u,v, [[r+1.3,49.19],[r+1.3,49.56],[r,49.61],[r-.4,49.36]],seam,plastic,24)
    turn(u,v, [[r-.5,49.36],[r-.5,49.64],[r-1.4,49.75],[0,49.77]],0xb6b8ba,metal,24)
  }
  for (const part of [plastic,metal,print]) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(part.positions, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(part.normals, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(part.colors, 3))
    if (part.uv.length) g.setAttribute('uv', new T.Float32BufferAttribute(part.uv, 2))
    g.setIndex(part.indices)
    const material = new T.MeshStandardMaterial({vertexColors:true, ...part.options})
    const mesh = new T.Mesh(g, part === print ? material : satin(T,material,part === metal ? .21 : .54))
    mesh.name = part.name
    mesh.castShadow = mesh.receiveShadow = true
    body.add(mesh)
  }
}
