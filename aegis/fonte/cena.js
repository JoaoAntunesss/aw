/* O núcleo da central em 3D: o símbolo AW dentro de uma esfera armilar. Cada anel é um site e cada barra uma verificação
   verdadeira; as placas são as apps. Os painéis da página saem daqui: lanca() manda luz do núcleo até um ponto do ecrã. */
import * as T from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const LUZ = new T.Color("#4fc3ff"), MAL = new T.Color("#ff4a4a"), AMBAR = new T.Color("#ffb347"), CINZA = new T.Color("#5f7bab"), BR = new T.Color("#e8f6ff");
/* AW: contorno das letras do logótipo (Schibsted Grotesk 900, o tipo de letra do site) */
const LETRAS = [[["m", 0.0, 0.0], ["l", 0.248, 0.7031], ["l", 0.5215, 0.7031], ["l", 0.7686, 0.0], ["l", 0.5527, 0.0], ["l", 0.3838, 0.5796], ["l", 0.2158, 0.0], ["c"], ["m", 0.1953, 0.1621], ["l", 0.1953, 0.3213], ["l", 0.5713, 0.3213], ["l", 0.5713, 0.1621], ["c"]], [["m", 0.875, 0.0], ["l", 0.7051, 0.7031], ["l", 0.9258, 0.7031], ["l", 1.0249, 0.1021], ["l", 0.9971, 0.1021], ["l", 1.1021, 0.7031], ["l", 1.3555, 0.7031], ["l", 1.4604, 0.1021], ["l", 1.4326, 0.1021], ["l", 1.5317, 0.7031], ["l", 1.7524, 0.7031], ["l", 1.5825, 0.0], ["l", 1.3135, 0.0], ["l", 1.2241, 0.5352], ["l", 1.2339, 0.5352], ["l", 1.144, 0.0], ["c"]]];
const N = 144, amortece = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
/* inclinação de cada anel, como numa esfera armilar: equador, trópicos, eclíptica, meridianos */
const POSES = [[1.32, 0, .1], [1.02, .62, 0], [1.12, -.72, .2], [.42, .5, .3], [.3, -.95, 0], [1.5, .25, .9], [.75, 1.35, .4], [.6, -.3, 1.2]];

