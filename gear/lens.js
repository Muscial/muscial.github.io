import { satin } from './materials.js?v=glass1'

// Canon RF45mm F1.2 STM. All profiles are [distance from flange, radius] in mm.
const wordmark = 'M53 3L49 18Q38 5 32 4C23 3 16 11 18 24C20 37 33 44 43 39Q48 37 53 31L56 34Q49 48 32 49C15 50 2 41 1 27C0 11 15 0 32 0Q43 0 53 3ZM55 17C66 10 78 10 85 13Q92 15 94 22L100 47H84L83 43C75 50 59 51 56 42Q52 30 79 26L78 22C76 13 64 16 58 21ZM80 30C69 33 69 42 76 42Q80 42 82 39ZM99 17L115 12L116 16Q127 9 135 12Q142 13 144 22L150 47H134L128 23Q126 16 117 21L123 47H107L101 19ZM167 11C181 11 191 19 192 29C193 40 184 49 170 49C156 49 146 41 146 30C146 19 156 11 167 11ZM165 15C159 15 161 25 163 32Q166 45 173 45C179 45 177 35 175 28Q171 15 165 15ZM190 17L206 12L207 16Q218 9 226 12Q233 13 235 22L241 47H225L219 23Q217 16 208 21L214 47H198L192 19Z'

