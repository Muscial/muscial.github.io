// One tiled noise texture, projected in millimetres so adjacent facets share
// the paint grain. The mip chain attenuates the relief at small display sizes.
let noise
export function satin(T, material, depth = 1) {
  if (!noise) {
    const data = new Uint8Array(256 * 256 * 4)
    let seed = 3102
    for (let i = 0; i < data.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      data[i] = seed >>> 24
    }
    noise = new T.DataTexture(data, 256, 256)
    noise.wrapS = noise.wrapT = T.RepeatWrapping
    noise.minFilter = T.LinearMipMapLinearFilter
    noise.magFilter = T.LinearFilter
    noise.generateMipmaps = true
    noise.needsUpdate = true
  }
  material.customProgramCacheKey = () => 'satin'
  material.onBeforeCompile = shader => {
    shader.uniforms.paintGrain = {value: noise}
    shader.uniforms.relief = {value: depth}
    const coords = 'varying vec3 paintPosition, paintWeight;\n'
    shader.vertexShader = coords + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      paintPosition = position / 47.;
      paintWeight = normal * normal;
    `)
    shader.fragmentShader = coords + 'uniform mat3 normalMatrix; uniform sampler2D paintGrain; uniform float relief;\n' +
      shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
        #include <roughnessmap_fragment>
        vec4 grain = (texture2D(paintGrain, paintPosition.yz) * paintWeight.x +
                      texture2D(paintGrain, paintPosition.zx) * paintWeight.y +
                      texture2D(paintGrain, paintPosition.xy) * paintWeight.z - .5) * relief;
        roughnessFactor = clamp(roughnessFactor + grain.a * .22, .12, 1.);
        diffuseColor.rgb *= 1. + grain.a * .45;
      `).replace('#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
        normal = normalize(normal + normalMatrix * grain.xyz * .23);
      `)
  }
  return material
}
