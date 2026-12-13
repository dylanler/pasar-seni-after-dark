import * as T from 'three'
import { drawShadow } from './shadow'
import { nightProbe } from './surfaces'
import { shared } from './light'
import { railY, streetY } from './layout'
const exposure = 1.04
const levels = [streetY, railY, 0.01]
const vertexShader = `varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`
const opts = { type: T.HalfFloatType }
const world = new T.WebGLRenderTarget(2, 2, { ...opts, depthTexture: new T.DepthTexture(2, 2) })
const mirrors = levels.map(() => new T.WebGLRenderTarget(2, 2, opts))
const cached = new T.WebGLRenderTarget(2, 2, { depthBuffer: false })
const present = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    uniforms: { source: { value: cached.texture }, depth: { value: world.depthTexture } },
    vertexShader,
    fragmentShader: `uniform sampler2D source,depth;varying vec2 st;void main(){gl_FragDepth=texture2D(depth,st).r;gl_FragColor=texture2D(source,st);}`,
  }),
)
present.frustumCulled = false
const bright = new T.WebGLRenderTarget(2, 2, {
  ...opts,
  depthBuffer: false,
  generateMipmaps: true,
  minFilter: T.LinearMipMapLinearFilter,
})
const buffer = new T.PlaneGeometry(2, 2)
const extract = new T.Mesh(
  buffer,
  new T.ShaderMaterial({
    uniforms: { src: { value: world.texture }, size: shared.resolution },
    vertexShader,
    fragmentShader: `
  varying vec2 st;
  uniform vec2 size;
  uniform sampler2D src;
  void main(){
    vec3 s=vec3(0);
    for(int i=0;i<4;i++){
      vec2 off=vec2(float(i/2),float(i%2))-.5;
      vec3 c=texture2D(src,st+off*2./size).rgb;
      float peak=max(max(c.r,c.g),c.b);
      s+=min(c,vec3(14.))*smoothstep(.82,2.3,peak);
    }
    gl_FragColor=vec4(s*.25,1.);
  }`,
  }),
)
const output = new T.Mesh(
  buffer,
  new T.ShaderMaterial({
    uniforms: {
      toneMappingExposure: { value: exposure },
      src: { value: world.texture },
      glow: { value: bright.texture },
      zbuffer: { value: world.depthTexture },
      size: shared.resolution,
      near: { value: 0.1 },
      far: { value: 160 },
    },
    vertexShader,
    fragmentShader: `
    // Three injects tone mapping on the canvas, but the software cache is
    // an offscreen target. Apply the same transform exactly once on both.
    #ifndef TONE_MAPPING
      #include <tonemapping_pars_fragment>
    #endif
    uniform sampler2D src, glow, zbuffer;
    uniform vec2 size;
    uniform float near,far;
    varying vec2 st;
    float depth(vec2 uv){return near*far/(far-texture2D(zbuffer,uv).r*(far-near));}
    vec3 blur(float lod){
      vec2 s=exp2(lod)*2.6/size;
      return .25*(textureLod(glow,st+s,lod).rgb+textureLod(glow,st-s,lod).rgb+textureLod(glow,st+vec2(s.x,-s.y),lod).rgb+textureLod(glow,st+vec2(-s.x,s.y),lod).rgb);
    }
    float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
    void main(){
      vec3 c=texture2D(src,st).rgb;
      float grain=hash(gl_FragCoord.xy)-.5;
      float z=depth(st);
      if(z<145.){
        float occ=0.;
        float radius=min(44.,size.y*.32/z);
        vec2 dir=vec2(cos(grain*6.28),sin(grain*6.28));
        for(int i=0;i<6;i++){
          vec2 dv=dir*(1.3+radius*(float(i)+.5)/6.)/size;
          float a=z-depth(st+dv),b=z-depth(st-dv);
          occ+=max(0.,clamp(a*7.,-1.,1.)+clamp(b*7.,-1.,1.))/(1.+4.*(a*a+b*b));
          dir=mat2(-.738,-.675,.675,-.738)*dir;
        }
        #ifdef SMOOTH_EDGES
        // A small neighbourhood filter for single-sample software renderers.
        vec2 px=.54/size;
        vec3 crossColor=texture2D(src,st+vec2(px.x,0)).rgb+texture2D(src,st-vec2(px.x,0)).rgb
                      +texture2D(src,st+vec2(0,px.y)).rgb+texture2D(src,st-vec2(0,px.y)).rgb;
        c=mix(c,crossColor*.25,.46);
        #endif
        c*=1.-min(.54,occ*.115);
      }
      vec3 halo=.119*blur(.25)+.155*blur(1.5)+.175*blur(3.)+.13*blur(4.7);
      c+=halo;
      // Split-tone night grade, retaining neutral highlights on signage.
      float lum=dot(c,vec3(.2126,.7152,.0722));
      c=mix(vec3(lum),c,1.09);
      c*=mix(vec3(.95,1.025,1.062),vec3(1.06,.995,.954),smoothstep(.04,.87,lum));
      vec2 v=st-.5;
      c*=1.06-.89*dot(v,v);
      c=sRGBTransferOETF(vec4(ACESFilmicToneMapping(max(c,vec3(0.))),1.)).rgb;
      gl_FragColor=vec4(c+grain*.016,1.);
    }`,
  }),
)
output.frustumCulled = extract.frustumCulled = false
const refl = new T.PerspectiveCamera()
const flip = new T.Matrix4().makeScale(-1, 1, 1)
const mirror = new T.Matrix4()
export function pipeline(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = exposure
  renderer.autoClear = true
  shared.probe.value = nightProbe(renderer).texture
  const gl = renderer.getContext()
  const isCPU = /swiftshader|llvmpipe/i.test(
    gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL || gl.RENDERER),
  )
  let frame = 0,
    wasMoving = false
  // At 2x DPR the canvas already shades four samples per CSS pixel.
  const msaa = gl.getParameter(WebGL2RenderingContext.MAX_SAMPLES) >= 4
  if (!msaa) output.material.defines.SMOOTH_EDGES = 1
  function resize() {
    const w = innerWidth,
      h = innerHeight
    const ratio = Math.min(2, Math.max(1, window.devicePixelRatio))
    const samples = msaa && ratio < 1.75 ? 4 : 0
    if (samples !== world.samples) {
      world.dispose()
      world.samples = samples
    }
    renderer.setPixelRatio(ratio)
    renderer.setSize(w, h, false)
    const s = renderer.getDrawingBufferSize(shared.resolution.value)
    world.setSize(s.x, s.y)
    cached.setSize(s.x, s.y)
    bright.setSize(Math.max(1, s.x >> 2), Math.max(1, s.y >> 2))
    for (const rt of mirrors) rt.setSize(Math.max(1, s.x >> 1), Math.max(1, s.y >> 1))
    frame = 0
  }
  resize()
  // Skip sub-pixel fittings in reflections and in the shadow map. Keep the
  // vertex buffers shared and change only their index for secondary passes.
  const secondary: { mesh: T.Mesh; full: T.BufferGeometry; coarse: T.BufferGeometry }[] = []
  function prepare(scene: T.Scene) {
    const a = new T.Vector3(),
      b = new T.Vector3(),
      c = new T.Vector3()
    scene.traverse((mesh) => {
      if (!(mesh instanceof T.Mesh) || !mesh.geometry.attributes.info || mesh.material.uniforms.image.value) return
      const full = mesh.geometry as T.BufferGeometry
      if (!full.index || full.index.count < 96) return
      const vertices = full.attributes.position,
        index = full.index.array
      const faces = []
      for (let i = 0; i < index.length; i += 3) {
        a.fromBufferAttribute(vertices, index[i])
        b.fromBufferAttribute(vertices, index[i + 1]).sub(a)
        c.fromBufferAttribute(vertices, index[i + 2]).sub(a)
        const area = b.cross(c).lengthSq()
        if (area > 0.00055 || (area > 0.000005 && full.attributes.info.getX(index[i]) > 1))
          faces.push(index[i], index[i + 1], index[i + 2])
      }
      const coarse = new T.BufferGeometry().setIndex(faces)
      coarse.attributes = full.attributes
      full.computeBoundingSphere()
      coarse.boundingSphere = full.boundingSphere
      secondary.push({ mesh, full, coarse })
    })
  }
  let lastShadow = Infinity
  function drawScene(scene: T.Scene, camera: T.PerspectiveCamera, refresh: boolean) {
    camera.updateMatrixWorld()
    const bg = scene.background
    scene.background = null
    if (!secondary.length) prepare(scene)
    for (const entry of secondary) entry.mesh.geometry = entry.coarse
    const shadowX = isCPU ? 0 : shared.trainPos.value
    if (Math.abs(shadowX - lastShadow) > 0.06 || (shadowX === 0 && lastShadow !== 0)) {
      drawShadow(renderer, scene, !isCPU)
      lastShadow = shadowX
    }
    shared.mirrorA.value = null
    shared.mirrorB.value = null
    shared.mirrorC.value = null
    for (const [i, y] of levels.entries()) {
      if (camera.position.y < y || (!isCPU && !refresh && frame > 0 && frame % levels.length !== i)) continue
      refl.copy(camera)
      refl.layers.set(0)
      if (camera.layers.isEnabled(2)) refl.layers.enable(2)
      mirror.makeScale(1, -1, 1).setPosition(0, 2 * y, 0)
      refl.matrixWorld.multiplyMatrices(mirror, camera.matrixWorld).multiply(flip)
      refl.matrixWorld.decompose(refl.position, refl.quaternion, refl.scale)
      shared.clipAt.value = y + 0.012
      renderer.setRenderTarget(mirrors[i])
      renderer.render(scene, refl)
    }
    for (const entry of secondary) entry.mesh.geometry = entry.full
    frame++
    scene.background = bg
    shared.mirrorA.value = mirrors[0].texture
    shared.mirrorB.value = mirrors[1].texture
    shared.mirrorC.value = mirrors[2].texture
    shared.clipAt.value = -100
    renderer.setRenderTarget(world)
    renderer.render(scene, camera)
    renderer.setRenderTarget(bright)
    renderer.render(extract, camera)
    renderer.setRenderTarget(isCPU ? cached : null)
    renderer.render(output, camera)
  }
  // Keep the station's colour and depth on software renderers. A second layer
  // can then move the train behind the canopy and railings at interactive speed.
  function render(
    scene: T.Scene,
    camera: T.PerspectiveCamera,
    overlay: T.Scene,
    dirty: boolean,
    trainMoving: boolean,
    orbiting: boolean,
  ) {
    if (isCPU && orbiting) {
      // Skip the reflection and bloom passes until the drag or pinch ends.
      camera.layers.enableAll()
      shared.direct.value = true
      renderer.setRenderTarget(null)
      renderer.render(scene, camera)
      shared.direct.value = false
      frame = 0
      return
    }
    const moving = trainMoving && isCPU
    camera.layers.enableAll()
    if (moving) {
      camera.layers.disable(2)
      camera.layers.disable(4)
    }
    if (!isCPU || dirty || moving !== wasMoving || frame === 0) drawScene(scene, camera, dirty)
    wasMoving = moving
    if (isCPU) {
      renderer.setRenderTarget(null)
      renderer.render(present, camera)
      if (moving) {
        const bg = scene.background
        scene.background = null
        camera.layers.set(2)
        renderer.autoClear = false
        shared.direct.value = true
        renderer.render(scene, camera)
        shared.direct.value = false
        camera.layers.enableAll()
        scene.background = bg
      }
    }
    renderer.autoClear = false
    renderer.render(overlay, camera)
    renderer.autoClear = true
  }
  return { resize, render, isCPU, surface: world.depthTexture }
}
