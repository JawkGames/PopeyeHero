// Bake the same lit clay sculpts used by the game in small sets, at native size.
const browser = require('./browser.cjs'),
  fs = require('fs'),
  sharp = require('sharp');
const sets = [
  'coin star heart gem shield bolt',
  'boot magnet clover fist spinach bomb',
  'cannon harpoon boomerang bubble ice fire',
  'anchor compass clock skull fish wave',
  'wheel lock chest trophy book map',
  'app',
  'parallel dual burstfire fan rear cross',
  'firebrand frostbite stormshot venom splash seek',
  'heavy range leech breaker evolve nova',
  'ember siphon shatter precision reserve',
];
browser(async (p, u) => {
  await p.goto(u + '/lib/THREE-LICENSE.txt');
  await p.evaluate(async () => {
    const T = await import('/lib/three.module.js'),
      { group, part, ball, drum, ring, cord, anchor, makeHero } = await import('/js/hero.js');
    const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }),
      s = new T.Scene(),
      c = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
    let base = group(s),
      pi = Math.PI,
      gold = 0xffb412,
      sun = 0xffe44a,
      red = 0xff323a,
      pink = 0xff6376,
      sea = 0x00ced5,
      blue = 0x1670d8,
      milk = 0xfff6d8,
      navy = 0x172d5b,
      wood = 0xab502b,
      green = 0x37c843;
    s.add(new T.HemisphereLight(0xfffaff, 0xffcfcc, 1.6));
    for (let [x, y, z, a, col] of [
      [-3, 6, 4, 2.05, 0xffedd6],
      [2, 0, 3, 0.75, 0xc4e7ff],
      [3, 5, -3, 3.5, 0xffefd7],
    ]) {
      let l = new T.DirectionalLight(col, a);
      s.add(l);
      l.position.set(x, y, z);
    }
    c.position.z = 10;
    function shape(g, col, points, bevel = 0.07, z = 0, thick = 0.14) {
      let sh = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
      return part(
        g,
        new T.ExtrudeGeometry(sh, { depth: thick, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 6 }),
        col,
        0,
        0,
        z,
      );
    }
    function disc(g, col, x, y, z, r, h = 0.16) {
      let a = drum(g, col, x, y, z, r, r, h, 48);
      a.rotation.x = pi / 2;
      return a;
    }
    function star(g, col, r, z) {
      shape(
        g,
        col,
        Array.from({ length: 10 }, (_, i) => [
          Math.sin((i * pi) / 5) * r * (i % 2 ? 0.55 : 1),
          Math.cos((i * pi) / 5) * r * (i % 2 ? 0.55 : 1),
        ]),
        r * 0.105,
        z,
        r * 0.18,
      );
    }
    function sphere(g, col, x, y, z, r) {
      ball(g, col, x, y, z, r, r, r, 40);
      ball(g, milk, x - 0.28 * r, y + 0.52 * r, z + 0.792 * r, 0.105 * r, 0.205 * r, 0.047 * r).rotation.z = -0.55;
    }
    window.renderIcon = async (name) => {
      base.clear();
      s.background = null;
      let g = group(base);
      g.rotation.set(0.21, -0.29, -0.1);
      if (name === 'app') {
        let hero = await makeHero();
        g.add(hero);
        hero.userData.pose(0, 0, false, 0, false, true);
        g.rotation.set(0.065, -0.21, -0.09);
        s.background = new T.Color(0x0eafe9);
        for (let i = 0; i < 24; i++) {
          let h = group(base, 0, 2, -3);
          h.rotation.z = (i * pi) / 12;
          shape(
            h,
            i % 2 ? 0x0d99e5 : 0x1abced,
            [
              [0, 0],
              [-0.7, 5],
              [0.7, 5],
            ],
            0.001,
          );
        }
        for (let i = 0; i < 12; i++) ball(base, 0xfff4dd, Math.cos(i) * 1.55, 0.92 + Math.sin(i) * 0.36, -2, 0.54);
        star(group(base, -0.91, 3.36, -1), sun, 0.19, 0);
        star(group(base, 1, 2.96, -1), sun, 0.21, 0);
        c.position.set(0.19, 2.745, 10);
        c.zoom = 0.886;
        c.updateProjectionMatrix();
      } else if (name === 'coin' || name === 'clock' || name === 'compass' || name === 'wheel') {
        disc(g, wood, 0, 0, 0, 0.8, 0.24);
        ring(g, gold, 0, 0, 0.105, 0.735, 0.102);
        disc(g, name === 'coin' ? gold : name === 'compass' ? blue : milk, 0, 0, 0.116, 0.676, 0.055);
        if (name === 'coin') {
          star(g, sun, 0.48, 0.157);
          ring(g, sun, 0, 0, 0.149, 0.619, 0.023);
        } else if (name === 'wheel') {
          disc(g, navy, 0, 0, 0.16, 0.61, 0.03);
          for (let i = 0; i < 8; i++) {
            let h = group(g);
            h.rotation.z = (i * pi) / 4;
            drum(h, wood, 0, 0.566, 0.217, 0.083, 0.065, 1.02);
            ball(h, gold, 0, 1.08, 0.22, 0.093);
          }
          disc(g, gold, 0, 0, 0.23, 0.26);
          disc(g, wood, 0, 0, 0.32, 0.15);
        } else {
          for (let i = 0; i < 12; i++)
            ball(
              g,
              name === 'clock' ? navy : milk,
              Math.cos((i * pi) / 6) * 0.54,
              Math.sin((i * pi) / 6) * 0.54,
              0.153,
              0.045,
            );
          if (name === 'compass')
            for (let i = 0; i < 2; i++) {
              let h = group(g);
              h.rotation.z = -0.55 + i * pi;
              shape(
                h,
                i ? milk : red,
                [
                  [-0.13, 0],
                  [0, 0.54],
                  [0.13, 0],
                ],
                0.02,
                0.169,
                0.04,
              );
            }
          else {
            cord(g, navy, 0.052, [0, 0.39, 0.184], [0, 0, 0.184], [0.32, -0.13, 0.184]);
            drum(g, wood, 0, 0.846, 0, 0.149, 0.149, 0.165);
          }
          ball(g, red, 0, 0, 0.25, 0.108);
        }
      } else if (name === 'star') star(g, gold, 0.85, 0);
      else if (['parallel','dual','burstfire','fan','rear','cross','firebrand','frostbite','stormshot','venom','splash','seek','heavy','range','leech','breaker','evolve','nova','ember','siphon','shatter','precision','reserve'].includes(name)) {
        const projectile=(x,y,z=0,angle=0,color=gold,scale=1) => {
          const h=group(g,x,y,z); h.rotation.z=angle; h.scale.setScalar(scale);
          drum(h,color,0,-0.04,0,0.19,0.22,0.60,24);
          ball(h,color,0,0.24,0,0.19,0.29,0.19,24);
          ring(h,navy,0,-0.29,0,0.213,0.035).rotation.x=pi/2;
          ball(h,sun,-0.075,0.17,0.15,0.043,0.15,0.035);
        };
        const arrow=(h,col,angle=0,scale=1) => {
          let a=group(h); a.rotation.z=angle; a.scale.setScalar(scale);
          shape(a,col,[[0,0.92],[-0.36,0.45],[-0.15,0.45],[-0.15,-0.68],[0.15,-0.68],[0.15,0.45],[0.36,0.45]],0.05);
        };
        const flame=(h,col=red) => {
          shape(h,col,[[-0.55,-0.63],[-0.73,-0.12],[-0.38,0.42],[-0.21,0.08],[-0.02,0.92],[0.44,0.42],[0.74,-0.12],[0.51,-0.64],[0,-0.82]],0.06);
          const q=group(h,0,-0.12,0.16);q.scale.setScalar(.53);
          shape(q,sun,[[-0.48,-0.55],[-0.52,0.03],[0.03,0.8],[0.47,0.1],[0.5,-0.5],[0,-0.72]],0.05);
        };
        const snow=(h,col=sea) => {
          for(let i=0;i<6;i++){
            const a=group(h);a.rotation.z=i*pi/3;
            cord(a,col,0.083,[0,0,0],[0,0.78,0]);
            cord(a,milk,0.045,[0,0.51,0],[0.23,0.69,0]);
            cord(a,milk,0.045,[0,0.51,0],[-0.23,0.69,0]);
          }
          ball(h,0x8eefff,0,0,0.10,0.21);
        };
        const bolt=(h,col=sun)=>shape(h,col,[[.27,.83],[-.48,-.01],[-.07,-.01],[-.31,-.82],[.55,.15],[.10,.15]],.045);
        switch(name) {
          case 'parallel': projectile(-.34,0,0,0,gold,1.30); projectile(.34,0,0,0,sea,1.30); break;
          case 'dual': {
            for(const sign of [-1,1]){let q=group(g,sign*.38,-.04,0);q.rotation.z=sign*.32; ball(q,navy,0,.22,0,.28,.43,.20);drum(q,gold,0,.70,0,.22,.22,.20);disc(q,milk,0,.72,.13,.13,.04);ball(q,wood,0,-.31,0,.15,.26,.16); } break;
          }
          case 'burstfire': for(let i=0;i<3;i++) projectile(-.53+i*.50,-.32+i*.33,i*.08,-.55,gold,.84); break;
          case 'fan': for(let i=-1;i<=1;i++) projectile(i*.49,Math.abs(i)*-.15,0,-i*.48,i===0?gold:sea,1.18); break;
          case 'rear': arrow(group(g,-.31,0),sea,0,.85);arrow(group(g,.31,0),red,pi,.85); break;
          case 'cross': for(let i=0;i<4;i++)arrow(group(g,Math.sin(i*pi/2)*.32,Math.cos(i*pi/2)*.32,0),i%2?sea:gold,i*pi/2,.62);break;
          case 'firebrand': flame(group(g,0,0,-.1)); projectile(0,-.11,.29,-.25,gold,.91); break;
          case 'frostbite': snow(group(g,0,.02,-.07)); projectile(0,-.05,.23,.42,0x8eeaff,.82); break;
          case 'stormshot': for(let i of [-1,1]){let a=group(g,i*.37,.06,0);a.rotation.z=i*.19;a.scale.setScalar(.67);bolt(a,i>0?sea:gold);} projectile(0,-.1,.21,.14,gold,.94);break;
          case 'venom': ball(g,green,0,-.19,0,.53,.56,.42);drum(g,wood,0,.55,0,.16,.22,.32); for(let i=0;i<3;i++)ball(g,0xa5ff5e,(i-1)*.23,-.20+i*.13,.40,.10); projectile(.4,-.44,.29,.48,green,.70);break;
          case 'splash': star(g,red,.9,0);star(g,sun,.66,.14);ball(g,navy,0,0,.27,.32); break;
          case 'seek': ring(g,sea,0,0,0,.61,.10);for(let i=0;i<4;i++){const a=group(g);a.rotation.z=i*pi/2;cord(a,milk,.06,[0,.81,0],[0,.39,0]);}projectile(0,0,.17,.53,gold,.85);break;
          case 'heavy': projectile(0,0,0,-.30,0x556d9c,1.95);ring(g,gold,0,-.43,.17,.53,.07);break;
          case 'range': projectile(.08,.25,.12,-.32,gold,1.12);for(let i=-1;i<=1;i++)cord(g,sea,.04,[-.54+i*.17,-.76,0],[-.13+i*.17,.03,0]);break;
          case 'leech': shape(g,red,[[-.75,.20],[-.62,.61],[-.26,.66],[0,.38],[.26,.66],[.62,.61],[.75,.20],[0,-.77]],.10);projectile(.05,.00,.25,-.42,gold,.90);break;
          case 'breaker': shape(g,navy,[[-.66,.59],[.67,.59],[.51,-.38],[0,-.73],[-.51,-.38]],.075);bolt(group(g,0,0,.23),gold);break;
          case 'evolve': for(let i=-1;i<=1;i++)projectile(i*.38,-Math.abs(i)*.17,.02,-i*.15,i?sea:gold,1.10);star(g,sun,.34,.50);break;
          case 'nova': ring(g,sea,0,0,0,.72,.085);snow(group(g));break;
          case 'ember': flame(g);for(let i=-1;i<=1;i++)ball(g,i?red:sun,i*.47,-.68,.13,.13);break;
          case 'siphon': for(let i=0;i<3;i++){let a=group(g);a.rotation.z=i*2*pi/3;ring(a,i===1?sea:0x9464f3,0,0,0,.65-i*.12,.09,pi*1.35);}ball(g,navy,0,0,.19,.19);break;
          case 'shatter': snow(group(g,0,0,-.09));for(let i=0;i<3;i++) {let q=group(g,(i-1)*.43,.08+(i%2)*.24,.19);shape(q,0x99edff,[[-.15,-.22],[.05,.38],[.18,-.08]],.045);}break;
          case 'precision': for(let [r,col] of [[.81,red],[.56,milk],[.29,red]])disc(g,col,0,0,.1+(1-r)*.10,r,.04);projectile(0,0,.32,-.88,gold,1);break;
          case 'reserve': drum(g,green,-.26,-.09,0,.44,.44,.91,30);ring(g,milk,-.26,.36,0,.43,.045).rotation.x=pi/2;for(let i=-1;i<=1;i++)ball(g,0x93d940,-.26+i*.21,.51,0,.17,.30,.16);shape(group(g,.46,-.04,.24),gold,[[-.13,.33],[.13,.33],[.13,.13],[.33,.13],[.33,-.13],[.13,-.13],[.13,-.33],[-.13,-.33],[-.13,-.13],[-.33,-.13],[-.33,.13],[-.13,.13]],.045);break;
        }
      }
      else if (name === 'heart' || name === 'clover') {
        let n = name === 'heart' ? 1 : 4;
        for (let i = 0; i < n; i++) {
          let h = group(g);
          h.rotation.z = (i * pi) / 2;
          if (n > 1) {
            h.scale.setScalar(0.57);
            h.position.set(-Math.sin(h.rotation.z) * 0.654, Math.cos(h.rotation.z) * 0.654, 0);
          }
          let pts = [];
          for (let j = 0; j < 64; j++) {
            let t = (j * pi) / 32;
            pts.push([
              0.045 * 16 * Math.sin(t) ** 3,
              0.045 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)),
            ]);
          }
          shape(h, n === 1 ? red : green, pts, 0.082);
          ball(h, n === 1 ? pink : 0x8dfd4c, -0.434, 0.389, 0.219, 0.162, 0.075, 0.046).rotation.z = 0.63;
        }
        if (n > 1) ball(g, sun, 0, 0, 0.16, 0.202);
      } else if (name === 'gem') {
        let a = drum(g, sea, 0, -0.25, 0, 0.84, 0.01, 0.9, 7),
          b = drum(g, 0x58ffef, 0, 0.39, 0, 0.49, 0.84, 0.38, 7);
        a.material.flatShading = b.material.flatShading = true;
      } else if (name === 'shield') {
        for (let [r, col, z] of [
          [1, gold, 0],
          [0.82, blue, 0.2],
        ]) {
          let h = group(g, 0, 0, z);
          h.scale.setScalar(r);
          shape(
            h,
            col,
            [
              [-0.67, 0.52],
              [0, 0.77],
              [0.67, 0.52],
              [0.58, -0.28],
              [0, -0.8],
              [-0.58, -0.28],
            ],
            0.072,
          );
        }
        star(g, sun, 0.325, 0.437);
      } else if (name === 'bolt')
        shape(
          g,
          gold,
          [
            [0.35, 0.86],
            [-0.58, -0.07],
            [-0.1, -0.07],
            [-0.31, -0.85],
            [0.55, 0.15],
            [0.07, 0.15],
          ],
          0.05,
        );
      else if (name === 'magnet') {
        g.rotation.z = -0.7;
        ring(g, red, 0, 0, 0, 0.51, 0.226, pi).rotation.z = pi;
        for (let i of [-1, 1]) {
          drum(g, red, i * 0.51, 0.197, 0, 0.226, 0.226, 0.4);
          drum(g, milk, i * 0.51, 0.555, 0, 0.227, 0.227, 0.34);
        }
      } else if (name === 'boot') {
        ball(g, navy, 0, -0.55, 0, 0.91, 0.234, 0.434);
        ball(g, red, 0, -0.354, 0, 0.905, 0.338, 0.452);
        drum(g, red, -0.32, 0.087, 0, 0.461, 0.447, 0.87);
        ring(g, milk, -0.32, 0.51, 0, 0.453, 0.117).rotation.x = pi / 2;
        star(group(g, -0.25, 0.056, 0.393), gold, 0.22, 0);
      } else if (name === 'fist') {
        ball(g, red, 0, 0.07, 0, 0.74, 0.706, 0.512, 32);
        for (let i = 0; i < 4; i++) ball(g, red, (i - 1.5) * 0.351, 0.353, 0.241, 0.209, 0.394, 0.282);
        ball(g, pink, -0.416, -0.065, 0.476, 0.46, 0.237, 0.231).rotation.z = 0.28;
        drum(g, navy, 0, -0.58, 0, 0.519, 0.545, 0.31);
        ring(g, gold, 0, -0.686, 0, 0.518, 0.07).rotation.x = pi / 2;
      } else if (name === 'spinach') {
        g.rotation.z = 0.24;
        drum(g, 0x15965a, 0, -0.19, 0, 0.656, 0.656, 1.06);
        for (let y of [-0.73, 0.343]) ring(g, milk, 0, y, 0, 0.645, 0.067).rotation.x = pi / 2;
        for (let i of [-1, 0, 1])
          ball(g, i ? green : 0x9ce534, i * 0.32, 0.5, 0, 0.237, 0.525, 0.219).rotation.z = -i * 0.66;
        disc(g, sun, 0, -0.18, 0.64, 0.395, 0.07);
        ball(g, green, 0, -0.18, 0.691, 0.141, 0.277, 0.073).rotation.z = -0.6;
      } else if (name === 'bomb') {
        g.rotation.z = -0.42;
        sphere(g, navy, 0, -0.152, 0, 0.63);
        drum(g, gold, 0, 0.451, 0, 0.2, 0.24, 0.213);
        cord(g, wood, 0.066, [0, 0.52, 0], [0.05, 0.84, 0], [0.361, 0.904, 0]);
        star(group(g, 0.389, 0.91, 0), gold, 0.252, 0);
      } else if (name === 'cannon') {
        g.rotation.y = -0.73;
        let h = group(g, 0, 0, 0);
        h.rotation.x = 0.95;
        ball(h, navy, 0, -0.406, 0, 0.528);
        drum(h, navy, 0, 0.105, 0, 0.437, 0.534, 1.03);
        ring(h, gold, 0, 0.618, 0, 0.433, 0.097).rotation.x = pi / 2;
        drum(h, 0x080a20, 0, 0.64, 0, 0.339, 0.336, 0.046);
        for (let j of [-1, 1]) {
          let k = group(g, j * 0.53, -0.442, -0.13);
          k.rotation.y = (j * pi) / 2;
          disc(k, wood, 0, 0, 0, 0.421);
          ring(k, gold, 0, 0, 0.053, 0.381, 0.05);
          disc(k, gold, 0, 0, 0.124, 0.154);
        }
      } else if (name === 'harpoon') {
        g.rotation.z = -0.68;
        drum(g, wood, 0, -0.31, 0, 0.094, 0.094, 1.47);
        for (let i = 0; i < 5; i++)
          ring(g, i === 4 ? red : gold, 0, -0.97 + 0.123 * i, 0, 0.092, 0.042).rotation.x = pi / 2;
        shape(
          g,
          sea,
          [
            [0, 1.06],
            [-0.424, 0.212],
            [0, 0.397],
            [0.424, 0.212],
          ],
          0.037,
          -0.1,
        );
        drum(g, milk, 0, 0.53, 0.13, 0.01, 0.057, 0.91);
      } else if (name === 'boomerang') {
        g.rotation.z = 0.482;
        shape(
          g,
          gold,
          [
            [-0.859, 0.56],
            [0.12, 0.12],
            [0.58, -0.862],
            [0.141, -0.685],
            [-0.227, -0.164],
            [-0.751, 0.186],
          ],
          0.1,
        );
        for (let i = 0; i < 2; i++)
          cord(
            g,
            red,
            0.046,
            [-0.62 + 0.19 * i, 0.526 - 0.094 * i, 0.24],
            [-0.496 + 0.19 * i, 0.094 - 0.091 * i, 0.24],
          );
      } else if (name === 'bubble') {
        sphere(g, sea, -0.23, -0.165, 0, 0.612);
        sphere(g, 0x64ccff, 0.411, 0.437, -0.19, 0.414);
        sphere(g, 0x4884fb, 0.56, -0.52, 0.1, 0.243);
      } else if (name === 'ice' || name === 'fire') {
        for (let i of [-1, 1, 0]) {
          let h = group(g, i * 0.359, i ? -0.191 : 0.03, i ? 0 : 0.271);
          h.rotation.z = -i * 0.5;
          if (name === 'fire') {
            ball(h, i ? red : gold, 0, -0.254, 0, 0.384, 0.484, 0.331);
            drum(h, i ? red : gold, 0, 0.177, 0, 0.01, 0.385, 0.95);
          } else {
            drum(h, i ? blue : sea, 0, -0.21, 0, 0.342, 0.165, 0.99, 5);
            drum(h, 0x98faff, 0, 0.558, 0, 0.01, 0.342, 0.57, 5);
          }
        }
      } else if (name === 'anchor') anchor(g, blue);
      else if (name === 'skull') {
        ball(g, milk, 0, 0.144, 0, 0.809, 0.733, 0.537, 32);
        for (let i of [-1, 1]) ball(g, navy, i * 0.315, 0.106, 0.479, 0.222, 0.251, 0.101);
        for (let i of [-1, 0, 1]) ball(g, milk, i * 0.254, -0.533, 0.121, 0.154, 0.256, 0.203);
        ball(g, navy, 0, -0.194, 0.475, 0.079, 0.104, 0.053);
      } else if (name === 'fish') {
        ball(g, 0xff7d22, -0.169, 0, 0, 0.741, 0.61, 0.489, 32);
        ball(g, red, 0.01, 0.536, 0, 0.324, 0.18, 0.115);
        ball(g, red, 0.06, -0.088, 0.479, 0.292, 0.199, 0.077);
        shape(
          g,
          gold,
          [
            [0.413, 0],
            [0.953, 0.331],
            [0.944, -0.336],
          ],
          0.061,
        );
        ball(g, milk, -0.508, 0.095, 0.426, 0.204);
        ball(g, navy, -0.551, 0.113, 0.573, 0.113);
      } else if (name === 'wave') {
        for (let i = 0; i < 3; i++)
          cord(
            g,
            [blue, sea, milk][i],
            0.139,
            [-0.788, i * 0.37 - 0.428, 0],
            [-0.448, i * 0.37 - 0.29, 0],
            [0.3, i * 0.37 - 0.54, 0],
            [0.78, i * 0.37 - 0.32, 0],
          );
      } else if (name === 'lock') {
        ring(g, navy, 0, 0.29, 0, 0.417, 0.147);
        shape(
          g,
          gold,
          [
            [-0.56, 0.216],
            [0.56, 0.216],
            [0.56, -0.638],
            [-0.56, -0.638],
          ],
          0.166,
        );
        ball(g, wood, 0, -0.139, 0.31, 0.171);
        drum(g, wood, 0, -0.33, 0.312, 0.078, 0.142, 0.306);
      } else if (name === 'chest' || name === 'book' || name === 'map') {
        let book = name === 'book',
          map = name === 'map';
        if (book) g.rotation.z = 0.2;
        for (let i = 0; i < 2; i++) {
          let h = group(g, i ? 0.385 : -0.385, 0, 0);
          if (map) h.rotation.y = i ? 0.42 : -0.42;
          shape(
            h,
            map ? milk : book ? blue : wood,
            [
              [-0.321, 0.59],
              [0.321, 0.59],
              [0.321, -0.59],
              [-0.321, -0.59],
            ],
            0.081,
            -0.31,
            0.56,
          );
          if (map) {
            cord(h, sea, 0.082, [-0.335, -0.36, 0.33], [0, 0.12, 0.33], [0.32, 0.398, 0.33]);
          }
        }
        if (book) {
          for (let i of [-1, 1])
            shape(
              g,
              milk,
              [
                [i * 0.055, 0.464],
                [i * 0.675, 0.542],
                [i * 0.675, -0.461],
                [i * 0.055, -0.547],
              ],
              0.029,
              0.331,
              0.07,
            );
          star(g, gold, 0.266, 0.423);
        } else if (map) {
          star(group(g, 0.276, 0.064, 0.492), red, 0.312, 0);
        } else {
          for (let j of [-1, 1]) drum(g, gold, 0.589 * j, 0, 0.316, 0.084, 0.084, 1.345);
          cord(g, navy, 0.065, [-0.782, 0.109, 0.363], [0.782, 0.109, 0.363]);
          disc(g, gold, 0, 0.035, 0.417, 0.221);
        }
      } else if (name === 'trophy') {
        for (let i of [-1, 1]) ring(g, gold, i * 0.57, 0.346, 0, 0.271, 0.079);
        drum(g, gold, 0, -0.378, 0, 0.098, 0.214, 0.641);
        drum(g, navy, 0, -0.726, 0, 0.455, 0.517, 0.226);
        ball(g, gold, 0, 0.24, 0, 0.599, 0.527, 0.599);
        drum(g, gold, 0, 0.508, 0, 0.65, 0.585, 0.433);
        ring(g, sun, 0, 0.722, 0, 0.63, 0.065).rotation.x = pi / 2;
        star(group(g, 0, 0.324, 0.617), sun, 0.262, 0);
      } else if (name.startsWith('mob')) {
        let a = (await import('/js/creatures.js')).makeEnemy(+name.slice(3));
        g.add(a);
        g.rotation.set(0.198, 0.41, 0);
      } else if (name.startsWith('land')) {
        let { makeIsland } = await import('/js/islands.js');
        let a = makeIsland(+name.slice(4));
        g.add(a);
        g.rotation.set(0.504, -0.28, 0);
        g.scale.setScalar(0.077);
        c.position.set(0, 0.1, 10);
        c.zoom = 1;
        c.updateProjectionMatrix();
      }
      if (name !== 'app' && !name.startsWith('land')) {
        let b = new T.Box3().setFromObject(g, true),
          size = b.getSize(new T.Vector3()),
          center = b.getCenter(new T.Vector3());
        c.zoom = 1.79 / Math.max(size.x, size.y);
        c.position.set(center.x, center.y, 10);
        c.updateProjectionMatrix();
      }
      let size = name === 'app' ? 1024 : name.startsWith('mob') ? 384 : 640;
      r.setSize(size, size);
      r.render(s, c);
      return r.domElement.toDataURL();
    };
  });
  for (let arg of process.argv.slice(2)) {
    let batch = sets[arg]?.split(' ') || arg.split(',');
    for (let n of batch) {
      let bytes = Buffer.from((await p.evaluate((x) => renderIcon(x), n)).split(',')[1], 'base64');
      let file = 'www/art/' + n;
      if (n === 'app') fs.writeFileSync(file + '.png', bytes);
      else
        await sharp(bytes)
          .webp({ quality: 89 })
          .toFile(file + '.webp');
    }
    console.log('Baked', arg);
  }
});
