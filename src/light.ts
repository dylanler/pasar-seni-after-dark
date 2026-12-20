import * as T from 'three'
import { moonDirection, moonVP, shadowDepth } from './shadow'
import { surfaceMap, probeSize } from './surfaces'
import { viaductEnd, streetLamps, serviceTrack } from './layout'

// Line lights are grouped by elevation. The last component is the horizontal half-length.
const lights: number[][] = [
  [-9.5, 3.15, 2, 0xbcdfff, 7, 2.8],
  [-5, 3.35, 0.9, 0xffc285, 6, 1.3],
  [0, 3.3, 1.8, 0x8cdeff, 8, 2.5],
  [5.6, 3.28, 0.5, 0xb7f6ff, 7, 2.3],
  [0, 2.6, -3, 0xffb676, 5, 6],
  [10, 2.73, -8.71, 0xd4eeff, 7, 0.83],
  [8.6, 2.833, 7.36, 0xffac73, 6, 3.6],
  [-8.596, 2.72, 7.882, 0x75d3ff, 7, 3.345],
  [0, 2.84, 7.71, 0xffc894, 6, 3],
  [10, 2.676, -13.71, 0xffcf93, 8, 2],
  [11.35, 3.675, -14.08, 0xffd69f, 6, 6],
  [-4.2, 1.57, 3.18, 0x46c6ff, 1.6, 0.46],

  [-11.9, 7.763, 0.11, 0xd8ecff, 8.2, 8.1],
  [5.68, 7.763, 0.11, 0xd8efff, 9, 9.21],
  [-11.9, 7.763, 3.19, 0xc1edff, 7.3, 8.1],
  [5.68, 7.763, 3.19, 0xd3f1ff, 7.7, 9.21],
  [-11.9, 7.763, 6.56, 0xe0efff, 8.4, 8.1],
  [5.68, 7.763, 6.56, 0xc8ecff, 8, 9.21],
  [-1.903, 7.42, 9.096, 0x88caff, 5, 17],
  [-2.3, 7.73, -3.57, 0xfff0d4, 4.6, 17],
  [16.768, 7.28, 2.722, 0xffb762, 10, 1.3],
  [19.11, 6.265, 10.18, 0xb3e7ff, 5.3, 1.37],
  [0, 5.92, serviceTrack + 0.47, 0xffbd72, 4.15, 19.87],
  [-10, 6.225, 10.537, 0x79d8ff, 4.4, 6],

  ...streetLamps.map((x) => [x, 1.033, 11.37, 0xffb457, 14, 0]),
  [8.83, -1.234, 8.48, 0xff963d, 11, 1.742],
  [8.67, -2.42, 9.091, 0xff5c18, 3, 1.362],
  [-13.6, -0.651, 10.05, 0x87dcff, 8, 7.5],
  [4.2, -0.651, 10.05, 0x87dcff, 8, 8.8],
  [-1.453, -1.113, 6, 0xc7edff, 9, 11],
  [15.453, -0.635, 7.7, 0x68caf9, 8, 3],
  [16.12, -0.966, -2.57, 0xffb152, 8, 4.85],
  [-8, -0.823, -1.27, 0x84caff, 7, 6.36],
]
const lamp = lights.map((v) => new T.Vector4(v[0], v[1], v[2], v[5]))
const power = lights.map((v) => new T.Color(v[3]).multiplyScalar(v[4]))
const noiseData = new Uint8Array(256 * 256)
for (let i = 0; i < noiseData.length; i++) noiseData[i] = Math.random() * 256
const noise = new T.DataTexture(noiseData, 256, 256, T.RedFormat)
noise.wrapS = noise.wrapT = T.RepeatWrapping
noise.minFilter = T.LinearMipMapLinearFilter
noise.magFilter = T.LinearFilter
noise.generateMipmaps = true
noise.needsUpdate = true
export const shared = {
  t: { value: 0 },
  probe: { value: null as T.Texture | null },
  surface: { value: surfaceMap() },
  moon: { value: moonDirection },
  moonVP: { value: moonVP },
  moonDepth: { value: shadowDepth },
  direct: { value: false },
  clipAt: { value: -100 },
  lamp: { value: lamp },
  power: { value: power },
  grain: { value: noise },
  rain: { value: 1 },
  flicker: { value: 1 },
  trainPos: { value: 0 },
  doorLight: { value: 1 },
  walker: { value: 0 },
  mirrorA: { value: null as T.Texture | null },
  mirrorB: { value: null as T.Texture | null },
  mirrorC: { value: null as T.Texture | null },
  resolution: { value: new T.Vector2() },
  footprints: { value: null as T.Texture | null },
  rimBoost: { value: 1.18 },
  fogDensity: { value: 1.0 },
  fogColor: { value: new T.Color(0.026, 0.094, 0.178) },
  moonColor: { value: new T.Color(0.24, 0.48, 0.82) },
  ambientBoost: { value: new T.Color(1, 1, 1) },
  atmosphere: { value: 1.0 },
  lightning: { value: 0 },
  taxiFlash: { value: 0 },
  ramlyBoost: { value: 0 },
  miloPulse: { value: 0 },
}
export function material(map?: T.Texture, transparent = false) {
  return new T.ShaderMaterial({
    uniforms: { ...shared, image: { value: map } },
    defines: {
      ENVMAP_TYPE_CUBE_UV: 1,
      CUBEUV_MAX_MIP: Math.log2(probeSize).toFixed(1),
      CUBEUV_TEXEL_WIDTH: 1 / (3 * probeSize),
      CUBEUV_TEXEL_HEIGHT: 1 / (4 * probeSize),
      ...(map ? { PRINT: 1 } : {}),
      ...(transparent ? { GLASS: 1 } : {}),
    },
    transparent,
    depthWrite: !transparent,
    polygonOffset: !!map,
    polygonOffsetUnits: -2,
    vertexShader: `
      attribute vec3 tint;
      attribute vec2 info;
      varying vec2 tags, st;
      varying vec3 N,P,C,local;
      uniform float t;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        if(info.y==5.) {
          p.x+=.046*sin(t*1.8+p.y*1.6+p.z)+.025*sin(p.z*4.+t*2.3);
          p.z+=.038*cos(p.x*2.+t*1.4);
        }
        if(info.y==13.){
          float flutter=sin(t*3.1-position.x*5.+position.y*2.);
          p.xyz+=mat3(modelMatrix)*vec3(-.08*uv.x*flutter,uv.x*(.043*flutter-.21),uv.x*.19*flutter);
        }
        local=position; P=p.xyz; N=mat3(modelMatrix)*normal; C=tint;tags=info;st=uv;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `
      varying vec2 tags,st;
      varying vec3 N,P,C,local;
      uniform vec4 lamp[${lights.length}];
      uniform vec3 power[${lights.length}];
      uniform float t,clipAt,rain,flicker,trainPos,doorLight,walker;
      uniform float rimBoost,fogDensity,lightning,taxiFlash,ramlyBoost,miloPulse;
      uniform vec3 fogColor,moonColor,ambientBoost;
      uniform bool direct;
      uniform sampler2D image,grain,mirrorA,mirrorB,mirrorC,footprints;
      uniform vec2 resolution;
      uniform sampler2D probe,surface;
      uniform highp sampler2DShadow moonDepth;
      uniform mat4 moonVP;
      uniform vec3 moon;
      #include <cube_uv_reflection_fragment>
      float visibility(vec3 pos, vec3 n){
        vec3 q=(moonVP*vec4(pos+n*.035,1.)).xyz*.5+.5;
        q.z-=.00026;
        vec2 texel=1./vec2(textureSize(moonDepth,0));
        float light=texture(moonDepth,q);
        for(int i=0;i<6;i++){
          float a=float(i)*2.4;
          light+=texture(moonDepth,q+vec3(vec2(sin(a),cos(a))*texel*(1.1+.41*float(i)),0.));
        }
        return light/7.;
      }
      // Isotropic GGX distribution with Schlick visibility and Fresnel.
      vec3 highlight(float NoH,float NoL,float NoV,float VoH,float rough,vec3 f0){
        float a=rough*rough;
        float a2=a*a;
        float d=NoH*NoH*(a2-1.)+1.;
        float k=.125*(rough+1.)*(rough+1.);
        float masking=mix(NoL,1.,k)*mix(NoV,1.,k);
        vec3 fr=f0+(1.-f0)*pow(clamp(1.-VoH,0.,1.),5.);
        return fr*(a2*NoL/max(.0001,12.566*d*d*masking));
      }
      float noise2(vec2 p){return texture2D(grain,p/256.).r;}
      float sq(float x){return x*x;}
      void main(){
        if(P.y < clipAt || (abs(P.x)>${viaductEnd.toFixed(1)} && P.y>3.2))discard;
        vec3 n=normalize(N),v=normalize(cameraPosition-P);
        if(clipAt> -50.){
          #ifdef PRINT
            gl_FragColor=texture2D(image,st)*tags.x;
          #else
            gl_FragColor=vec4(C*(vec3(.16,.235,.31)+tags.x),1.);
            #ifdef GLASS
              gl_FragColor.a=.3;
            #endif
          #endif
          return;
        }
        vec3 col=C;
        float em=tags.x;
        float mode=floor(tags.y+.5);
        #ifdef PRINT
          // Printed wayfinding and illuminated displays have baked artwork.
          col=texture2D(image,st).rgb;
          if(mode==13.)col*=.86+.29*cos(t*3.1-local.x*5.+local.y*2.);
          gl_FragColor=vec4(col*(.84*em+.03),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          return;
        #endif
        if(mode==14.)em*=doorLight;
        if(direct){
          // Reduced lighting for the moving carriage on software WebGL.
          vec3 ambient=vec3(.32,.365,.445)+vec3(.32,.246,.169)*max(n.z,0.);
          ambient+=max(n.y,0.)*vec3(.38,.57,.87);
          vec3 l=col*(ambient+em);
          float rim=pow(1.-clamp(dot(v,n),0.,1.),3.);
          if(mode==8.||mode==11.){
            vec3 r=reflect(-v,n);
            vec3 env=textureCubeUV(probe,r,.185).rgb;
            l+=vec3(.056,.16,.326)*rim+env*(mode==11.?.36:.09);
          }
          float a=1.;
          #ifdef GLASS
            l=vec3(.025,.062,.102)+vec3(.095,.142,.194)*rim;
            a=(col.g<.075?.54:.215)+.36*rim;
          #endif
          gl_FragColor=vec4(l,a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          return;
        }
        #ifdef GLASS
          float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
          vec3 r=reflect(-v,n);
          vec3 reflection=textureCubeUV(probe,r,.16).rgb;
          vec3 g=col*.23+reflection*(.13+.17*edge)+vec3(.04,.1,.19)*edge;
          gl_FragColor=vec4(g,(col.g<.075?.32:.17)+.37*edge);
          return;
        #endif
        if(mode==6.)em*=flicker;
        if(mode==12.)em*=(1.4-.87*abs(n.y))*(.91+.09*sin(local.y*134.));
        bool river=mode==9.;
        bool asphalt=mode==2.;
        bool tiled=mode==3.||mode==10.;
        bool wet=(asphalt||tiled||river)&&n.y>.9;
        bool met=mode==1.||mode==7.||mode==8.;
        // Object coordinates keep the finish attached to sliding doors and cars.
        vec3 an=abs(n);
        vec3 U=an.x>an.z && an.x>an.y?vec3(0.,0.,1.):vec3(1.,0.,0.);
        vec3 B=normalize(cross(n,U));
        vec3 A=cross(B,n);
        vec2 p=an.y>max(an.x,an.z)?local.xz:vec2(dot(local,U),local.y);
        vec2 uvMat=p*(mode==1.?vec2(.55,2.7):mode==7.?vec2(.44,.26):vec2(.36));
        vec4 sampleMat=texture2D(surface,uvMat);
        float rough=met?(mode==8.?.24:mode==7.?.32:.39):wet?.37:.78;
        if(mode==11.)rough=.15;
        rough=clamp(rough+(sampleMat.g-.47)*(met?.23:.36),.11,.94);
        vec2 bump=sampleMat.ba-.5;
        float pat=noise2(p*4.);
        float grit=noise2(p*65.);
        float moss=noise2(p*vec2(12.,.8));
        float puddle=smoothstep(.42,.7, .53*noise2(p*1.25)+.32*noise2(p*3.1)+.15*pat);
        float wear=mode==8.?.08:met?.28:wet?.37:.48;
        col*=1.+wear*((sampleMat.r-.62)*1.68+(grit-.5)*.49+(moss-.5)*.38);
        n=normalize(n+(A*bump.x+B*bump.y)*(mode==11.?.009:mode==8.?.029:met?.083:.18));
        if(mode==0. && em<.05){
          float grime=1.-smoothstep(.01,.57,min(abs(P.y-4.26),min(abs(P.y),abs(P.y+3.65))));
          col*=1.-.32*grime*(.46+sampleMat.g);
        }
        if(mode==7.){
          float phase=P.x*44.;
          float ridge=sin(phase)*(1.-smoothstep(1.,4.,fwidth(phase)));
          n=normalize(n+vec3(.32*ridge,0.,0.));
          col*=.93+.11*ridge;
        }
        float water=rain*.5;
        if(wet){
          if(tiled){
            vec2 uv=(P.xz+vec2(.03,.02))*2.;
            vec2 edge=abs(fract(uv)-.5);
            vec2 lw=max(fwidth(uv),vec2(.001));
            vec2 line=1.-smoothstep(vec2(.002)-lw*.5,vec2(.012)+lw*.5,.5-edge);
            col*=1.-.62*max(line.x,line.y)*clamp(.088/max(lw.x,lw.y),.15,1.);
            col*=.7+.36*noise2(floor(uv))+.26*grit;
            if(mode==3.){
              // Muted blue and terracotta tile courses flanking the grey anti-slip field.
              float stripe=min(abs(mod(P.x+3.28,8.)-4.),abs(P.z-3.23));
              if(stripe<.745) col*=stripe<.476?vec3(.46,.706,1.24):vec3(1.19,.666,.614);
            }
          }
          if(asphalt){
            col*=.56+grit*.65+pat*.26;
            col*=1.-.24*smoothstep(.58,.79,noise2(p*vec2(.56,5.)));
          }
          rough=mix(rough,.15,puddle*min(1.,water+.33));
          vec2 slope=vec2(grit-.5,pat-.5)*mix(.064,.012,puddle);
          if(river) {
            vec2 wave=p*vec2(2.6,10.5)+vec2(t*.38,-t*.92);
            slope=vec2(noise2(wave*.72),noise2(wave*1.18+t*.65))*.14-.07;
            slope+=.028*sin(p.y*5.5+vec2(5.,2.5)*sin(p.x*2.4)+t*1.65);
            rough=.13;
          }
          n=normalize(n+vec3(slope.x,0.,slope.y));
        }
        // Beads collect on the exposed windscreen and refract the city lights.
        if(mode==11. && rain>0. && length(cameraPosition-P)<22.){
          vec2 drop=local.zy*vec2(29.,22.);
          if(P.y<2.)drop=p*vec2(29.,22.);
          drop.y+=.37*t;
          vec2 cell=floor(drop);
          vec2 center=vec2(noise2(cell+.5),noise2(cell+39.5));
          vec2 q=(fract(drop)-.22-.56*center)*vec2(1.,.78);
          float bead=(1.-smoothstep(.073,.154,length(q)))*step(.86-.19*rain,center.x);
          n=normalize(n+1.32*bead*(q.x*A+q.y*B));
        }
        float sky=max(dot(moon,n),0.);
        float NoV=clamp(dot(n,v),.001,1.);
        float fres=pow(1.-NoV,3.);
        vec3 ray=reflect(-v,n);
        float sun=sky>0.?visibility(P,normalize(N)):0.;
        float metalness=mode==1.?.52:mode==7.?.44:mode==8.?.12:0.;
        vec3 f0=mix(vec3(.044),col,metalness);
        vec3 indirect=bilinearCubeUV(probe,n,-2.);
        vec3 env=textureCubeUV(probe,normalize(mix(ray,n,rough*rough*rough*rough)),rough).rgb;
        float outdoor=.38+.62*smoothstep(3.,9.,P.y);
        vec3 diff=(vec3(.019,.039,.076)+indirect*.205)*outdoor*ambientBoost;
        vec3 moonCol=moonColor+vec3(.34,.52,.82)*lightning;
        diff+=moonCol*sky*(sun+.18*lightning)*(asphalt||river?.34:1.);
        vec3 spec=env*(f0+(1.-f0)*fres*(1.-rough))*(.48+.46*outdoor);
        vec3 H=normalize(moon+v);
        spec+=(moonCol*1.18)*max(sun,.22*lightning)*(wet?.22:.74)*highlight(max(dot(n,H),0.),sky,NoV,dot(H,v),max(rough,.34),f0);
        if(P.y<3.5)diff+=vec3(.052,.077,.124)*ambientBoost*(.67+.33*n.y);
        // Grazing Fresnel silhouette rim (cool moonlight aloft, warm street bounce below)
        float rimMask=pow(1.-NoV,3.5)*rimBoost;
        vec3 rimTint=mix(moonCol*1.12,vec3(1.,.58,.28),smoothstep(3.8,-3.2,P.y));
        spec+=rimTint*rimMask*(met?.32:wet?.22:.13)*(.45+.55*outdoor+lightning*.45);
        if(mode==7.) {
          // Deeper indigo curvature roll-off & sharper standing-seam wet speculars
          float vaultShadow=.58+.42*smoothstep(-.45,.75,n.y+.32*n.z);
          diff*=vaultShadow;
          diff+=vec3(.011,.052,.088)*(.62+.38*sin(P.x*.79))*vaultShadow;
          float course=abs(fract((P.x+20.)/.86)-.5);
          float seam=smoothstep(.05,.24,.5-course);
          col*=.72+.28*seam;
          col*=1.-.22*noise2(p*vec2(13.,.78));
          spec+=vec3(.32,.56,.88)*pow(1.-NoV,2.6)*(1.-seam)*(.22+.32*rain+.4*lightning)*rimBoost;
        }
        float streak=0.;
        if(ray.y>.01 && P.y<7.86){
          vec2 hit=P.xz+ray.xz*(7.86-P.y)/ray.y;
          vec2 dx=abs(hit.y-vec2(-1.13,6.71));
          float dz=abs(min(dx.x,dx.y)-1.31);
          streak=exp(-dz*19.)*(1.-smoothstep(17.,18.,abs(hit.x+2.8)));
          streak*=.62+.38*smoothstep(.03,.12,fract((hit.x+20.)/2.15));
        }
        if(met){
          spec+=vec3(.64,.85,1.)*streak*(.27+fres);
          if(mode==8.)spec+=vec3(.16,.23,.36)*smoothstep(.09,.89,ray.y);
        }
        for(int i=0;i<12;i++){
          int j=P.y>3.72?i+12:(P.y<-.22?i+24:i);
          vec4 l=lamp[j];vec3 L=l.xyz-P;
          if(j==22)L.x+=trainPos;
          L.x-=clamp(L.x,-l.w,l.w);
          float d=dot(L,L);
          if(d>45.) continue;
          vec3 b=power[j]*(j==13?flicker:1.)*max(0.,1.-d*.022)/(d+1.03);
          if(j>=12&&j<24) b*=j==22?.84:.66;
          L*=inversesqrt(d+.001);
          float nd=max(dot(n,L),0.);
          if(P.y>8.31&&mode==7.)b*=.06;
          if(P.y>7.51 && j<24 && j>=12)b*=.51;
          diff+=b*(nd*.76+.035);
          vec3 halfDir=normalize(L+v);
          vec3 lobe=highlight(max(dot(n,halfDir),0.),nd,NoV,dot(v,halfDir),max(rough,.31),f0);
          spec+=b*min(lobe,vec3(2.5))*(met?.31:.57);
        }
        vec3 light=col*(diff*(.81-metalness*.48)+em)+spec*.84;
        if(mode==11.){
          // Laminated cab glass reflects the skyline and the canopy lights.
          light=vec3(.009,.024,.047)+vec3(.034,.069,.102)*smoothstep(-.1,.51,ray.y)+spec*.44;
          light+=env*(.22+.23*fres)+vec3(.59,.79,.95)*streak*.47;
          light+=vec3(.042,.062,.078)*(1.-smoothstep(-.41,-.28,ray.y));
        }
        if(mode==5.)light+=col*(.15+sky)*vec3(.21,.62,.38);
        if(wet){
          vec2 uv=gl_FragCoord.xy/resolution;
          vec2 warp=vec2(noise2(P.xz*vec2(12.,39.)),noise2(P.xz*vec2(4.,16.)))-.5;
          warp*=vec2(.014,.049)*(1.-.86*puddle);
          if(river)warp=n.xz*vec2(.148,.29);
          vec2 mUV=vec2(1.-uv.x,uv.y)+warp;
          vec3 ref;
          if(mode==3.)ref=texture2D(mirrorB,mUV).rgb;
          else if(mode==10.)ref=texture2D(mirrorC,mUV).rgb;
          else ref=texture2D(mirrorA,mUV).rgb;
          float f=(.081+.267*puddle+.326*fres)*(.29+.92*water);
          if(tiled)f*=.65;
          if(river)f=.36+.33*fres;
          float ao=texture2D(footprints,vec2((P.x+23.)/46.,((P.z+23.)/38.+(asphalt||river?0.:mode==3.?2.:1.))/3.)).r;
          if(mode==10.)ao*=1.-.53*exp(-13.*sq(P.x-9.961)-6.*sq(P.z-walker));
          light=(light*(.82-f*.64)+ref*f*1.16)*ao*ao;
          if(river){
            float caustic=pow(max(0.,sin(P.x*2.8+t*1.15)*cos(P.z*1.8-t*1.45)+.45*sin((P.x-P.z)*4.2+t*1.9)),3.2);
            float bankAo=smoothstep(13.2,14.6,P.x)*(1.-smoothstep(18.8,20.2,P.x));
            light=light*vec3(.13,.31,.40)*(.55+.45*bankAo)+vec3(.002,.011,.020)+env*(.036+.035*lightning)+vec3(.04,.16,.22)*caustic*(.25+.42*rain);
          }
        }
        // Warm spill from the alternating paper lanterns across the glazing.
        if(abs(P.z-10.41)<3. && P.y>-2. && P.y<4.6 && abs(P.x)<18.9){
          float dx=mod(P.x,2.)-1.;
          float falloff=1./(.34+sq(dx)+sq(P.y-2.27)+sq(P.z-10.41));
          float mask=(1.-smoothstep(17.,18.9,abs(P.x)))*(1.-smoothstep(1.7,3.,abs(P.z-10.41)));
          mask*=smoothstep(-2.,.4,P.y)*(1.-smoothstep(2.5,4.5,P.y));
          if(mode!=12.)light+=(col+.033)*vec3(.87,.177,.028)*falloff*mask;
        }
        if(P.y<-.5 && P.x<-8.){
          vec3 cafe=P-vec3(-17.8,-1.51,9.26);
          light+=col*vec3(1.56,.67,.18)/(dot(cafe,cafe)+.64);
          vec2 headlamp=P.xz-vec2(-12.4,11.62);
          float pool=smoothstep(-.4,.4,headlamp.x)*(1.-smoothstep(.25,1.34+.65*taxiFlash,abs(headlamp.y)));
          light+=vec3(.72,.49,.21)*(1.+2.6*taxiFlash)*pool*(1.-smoothstep(2.3,4.4+3.2*taxiFlash,headlamp.x))/(1.+.44*sq(headlamp.x)+3.*sq(P.y+3.53));
        }
        if(ramlyBoost>.01 && P.y<-.5 && P.x>3.){
          vec3 grill=P-vec3(8.7,-2.2,7.45);
          light+=col*vec3(2.2,.82,.22)*ramlyBoost/(dot(grill,grill)+1.1);
        }
        if(miloPulse>.01 && P.y>3.8 && P.x<-6.){
          vec3 vend=P-vec3(-10.92,5.4,1.61);
          light+=col*vec3(.18,1.95,.68)*miloPulse/(dot(vend,vend)+.9);
        }
        if(P.x<-3.7 && P.z>3. && P.y<3.77 && P.y>0.){
          light+=col*vec3(1.,.32,.062)*.36*max(0.,1.-.08*sq(P.x+6.2));
        }
        float heightMist=.022*fogDensity*(1.-smoothstep(-4.2,3.4,P.y))*(.55+.45*rain);
        float distFog=(.048+.047*rain)*fogDensity*smoothstep(0.,35.,length(cameraPosition-P)-max(length(cameraPosition)-14.,0.));
        float fog=clamp(distFog+heightMist,0.,.72);
        vec3 atmoCol=fogColor+vec3(.07,.12,.22)*lightning;
        gl_FragColor=vec4(mix(light,atmoCol,fog),1.);
      }`,
  })
}