export function montar(tela, vaga, { parado = false, aoTocar = () => {} } = {}) {
  const pequeno = innerWidth < 760;
  const rd = new T.WebGLRenderer({ canvas: tela, antialias: true, alpha: false, powerPreference: "high-performance" });
  rd.toneMapping = T.ACESFilmicToneMapping; rd.toneMappingExposure = 1.05; 
  const cena = new T.Scene(); cena.background = new T.Color(0x000000); const cam = new T.PerspectiveCamera(30, 1, .1, 60);
  const pm = new T.PMREMGenerator(rd); cena.environment = pm.fromScene(new RoomEnvironment(), .04).texture; cena.environmentIntensity = .42;
  const chave = new T.DirectionalLight("#cfe8ff", 1.7); chave.position.set(4, 6, 5); cena.add(chave);
  const contra = new T.DirectionalLight("#2f5bff", 3); contra.position.set(-6, -2, -4); cena.add(contra);
  const luzNucleo = new T.PointLight(LUZ, 14, 9, 1.6); luzNucleo.position.z = -.6; cena.add(luzNucleo);
  const mundo = new T.Group(); cena.add(mundo);

  /* ---- o núcleo ---- */
  const U = { t: { value: 0 }, voz: { value: 0 }, olho: { value: new T.Vector3(0, 0, 1) }, cor: { value: LUZ.clone() }, px: { value: 1 }, onda: { value: 9 }, entra: { value: parado ? 1 : 0 } };
  const RUIDO = `vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return -1.+2.*fract(sin(p)*43758.5453);}
  float ru(vec3 p){vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(mix(dot(h3(i),f),dot(h3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(h3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(h3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),mix(mix(dot(h3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(h3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(h3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(h3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z);}`;
  const nP = pequeno ? 7000 : 13000, pos = new Float32Array(nP * 3), sem = new Float32Array(nP);
  for (let i = 0; i < nP; i++) { const y = 1 - 2 * (i + .5) / nP, r = Math.sqrt(1 - y * y), a = i * 2.399963; pos.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3); sem[i] = Math.random(); }
  const gp = new T.BufferGeometry(); gp.setAttribute("position", new T.BufferAttribute(pos, 3)); gp.setAttribute("s", new T.BufferAttribute(sem, 1));
  const pele = new T.Points(gp, new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `uniform float t,voz,px,onda,entra;uniform vec3 olho;attribute float s;varying float b;varying float iris;${RUIDO}
    void main(){vec3 n=position;float d=acos(clamp(dot(n,olho),-1.,1.));
      float r1=ru(n*2.1+t*.16),r2=ru(n*5.5-t*.4);
      float disp=.05*r1+(.016+.15*voz)*r2;
      float o=exp(-pow((onda*3.6-d)/.16,2.));iris=o;disp+=.09*o;
      vec3 p=n*(1.02+disp)*mix(2.4+s*2.,1.,entra);
      vec4 mv=modelViewMatrix*vec4(p,1.);float f=dot(normalize(normalMatrix*n),normalize(-mv.xyz));
      b=.05+.95*pow(1.-clamp(abs(f),0.,1.),1.7)*(f<0.?.55:1.)+o*.7+voz*.5*max(0.,r2*2.)*(1.-abs(f)*.6);
      b*=.65+.35*sin(t*1.3+s*40.);b*=entra;
      gl_Position=projectionMatrix*mv;gl_PointSize=px*(1.5+1.7*iris+s*.9)*(6./-mv.z);}`,
    fragmentShader: `uniform vec3 cor;varying float b;varying float iris;void main(){float a=smoothstep(.5,.12,length(gl_PointCoord-.5));gl_FragColor=vec4(mix(cor,vec3(.88,.97,1.),clamp(iris*.55,0.,.6))*b*1.35,a*clamp(b,0.,1.));}` }));
  /* fundo escuro com brilho por trás das letras, para se lerem sempre */
  const fundo = new T.Mesh(new T.SphereGeometry(.97, 48, 32), new T.ShaderMaterial({ uniforms: U, transparent: true, side: T.BackSide, depthWrite: false,
    vertexShader: `varying vec3 n,v;void main(){n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`,
    fragmentShader: `uniform vec3 cor;uniform float voz,entra;varying vec3 n,v;void main(){float f=abs(dot(n,v));vec3 c=mix(cor*.34,vec3(.008,.024,.085),smoothstep(0.,.55,f))+cor*pow(f,5.)*(.05+.3*voz);gl_FragColor=vec4(c,.93*entra);}` }));
  /* o símbolo: AW com volume, frente clara e lados no azul da marca */
  const formas = LETRAS.flatMap(l => { const sp = new T.ShapePath(); for (const c of l) { const [o, ...p] = c; if (o === "m") sp.moveTo(p[0], p[1]); else if (o === "l") sp.lineTo(p[0], p[1]); else if (o === "q") { let i = 0; for (; i + 4 < p.length; i += 2) sp.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2); sp.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); } else if (o === "c") sp.bezierCurveTo(...p); } return sp.toShapes(false); });
  const gAW = new T.ExtrudeGeometry(formas, { depth: .2, bevelEnabled: true, bevelThickness: .022, bevelSize: .014, bevelSegments: 4, curveSegments: 10 }); gAW.center();
  const frente = new T.MeshStandardMaterial({ color: "#a9c9f5", metalness: 0, roughness: .62, envMapIntensity: .5, emissive: "#cfe9ff", emissiveIntensity: .1 }), lado = new T.MeshStandardMaterial({ color: "#2547f5", metalness: .55, roughness: .3, emissive: "#2547f5", emissiveIntensity: .55 });
  const simbolo = new T.Mesh(gAW, [frente, lado]); gAW.computeBoundingBox(); const largo = gAW.boundingBox.max.x * 2; simbolo.scale.setScalar(1.42 / largo); const caroco = new T.Group(); caroco.add(fundo, simbolo);
  const nucleo = new T.Group(); nucleo.add(caroco, pele); cena.add(nucleo);

  /* ---- a armação de metal ---- */
  const metal = new T.MeshStandardMaterial({ color: "#8fa9cf", metalness: 1, roughness: .28 }), escuro = new T.MeshStandardMaterial({ color: "#182a52", metalness: .9, roughness: .42 });
  function fita(r, larg, esp) { const s = new T.Shape(); s.absarc(0, 0, r + esp, 0, Math.PI * 2); const f = new T.Path(); f.absarc(0, 0, r, 0, Math.PI * 2, true); s.holes.push(f);
    const g = new T.ExtrudeGeometry(s, { depth: larg, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 2, curveSegments: 160 }); g.translate(0, 0, -larg / 2); return g; }
  const RA = 2.52, horizonte = new T.Group(), meridiano = new T.Group();
  horizonte.add(new T.Mesh(fita(RA, .16, .03), metal)); meridiano.add(new T.Mesh(fita(RA + .07, .1, .035), metal));
  const graus = (g, n, r, h) => { const m = new T.InstancedMesh(new T.BoxGeometry(.006, .012, h), escuro, n), o = new T.Object3D(); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, q = i % 6 === 0; o.position.set(Math.cos(a) * r, Math.sin(a) * r, q ? 0 : h * .28); o.rotation.z = a + Math.PI / 2; o.scale.set(q ? 2 : 1, 1, q ? 1 : .42); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } g.add(m); };
  graus(horizonte, 144, RA + .042, .13); horizonte.rotation.x = Math.PI / 2; 
  /* eixo com duas pontas */
  const eixo = new T.Group(), haste = new T.CylinderGeometry(.018, .018, .62, 16), bola = new T.SphereGeometry(.055, 24, 16);
  for (const y of [1, -1]) { const h = new T.Mesh(haste, metal); h.position.y = y * 2.36; const b = new T.Mesh(bola, metal); b.position.y = y * 2.7; eixo.add(h, b); }
  const armacao = new T.Group(); armacao.add(horizonte, meridiano, eixo);  mundo.add(armacao);

  /* pó, só para dar profundidade */
  const pz = new Float32Array(420 * 3); for (let i = 0; i < 420; i++) { const v = new T.Vector3().randomDirection().multiplyScalar(3.2 + Math.random() * 5); pz.set([v.x, v.y, v.z], i * 3); }
  const gz = new T.BufferGeometry(); gz.setAttribute("position", new T.BufferAttribute(pz, 3));
  const po = new T.Points(gz, new T.PointsMaterial({ color: "#7fa8e8", size: .017, transparent: true, opacity: .5, depthWrite: false })); cena.add(po);

  /* ---- anéis dos sites ---- */
  const dentro = new T.Group(); mundo.add(dentro);
  let aneis = [], placas = [], alvos = [], escolhido = null, geral = "espera";
  const caixa = new T.BoxGeometry(1, 1, 1); caixa.translate(.5, 0, 0);
  /* à frente do símbolo, os anéis ficam quase transparentes, para o AW se ler sempre */
  const abre = (m) => { m.transparent = true; m.onBeforeCompile = (sh) => {
    sh.uniforms.dist = distU; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAb;").replace("#include <project_vertex>", "#include <project_vertex>\nvAb=mvPosition.xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vAb;uniform float dist;").replace("#include <dithering_fragment>", "#include <dithering_fragment>\nfloat fr=smoothstep(-.1,.35,vAb.z+dist);float ce=1.-smoothstep(.92,1.18,length(vAb.xy)*dist/-vAb.z);gl_FragColor.a*=1.-.985*fr*ce;"); }; return m; };
  const distU = { value: 10 };
  function fazAnel(id, i, n) {
    const g = new T.Group(), r = 1.36 + (n > 1 ? i / (n - 1) : 0) * .72, p = POSES[i % POSES.length]; g.rotation.set(p[0], p[1], p[2], "YXZ");
    const barras = new T.InstancedMesh(caixa, abre(new T.MeshBasicMaterial()), N); barras.frustumCulled = false; barras.instanceColor = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3);
    const aro = new T.Mesh(new T.TorusGeometry(r, .0105, 10, 200), abre(new T.MeshStandardMaterial({ color: "#6f8fc4", metalness: 1, roughness: .3, emissive: LUZ, emissiveIntensity: 0 })));
    const conta = new T.Mesh(new T.SphereGeometry(.032, 20, 14), new T.MeshBasicMaterial({ color: BR }));
    const toque = new T.Mesh(new T.TorusGeometry(r + .05, .11, 6, 90), new T.MeshBasicMaterial({ visible: false })); toque.userData.id = id;
    const giro = new T.Group(); giro.add(barras, aro, conta, toque); g.add(giro); dentro.add(g); alvos.push(toque);
    return { id, g, giro, r, barras, aro, conta, vel: (i % 2 ? -1 : 1) * (.035 + .012 * i), alfa: 1, v: new Float32Array(N), alvo: new Float32Array(N), est: new Uint8Array(N), ok: true };
  }
  const o3 = new T.Object3D(), cc = new T.Color();
  function pintaAnel(a, e, velho) {
    for (let i = 0; i < N; i++) {
      const idade = (N - 1 - i) / N, ang = -idade * Math.PI * 2 * .965, k = Math.max(0, Math.min(1, e * 2 - idade)), c = a.est[i] ? Math.max(.004, a.v[i] * k) : .006;
      o3.position.set(Math.cos(ang) * (a.r + .012), Math.sin(ang) * (a.r + .012), 0); o3.rotation.set(0, 0, ang); o3.scale.set(c, a.est[i] ? .013 : .005, a.est[i] ? .05 : .012); o3.updateMatrix(); a.barras.setMatrixAt(i, o3.matrix);
      cc.copy(!a.est[i] || velho ? CINZA : a.est[i] === 2 ? MAL : LUZ).multiplyScalar((a.est[i] ? 2 - 1.55 * idade : .3) * (.12 + .88 * a.alfa)); a.barras.setColorAt(i, cc);
    }
    a.barras.instanceMatrix.needsUpdate = a.barras.instanceColor.needsUpdate = true; a.conta.position.set(a.r, 0, 0);
  }
  /* ---- placas das apps ---- */
  const hexa = new T.Shape(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; hexa[i ? "lineTo" : "moveTo"](Math.cos(a) * .17, Math.sin(a) * .17); }
  const gHex = new T.ExtrudeGeometry(hexa, { depth: .045, bevelEnabled: true, bevelSize: .014, bevelThickness: .014, bevelSegments: 3 }); gHex.translate(0, 0, -.022);
  const risco = (pts) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], .052)), false, "catmullrom", 0), 24, .0125, 8);
  const gCerto = risco([[-.075, .005], [-.02, -.055], [.08, .06]]), gErrado = risco([[0, .075], [0, 0], [0, -.075]]);
  const orbita = new T.Group(); armacao.add(orbita);
  function fazPlaca(id, i, n) {
    const g = new T.Group(), a = i / n * Math.PI * 2, corpo = new T.Mesh(gHex, new T.MeshStandardMaterial({ color: "#16305f", metalness: .85, roughness: .25, emissive: LUZ, emissiveIntensity: .1 })), sinal = new T.Mesh(gCerto, new T.MeshBasicMaterial({ color: LUZ }));
    const toque = new T.Mesh(new T.SphereGeometry(.25, 10, 8), new T.MeshBasicMaterial({ visible: false })); toque.userData.id = id; alvos.push(toque);
    g.position.set(Math.cos(a) * (RA + .02), .24, Math.sin(a) * (RA + .02)); g.add(corpo, sinal, toque); orbita.add(g); return { id, g, corpo, sinal, esc: 1, ok: true };
  }
  function limpa() { for (const a of aneis) { a.g.removeFromParent(); a.barras.dispose(); } for (const p of placas) p.g.removeFromParent(); aneis = []; placas = []; alvos = []; }

  /* fio de luz do nucleo ao serviço escolhido */
  const fio = new T.Line(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array(33 * 3), 3)), new T.LineBasicMaterial({ color: BR, transparent: true, opacity: 0 })); fio.frustumCulled = false; cena.add(fio);

  /* ---- luz que sai do núcleo até aos painéis ---- */
  const NF = 1400, fPos = new Float32Array(NF * 3), fA = new Float32Array(NF), gf = new T.BufferGeometry(); gf.setAttribute("position", new T.BufferAttribute(fPos, 3)); gf.setAttribute("a", new T.BufferAttribute(fA, 1));
  const fluxo = new T.Points(gf, new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending,
    vertexShader: `uniform float px;attribute float a;varying float b;void main(){b=a;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=px*(1.4+2.2*a)*(6./-m.z);}`,
    fragmentShader: `uniform vec3 cor;varying float b;void main(){if(b<.004)discard;gl_FragColor=vec4(mix(cor,vec3(.9,.97,1.),b*.6)*1.5,smoothstep(.5,.1,length(gl_PointCoord-.5))*b);}` })); fluxo.frustumCulled = false; cena.add(fluxo);
  const graos = Array.from({ length: NF }, () => null); let prox = 0;
  const noEcra = (x, y) => { const b = tela.getBoundingClientRect(); v3.set((x - b.left) / b.width * 2 - 1, -((y - b.top) / b.height * 2 - 1), .5).unproject(cam).sub(cam.position).normalize(); return cam.position.clone().addScaledVector(v3, -cam.position.z / v3.z); };
  function lanca(x, y, { quantos = 90, dura = 1, atraso = 0 } = {}) {
    if (parado || !W) return; const fim = noEcra(x, y), dir = fim.clone().normalize(), lado = new T.Vector3(-dir.y, dir.x, 0), curva = (Math.random() < .5 ? -1 : 1) * (.25 + Math.random() * .3);
    for (let i = 0; i < quantos; i++) { const s = new T.Vector3().randomDirection().multiplyScalar(.9), k = Math.random(); s.addScaledVector(dir, .3);
      graos[prox] = { s, m: s.clone().lerp(fim, .5).addScaledVector(lado, curva + (Math.random() - .5) * .22).add(new T.Vector3(0, 0, Math.random() * .7)), f: fim.clone().add(new T.Vector3((Math.random() - .5) * .1, (Math.random() - .5) * .1, 0)), t: -atraso - k * .45, d: dura * (.85 + Math.random() * .3) }; prox = (prox + 1) % NF; }
    energia = Math.min(1, energia + .3); acorda();
  }
  function passaFluxos(dt) { let vivo = false; for (let i = 0; i < NF; i++) { const g = graos[i]; if (!g) { fA[i] = 0; continue; } g.t += dt; const k = g.t / g.d; if (k >= 1) { graos[i] = null; fA[i] = 0; continue; } vivo = true; if (k < 0) { fA[i] = 0; continue; }
      const e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, q = 1 - e; fPos[i * 3] = q * q * g.s.x + 2 * q * e * g.m.x + e * e * g.f.x; fPos[i * 3 + 1] = q * q * g.s.y + 2 * q * e * g.m.y + e * e * g.f.y; fPos[i * 3 + 2] = q * q * g.s.z + 2 * q * e * g.m.z + e * e * g.f.z; fA[i] = Math.sin(Math.PI * Math.min(1, k * 1.02)) * .9; }
    gf.attributes.position.needsUpdate = gf.attributes.a.needsUpdate = true; return vivo; }

  /* ---- imagem ---- */
  const comp = new EffectComposer(rd, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: pequeno ? 0 : 4 })); comp.addPass(new RenderPass(cena, cam));
  const brilho = new UnrealBloomPass(new T.Vector2(4, 4), .42, .5, .72); comp.addPass(brilho); comp.addPass(new OutputPass());
  let W = 0, H = 0, dpr = Math.min(devicePixelRatio || 1, pequeno ? 1.75 : 2);
  function medir() {
    const b = tela.getBoundingClientRect(), v = vaga.getBoundingClientRect(); W = b.width; H = b.height; if (!W || !H) return;
    rd.setPixelRatio(dpr); rd.setSize(W, H, false); comp.setPixelRatio(dpr); comp.setSize(W, H); brilho.resolution.set(W / 2, H / 2);
    /* a esfera fica centrada na vaga da página e enche-a, mesmo com a tela a ocupar tudo */
    const cx = v.left - b.left + v.width / 2, cy = v.top - b.top + v.height / 2, raio = Math.min(v.width, v.height) / 2 * .985;
    const dist = 2.86 * H / 2 / (raio * Math.tan(T.MathUtils.degToRad(15))); cam.userData.d = dist; distU.value = dist; cam.aspect = W / H; cam.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H); cam.updateProjectionMatrix(); U.px.value = dpr * raio / 300 * 1.05 * dist / 6; if (antes || parado) comp.render(.001); acorda();
  }
  const ro = new ResizeObserver(medir); ro.observe(tela); ro.observe(vaga);

  /* ---- vida ---- */
  let rato = null, arrasto = null, rot = { x: .16, y: -.35 }, rotA = { ...rot }, energia = 0, anim = 0, antes = 0, visivel = true, t = 0, lento = 0, sujo = 0, velho = false;
  const olhar = new T.Vector3(0, 0, 1), alvoOlhar = new T.Vector3(), ray = new T.Raycaster(), m2 = new T.Vector2(), v3 = new T.Vector3();
  function passo(dt) {
    t += dt; U.t.value = t; U.entra.value = parado ? 1 : amortece(U.entra.value, 1, 2.1, dt); U.onda.value = Math.min(9, U.onda.value + dt * .75);
    energia = Math.max(0, energia - dt * 1.5); const v = Math.min(.8, energia); U.voz.value = amortece(U.voz.value, v, 5, dt); passaFluxos(dt);
    U.cor.value.lerp(geral === "mal" ? MAL : geral === "duvida" ? AMBAR : LUZ, 1 - Math.exp(-3 * dt)); luzNucleo.color.copy(U.cor.value); luzNucleo.intensity = 16 + U.voz.value * 26;
    if (!arrasto && !parado) rotA.y += dt * .05; rot.x = amortece(rot.x, rotA.x, 7, dt); rot.y = amortece(rot.y, rotA.y, 7, dt);
    dentro.rotation.set(rot.x, rot.y, 0); armacao.rotation.set(.34 + rot.x * .6, Math.sin(rot.y) * .42, -.41); orbita.rotation.y += dt * (parado ? 0 : .07);
    /* olhar: primeiro o serviço escolhido, depois o rato, senão passeia */
    const alvo = escolhido && (aneis.find(a => a.id === escolhido)?.conta || placas.find(p => p.id === escolhido)?.g);
    if (alvo) { alvo.getWorldPosition(alvoOlhar); fazFio(alvoOlhar); alvoOlhar.z += 1.6; } else if (rato) alvoOlhar.set(rato.x * 1.5, rato.y * 1.3, 2.1); else alvoOlhar.set(Math.sin(t * .31) * .9 + Math.sin(t * .83) * .3, Math.sin(t * .23) * .45, 2.4);
    fio.material.opacity = amortece(fio.material.opacity, alvo ? .75 : 0, 6, dt); olhar.lerp(alvoOlhar.normalize(), 1 - Math.exp(-4.5 * dt)).normalize(); U.olho.value.copy(olhar); simbolo.rotation.set(.1 - Math.asin(olhar.y) * .45, .24 + T.MathUtils.clamp(Math.atan2(olhar.x, olhar.z) * .6, -.75, .5), 0); simbolo.scale.setScalar(1.42 / largo * U.entra.value * (1 + U.voz.value * .07)); frente.emissiveIntensity = .12 + U.voz.value * .45; frente.emissive.copy(geral === 'mal' ? MAL : BR); lado.emissive.set(geral === 'mal' ? '#c01f2c' : '#2547f5'); lado.color.copy(lado.emissive);
    for (const a of aneis) { if (!parado) a.giro.rotation.z += a.vel * dt; const q = !escolhido || escolhido === a.id ? 1 : .13; let mexe = Math.abs(q - a.alfa) > .004 || U.entra.value < .995 || sujo > 0; a.alfa = amortece(a.alfa, q, 7, dt);
      for (let i = 0; i < N; i++) { if (Math.abs(a.alvo[i] - a.v[i]) > .001) { a.v[i] = amortece(a.v[i], a.alvo[i], 5, dt); mexe = true; } }
      if (mexe) pintaAnel(a, U.entra.value, velho);
      a.aro.material.emissive.copy(a.ok ? LUZ : MAL); a.aro.material.emissiveIntensity = velho ? 0 : !a.ok ? (1.1 + .7 * Math.sin(t * 3.2)) * a.alfa : escolhido === a.id ? .9 : .06; a.conta.material.color.copy(velho ? CINZA : a.ok ? BR : MAL).multiplyScalar(.2 + 1.3 * a.alfa); }
    sujo = Math.max(0, sujo - 1);
    for (const p of placas) { p.g.getWorldPosition(v3); p.g.lookAt(cam.position); p.esc = amortece(p.esc, escolhido === p.id ? 1.5 : 1, 8, dt); p.g.scale.setScalar(p.esc * U.entra.value); const k = (!escolhido || escolhido === p.id ? 1 : .2); p.sinal.material.color.copy(p.ok ? LUZ : MAL).multiplyScalar(k * 1.5); p.corpo.material.emissive.copy(p.ok ? LUZ : MAL); p.corpo.material.emissiveIntensity = (p.ok ? .1 : .7) * k; }
    po.rotation.y = rot.y * .25; const respira = parado ? 1 : 1 + .012 * Math.sin(t * 1.1); nucleo.scale.setScalar(respira + U.voz.value * .03); cam.position.set(0, 0, cam.userData.d || 10); cam.lookAt(0, 0, 0);
  }
  function fazFio(fim) { const p = fio.geometry.attributes.position; for (let i = 0; i <= 32; i++) { const k = i / 32; v3.copy(olhar).multiplyScalar(.8).lerp(fim, k); v3.addScaledVector(olhar, Math.sin(k * Math.PI) * .35); p.setXYZ(i, v3.x, v3.y, v3.z); } p.needsUpdate = true; }
  function quadro(agora) {
    anim = 0; if (!W) return; const dt = Math.min(.05, (agora - (antes || agora - 16)) / 1000); const real = agora - antes; antes = agora; passo(dt); comp.render(dt);
    /* telemóvel fraco: baixa a resolução em vez de engasgar */
    if (!parado && real > 34 && real < 400) { if (++lento > 45 && dpr > 1) { dpr = Math.max(1, dpr * .75); lento = 0; medir(); } } else lento = Math.max(0, lento - 1);
    if (!parado) acorda();
  }
  function acorda() { if (!anim && visivel && !document.hidden) anim = requestAnimationFrame(quadro); }
  /* sem animações: resolve tudo de uma vez e desenha uma imagem parada */
  function parada() { if (parado) { for (let i = 0; i < 40; i++) passo(.05); acorda(); } }
  new IntersectionObserver(l => { visivel = l[0].isIntersecting; antes = 0; acorda(); }).observe(tela);
  document.addEventListener("visibilitychange", () => { antes = 0; acorda(); });
  const aponta = e => { const b = tela.getBoundingClientRect(), v = vaga.getBoundingClientRect(); m2.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height * 2 - 1)); return { x: (e.clientX - v.left - v.width / 2) / (v.width / 2), y: -(e.clientY - v.top - v.height / 2) / (v.height / 2) }; };
  if (!parado && matchMedia("(hover:hover)").matches) { addEventListener("pointermove", e => { rato = aponta(e); rato.x = Math.max(-1.6, Math.min(1.6, rato.x)); rato.y = Math.max(-1.4, Math.min(1.4, rato.y)); }, { passive: true }); document.documentElement.addEventListener("pointerleave", () => { rato = null; }); }
  vaga.addEventListener("pointerdown", e => { arrasto = { x: e.clientX, y: e.clientY, rx: rotA.x, ry: rotA.y, m: 0 }; try { vaga.setPointerCapture(e.pointerId); } catch (_) {} });
  vaga.addEventListener("pointermove", e => { if (!arrasto) return; const dx = e.clientX - arrasto.x, dy = e.clientY - arrasto.y; arrasto.m = Math.max(arrasto.m, Math.hypot(dx, dy)); rotA.y = arrasto.ry + dx * .006; if (e.pointerType !== "touch") rotA.x = Math.max(-.7, Math.min(.9, arrasto.rx + dy * .005)); parada(); });
  vaga.addEventListener("pointerup", e => { const a = arrasto; arrasto = null; if (!a || a.m > 7) return; aponta(e); ray.setFromCamera(m2, cam); const h = ray.intersectObjects(alvos, false)[0]; aoTocar(h ? h.object.userData.id : null); });
  vaga.addEventListener("pointercancel", () => { arrasto = null; });
  medir();
  return {
    dados(D, estado) {
      geral = estado; velho = estado === "duvida"; if (!D) return parada();
      const S = D.itens.filter(i => i.tipo === "site"), A = D.itens.filter(i => i.tipo === "app"), k = [...S, ...A].map(i => i.id).join("|");
      if (k !== this.k) { limpa(); this.k = k; aneis = S.map((s, i) => fazAnel(s.id, i, S.length)); placas = A.map((s, i) => fazPlaca(s.id, i, A.length)); }
      S.forEach((s, j) => { const a = aneis[j], h = (s.hist || []).slice(-N), ini = N - h.length, max = Math.max(400, ...h); a.ok = s.ok; for (let i = 0; i < N; i++) { const x = i < ini ? null : h[i - ini]; a.est[i] = x === null ? 0 : x < 0 ? 2 : 1; a.alvo[i] = x === null ? 0 : x < 0 ? .15 : .03 + .13 * Math.sqrt(x / max); } });
      A.forEach((s, j) => { const p = placas[j]; p.ok = s.ok && s.assinada; p.sinal.geometry = p.ok ? gCerto : gErrado; });
      if (this.v !== D.agora) { this.v = D.agora; U.onda.value = parado ? 9 : -.2; } sujo = 3; parada(); acorda();
    },
    escolher(id) { escolhido = id; sujo = 3; parada(); acorda(); },
    lanca, _teste(s) { visivel = false; for (let i = 0; i < Math.round(s * 30); i++) passo(1 / 30); comp.render(.03); }, _pinta() { comp.render(.03); }
  };
}
