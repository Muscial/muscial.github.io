// Kase 67 mm two-in-one. The threaded shoulder seats at local z = -3 mm.
// Ring profiles are visual approximations, given as [z, radius] in mm.
export function makeFilter(T) {
  const { PI, sin, cos } = Math
  const tau = 2 * PI
  const filter = new T.Group()
  filter.name = 'Kase ND + CPL Ø67mm'
  const dial = new T.Group()
  dial.name = 'Variable ND'
  filter.add(dial)
  let parent = filter
  const finish = (color, roughness, metalness, options) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, ...options })
  const graphite = finish(0x303137, .36, .53)
  const lip = finish(0x474951, .27, .68)
  const recess = finish(0x0c0e13, .64, .09)
  const matte = finish(0x191b20, .52, .18)
  const silver = finish(0xc6c8cc, .34, .65)

  function mesh(name, geometry, material) {
    const m = new T.Mesh(geometry, material)
    m.name = name
    parent.add(m)
    return m
  }
  function turn(name, material, profile, count = 192, start = 0, arc = tau) {
    const points = profile.map(([z, r]) => new T.Vector2(r, z))
    const lathe = new T.LatheGeometry(points, count, start, arc)
    return mesh(name, lathe.rotateX(PI / 2), material)
  }

  turn('Threaded spigot', graphite, [
    [-3, 31.78], [-5.04, 31.78], [-5.25, 32.02], [-5.25, 32.9],
    [-5.07, 33.13], [-3.09, 33.13], [-3, 33.04], [-3, 34.6]
  ])
  turn('Rear carrier', graphite, [
    [-3, 34.6], [-2.88, 34.82], [-2.54, 34.84], [-2.43, 35.33],
    [-2.26, 35.51], [-1.92, 35.51], [-1.79, 35.31], [-1.69, 35.31],
    [-1.58, 35.51], [-1.44, 35.51], [-1.21, 35.25], [-1.21, 34.34]
  ])
  turn('Rear light trap', matte, [
    [.53, 31.8], [-.42, 31.8], [-.54, 31.94], [-.74, 31.94],
    [-1.1, 32.18], [-1.26, 32.18], [-1.26, 31.76], [-3, 31.78]
  ])
  turn('Bearing seats', recess, [[-1.51, 34.6], [-.9, 34.6], [2.13, 35.56], [2.76, 35.56]])
  turn('Polarizer', graphite, [
    [-1.1, 34.4], [-1.1, 35.67], [-.91, 35.95], [-.68, 36.07],
    [1.65, 36.07], [1.84, 35.91], [1.91, 35.55]
  ])
  turn('Index bevel', lip, [[1.8, 35.57], [1.96, 36.06], [2.06, 36.06], [2.15, 35.55]])
  parent = dial
  turn('Density ring', graphite, [
    [2.35, 35.46], [2.35, 36.39], [2.53, 36.67], [4.82, 36.67], [5.03, 36.55],
    [5.22, 36.35], [5.25, 36.13], [5.25, 33.86], [5.18, 33.76], [5.06, 33.65]
  ])
  turn('Machined rim', lip, [[5.02, 36.58], [5.23, 36.36], [5.25, 36.2]])
  turn('Glass retainer', matte, [
    [5.06, 33.65], [4.92, 33.55], [4.65, 33.55], [4.49, 33.73],
    [4.31, 33.55], [4.12, 33.55], [3.91, 33.74], [3.73, 33.55],
    [3.46, 33.55], [3.31, 33.72], [3.15, 33.55], [2.92, 33.55],
    [2.92, 32.89], [2.98, 32.77], [2.98, 32.19], [2.7, 31.8], [.53, 31.8]
  ])

  // Sweep a profile along z. Keeping the relief indexed also batches all grip teeth.
  function relief(name, material, profile, steps, sample) {
    const pos = [], indices = []
    const n = profile.length
    for (let i = 0; i <= steps; i++) {
      const [angle, lift, cut] = sample(i)
      for (const [z, r, depth = 0] of profile) {
        const radius = r + cut * depth
        const a = pos.length / 3
        pos.push(radius * cos(angle), radius * sin(angle), z + lift)
        if (i && a % n) indices.push(a - n - 1, a - 1, a, a - n - 1, a, a - n)
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    mesh(name, g, material)
  }
  parent = filter
  relief('M67 × 0.75', lip, [[-.27, 33.09], [-.06, 33.47], [.06, 33.47], [.27, 33.09]],
    448, i => [tau * i / 192, -4.95 + .75 * i / 192, 0])
  const grip = finish(0x36383d, .38, .46, { flatShading: true })
  for (const [name, z, r, angle] of [['CPL', -.68, 36.07, .68], ['ND', 2.55, 36.67, .97]]) {
    parent = name === 'ND' ? dial : filter
    const profile = [[z, r - .05], [z + .18, r - .03, .26],
      [z + 2.08, r - .03, .26], [z + 2.25, r - .05]]
    relief(name + ' knurl', grip, profile, 240 * 4, i => {
      const a = tau * i / 960
      const milled = Math.abs(sin(a)) > sin(angle)
      return [a, 0, milled && (i % 4 === 1 || i % 4 === 2) ? 1 : 0]
    })
  }

  // Short adjustment pins, with milled longitudinal flutes and rounded ends.
  function pin(name, theta, r, z, mat) {
    const rod = turn(name, mat, [
      [-.24, 1.1], [.23, 1.09], [.36, .81], [1.4, .81], [1.63, 1.13],
      [1.8, 1.22], [8.05, 1.22], [8.22, 1.16], [8.34, .96], [8.34, 0]
    ], 64)
    const p = rod.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      if (p.getZ(i) < 1.7 || p.getZ(i) > 8.1) continue
      const f = .952 + .048 * cos(16 * Math.atan2(p.getY(i), p.getX(i)))
      p.setXY(i, p.getX(i) * f, p.getY(i) * f)
    }
    rod.geometry.computeVertexNormals()
    rod.position.set(r * sin(theta), r * cos(theta), z)
    rod.rotation.set(-PI / 2, 0, -theta, 'ZXY')
  }
  parent = filter
  pin('Polarizer lever', -.82, 36.12, .49, silver)
  parent = dial
  pin('ND lever', .61, 36.68, 3.7, lip)

  const scaleRange = 2 * 14 * 1.76 / 36.7
  const initial = .35

  // Draw on narrow cylindrical and annular strips so the engraving remains sharp
  // when viewed at grazing angles without requiring a square, high-resolution map.
  if (typeof document !== 'undefined') {
    function print(name, profile, width, height, center, face, draw) {
      const canvas = document.createElement('canvas')
      canvas.width = Math.ceil(width * 30)
      canvas.height = Math.ceil(height * 30)
      const c = canvas.getContext('2d')
      c.translate(canvas.width / 2, canvas.height / 2)
      c.scale(30, 30)
      if (face) c.rotate(PI)
      c.textAlign = 'center'
      c.fillStyle = '#eeeae2'
      draw(c)
      const map = new T.CanvasTexture(canvas)
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 8
      const ink = finish(0xe9e7e2, .47, .05, {
        map, transparent: true, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2
      })
      const arc = 2 * width / (profile[0][1] + profile[1][1])
      turn(name, ink, profile, Math.ceil(width * 2), center - arc / 2, arc)
    }
    const brand = c => {
      c.font = '900 2.54px Arial, sans-serif'
      c.fillText('Kase', -4.7, .86)
      c.font = '600 1.85px Arial, sans-serif'
      c.fillText('Ø67mm', 4.2, .69)
    }
    print('Front inscription', [[5.26, 36.18], [5.26, 33.88]], 21, 2.3, PI, true, brand)
    parent = filter
    print('Lens diameter', [[-.66, 36.1], [1.63, 36.1]], 29, 2.29, PI / 2 + .24, false, c => {
      c.translate(-5.3, 0)
      brand(c)
      c.fillText('ND + CPL', 14.3, .69)
    })
    print('Index', [[-.66, 36.1], [1.63, 36.1]], 2, 2.29, PI / 2 + (initial - .5) * scaleRange, false, c => {
      c.fillStyle = '#ff5836'
      c.beginPath()
      c.moveTo(0, -1.08)
      c.lineTo(-.91, .73)
      c.lineTo(.91, .73)
      c.fill()
    })
    parent = dial
    print('Density scale', [[2.58, 36.7], [4.79, 36.7]], 67, 2.21, PI / 2, false, c => {
      c.font = 'bold 1.78px Arial, sans-serif'
      c.fillText('MIN', -29, .56)
      c.fillText('MAX', 29, .56)
      for (let i = -14; i <= 14; i++) {
        const w = i % 2 ? .15 : .25
        c.fillRect(i * 1.76 - w / 2, i % 2 ? .06 : -.61, w, i % 2 ? .75 : 1.42)
      }
    })
  }

  parent = filter
  const density = { value: initial }
  const glass = new T.ShaderMaterial({
    uniforms: { density }, vertexShader, fragmentShader,
    transparent: true, depthWrite: false, side: T.DoubleSide
  })
  glass.forceSinglePass = true
  const pane = mesh('Coated optical glass', new T.CircleGeometry(31.84, 192), glass)
  pane.position.z = 1.36
  filter.userData.setDensity = value => {
    density.value = Math.min(1, Math.max(0, value))
    dial.rotation.z = (initial - density.value) * scaleRange
  }
  return filter
}

