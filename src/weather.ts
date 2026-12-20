import * as T from 'three'
import { random } from './kit'
import { shared } from './light'
import {
  cabX,
  halfSpan,
  railY,
  roofEnd,
  roofStart,
  streetY,
  serviceTrack,
  valley,
  viaductEnd,
  streetLamps,
  floodlights,
} from './layout'

export function atmosphere(surface: T.DepthTexture) {
  const overlay = new T.Scene()
  const rainGeo = new T.BufferGeometry()
  const count = 24300
  const points = new Float32Array(count * 6),
    info = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) {
    const x = (random() - 0.5) * 70,
      y = random() * 48,
      z = (random() - 0.5) * 62
    const speed = random()
    for (let j = 0; j < 2; j++) {
      points.set([x, y, z], i * 6 + j * 3)
      info.set([j, speed], i * 4 + j * 2)
    }
  }
  rainGeo.setAttribute('position', new T.BufferAttribute(points, 3))
  rainGeo.setAttribute('data', new T.BufferAttribute(info, 2))
  const uniforms = {
    t: shared.t,
    rain: shared.rain,
    surface: { value: surface },
    trainPos: shared.trainPos,
    atmosphere: shared.atmosphere,
    ramlyBoost: shared.ramlyBoost,
  }
  function lines(g: T.BufferGeometry, vertexShader: string) {
    const l = new T.LineSegments(
      g,
      new T.ShaderMaterial({
        uniforms,
        vertexShader,
        fragmentShader: `
          varying vec3 radiance;
          uniform sampler2D surface;
          void main(){
            vec2 uv=gl_FragCoord.xy/vec2(textureSize(surface,0));
            if(gl_FragCoord.z>texture2D(surface,uv).r)discard;
            gl_FragColor=vec4(radiance,1.);
          }`,
        depthTest: false,
        depthWrite: false,
        transparent: true,
        blending: T.AdditiveBlending,
      }),
    )
    l.frustumCulled = false
    overlay.add(l)
    return l
  }
  const rain = lines(
    rainGeo,
    `
    varying vec3 radiance;
    attribute vec2 data;
    uniform float t,rain,trainPos;
    const float street=${streetY};
    const float span=${halfSpan};
    const float valley=${valley};
    bool covered(vec3 p){
      float z=abs(p.z-valley);
      if(p.x>${roofStart.toFixed(1)}&&p.x<${roofEnd}&&z<2.*span&&
        p.y<4.19+sqrt(5.82*5.82-(z-span)*(z-span)))return true;
      if(p.y<4.27&&abs(p.x)<20.56&&z<7.12)return true;
      if(p.y<3.45&&abs(p.x)<${viaductEnd.toFixed(1)}&&abs(z-5.36)<1.66)return true;
      if(p.y<7.36&&abs(p.x-trainPos)<${cabX}&&abs(p.z-(${serviceTrack}))<1.48)return true;
      if(p.y<3.11&&abs(p.x-10.02)<1.43&&abs(p.z+9.53)<5.64)return true;
      if(p.y<6.4&&abs(p.x-13.03)<8.1&&abs(p.z+18.92)<2.64)return true;
      if(p.y<street+2.56 && abs(p.x+17.795)<1.88 && abs(p.z-8.27)<1.19)return true;
      if(p.y<street+1.52 && abs(p.x+14.65)<2.15 && abs(p.z-11.57)<.83)return true;
      if(p.y<street&&abs(p.x)<22.9&&abs(p.z-1.1)<13.4)return true;
      return false;
    }
    float pool(vec3 p,vec3 source,float slope){
      float h=source.y-p.y;
      if(h<0.||h>5.)return 0.;
      return 1.-smoothstep(.03,.21+h*slope,length(p.xz-source.xz));
    }
    void main(){
      vec3 p=position;
      float f=data.y;
      p.y=mod(p.y-t*(7.+f*7.)*(rain==1.?1.:1.43),48.)-17.;
      float portrait=clamp(1.-projectionMatrix[1][1]*.34,0.,1.);
      p.y=(p.y-4.)*(1.+portrait*1.35)+4.;
      p.y+=data.x*(.23+f*.55)*(rain==1.?1.:1.69)*(1.+portrait*.51);
      p.x+=.115*p.y+sin(position.z+t)*.28;
      p.z-=p.y*.079;
      float a=(.07+f*.14)*(rain==1.?1.:1.41);
      float distanceToEye=length(cameraPosition-p);
      a*=data.x*smoothstep(.68,4.,distanceToEye);
      a*=1.-smoothstep(18.,24.,abs((p.y-4.)/(1.+portrait*1.35)));
      if(covered(p))a=0.;
      float warm=0.,cool=0.;
      ${streetLamps.map((x) => `warm+=pool(p,vec3(${x},1.03,11.37),.51);`).join('\n')}
      ${floodlights.map((x) => `cool+=pool(p,vec3(${x},7.68,10.73),.6);`).join('\n')}
      cool+=pool(p,vec3(16.74,8.17,2.723),.55);
      radiance=a*(vec3(.61,.794,1.)+vec3(2.7,1.56,.708)*warm+vec3(1.38,1.86,2.03)*cool);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
  )
  const ringGeo = new T.BufferGeometry()
  const ripples: number[] = [],
    origins: number[] = []
  for (let i = 0; i < 550; i++) {
    const upper = i % 4 === 0,
      water = i % 4 === 1
    const x = upper ? roofEnd + 0.16 + random() * 5.84 : water ? 13.59 + random() * 6.16 : random() * 35 - 22.21
    const z = upper ? 1.16 + random() * 4.56 : water ? 9.95 + random() * 4.24 : 10.367 + random() * 3.73
    if (!upper && Math.abs(x + 14.65) < 2.18 && Math.abs(z - 11.57) < 0.918) continue
    const origin = [x, upper ? railY + 0.016 : streetY + (water ? -0.39 : 0.026), z, random()]
    for (let j = 0; j < 13; j++)
      for (let k = 0; k < 2; k++) {
        const a = ((j + k) * Math.PI * 2) / 13
        ripples.push(Math.sin(a), 0, Math.cos(a))
        origins.push(...origin)
      }
  }
  ringGeo.setAttribute('position', new T.Float32BufferAttribute(ripples, 3))
  ringGeo.setAttribute('origin', new T.Float32BufferAttribute(origins, 4))
  const rings = lines(
    ringGeo,
    `
    uniform float t,rain;
    attribute vec4 origin;
    varying vec3 radiance;
    void main(){
      float f=fract(origin.w+t*(.86+origin.w*.51));
      vec3 p=origin.xyz+position*(.014+.142*f);
      radiance=vec3(.14,.191,.228)*(1.-f)*(1.-f);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
  )

  // Soft particles live in the weather pass so steam and moths also move
  // when a software renderer reuses the last opaque frame.
  const wisps = new T.BufferGeometry()
  const source: number[] = [],
    seed: number[] = []
  for (const [x, y, z] of [
    [9.461, -2.246, 7.947],
    [-17.06, -1.959, 8.862],
  ]) {
    for (let i = 0; i < 28; i++) {
      source.push(x + (random() - 0.5) * 0.42, y, z + random() * 0.15)
      seed.push(0, random(), random())
    }
  }
  for (const x of streetLamps) {
    for (let i = 0; i < 12; i++) {
      source.push(x, 1.014, 11.37)
      seed.push(1, random(), random())
    }
  }
  for (let i = 0; i < 44; i++) {
    source.push(13.87 + random() * 5.69, streetY - 0.27, -11 + random() * 24.72)
    seed.push(2, random(), random())
  }
  for (const d of [-1, 1]) {
    source.push(cabX - 0.118, railY + 0.957, serviceTrack + d * 0.99)
    seed.push(3, 0, 0)
  }
  // Tropical Klang River fireflies & warm heritage lantern embers (zero extra draw calls)
  for (let i = 0; i < 42; i++) {
    const atMarket = i % 3 === 0
    const x = atMarket ? 6.5 + random() * 12.5 : 13.35 + random() * 6.6
    const y = atMarket ? 0.6 + random() * 3.8 : streetY + 0.65 + random() * 2.8
    const z = atMarket ? -16.2 + random() * 6.2 : -11.5 + random() * 25.0
    source.push(x, y, z)
    seed.push(4, random(), random())
  }
  wisps.setAttribute('position', new T.Float32BufferAttribute(source, 3))
  wisps.setAttribute('data', new T.Float32BufferAttribute(seed, 3))
  const particles = new T.Points(
    wisps,
    new T.ShaderMaterial({
      uniforms: { ...uniforms, resolution: shared.resolution, grain: shared.grain },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      attribute vec3 data;
      uniform float rain,t,trainPos,atmosphere,ramlyBoost;
      uniform vec2 resolution;
      varying float kind,opacity;
      varying vec2 flow;
      void main(){
        kind=data.x;
        float progress=fract(data.y+t*(.41+data.z*.29));
        vec3 p=position;
        float size;
        flow=vec2(data.y+t*.052,data.z+t*.082);
        if(kind==0.){
          float boost=1.+ramlyBoost*.95;
          p.y+=progress*(1.23+ramlyBoost*.55);
          p.xz+=progress*vec2(.26+.17*sin(t*3.+data.z*27.),.13*cos(11.*progress+t));
          size=(.14+.86*progress)*(1.+ramlyBoost*.25);
          opacity=sin(progress*3.14159)*.053*boost*atmosphere;
        }else if(kind==1.){
          float phase=t*(1.83+data.z*2.)+data.y*60.;
          p+=vec3(cos(phase),-.43+sin(phase*1.73)*.28,sin(phase))*(.26+data.z*.57);
          size=.038;
          opacity=(.67+.28*sin(phase*7.))*(1.-.33*rain);
        }else if(kind==2.){
          progress=fract(data.y+t*.079);
          p.xz+=vec2(.36*sin(data.z*16.+t*.63),progress*1.36);
          p.y+=.12*progress;
          opacity=(.018+.013*rain)*sin(progress*3.14159)*atmosphere;
          size=1.86+progress*1.65;
        }else if(kind==3.){
          p.x+=trainPos;
          size=1.62;
          opacity=smoothstep(.06,.73,normalize(cameraPosition-p).x);
          if(abs(p.x)>25.)opacity=0.;
        }else{
          float phase=t*(.72+data.z*.85)+data.y*42.;
          p+=vec3(sin(phase)*.52,sin(phase*1.45+data.y*12.)*.38,cos(phase*.82)*.56);
          size=.065+.042*sin(phase*2.6);
          float pulse=.45+.55*pow(.5+.5*sin(t*(2.1+data.z*1.7)+data.y*31.),2.);
          opacity=pulse*(.55+.35*atmosphere)*(1.-.22*max(0.,rain-1.));
        }
        vec4 view=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp(.5*resolution.y*projectionMatrix[1][1]*size/max(.15,-view.z),1.,225.);
      }`,
      fragmentShader: `
      uniform sampler2D surface,grain;
      uniform mat4 projectionMatrix;
      varying float kind,opacity;
      varying vec2 flow;
      float linearZ(float z){return projectionMatrix[3][2]/(2.*z-1.+projectionMatrix[2][2]);}
      void main(){
        vec2 uv=gl_FragCoord.xy/vec2(textureSize(surface,0));
        vec2 q=gl_PointCoord*2.-1.;
        float gap=linearZ(texture2D(surface,uv).r)-linearZ(gl_FragCoord.z);
        float a=opacity;
        vec3 color=vec3(1.,.79,.53);
        if(kind==3.){
          a*=smoothstep(-.27,.04,gap)*(exp(-dot(q,q)*6.)+.14*exp(-abs(q.y)*38.));
          color=vec3(.39,.76,1.);
        }else if(kind==4.){
          a*=exp(-dot(q,q)*5.2)*smoothstep(0.,.14,gap);
          color=vec3(1.,.82,.34);
        }else{
          a*=(1.-smoothstep(.01,1.,dot(q,q)))*smoothstep(0.,.17,gap);
          if(kind==0.||kind==2.){
            a*=.35+.95*texture2D(grain,q*.016+flow).r;
            if(kind==2.)color=vec3(.29,.71,.89);
          }
        }
        gl_FragColor=vec4(color*a,1.);
      }`,
    }),
  )
  particles.frustumCulled = false
  overlay.add(particles)

  // Ray march only inside the light volume. Back faces give the ray exit
  // and the opaque depth texture shortens the segment at floors and walls.
  function beam(
    x: number,
    y: number,
    z: number,
    length: number,
    width: number,
    color: number,
    power: number,
    tilt = 0,
  ) {
    const geometry = new T.CylinderGeometry(0.09, width, length, 32, 1, false)
    geometry.translate(0, -length / 2, 0)
    const volume = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        side: T.BackSide,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: T.AdditiveBlending,
        uniforms: {
          ...uniforms,
          tint: { value: new T.Color(color).multiplyScalar(power) },
          shape: { value: new T.Vector2(width, length) },
          grain: shared.grain,
        },
        vertexShader: `
        varying vec3 eye,exitPoint;
        varying float depth;
        void main(){
          eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
          exitPoint=position;
          vec4 view=modelViewMatrix*vec4(position,1.);
          depth=-view.z;
          gl_Position=projectionMatrix*view;
        }`,
        fragmentShader: `
        uniform sampler2D surface,grain;
        uniform mat4 projectionMatrix;
        uniform float t,rain,atmosphere;
        uniform vec2 shape;
        uniform vec3 tint;
        varying vec3 eye,exitPoint;
        varying float depth;
        void main(){
          vec2 uv=gl_FragCoord.xy/vec2(textureSize(surface,0));
          float sceneZ=texture2D(surface,uv).r;
          float opaque=projectionMatrix[3][2]/(2.*sceneZ-1.+projectionMatrix[2][2]);
          vec3 ray=exitPoint-eye;
          float dist=length(ray);
          ray/=dist;
          float start=max(0.,dist-length(vec2(shape.x*2.,shape.y)));
          float end=min(1.,opaque/depth)*dist;
          if(end<=start)discard;
          float stepSize=(end-start)/16.;
          float density=0.;
          for(int i=0;i<16;i++){
            vec3 p=eye+(start+(float(i)+.5)*stepSize)*ray;
            float h=-p.y/shape.y;
            float radius=mix(.09,shape.x,clamp(h,0.,1.));
            float body=1.-smoothstep(.05,1.,length(p.xz)/radius);
            float mist=texture2D(grain,p.xy*.021+vec2(p.z*.04,t*.035)).r;
            density+=body*step(0.,h)*(1.-smoothstep(.31,1.,h))*(.69+mist*.44)/(1.+max(0.,h)*4.);
          }
          gl_FragColor=vec4(tint*density*stepSize*(.06+.56*rain)*atmosphere,1.);
        }`,
      }),
    )
    volume.position.set(x, y, z)
    volume.rotation.z = tilt
    overlay.add(volume)
    return volume
  }
  for (const x of streetLamps) beam(x, 1.03, 11.37, 4.69, 2.42, 0xffbc66, 0.62)
  for (const x of floodlights) beam(x, 7.68, 10.73, 4.69, 2.8, 0x93d9ff, 0.345)
  beam(16.74, 8.17, 2.723, 3.91, 2.04, 0xffda9b, 0.265)
  const headlights = [-1, 1].map((d) => beam(cabX, railY + 0.95, serviceTrack + d, 4.92, 1.05, 0xc6edff, 0.624, 1.342))
  let weatherMode = 0
  let nextBolt = 11.5
  let boltAge = 99
  function set(n: number) {
    weatherMode = n
    shared.rain.value = [1, 2, 0][n]
    rain.visible = rings.visible = n !== 2
    rainGeo.setDrawRange(0, n === 0 ? 16800 : count * 2)
    ringGeo.setDrawRange(0, n === 0 ? 3510 : ripples.length / 3)
    if (n === 2) shared.lightning.value = 0
  }
  function update(dt = 0.016, onLightning?: (heavy: boolean) => void) {
    for (const h of headlights) {
      h.position.x = cabX - 0.21 + shared.trainPos.value
      h.visible = Math.abs(h.position.x) < viaductEnd
    }
    const beat = shared.t.value % 8.63
    shared.flicker.value = (beat > 4.7 && beat < 4.77) || (beat > 4.87 && beat < 4.909) ? 0.21 : 1
    // Occasional distant monsoon sheet-lightning glint across roofs & Klang River
    let lightningChanged = false
    if (weatherMode !== 2) {
      nextBolt -= dt
      if (nextBolt <= 0) {
        boltAge = 0
        nextBolt = weatherMode === 1 ? 10 + Math.random() * 11 : 19 + Math.random() * 18
        onLightning?.(weatherMode === 1)
      }
      if (boltAge < 0.75) {
        boltAge += dt
        const doublePeak =
          Math.exp(-boltAge * 16) * 0.9 +
          Math.exp(-Math.pow((boltAge - 0.16) * 14, 2)) * 1.05
        shared.lightning.value = Math.min(1, doublePeak * (weatherMode === 1 ? 1.0 : 0.62))
        lightningChanged = true
      } else if (shared.lightning.value > 0) {
        shared.lightning.value = 0
        lightningChanged = true
      }
    }
    return lightningChanged
  }
  function triggerLightning(onLightning?: (heavy: boolean) => void) {
    boltAge = 0
    nextBolt = weatherMode === 1 ? 10 + Math.random() * 11 : 19 + Math.random() * 18
    onLightning?.(true)
  }
  set(0)
  return { set, update, triggerLightning, overlay }
}