export function makeLens(THREE) {
  const { PI, cos, sin, sqrt } = Math
  const tau = PI * 2
  const lens = new THREE.Group()
  lens.name = 'RF45mm F1.2 STM'
  const finish = (color, roughness, metalness = 0, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra })
  const shell = satin(THREE, finish(0x222326, .54, .18), .48)
  const alloy = satin(THREE, finish(0xc1c2c6, .28, .81), .18)
  const trim = finish(0x95959b, .315, .75)
  const liner = satin(THREE, finish(0x131416, .65, .12), .39)
  const seam = finish(0x0b0b0e, .74)
  const rubber = satin(THREE, finish(0x252629, .61, .035, { vertexColors: true }), .62)
  const grip = satin(THREE, finish(0x26272a, .48, .19, { vertexColors: true, flatShading: true }), .33)
  const enamel = finish(0xe9e6df, .4, .1)

  function add(name, geometry, material, parent = lens) {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.name = name
    parent.add(mesh)
    return mesh
  }
  function turn(name, material, profile, segments = 192, start = 0, arc = tau) {
    const points = profile.map(([z, r]) => new THREE.Vector2(r, z))
    const geometry = new THREE.LatheGeometry(points, segments, start, arc)
    return add(name, geometry.rotateX(PI / 2), material)
  }

  turn('RF flange', alloy, [
    [0, 26.4], [0, 33.48], [.3, 33.95], [3.45, 33.95], [3.6, 33.76], [3.66, 33.63]
  ])
  turn('Rear baffle', liner, [
    [2.1, 16.9], [.65, 17], [.38, 17.3], [.34, 18.5], [.58, 19], [.6, 25.8], [0, 26.4]
  ])
  turn('Flange recess', seam, [[3.66, 33.63], [3.89, 33.64], [4, 34]])
  turn('Barrel', shell, [
    [4, 34], [7.1, 36.25], [7.4, 36.42], [8.4, 36.47], [14, 36.48], [23.7, 36.5],
    [25.3, 36.64], [26.55, 36.95], [27.9, 37.55], [29.35, 38.47], [30.2, 38.8],
    [30.45, 38.8], [30.65, 38.15]
  ])
  turn('Focus ring rear seal', seam, [[30.65, 38.15], [30.9, 38.3], [31.28, 38.52]])
  turn('Focus ring front seal', seam, [[50.73, 38.52], [51.15, 38.35], [51.36, 38.36]])
  turn('Separator', shell, [
    [51.15, 38.35], [51.36, 38.82], [55.5, 38.82], [55.65, 38.28]
  ])
  turn('Control ring seat', seam, [[55.65, 38.28], [55.98, 38.39], [64, 38.4], [64.2, 38.8]])
  turn('Silver trim', trim, [[64, 38.6], [64.2, 38.9], [65.05, 38.9], [65.17, 38.83]])
  turn('Name ring', shell, [
    [65.17, 38.83], [65.3, 38.74], [65.46, 38.86], [69.84, 38.86], [70.12, 38.81],
    [70.38, 38.6], [70.58, 38.29], [70.59, 37.03], [70.44, 36.46], [70.08, 36.39]
  ])
  turn('Hood seat', seam, [[70.08, 36.39], [70.1, 35.96], [70.58, 35.9]])
  turn('Filter rim', shell, [
    [70.58, 35.9], [72.7, 35.91], [72.82, 36.87], [73.13, 37.08], [74.56, 37.08],
    [74.89, 36.86], [75, 36.53], [75, 35.77], [74.8, 35.67], [74.74, 35.12],
    [74.99, 34.92], [75, 33.95], [74.72, 33.52]
  ])
  const thread = [[74.72, 33.52]]
  for (let i = 0; i < 5; ++i) {
    const z = 74.62 - i * .73
    thread.push([z, 33.48], [z - .22, 33.53], [z - .57, 33.96], [z - .73, 33.52])
  }
  thread.push([70.8, 33.5], [70.52, 33.14], [70.42, 32.8], [70.36, 32.32])
  turn('67 mm filter thread', liner, thread)
  const baffle = [
    [70.36, 32.32], [69, 32.19], [68.91, 32.02], [68.74, 31.42], [68.74, 31.13],
    [68.48, 30.84], [68.44, 29.92], [68.61, 29.78], [68.65, 29.48], [68.7, 28]
  ]
  for (let i = 0; i < 13; ++i) {
    const r = 28 - i * .51, z = 68.63 - i * .06
    baffle.push([z, r - .24], [z - .08, r - .34], [z - .02, r - .51])
  }
  baffle.push([67.64, 21], [67.65, 20.67], [67.45, 20.31], [67.38, 20.12],
    [67.24, 19.78], [66.08, 19.64], [65.98, 19.31], [65.83, 19.12], [65.73, 19.05])
  turn('Stray light baffle', liner, baffle)
  turn('Lens retaining bevel', seam, [[65.75,19.05],[66.12,19.22],[66.15,19.42],[65.92,19.51]])
  turn('Filter rim chamfer', shell, [[74.98,35],[75.01,34.94],[75.015,34.9]])
  for (let i=0; i<3; ++i) {
    turn('Hood bayonet', shell, [[70.47,36],[70.7,36.64],[71.7,36.64],[71.85,36.49],[71.85,35.9]], 32, i*tau/3 + .28, .84)
  }

  // A closed mesh per ring keeps the draw count independent of the tooth count.
  function relief(name, material, columns, rows, sample) {
    const pos = [], colors = [], index = []
    for (let j = 0; j < rows; ++j) {
      for (let i = 0; i < columns; ++i) {
        const [angle, z, r, light] = sample(i, j)
        pos.push(r * cos(angle), r * sin(angle), z)
        colors.push(light, light, light)
        if (j === 0) continue
        const a = (j - 1) * columns + i, b = (j - 1) * columns + (i + 1) % columns
        const c = b + columns, d = a + columns
        if (Math.abs(colors[a * 3] - colors[c * 3]) > Math.abs(colors[b * 3] - colors[d * 3])) {
          index.push(a, b, d, b, c, d)
        } else {
          index.push(a, b, c, a, c, d)
        }
      }
    }
    const shape = new THREE.BufferGeometry()
    shape.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    shape.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    shape.setIndex(index)
    shape.computeVertexNormals()
    add(name, shape, material)
  }

  const ribs = [[0, 0], [.15, .02], [.24, .82], [.32, 1], [.68, 1], [.76, .82], [.85, .02]]
  const ends = [[31.04, 0], [31.14, .67], [31.3, 1], [50.7, 1], [50.86, .67], [50.98, 0]]
  relief('Focus ring', rubber, 231 * ribs.length, ends.length, (i, j) => {
    const [u, depth] = ribs[i % ribs.length], [z, weight] = ends[j]
    const angle = (Math.floor(i / ribs.length) + u) * tau / 231
    return [angle, z, 38.45 + (.23 + .32 * depth) * weight, .46 + .54 * depth]
  })

  // Triangulate along the diamond facets to preserve the sharp diagonal cuts.
  const cuts = 157, steps = 20
  relief('Diamond-cut control ring', grip, cuts * 4, steps + 1, (i, j) => {
    const ridge = Math.min(Math.abs((i + j) % 4 - 2), Math.abs((i - j + steps) % 4 - 2))
    const h = Math.min(ridge / 1.8, 1, j, steps - j)
    return [i * tau / (cuts * 4), 55.98 + 8.02 * j / steps, 38.53 + h * .44, .5 + h * .5]
  })

  // Local X runs along the slider, local Z points away from the optical axis.
  function tangent(angle, r, z) {
    const frame = new THREE.Group()
    const c = cos(angle), s = sin(angle)
    frame.position.set(r * s, r * c, z)
    frame.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(
      new THREE.Vector3(0, 0, -1), new THREE.Vector3(-c, s, 0), new THREE.Vector3(s, c, 0)
    ))
    lens.add(frame)
    return frame
  }
  function key(frame, name, mat, w, h, corner, x, z, depth, edge) {
    const a = w / 2, b = h / 2
    const path = new THREE.Shape()
    path.moveTo(-a + corner, -b)
    path.lineTo(a - corner, -b)
    path.quadraticCurveTo(a, -b, a, -b + corner)
    path.lineTo(a, b - corner)
    path.quadraticCurveTo(a, b, a - corner, b)
    path.lineTo(-a + corner, b)
    path.quadraticCurveTo(-a, b, -a, b - corner)
    path.lineTo(-a, -b + corner)
    path.quadraticCurveTo(-a, -b, -a + corner, -b)
    const geom = new THREE.ExtrudeGeometry(path, {
      depth, bevelThickness: edge, bevelSize: edge, bevelSegments: 2, curveSegments: 4
    })
    const part = add(name, geom, mat, frame)
    part.position.set(x, 0, z)
    return part
  }
  const angle = .85
  const controls = tangent(angle, 36.49, 13)
  key(controls, 'Switch surround', liner, 12.3, 6.38, 1.38, 0, -.23, .32, .13)
  key(controls, 'Switch slot', seam, 11.8, 5.8, 1.13, 0, .18, .055, .055)
  key(controls, 'AF / MF', shell, 8, 4.36, .77, -1.52, .24, .55, .2)
  key(controls, 'Selector mark', enamel, .44, 3.75, .11, -1.52, .98, .03, .02)
  for (let i = 0; i < 4; ++i) {
    for (const side of [-1, 1]) {
      key(controls, 'Selector rib', shell, .21, 3.9, .09, -1.52 + side * (1.57 + i * .67), .97, .095, .053)
    }
  }
  key(tangent(angle, 33.95, 1.91), 'Mount index', finish(0xd32019, .28), 2, 1.05, .43, 0, -.04, .08, .045)

  // Print in physical units and conform each strip to the barrel.
  if (typeof document !== 'undefined') {
    function ink(name, center, radius, z, width, height, draw, color) {
      const canvas = document.createElement('canvas')
      canvas.width = Math.ceil(width * 32)
      canvas.height = Math.ceil(height * 32)
      const ctx = canvas.getContext('2d')
      ctx.translate(canvas.width / 2, canvas.height / 2)
      ctx.scale(32, 32)
      ctx.textAlign = 'center'
      ctx.fillStyle = '#fff'
      draw(ctx)
      const map = new THREE.CanvasTexture(canvas)
      map.colorSpace = THREE.SRGBColorSpace
      map.anisotropy = 8
      const paint = finish(color, .43, .23, {
        map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
        polygonOffsetUnits: -1
      })
      const arc = width / radius
      turn(name, paint, [[z - height / 2, radius], [z + height / 2, radius]],
        Math.ceil(width * 2), PI - center - arc / 2, arc)
    }
    ink('Canon 45', 0, 36.55, 15.05, 20, 12.9, ctx => {
      ctx.save()
      ctx.translate(-8.53, -5.41)
      ctx.scale(.071, .071)
      ctx.fill(new Path2D(wordmark), 'evenodd')
      ctx.restore()
      ctx.font = '500 5.3px Arial, sans-serif'
      ctx.fillText('45', 0, 4.88)
    }, 0xc8c8ca)
    ink('Lens designation', 0, 38.9, 67.64, 52, 4.12, ctx => {
      ctx.font = '500 2.94px Arial, sans-serif'
      ctx.letterSpacing = '.12px'
      ctx.fillText('CANON LENS  RF45mm F1.2 STM', 0, 1.06)
    }, 0xa6a6a9)
    ink('Switch legends', angle - .134, 36.54, 13, 2.8, 10.5, ctx => {
      ctx.rotate(PI / 2)
      ctx.font = 'bold 2.02px Arial, sans-serif'
      ctx.fillText('AF', -2.56, .71)
      ctx.fillRect(-.15, -.6, .3, 1.26)
      ctx.fillText('MF', 2.56, .71)
    }, 0xe1e1df)
  }

  const optics = new THREE.ShaderMaterial({ vertexShader, fragmentShader })
  const dome = []
  for (let i = 0; i <= 22; ++i) {
    const r = 19.05 * (1 - i / 22)
    dome.push([65.73 + sqrt(55 ** 2 - r ** 2) - sqrt(55 ** 2 - 19.05 ** 2), r])
  }
  turn('Front element', optics, dome)
  turn('Rear element', optics, [[1.55, 0], [1.58, 6], [1.72, 12], [2.1, 16.9]])
  return lens
}