const vertexShader = /* glsl */ `
  varying vec2 vPoint;
  varying vec3 vEye;
  void main() {
    vec4 p = modelViewMatrix * vec4(position, 1.);
    vPoint = position.xy / 31.8;
    vEye = -p.xyz * mat3(modelViewMatrix);
    gl_Position = projectionMatrix * p;
  }
`

// A neutral tinted plate with two displaced softbox reflections. Keep the
// background and the actual RF front element visible through the same material.
const fragmentShader = /* glsl */ `
  uniform float density;
  varying vec2 vPoint;
  varying vec3 vEye;
  float bell(float a) { return exp(-a*a); }
  void main() {
    vec3 v = normalize(vEye);
    vec2 p = vPoint - .64 * v.xy;
    float r = length(vPoint);
    float graz = pow(1. - abs(v.z), 3.);
    float h = dot(p, vec2(-.64,.77)) + .27;
    float t = dot(p, vec2(.77,.64));
    float window = smoothstep(.02, .038, h) * bell((h-.04)/.96) * bell(t/.9);
    float glint = smoothstep(.64,.66,h) * bell((h-.68)/.36) * bell((t+.23)/.78);
    float edge = smoothstep(.92, 1., r);
    vec3 light = vec3(9., 13., 21.) + vec3(9., 13., 19.) * bell(t);
    light += vec3(19., 57., 64.) * window + vec3(27., 35., 34.) * glint;
    light += vec3(12., 16., 22.) * bell((h-.064)/.012) * bell(t);
    light += vec3(39., 23., 52.) * bell((h+.36)/.42) * bell((t-.14)/.99);
    light += vec3(50., 39., 24.) * bell((h+.88)/.31) * bell((t-.12)/.67);
    light += vec3(38., 65., 85.) * graz;
    light *= 1. - .46 * edge;
    light += vec3(31., 56., 52.) * bell((r-.982)/.009) * window;
    // Preserve the face reflection as the rear plate absorbs more light.
    float transmission = pow(1. - density, 1.43);
    float alpha = min(.99, .985 - .73 * transmission + .11 * window + .29 * graz + .23 * edge);
    light *= .32 + .97 * transmission + .11 * window;
    gl_FragColor = vec4(pow((light/255. + .055)/1.055, vec3(2.4)), alpha);
    #include <colorspace_fragment>
  }
`