const vertexShader = /* glsl */ `
  varying vec2 uvLens;
  varying vec3 eye;
  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.);
    vec3 view = isOrthographic ? vec3(0., 0., 1.) : -viewPosition.xyz;
    eye = view * mat3(modelViewMatrix);
    uvLens = position.xy / 19.05;
    gl_Position = projectionMatrix * viewPosition;
  }
`

// Coated front surface, a displaced entrance pupil and smaller internal reflections.
// The apparent depth of the pupil is compressed by refraction in the front group.
const fragmentShader = /* glsl */ `
  varying vec2 uvLens;
  varying vec3 eye;

  float bell(float x) { return exp(-x*x); }
  float glow(vec2 p, vec2 size) {
    vec2 q = p / size;
    return exp(-dot(q,q));
  }
  float strip(vec2 p, vec2 size, float angle) {
    float c = cos(angle), s = sin(angle);
    vec2 q = mat2(c,-s,s,c) * p / size;
    float d = dot(q,q);
    return exp(-d*d*d);
  }
  void main() {
    vec3 ray = normalize(eye);
    vec2 u = uvLens;
    vec2 travel = ray.xy / max(.7, abs(ray.z));
    vec2 pupil = u - .34 * travel;
    vec2 outer = u - .14 * travel;
    vec2 inner = u + .22 * travel;
    float r = length(u), d = length(pupil);
    float width = max(.003, fwidth(d));
    float edge = smoothstep(.746 - width, .746 + width, d);
    float shade = clamp(.62 - .44*u.x + .34*u.y, .12, 1.);
    float band = 13. + 16.*bell((d-.83)/.048) + 5.*sin(d*137.) + 20.*bell((d-.765)/.009);
    vec3 light = vec3(4.,7.,11.) + vec3(.66,.89,1.)*shade*band*edge;

    // Broad teal and violet coating at glancing incidence.
    light += vec3(10.,24.,32.) * glow(outer + vec2(.36,-.30), vec2(.62,.81));
    light += vec3(23.,31.,58.) * glow(inner - vec2(.36,-.68), vec2(.57,.34));
    light += vec3(34.,83.,84.) * bell((r-.88)/.2) * glow(outer + vec2(.54,-.51), vec2(.6,.84));
    light += vec3(21.,60.,66.) * glow(inner - vec2(.74,.16), vec2(.20,.49));
    light += vec3(22.,56.,43.) * glow(outer + vec2(.61,.23), vec2(.19,.57));
    light += vec3(54.,29.,53.) * bell((d-.71)/.09) * glow(inner - vec2(.4,-.54), vec2(.4,.31));
    light += vec3(72.,55.,33.) * strip(inner - vec2(.31,-.72), vec2(.57,.094), .25);
    light += vec3(69.,49.,26.) * bell((d-.68)/.028) * glow(inner - vec2(.17,-.61), vec2(.42,.28));

    // Softbox boundary and glints in successive curved surfaces.
    vec2 p = u - .36 * ray.xy;
    float k = p.x - p.y + .42 - .36 * (dot(p,p) + .2);
    light += vec3(34.,58.,76.) * (1.-smoothstep(-.016,.016,k)) * glow(p + vec2(.44,-.34), vec2(.7,.71));
    light += vec3(59.,68.,66.) * (1.-smoothstep(-.22,-.18,k)) * glow(p + vec2(.51,-.58), vec2(.32,.62));
    light += vec3(32.,51.,52.) * strip(p + vec2(.55,-.51), vec2(.42,.124), .77);
    light += vec3(141.,168.,166.) * strip(p + vec2(.43,-.59), vec2(.139,.049), .74);
    light += vec3(94.,117.,118.) * strip(p + vec2(.61,-.42), vec2(.08,.037), .74);
    light += vec3(43.,77.,87.) * strip(p + vec2(.33,-.36), vec2(.17,.047), .71);
    light += vec3(51.,69.,70.) * bell((length(p + vec2(.22,-.15))-.56)/max(.006,width*.53))
                              * glow(p + vec2(.27,-.47), vec2(.47,.27));
    light += vec3(45.,54.,75.) * strip(pupil + vec2(.09,-.25), vec2(.034,.047), .2);
    light += vec3(74.,97.,103.) * glow(pupil + vec2(.15,-.22), vec2(.016,.017));
    light += vec3(122.,85.,51.) * glow(inner - vec2(.50,-.44), vec2(.098,.077));
    light += vec3(171.,127.,78.) * strip(inner - vec2(.51,-.46), vec2(.046,.019), .61);
    light += vec3(97.,68.,60.) * glow(inner - vec2(.29,-.22), vec2(.02,.025));
    light += vec3(5.,16.,26.) * bell((d-.56)/.03)*shade;
    light += vec3(18.,23.,24.) * bell((r-.979)/.012);
    light *= 1. - smoothstep(.972,1.002,r);

    // Keep the pupil black. Limit the broad wash of the anti-reflection
    // coating and retain small, brighter ghosts from the internal glass.
    float neutral = dot(light,vec3(.23,.68,.09));
    light = mix(light,vec3(neutral),.26) * vec3(.57,.53,.49);
    light += vec3(24.,27.,21.) * strip(p + vec2(.43,-.59), vec2(.092,.027), .74);
    light += vec3(64.,73.,61.) * glow(pupil + vec2(.14,-.24), vec2(.019,.017));
    vec3 srgb = (light + 2.5) / 255.;
    gl_FragColor = vec4(pow((srgb + .055)/1.055, vec3(2.4)), 1.);
    #include <colorspace_fragment>
  }
`
