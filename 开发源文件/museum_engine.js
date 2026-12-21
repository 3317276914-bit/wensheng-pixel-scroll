'use strict';
// Isometric Pixel-Locked G-Buffer + WebGL2 3D Voxel Raymarched Deferred Lighting & GI Engine
// Combines Whisper of the House's exact 2:1 isometric pixel-locked diorama craftsmanship
// with Kingdom: Two Crowns' luminous chiaroscuro, volumetric shafts, and jewel-toned materiality.
(function (global) {
  const CANVAS_W = 640;
  const CANVAS_H = 360;

  // Grand, breathing Shu Brocade Curio Museum Pavilion (1.8x floor area + soaring gallery ceiling height!)
  const ROOM_W = 184; // wx: 0..184 down-right (along right-back gallery wall wy = 0)
  const ROOM_D = 160; // wy: 0..160 down-left  (along left-back gallery wall  wx = 0)
  const ROOM_H = 96;  // wz: 0..96  soaring gallery height

  const VOL_OFFSET_X = 8;
  const VOL_OFFSET_Y = 8;
  const VOL_OFFSET_Z = 8;
  const VOL_W = 200; // wx in [-8, 191]
  const VOL_D = 176; // wy in [-8, 167]
  const VOL_H = 112; // wz in [-8, 103]

  const C_VOL_W = Math.ceil(VOL_W / 2); // 100
  const C_VOL_D = Math.ceil(VOL_D / 2); // 88
  const C_VOL_H = Math.ceil(VOL_H / 2); // 56

  // Centered cleanly between top header bar and sleek bottom exhibit dock with generous starry breathing room
  const ORIGIN_X = 308;
  const ORIGIN_Y = 128;

  // Tall twin-bay carved Shu lattice museum viewing window
  const WINDOW_BOUNDS = { x0: 34, x1: 102, z0: 28, z1: 82 };

  const MAT = {
    EMPTY:    0,
    MATTE:    1, // warm silk plaster, nanmu wood, brocade fabrics
    GLASS:    2, // recessed lattice window (dynamic Kunlun sky/moon/stars/rain)
    SHELL:    3, // exterior cutaway antique walnut frame
    EMISSIVE: 4, // lanterns, hearth embers, reading lamp, glowing plaques
    GLOSSY:   5, // polished floorboards, brass filigree, vitrine glass, glazed ceramic dye jars
  };

  const NORM = {
    TOP:    [0, 0, 1],
    BOTTOM: [0, 0, -1],
    LEFT:   [0, 1, 0], // faces down-left (+Y)
    RIGHT:  [1, 0, 0], // faces down-right (+X)
  };

  function worldToScreen(wx, wy, wz) {
    return [
      ORIGIN_X + Math.round(wx - wy),
      ORIGIN_Y + Math.floor((wx + wy) / 2) - Math.round(wz),
    ];
  }

  function isoDepth(wx, wy, wz) {
    return wx + wy + wz;
  }

  function clampN(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function hexRgb(hex) {
    const n = typeof hex === 'string' ? parseInt(hex.replace('#', ''), 16) : hex;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function mixRgb(a, b, t) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t),
    ];
  }

  // Artist hue-shifted shading: shadows drift toward deep velvet plum, highlights toward warm candlelight cream
  function hueShift(rgb, delta) {
    if (delta >= 0) return mixRgb(rgb, [255, 243, 212], clampN(delta, 0, 1));
    return mixRgb(rgb, [38, 22, 42], clampN(-delta, 0, 1));
  }

  function normalize3(x, y, z) {
    const l = Math.hypot(x, y, z) || 1;
    return [x / l, y / l, z / l];
  }

  function hash2(x, y) {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  // Curated Shu Brocade Curio Museum Palette (Whisper warmth + Kingdom jewel richness)
  const MPAL = {
    // Architectural cutaway shell (hand-rubbed dark nanmu frame)
    shellDark:    hexRgb('#2a1822'),
    shellMid:     hexRgb('#442830'),
    shellTop:     hexRgb('#663e3c'),
    shellBevel:   hexRgb('#a27058'),

    // Antique museum gallery plaster (warm linen-sand stone plaster, refined & calm)
    plasterHi:    hexRgb('#ece2cf'),
    plasterMid:   hexRgb('#dcd0ba'),
    plasterLo:    hexRgb('#c1b19a'),
    trimCream:    hexRgb('#f3ead8'),
    trimShadow:   hexRgb('#a89782'),

    // Honed warm stone-slate museum gallery flagstones (replaces residential wood floor!)
    floorHi:      hexRgb('#95877b'),
    floorMid:     hexRgb('#80736a'),
    floorLo:      hexRgb('#6b605b'),
    floorSeam:    hexRgb('#443c3d'),

    // Carved warm oak / golden nanmu (Laoguanshan drawloom, exhibition platform, lattice window)
    nanmuHi:      hexRgb('#d6985e'),
    nanmuMid:     hexRgb('#b47442'),
    nanmuLo:      hexRgb('#8b532f'),
    nanmuDark:    hexRgb('#5f3422'),

    // Deep Lacquered Mahogany / Walnut (museum vitrines, curator desk, brazier alcove)
    mahogHi:      hexRgb('#7d4638'),
    mahogMid:     hexRgb('#5e302a'),
    mahogLo:      hexRgb('#421f21'),
    mahogDark:    hexRgb('#2b141a'),

    // Burnished Antique Brass & Gold Leaf
    brassHi:      hexRgb('#ffe394'),
    brassMid:     hexRgb('#dfb052'),
    brassLo:      hexRgb('#a6782d'),

    // Five-Color Shu Brocade Jewels (青 / 绛 / 翠 / 姜黄 / 素白)
    hanBlueHi:    hexRgb('#3b6bd1'),
    hanBlueMid:   hexRgb('#1d4396'),
    hanBlueLo:    hexRgb('#122963'),

    crimsonHi:    hexRgb('#dc5a4a'),
    crimsonMid:   hexRgb('#b33630'),
    crimsonLo:    hexRgb('#7f2224'),

    jadeHi:       hexRgb('#7ab078'),
    jadeMid:      hexRgb('#4f8254'),
    jadeLo:       hexRgb('#32573d'),

    ochreHi:      hexRgb('#f2c05c'),
    ochreMid:     hexRgb('#cf9236'),
    ochreLo:      hexRgb('#9b6523'),

    ivoryHi:      hexRgb('#fff7e4'),
    ivoryMid:     hexRgb('#efe1c4'),
    ivoryLo:      hexRgb('#d1be9a'),

    // Additional Volume signature tones (celadon, plum, rain-slate, glass)
    celadonHi:    hexRgb('#6da8ad'),
    celadonMid:   hexRgb('#407680'),
    celadonLo:    hexRgb('#274e59'),
    blushHi:      hexRgb('#f2a5a0'),
    blushMid:     hexRgb('#d47676'),
    indigoHi:     hexRgb('#526a99'),
    indigoMid:    hexRgb('#2d3f69'),
    indigoLo:     hexRgb('#1b2645'),
    slateRain:    hexRgb('#7aa0b8'),
    glassTint:    hexRgb('#cde8f2'),
    glassSpec:    hexRgb('#f7fcff'),

    // Stone hearth, bronze brazier & glowing coals
    stoneHi:      hexRgb('#8e7f7c'),
    stoneMid:     hexRgb('#6b5e61'),
    stoneLo:      hexRgb('#4b414a'),
    bronzeHi:     hexRgb('#b5905a'),
    bronzeMid:    hexRgb('#7e6040'),
    bronzeLo:     hexRgb('#4b382b'),
    fireCore:     hexRgb('#fff6bd'),
    fireMid:      hexRgb('#ffaf42'),
    fireOuter:    hexRgb('#e3512b'),

    // Botanical leaves & calico museum cat
    leafHi:       hexRgb('#8cc26c'),
    leafMid:      hexRgb('#578f4e'),
    leafLo:       hexRgb('#36633c'),
    catCream:     hexRgb('#f7ebd8'),
    catShade:     hexRgb('#ded0b8'),
    catGinger:    hexRgb('#dd8242'),
    catDark:      hexRgb('#463232'),
    catPink:      hexRgb('#e89999'),
  };

  class MuseumGBuffer {
    constructor() {
      const px = CANVAS_W * CANVAS_H;
      this.w = CANVAS_W;
      this.h = CANVAS_H;
      this.albedo   = new Uint8Array(px * 4);
      this.normal   = new Uint8Array(px * 4); // RGB = (n*0.5+0.5)*255, A = objId
      this.worldPos = new Uint8Array(px * 4); // RGB = world+VOL_OFF, A = mat
      this.emissive = new Uint8Array(px * 4); // RGB = color, A = strength
      this.depth    = new Float32Array(px);
      this.objId    = new Uint16Array(px);
      this.partId   = new Uint16Array(px);
      this.partEdge = new Float32Array(4096);
      this._nextPart = 1;

      this.voxelOcc = new Uint8Array(VOL_W * VOL_D * VOL_H);
      this.voxelCol = new Uint8Array(C_VOL_W * C_VOL_D * C_VOL_H * 4);
      this._base = null;
      this.clear();
    }

    clear() {
      this.albedo.fill(0);
      this.normal.fill(0);
      this.worldPos.fill(0);
      this.emissive.fill(0);
      this.depth.fill(-1e9);
      this.objId.fill(0);
      this.partId.fill(0);
      this.partEdge.fill(0);
      this._nextPart = 1;
      this.voxelOcc.fill(0);
      this.voxelCol.fill(0);
    }

    allocPart(edgeWeight = 0.72) {
      const id = this._nextPart < 4095 ? this._nextPart++ : 4095;
      this.partEdge[id] = edgeWeight;
      return id;
    }

    saveBaseSnapshot() {
      this._base = {
        albedo:   new Uint8Array(this.albedo),
        normal:   new Uint8Array(this.normal),
        worldPos: new Uint8Array(this.worldPos),
        emissive: new Uint8Array(this.emissive),
        depth:    new Float32Array(this.depth),
        objId:    new Uint16Array(this.objId),
        partId:   new Uint16Array(this.partId),
        partEdge: new Float32Array(this.partEdge),
        nextPart: this._nextPart,
        voxelOcc: new Uint8Array(this.voxelOcc),
        voxelCol: new Uint8Array(this.voxelCol),
      };
    }

    restoreBaseSnapshot() {
      if (!this._base) return;
      this.albedo.set(this._base.albedo);
      this.normal.set(this._base.normal);
      this.worldPos.set(this._base.worldPos);
      this.emissive.set(this._base.emissive);
      this.depth.set(this._base.depth);
      this.objId.set(this._base.objId);
      this.partId.set(this._base.partId);
      this.partEdge.set(this._base.partEdge);
      this._nextPart = this._base.nextPart;
      this.voxelOcc.set(this._base.voxelOcc);
      this.voxelCol.set(this._base.voxelCol);
    }

    setVoxel(wx, wy, wz, occ = 255, rgb = null) {
      const vx = Math.round(wx) + VOL_OFFSET_X;
      const vy = Math.round(wy) + VOL_OFFSET_Y;
      const vz = Math.round(wz) + VOL_OFFSET_Z;
      if (vx < 0 || vx >= VOL_W || vy < 0 || vy >= VOL_D || vz < 0 || vz >= VOL_H) return;
      this.voxelOcc[vx + vy * VOL_W + vz * VOL_W * VOL_D] = occ;
      if (rgb) {
        const cIdx = ((vx >> 1) + (vy >> 1) * C_VOL_W + (vz >> 1) * C_VOL_W * C_VOL_D) * 4;
        this.voxelCol[cIdx]     = rgb[0];
        this.voxelCol[cIdx + 1] = rgb[1];
        this.voxelCol[cIdx + 2] = rgb[2];
        this.voxelCol[cIdx + 3] = occ;
      }
    }

    fillVoxelBox(x0, y0, z0, x1, y1, z1, occ = 255, rgb = null) {
      const ix0 = Math.max(0, Math.floor(x0) + VOL_OFFSET_X);
      const ix1 = Math.min(VOL_W - 1, Math.ceil(x1) + VOL_OFFSET_X);
      const iy0 = Math.max(0, Math.floor(y0) + VOL_OFFSET_Y);
      const iy1 = Math.min(VOL_D - 1, Math.ceil(y1) + VOL_OFFSET_Y);
      const iz0 = Math.max(0, Math.floor(z0) + VOL_OFFSET_Z);
      const iz1 = Math.min(VOL_H - 1, Math.ceil(z1) + VOL_OFFSET_Z);
      const strideZ = VOL_W * VOL_D;
      for (let z = iz0; z <= iz1; z++) {
        const zOff = z * strideZ;
        for (let y = iy0; y <= iy1; y++) {
          const yOff = zOff + y * VOL_W;
          for (let x = ix0; x <= ix1; x++) this.voxelOcc[yOff + x] = occ;
        }
      }
      if (rgb) {
        const cx0 = ix0 >> 1, cx1 = ix1 >> 1;
        const cy0 = iy0 >> 1, cy1 = iy1 >> 1;
        const cz0 = iz0 >> 1, cz1 = iz1 >> 1;
        const cStrideZ = C_VOL_W * C_VOL_D;
        for (let z = cz0; z <= cz1; z++) {
          const zOff = z * cStrideZ;
          for (let y = cy0; y <= cy1; y++) {
            const yOff = zOff + y * C_VOL_W;
            for (let x = cx0; x <= cx1; x++) {
              const cIdx = (yOff + x) * 4;
              this.voxelCol[cIdx]     = rgb[0];
              this.voxelCol[cIdx + 1] = rgb[1];
              this.voxelCol[cIdx + 2] = rgb[2];
              this.voxelCol[cIdx + 3] = occ;
            }
          }
        }
      }
    }

    plot(sx, sy, wx, wy, wz, rgb, norm, {
      mat = MAT.MATTE,
      emissive = null,
      emissiveStrength = 0,
      objId = 0,
      partId = 0,
      depthBias = 0,
      alpha = 1,
      writeDepth = true,
    } = {}) {
      const ix = sx | 0;
      const iy = sy | 0;
      if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return;
      const p = iy * this.w + ix;
      const d = isoDepth(wx, wy, wz) + depthBias;
      if (d < this.depth[p]) return;

      const i4 = p * 4;
      if (alpha < 1 && this.albedo[i4 + 3] > 0) {
        this.albedo[i4]     = Math.round(this.albedo[i4]     * (1 - alpha) + rgb[0] * alpha);
        this.albedo[i4 + 1] = Math.round(this.albedo[i4 + 1] * (1 - alpha) + rgb[1] * alpha);
        this.albedo[i4 + 2] = Math.round(this.albedo[i4 + 2] * (1 - alpha) + rgb[2] * alpha);
        this.albedo[i4 + 3] = 255;
      } else {
        this.albedo[i4]     = clampN(rgb[0], 0, 255);
        this.albedo[i4 + 1] = clampN(rgb[1], 0, 255);
        this.albedo[i4 + 2] = clampN(rgb[2], 0, 255);
        this.albedo[i4 + 3] = 255;
      }

      if (writeDepth) this.depth[p] = d;
      if (objId > 0 || alpha >= 0.99) this.objId[p] = objId;
      if (alpha >= 0.99) this.partId[p] = partId;

      if (alpha >= 0.99 || this.worldPos[i4 + 3] === 0) {
        this.normal[i4]     = clampN(Math.round((norm[0] * 0.5 + 0.5) * 255), 0, 255);
        this.normal[i4 + 1] = clampN(Math.round((norm[1] * 0.5 + 0.5) * 255), 0, 255);
        this.normal[i4 + 2] = clampN(Math.round((norm[2] * 0.5 + 0.5) * 255), 0, 255);
        this.normal[i4 + 3] = clampN(objId, 0, 255);

        this.worldPos[i4]     = clampN(Math.round(wx) + VOL_OFFSET_X, 0, 255);
        this.worldPos[i4 + 1] = clampN(Math.round(wy) + VOL_OFFSET_Y, 0, 255);
        this.worldPos[i4 + 2] = clampN(Math.round(wz) + VOL_OFFSET_Z, 0, 255);
        this.worldPos[i4 + 3] = mat;
      } else if (objId > 0) {
        this.normal[i4 + 3] = clampN(objId, 0, 255);
      }

      if (emissive && emissiveStrength > 0) {
        this.emissive[i4]     = clampN(emissive[0], 0, 255);
        this.emissive[i4 + 1] = clampN(emissive[1], 0, 255);
        this.emissive[i4 + 2] = clampN(emissive[2], 0, 255);
        this.emissive[i4 + 3] = clampN(Math.round(emissiveStrength * 255), 0, 255);
      } else if (alpha >= 0.99) {
        this.emissive[i4] = this.emissive[i4 + 1] = this.emissive[i4 + 2] = this.emissive[i4 + 3] = 0;
      }
    }

    drawTopFace(x0, y0, x1, y1, wz, colorFn, opts = {}) {
      const minSx = ORIGIN_X + Math.floor(x0 - y1) - 1;
      const maxSx = ORIGIN_X + Math.ceil(x1 - y0) + 1;
      const minSy = ORIGIN_Y + Math.floor((x0 + y0) / 2) - Math.ceil(wz) - 1;
      const maxSy = ORIGIN_Y + Math.ceil((x1 + y1) / 2) - Math.floor(wz) + 1;
      const norm = opts.norm || NORM.TOP;
      for (let sy = minSy; sy <= maxSy; sy++) {
        for (let sx = minSx; sx <= maxSx; sx++) {
          const u = sx - ORIGIN_X;
          const v = sy - ORIGIN_Y + Math.round(wz);
          const parity = ((u % 2) + 2) % 2;
          const sum = 2 * v + parity;
          const wx = (sum + u) / 2;
          const wy = (sum - u) / 2;
          if (wx < x0 || wx > x1 || wy < y0 || wy > y1) continue;
          const res = colorFn(wx, wy, wz, sx, sy);
          if (!res) continue;
          const rgb = Array.isArray(res) ? res : res.rgb;
          this.plot(sx, sy, wx, wy, wz, rgb, res.norm || norm, {
            ...opts,
            mat: res.mat !== undefined ? res.mat : opts.mat,
            emissive: res.emissive !== undefined ? res.emissive : opts.emissive,
            emissiveStrength: res.emissiveStrength !== undefined ? res.emissiveStrength : opts.emissiveStrength,
            alpha: res.alpha !== undefined ? res.alpha : opts.alpha,
          });
        }
      }
    }

    drawRightFace(wx, y0, z0, y1, z1, colorFn, opts = {}) {
      const norm = opts.norm || NORM.RIGHT;
      const iy0 = Math.floor(y0), iy1 = Math.ceil(y1);
      const iz0 = Math.floor(z0), iz1 = Math.ceil(z1);
      const rx = Math.round(wx);
      for (let wy = iy0; wy <= iy1; wy++) {
        const sx = ORIGIN_X + rx - wy;
        const baseSy = ORIGIN_Y + Math.floor((rx + wy) / 2);
        for (let wz = iz0; wz <= iz1; wz++) {
          const sy = baseSy - wz;
          const res = colorFn(wx, wy, wz, sx, sy);
          if (!res) continue;
          const rgb = Array.isArray(res) ? res : res.rgb;
          this.plot(sx, sy, rx, wy, wz, rgb, res.norm || norm, {
            ...opts,
            mat: res.mat !== undefined ? res.mat : opts.mat,
            emissive: res.emissive !== undefined ? res.emissive : opts.emissive,
            emissiveStrength: res.emissiveStrength !== undefined ? res.emissiveStrength : opts.emissiveStrength,
            alpha: res.alpha !== undefined ? res.alpha : opts.alpha,
          });
        }
      }
    }

    drawLeftFace(x0, wy, z0, x1, z1, colorFn, opts = {}) {
      const norm = opts.norm || NORM.LEFT;
      const ix0 = Math.floor(x0), ix1 = Math.ceil(x1);
      const iz0 = Math.floor(z0), iz1 = Math.ceil(z1);
      const ry = Math.round(wy);
      for (let wx = ix0; wx <= ix1; wx++) {
        const sx = ORIGIN_X + wx - ry;
        const baseSy = ORIGIN_Y + Math.floor((wx + ry) / 2);
        for (let wz = iz0; wz <= iz1; wz++) {
          const sy = baseSy - wz;
          const res = colorFn(wx, wy, wz, sx, sy);
          if (!res) continue;
          const rgb = Array.isArray(res) ? res : res.rgb;
          this.plot(sx, sy, wx, ry, wz, rgb, res.norm || norm, {
            ...opts,
            mat: res.mat !== undefined ? res.mat : opts.mat,
            emissive: res.emissive !== undefined ? res.emissive : opts.emissive,
            emissiveStrength: res.emissiveStrength !== undefined ? res.emissiveStrength : opts.emissiveStrength,
            alpha: res.alpha !== undefined ? res.alpha : opts.alpha,
          });
        }
      }
    }

    drawIsoBox(x0, y0, z0, x1, y1, z1, {
      topColor,
      leftColor,
      rightColor,
      bevel = true,
      bevelStrength = 0.24,
      seamDarken = 0.20,
      texFn = null,
      mat = MAT.MATTE,
      emissive = null,
      emissiveStrength = 0,
      objId = 0,
      outline = 0.72,
      castShadow = true,
      voxelOcc = 255,
      depthBias = 0,
    }) {
      const lc = leftColor  || hueShift(topColor, -0.17);
      const rc = rightColor || hueShift(topColor, -0.30);
      const partId = outline > 0 ? this.allocPart(outline) : 0;

      this.drawTopFace(x0, y0, x1, y1, z1, (wx, wy, wz) => {
        let c = topColor;
        if (texFn) c = texFn('top', wx, wy, wz, c);
        if (bevel && (wx >= x1 - 0.5 || wy >= y1 - 0.5)) c = hueShift(c, bevelStrength);
        else if (bevel && (wx <= x0 + 0.5 || wy <= y0 + 0.5)) c = hueShift(c, -seamDarken * 0.45);
        return c;
      }, { mat, emissive, emissiveStrength, objId, partId, depthBias });

      this.drawLeftFace(x0, y1, z0, x1, z1, (wx, wy, wz) => {
        let c = lc;
        if (texFn) c = texFn('left', wx, wy, wz, c);
        if (bevel && wz === Math.round(z1)) c = hueShift(c, bevelStrength * 0.65);
        else if (bevel && wz === Math.round(z0)) c = hueShift(c, -seamDarken);
        else if (bevel && wx === Math.round(x1)) c = hueShift(c, 0.10);
        return c;
      }, { mat, emissive, emissiveStrength, objId, partId, depthBias });

      this.drawRightFace(x1, y0, z0, y1, z1, (wx, wy, wz) => {
        let c = rc;
        if (texFn) c = texFn('right', wx, wy, wz, c);
        if (bevel && wz === Math.round(z1)) c = hueShift(c, bevelStrength * 0.48);
        else if (bevel && wz === Math.round(z0)) c = hueShift(c, -seamDarken);
        return c;
      }, { mat, emissive, emissiveStrength, objId, partId, depthBias });

      if (castShadow && voxelOcc > 0) {
        this.fillVoxelBox(x0, y0, z0, x1, y1, z1, voxelOcc, topColor);
      }
    }

    drawIsoCylinder(cx, cy, z0, z1, rx, ry = rx, {
      topColor,
      sideColor,
      rimColor = null,
      taperTop = 1.0,
      hollowTop = false,
      hollowColor = null,
      mat = MAT.MATTE,
      emissive = null,
      emissiveStrength = 0,
      objId = 0,
      outline = 0.68,
      castShadow = true,
      voxelOcc = 255,
      texFn = null,
      depthBias = 0,
    }) {
      const sc = sideColor || hueShift(topColor, -0.17);
      const partId = outline > 0 ? this.allocPart(outline) : 0;
      const iz0 = Math.floor(z0), iz1 = Math.ceil(z1);
      const height = Math.max(1, iz1 - iz0);

      for (let wz = iz0; wz <= iz1; wz++) {
        const t = (wz - iz0) / height;
        const scale = 1 + (taperTop - 1) * t;
        const arx = Math.max(0.5, rx * scale);
        const ary = Math.max(0.5, ry * scale);
        const isTop = wz === iz1;
        this.drawTopFace(
          Math.floor(cx - arx - 1), Math.floor(cy - ary - 1),
          Math.ceil(cx + arx + 1), Math.ceil(cy + ary + 1),
          wz, (wx, wy) => {
            const dx = (wx - cx) / arx;
            const dy = (wy - cy) / ary;
            const r2 = dx * dx + dy * dy;
            if (r2 > 1.02) return null;
            if (isTop) {
              if (hollowTop && r2 < 0.62) return { rgb: hollowColor || hueShift(topColor, -0.35), norm: NORM.TOP };
              let c = (rimColor && r2 > 0.76) ? rimColor : topColor;
              if (!rimColor && r2 > 0.78 && (dx + dy) > 0) c = hueShift(c, 0.16);
              if (texFn) c = texFn('top', wx, wy, wz, c, dx, dy);
              return { rgb: c, norm: normalize3(dx * 0.2, dy * 0.2, 1.0) };
            }
            const n = normalize3(dx, dy, 0.22);
            let c = sc;
            if (dx + dy > 0.3) c = hueShift(c, 0.05);
            if (wz === iz0) c = hueShift(c, -0.14);
            if (texFn) c = texFn('side', wx, wy, wz, c, dx, dy);
            return { rgb: c, norm: n };
          }, { mat, emissive, emissiveStrength, objId, partId, depthBias }
        );
      }

      if (castShadow && voxelOcc > 0) {
        const maxR = Math.max(rx, ry) * Math.max(1, taperTop);
        for (let z = iz0; z <= iz1; z++) {
          const r = Math.max(1, maxR * (1 + (taperTop - 1) * ((z - iz0) / height)));
          for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) {
            for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) {
              if (dx * dx + dy * dy <= r * r) this.setVoxel(cx + dx, cy + dy, z, voxelOcc, topColor);
            }
          }
        }
      }
    }

    drawIsoEllipsoid(cx, cy, cz, rx, ry, rz, {
      color,
      mat = MAT.MATTE,
      emissive = null,
      emissiveStrength = 0,
      objId = 0,
      outline = 0.56,
      castShadow = true,
      voxelOcc = 255,
      texFn = null,
      depthBias = 0,
    }) {
      const partId = outline > 0 ? this.allocPart(outline) : 0;
      const zMin = Math.floor(cz - rz), zMax = Math.ceil(cz + rz);
      for (let wz = zMin; wz <= zMax; wz++) {
        const dz = (wz - cz) / Math.max(0.5, rz);
        const rem = 1 - dz * dz;
        if (rem < -0.02) continue;
        const rad = Math.sqrt(Math.max(0, rem));
        const arx = rx * rad, ary = ry * rad;
        this.drawTopFace(
          Math.floor(cx - arx - 1), Math.floor(cy - ary - 1),
          Math.ceil(cx + arx + 1), Math.ceil(cy + ary + 1),
          wz, (wx, wy) => {
            const dx = (wx - cx) / Math.max(0.5, rx);
            const dy = (wy - cy) / Math.max(0.5, ry);
            if (dx * dx + dy * dy + dz * dz > 1.05) return null;
            let c = color;
            if (dz > 0.45) c = hueShift(c, 0.10);
            else if (dz < -0.35) c = hueShift(c, -0.14);
            if (texFn) c = texFn(wx, wy, wz, c, dx, dy, dz);
            return { rgb: c, norm: normalize3(dx, dy, dz * 1.15 + 0.1) };
          }, { mat, emissive, emissiveStrength, objId, partId, depthBias }
        );
      }
      if (castShadow && voxelOcc > 0) {
        for (let z = zMin; z <= zMax; z++) {
          const dz = (z - cz) / Math.max(0.5, rz);
          for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
            const dy = (y - cy) / Math.max(0.5, ry);
            for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
              const dx = (x - cx) / Math.max(0.5, rx);
              if (dx * dx + dy * dy + dz * dz <= 1.0) this.setVoxel(x, y, z, voxelOcc, color);
            }
          }
        }
      }
    }

    // 3D world-space crisp Bresenham line (ideal for drawloom warp threads, heddle cords, struts, hanging lantern cords!)
    drawLine3D(x0, y0, z0, x1, y1, z1, rgb, opts = {}) {
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)) * 1.5));
      const norm = opts.norm || normalize3(0.45, 0.45, 0.78);
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const wx = x0 + (x1 - x0) * u;
        const wy = y0 + (y1 - y0) * u;
        const wz = z0 + (z1 - z0) * u;
        const [sx, sy] = worldToScreen(wx, wy, wz);
        this.plot(sx, sy, wx, wy, wz, rgb, norm, opts);
      }
    }

    drawSprite(wx, wy, wz, rows, legend, {
      anchorX = 0.5,
      anchorY = 1.0,
      norm = normalize3(0.45, 0.45, 0.75),
      mat = MAT.MATTE,
      emissiveLegend = null,
      objId = 0,
      depthBias = 0.35,
      flipX = false,
    } = {}) {
      const [bsx, bsy] = worldToScreen(wx, wy, wz);
      const h = rows.length, w = rows[0].length;
      const startX = Math.round(bsx - w * anchorX);
      const startY = Math.round(bsy - h * anchorY);
      for (let r = 0; r < h; r++) {
        const row = rows[r];
        for (let c = 0; c < w; c++) {
          const ch = row[flipX ? (w - 1 - c) : c];
          if (ch === '.' || ch === ' ') continue;
          const rgb = legend[ch];
          if (!rgb) continue;
          const emInfo = emissiveLegend && emissiveLegend[ch];
          this.plot(startX + c, startY + r, wx, wy, wz + Math.max(0, h - 1 - r), rgb, norm, {
            mat: emInfo ? MAT.EMISSIVE : mat,
            emissive: emInfo ? emInfo.slice(0, 3) : null,
            emissiveStrength: emInfo ? (emInfo[3] ?? 1) : 0,
            objId,
            depthBias,
          });
        }
      }
    }

    // Artist-grade Selective Outline (Sel-Out): warm espresso-plum edges without harsh black lines!
    applySelectiveOutlines() {
      const w = this.w, h = this.h;
      const src = new Uint8Array(this.albedo);
      const depth = this.depth, wp = this.worldPos, pidArr = this.partId, pEdge = this.partEdge;
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const p = y * w + x;
          const i4 = p * 4;
          const mat = wp[i4 + 3];
          if (mat === MAT.EMPTY || mat === MAT.GLASS || mat === MAT.EMISSIVE) continue;
          const pid = pidArr[p];
          const ew = pid > 0 ? pEdge[pid] : 0;
          const d = depth[p];
          let maxK = 0;
          const nb = [p + 1, p - 1, p + w, p - w];
          for (let ni = 0; ni < 4; ni++) {
            const np = nb[ni];
            if (wp[np * 4 + 3] === MAT.EMPTY) { maxK = Math.max(maxK, 0.74); continue; }
            if (ew <= 0) continue;
            if (pidArr[np] === pid) continue;
            const dz = d - depth[np];
            if (dz > 1.8) maxK = Math.max(maxK, 0.62 * ew);
            else if (dz > 0.2) maxK = Math.max(maxK, 0.34 * ew);
          }
          if (maxK > 0.04) {
            const dark = mixRgb([src[i4], src[i4 + 1], src[i4 + 2]], [38, 22, 34], Math.min(0.74, maxK));
            this.albedo[i4] = dark[0];
            this.albedo[i4 + 1] = dark[1];
            this.albedo[i4 + 2] = dark[2];
          }
        }
      }
    }
  }

  // ==================== WebGL2 Deferred 3D Voxel Renderer ====================
  const MAX_LIGHTS = 12;

  const FULLSCREEN_VS = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

  const LIGHTING_FS = `#version 300 es
precision highp float;
precision highp sampler3D;

in vec2 vUv;
layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outBright;

uniform sampler2D uAlbedo;
uniform sampler2D uNormal;
uniform sampler2D uWorldPos;
uniform sampler2D uEmissive;
uniform sampler3D uVoxelOcc;
uniform sampler3D uVoxelCol;

uniform float uTime;
uniform float uMood;        // 0=starry night, 1=golden dusk, 2=chengdu rain night, 3=morning sun
uniform float uRain;
uniform float uHoverObjId;

uniform vec3  uSunDir;
uniform vec3  uSunColor;
uniform float uSunIntensity;
uniform float uBeamIntensity;

uniform vec3  uAmbientColor;
uniform vec3  uShadowTint;
uniform vec3  uBgTop;
uniform vec3  uBgBot;

uniform int   uLightCount;
uniform vec4  uLightPos[${MAX_LIGHTS}];
uniform vec4  uLightColor[${MAX_LIGHTS}];
uniform vec4  uLightFlags[${MAX_LIGHTS}];

const vec3 VOL_SIZE = vec3(${VOL_W}.0, ${VOL_D}.0, ${VOL_H}.0);
const vec3 VOL_OFF  = vec3(${VOL_OFFSET_X}.0, ${VOL_OFFSET_Y}.0, ${VOL_OFFSET_Z}.0);
const vec2 TEX_SIZE = vec2(${CANVAS_W}.0, ${CANVAS_H}.0);

float sampleOcc(vec3 vp) {
  vec3 uvw = (vp + 0.5) / VOL_SIZE;
  if (any(lessThan(uvw, vec3(0.0))) || any(greaterThan(uvw, vec3(1.0)))) return 0.0;
  return texture(uVoxelOcc, uvw).r;
}

vec4 sampleVolCol(vec3 vp) {
  vec3 uvw = (vp + 0.5) / VOL_SIZE;
  if (any(lessThan(uvw, vec3(0.0))) || any(greaterThan(uvw, vec3(1.0)))) return vec4(0.0);
  return texture(uVoxelCol, uvw);
}

float bayer4(ivec2 p) {
  int idx = (p.y & 3) * 4 + (p.x & 3);
  const float m[16] = float[](
     0.0,  8.0,  2.0, 10.0,
    12.0,  4.0, 14.0,  6.0,
     3.0, 11.0,  1.0,  9.0,
    15.0,  7.0, 13.0,  5.0
  );
  return (m[idx] + 0.5) / 16.0 - 0.5;
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float traceSunShadow(vec3 startVp, vec3 dir) {
  float trans = 1.0;
  float t = 1.8;
  for (int i = 0; i < 76; i++) {
    vec3 p = startVp + dir * t;
    if (p.y < 1.5 || p.z > float(${VOL_H - 2}) || p.x < 1.0 || p.x > float(${VOL_W - 2})) break;
    float occ = sampleOcc(p);
    if (occ > 0.05) {
      trans *= (1.0 - occ * 0.88);
      if (trans < 0.02) return 0.0;
    }
    t += 2.1;
  }
  return clamp(trans, 0.0, 1.0);
}

float tracePointShadow(vec3 startVp, vec3 lightVp) {
  vec3 delta = lightVp - startVp;
  float dist = length(delta);
  if (dist < 3.0) return 1.0;
  vec3 dir = delta / dist;
  float maxT = dist - 2.6;
  float stepLen = max(1.6, maxT / 28.0);
  float trans = 1.0;
  float t = 1.8;
  for (int i = 0; i < 29; i++) {
    if (t >= maxT) break;
    float occ = sampleOcc(startVp + dir * t);
    if (occ > 0.08) {
      trans *= (1.0 - occ * 0.80);
      if (trans < 0.04) return 0.0;
    }
    t += stepLen;
  }
  return clamp(trans, 0.0, 1.0);
}

// Kingdom: Two Crowns inspired luminous Kunlun night / Shu twilight window view (with 5 arching stars!)
vec3 renderOutdoorWindow(vec3 worldP, ivec2 pix) {
  float wx = worldP.x;
  float wz = worldP.z;
  float u = clamp((wx - ${WINDOW_BOUNDS.x0}.0) / float(${WINDOW_BOUNDS.x1 - WINDOW_BOUNDS.x0}), 0.0, 1.0);
  float v = clamp((wz - ${WINDOW_BOUNDS.z0}.0) / float(${WINDOW_BOUNDS.z1 - WINDOW_BOUNDS.z0}), 0.0, 1.0);

  vec3 skyTop, skyBot;
  if (uMood < 0.5) {
    // Starry Kunlun night (foreshadowing Volume 1!)
    skyTop = vec3(0.06, 0.09, 0.23);
    skyBot = vec3(0.32, 0.22, 0.40);
  } else if (uMood < 1.5) {
    // Golden Shu dusk
    skyTop = vec3(0.24, 0.18, 0.44);
    skyBot = vec3(0.98, 0.58, 0.34);
  } else if (uMood < 2.5) {
    // Chengdu misty night rain
    skyTop = vec3(0.10, 0.14, 0.26);
    skyBot = vec3(0.23, 0.30, 0.42);
  } else {
    // Soft morning dawn
    skyTop = vec3(0.40, 0.66, 0.90);
    skyBot = vec3(0.99, 0.91, 0.74);
  }

  float vStep = floor(v * 11.0) / 11.0;
  vec3 col = mix(skyBot, skyTop, vStep);

  // Warm pass horizon glow at center-bottom
  float passDist = length((vec2(u, v) - vec2(0.50, 0.26)) * vec2(1.4, 2.2));
  if (uMood < 0.5) col += vec3(0.52, 0.28, 0.18) * max(0.0, 1.0 - passDist) * 0.65;
  else if (uMood < 1.5) col += vec3(0.55, 0.34, 0.16) * max(0.0, 1.0 - passDist) * 0.75;

  // Five arching golden stars in Starry Night / Dusk!
  if (uMood < 1.5) {
    const vec2 STARS[5] = vec2[](
      vec2(0.18, 0.62), vec2(0.34, 0.73), vec2(0.50, 0.79), vec2(0.66, 0.73), vec2(0.82, 0.62)
    );
    for (int i = 0; i < 5; i++) {
      vec2 d = abs(vec2(u, v) - STARS[i]) * vec2(52.0, 41.0);
      float pulse = 0.72 + 0.28 * sin(uTime * 2.4 + float(i) * 1.25);
      if (d.x < 0.8 && d.y < 0.8) col = vec3(1.0, 0.96, 0.78);
      else if ((d.x < 2.4 && d.y < 0.8) || (d.y < 2.4 && d.x < 0.8)) col = mix(col, vec3(1.0, 0.84, 0.46), 0.72 * pulse);
    }
    vec2 sc = floor(vec2(wx, wz) * 0.5);
    float sh = hash12(sc);
    if (sh > 0.962 && v > 0.34) {
      col = mix(col, vec3(1.0, 0.94, 0.82), 0.5 + 0.5 * sin(uTime * 2.6 + sh * 80.0));
    }
  } else if (uMood > 2.5) {
    float dSun = length((vec2(u, v) - vec2(0.32, 0.76)) * vec2(1.2, 1.0));
    if (dSun < 0.13) col = vec3(1.0, 0.96, 0.82);
    else if (dSun < 0.26) col = mix(col, vec3(1.0, 0.86, 0.56), 0.42);
  }

  // Drifting pixel twilight clouds
  float cx = mod(wx + floor(uTime * (uRain > 0.5 ? 2.4 : 0.7)), 66.0);
  if (length(vec2((cx - 20.0) * 0.13, (wz - 57.0) * 0.28)) < 1.0 ||
      length(vec2((cx - 48.0) * 0.12, (wz - 50.0) * 0.26)) < 1.0) {
    vec3 cCol = (uMood < 0.5) ? vec3(0.24, 0.25, 0.44)
              : (uMood < 1.5) ? vec3(0.98, 0.72, 0.52)
              : (uMood < 2.5) ? vec3(0.21, 0.26, 0.38)
              : vec3(1.0, 0.98, 0.92);
    col = mix(col, cCol, 0.72);
  }

  // Distant Kunlun dual peaks & Shu eaves silhouette along bottom of window
  float leftPeak  = 0.33 - abs(u - 0.24) * 0.85;
  float rightPeak = 0.42 - abs(u - 0.74) * 0.92;
  float ridge = max(max(leftPeak, rightPeak), 0.18 + 0.04 * sin(floor(u * 18.0)));
  if (v < ridge) {
    vec3 sil = (uMood < 0.5) ? vec3(0.09, 0.11, 0.22)
             : (uMood < 1.5) ? vec3(0.24, 0.16, 0.30)
             : (uMood < 2.5) ? vec3(0.08, 0.11, 0.19)
             : vec3(0.32, 0.40, 0.54);
    col = sil;
    // Kingdom-style luminous snow/dawn ridge rim on the tall right peak!
    if (v > ridge - 0.035 && u > 0.58 && u < 0.88) {
      col = mix(col, (uMood < 1.5 ? vec3(0.98, 0.74, 0.52) : vec3(0.86, 0.90, 0.98)), 0.55);
    }
  }

  if (uRain > 0.05) {
    float rx = floor(wx + wz * 0.35);
    float ry = floor(wz + uTime * 44.0 + hash12(vec2(rx, 3.0)) * 50.0);
    if (hash12(vec2(rx, floor(ry / 7.0))) > 0.84 && mod(ry, 7.0) < 3.0) {
      col = mix(col, vec3(0.74, 0.86, 0.98), 0.60 * uRain);
    }
  }

  float gDiag = abs((u * 1.1 + v) - 1.05);
  if (gDiag < 0.04 || abs((u * 1.1 + v) - 1.18) < 0.02) col = mix(col, vec3(1.0, 0.97, 0.92), 0.14);
  return col;
}

vec3 renderBackdrop(vec2 uv, ivec2 pix) {
  vec3 col = mix(uBgBot, uBgTop, smoothstep(0.0, 1.0, uv.y));
  float d = length((uv - vec2(0.5, 0.50)) * vec2(1.4, 1.0));
  col += vec3(0.10, 0.06, 0.05) * (1.0 - smoothstep(0.0, 0.65, d));
  if (uMood < 2.5 && pix.x > 6 && pix.x < ${CANVAS_W - 6} && pix.y > 6 && pix.y < ${CANVAS_H - 6}) {
    vec2 cell = floor(vec2(pix) / 4.0);
    float h = hash12(cell);
    if (h > 0.986 && (pix.x % 4 == 0) && (pix.y % 4 == 0)) {
      float tw = 0.35 + 0.65 * sin(uTime * 1.8 + h * 100.0);
      col += vec3(0.52, 0.46, 0.56) * tw * 0.55;
    }
  }
  return col;
}

void main() {
  vec2 sampleUv = vec2(vUv.x, 1.0 - vUv.y);
  ivec2 pix = ivec2(sampleUv * TEX_SIZE);

  vec4 albTex = texelFetch(uAlbedo, pix, 0);
  vec4 nrmTex = texelFetch(uNormal, pix, 0);
  vec4 wldTex = texelFetch(uWorldPos, pix, 0);
  vec4 emsTex = texelFetch(uEmissive, pix, 0);

  int mat = int(floor(wldTex.a * 255.0 + 0.5));
  float objId = floor(nrmTex.a * 255.0 + 0.5);

  bool isHoverOutline = false;
  if (uHoverObjId > 0.5 && abs(objId - uHoverObjId) > 0.5) {
    float idL = floor(texelFetch(uNormal, clamp(pix + ivec2(-1, 0), ivec2(0), ivec2(TEX_SIZE) - 1), 0).a * 255.0 + 0.5);
    float idR = floor(texelFetch(uNormal, clamp(pix + ivec2( 1, 0), ivec2(0), ivec2(TEX_SIZE) - 1), 0).a * 255.0 + 0.5);
    float idU = floor(texelFetch(uNormal, clamp(pix + ivec2( 0,-1), ivec2(0), ivec2(TEX_SIZE) - 1), 0).a * 255.0 + 0.5);
    float idD = floor(texelFetch(uNormal, clamp(pix + ivec2( 0, 1), ivec2(0), ivec2(TEX_SIZE) - 1), 0).a * 255.0 + 0.5);
    if (abs(idL - uHoverObjId) < 0.5 || abs(idR - uHoverObjId) < 0.5 ||
        abs(idU - uHoverObjId) < 0.5 || abs(idD - uHoverObjId) < 0.5) {
      isHoverOutline = true;
    }
  }

  if (mat == 0 || albTex.a < 0.5) {
    if (isHoverOutline) {
      outColor = vec4(1.0, 0.92, 0.68, 1.0);
      outBright = vec4(0.32, 0.25, 0.12, 1.0);
      return;
    }
    outColor = vec4(0.0, 0.0, 0.0, 0.0);
    outBright = vec4(0.0);
    return;
  }

  vec3 voxelP = floor(wldTex.rgb * 255.0 + 0.5);
  vec3 worldP = voxelP - VOL_OFF;
  vec3 albedo = albTex.rgb;
  vec3 N = normalize(nrmTex.rgb * 2.0 - 1.0);

  if (mat == 2) {
    vec3 skyCol = renderOutdoorWindow(worldP, pix);
    if (isHoverOutline) skyCol = mix(skyCol, vec3(1.0, 0.94, 0.72), 0.7);
    outColor = vec4(skyCol, 1.0);
    outBright = vec4(0.0);
    return;
  }

  if (mat == 3) {
    float topBoost = N.z > 0.5 ? 1.15 : (N.y > 0.5 ? 0.92 : 0.72);
    vec3 frameLight = mix(vec3(0.56, 0.46, 0.52), uAmbientColor * 1.12 + vec3(0.44, 0.34, 0.34), 0.55);
    vec3 shellCol = albedo * frameLight * topBoost;
    if (isHoverOutline) shellCol = vec3(1.0, 0.92, 0.68);
    outColor = vec4(clamp(shellCol, 0.0, 1.0), 1.0);
    outBright = vec4(0.0);
    return;
  }

  // 1. 3D Voxel Contact AO + Colored Indirect Bounce GI
  vec3 startVp = voxelP + N * 1.1;
  float ao = 0.0;
  vec3 bounceCol = vec3(0.0);
  float bounceHits = 0.0;
  vec3 tangent = abs(N.z) < 0.85 ? normalize(cross(N, vec3(0.0, 0.0, 1.0))) : vec3(1.0, 0.0, 0.0);
  vec3 bitan = cross(N, tangent);
  const vec3 HEMI[6] = vec3[](
    vec3( 0.0,  0.0,  1.0), vec3( 0.65, 0.0, 0.76), vec3(-0.65, 0.0, 0.76),
    vec3( 0.0,  0.65, 0.76), vec3( 0.0, -0.65, 0.76), vec3( 0.48, 0.48, 0.73)
  );
  for (int i = 0; i < 6; i++) {
    vec3 d = normalize(tangent * HEMI[i].x + bitan * HEMI[i].y + N * HEMI[i].z);
    ao += sampleOcc(voxelP + d * 2.5) * 0.65 + sampleOcc(voxelP + d * 6.0) * 0.35;
    vec4 vc = sampleVolCol(voxelP + d * 8.2);
    if (vc.a > 0.1) { bounceCol += vc.rgb * vc.a; bounceHits += vc.a; }
  }
  ao = clamp(1.0 - (ao / 6.0) * 0.72, 0.28, 1.0);
  vec3 avgBounceAlbedo = (bounceHits > 0.05) ? (bounceCol / bounceHits) : vec3(0.76, 0.56, 0.42);

  // 2. Directional Window Sun / Moonlight
  vec3 directLight = vec3(0.0);
  vec3 specLight = vec3(0.0);
  vec3 viewDir = normalize(vec3(1.0, 1.0, 1.0));
  if (uSunIntensity > 0.01) {
    float wrapNdl = clamp((dot(N, uSunDir) + 0.12) / 1.12, 0.0, 1.0);
    if (wrapNdl > 0.001) {
      float sunShad = traceSunShadow(startVp, uSunDir);
      directLight += uSunColor * uSunIntensity * wrapNdl * sunShad;
      if (mat == 5 && sunShad > 0.3) {
        vec3 H = normalize(uSunDir + viewDir);
        specLight += uSunColor * pow(max(dot(N, H), 0.0), 26.0) * sunShad * 0.38;
      }
    }
  }

  // 3. Dynamic Multi-Light Point Lights + 3D Raymarched Pixel Shadows
  vec3 roomBounceEnergy = uSunColor * (uSunIntensity * 0.18);
  for (int i = 0; i < ${MAX_LIGHTS}; i++) {
    if (i >= uLightCount) break;
    vec3 lPos = uLightPos[i].xyz;
    float radius = uLightPos[i].w;
    vec3 lCol = uLightColor[i].rgb;
    float lInt = uLightColor[i].w;
    if (lInt <= 0.001 || radius <= 0.1) continue;
    roomBounceEnergy += lCol * lInt * uLightFlags[i].z * 0.10;
    vec3 toL = lPos - voxelP;
    float dist = length(toL);
    if (dist > radius) continue;
    vec3 L = toL / max(dist, 0.001);
    float att = pow(clamp(1.0 - dist / radius, 0.0, 1.0), 1.6);
    float spotBias = uLightFlags[i].y;
    if (spotBias > 0.01) {
      att *= mix(1.0, 0.25 + 0.75 * smoothstep(-0.35, 0.65, -L.z), spotBias);
    }
    float wrapNdl = clamp((dot(N, L) + 0.15) / 1.15, 0.0, 1.0);
    if (wrapNdl <= 0.001) continue;
    float shad = (uLightFlags[i].x > 0.5) ? tracePointShadow(startVp, lPos) : 1.0;
    directLight += lCol * lInt * att * wrapNdl * shad;
    if (mat == 5 && shad > 0.22) {
      vec3 H = normalize(L + viewDir);
      specLight += lCol * lInt * att * pow(max(dot(N, H), 0.0), 20.0) * shad * 0.34;
    }
  }

  // 4. Sculpted Isometric Plane Value Separation + Multi-Bounce GI
  float planeSculpt = 1.0 + N.z * 0.12 - max(N.x, 0.0) * 0.11;
  vec3 giBounce = avgBounceAlbedo * roomBounceEnergy * (0.40 + 0.60 * ao);
  vec3 totalLight = ((uAmbientColor * (0.74 + 0.26 * N.z) * ao) + giBounce + directLight) * planeSculpt;

  // 5. Artist Hue-Shifted Shadow Ramp + Whisper Bayer-4x4 Quantization
  float lum = dot(totalLight, vec3(0.299, 0.587, 0.114));
  float shadowAmt = 1.0 - smoothstep(0.06, 0.72, lum);
  totalLight = mix(totalLight, totalLight * (0.66 + uShadowTint * 0.88) + uShadowTint * 0.08, shadowAmt * 0.60);
  float dith = bayer4(pix);
  float quantLum = floor((lum + dith * 0.03) * 18.0) / 18.0;
  float steppedRatio = (lum > 0.005) ? mix(1.0, quantLum / lum, 0.08) : 1.0;
  vec3 litColor = albedo * totalLight * steppedRatio + specLight;

  vec3 emCol = emsTex.rgb * emsTex.a * 1.48;
  if (mat == 4) litColor = mix(litColor, albedo * 0.52 + emCol, clamp(emsTex.a * 0.9 + 0.22, 0.0, 1.0));
  else litColor += emCol;

  // 6. Real 3D Raymarched Volumetric Window Light Shafts & Golden Dust Motes
  vec3 beamCol = vec3(0.0);
  if (uBeamIntensity > 0.01 && worldP.x >= 0.0 && worldP.y >= 0.0 && worldP.z >= 0.0) {
    vec3 rayStep = vec3(1.0, 1.0, 1.0) * 5.2;
    vec3 rp = voxelP + rayStep * (bayer4(pix) + 0.5);
    float beamAcc = 0.0, dustAcc = 0.0;
    for (int s = 0; s < 16; s++) {
      vec3 wp = rp - VOL_OFF;
      if (wp.x > float(${ROOM_W}) || wp.y > float(${ROOM_D}) || wp.z > float(${ROOM_H})) break;
      if (sampleOcc(rp) < 0.2) {
        float inLight = traceSunShadow(rp, uSunDir);
        if (inLight > 0.2) {
          float distFade = exp(-wp.y * 0.013);
          beamAcc += inLight * distFade;
          vec3 mCell = floor((wp + vec3(sin(uTime * 0.4 + wp.z * 0.15) * 2.0, 0.0, -uTime * 1.0)) * 0.35);
          float mh = hash12(mCell.xy + mCell.z * 17.3);
          if (mh > 0.992) dustAcc += inLight * distFade * (0.5 + 0.5 * sin(uTime * 3.0 + mh * 90.0));
        }
      }
      rp += rayStep;
    }
    beamCol = uSunColor * (beamAcc * 0.018 * uBeamIntensity + dustAcc * 0.30 * uBeamIntensity);
    litColor += beamCol;
  }

  if (isHoverOutline) {
    litColor = mix(litColor, vec3(1.0, 0.93, 0.68), 0.80);
  }

  // Filmic warm tone-map preserving crisp jewel tones & midtone clarity
  vec3 x = max(litColor, vec3(0.0));
  vec3 mapped = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.10);
  outColor = vec4(clamp(mapped, 0.0, 1.0), 1.0);

  vec3 bloomSrc = max(emCol - vec3(0.40), vec3(0.0)) * 0.88 + beamCol * 0.28;
  outBright = vec4(clamp(bloomSrc, 0.0, 1.6), 1.0);
}`;

  const BLUR_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uTex;
uniform vec2 uDir;
void main() {
  const float W[5] = float[](0.227027, 0.1945946, 0.1216216, 0.054054, 0.016216);
  vec3 sum = texture(uTex, vUv).rgb * W[0];
  for (int i = 1; i < 5; i++) {
    vec2 off = uDir * float(i) * 1.45;
    sum += texture(uTex, vUv + off).rgb * W[i];
    sum += texture(uTex, vUv - off).rgb * W[i];
  }
  outColor = vec4(sum, 1.0);
}`;

  const COMPOSITE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform vec2 uViewport;
uniform float uScale;
uniform float uBloomStrength;
uniform float uTime;
uniform float uMood;
uniform vec3 uBgTop;
uniform vec3 uBgBot;
float cHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
void main() {
  vec2 nativeSize = vec2(${CANVAS_W}.0, ${CANVAS_H}.0);
  vec2 centered = (gl_FragCoord.xy - uViewport * 0.5) / uScale;
  vec2 nativePx = centered + nativeSize * 0.5;
  vec2 uv = nativePx / nativeSize;
  // Seamless viewport-wide starry museum backdrop (zero box seams at any aspect ratio!)
  vec3 bg = mix(uBgBot, uBgTop, smoothstep(0.0, 1.0, vUv.y));
  float d = length((vUv - vec2(0.5, 0.48)) * vec2(1.3, 1.0));
  bg += vec3(0.09, 0.06, 0.05) * (1.0 - smoothstep(0.0, 0.68, d));
  if (uMood < 2.5) {
    ivec2 sp = ivec2(floor(gl_FragCoord.xy / max(2.0, uScale)));
    vec2 cell = floor(vec2(sp) / 5.0);
    float h = cHash(cell);
    if (h > 0.986 && (sp.x % 5 == 0) && (sp.y % 5 == 0)) {
      bg += vec3(0.52, 0.46, 0.58) * (0.35 + 0.65 * sin(uTime * 1.8 + h * 100.0)) * 0.52;
    }
  }
  vec3 col = bg;
  if (uv.x >= 0.0 && uv.x <= 1.0 && uv.y >= 0.0 && uv.y <= 1.0) {
    // Sharp-Bilinear pixel-art upscaling (razor crisp at every zoom/DPR!)
    vec2 tc = nativePx - 0.5;
    vec2 fl = floor(tc);
    vec2 fr = fract(tc);
    vec2 aa = clamp((fr - 0.5) * uScale + 0.5, 0.0, 1.0);
    vec2 sharpUv = (fl + 0.5 + aa) / nativeSize;
    vec4 sc = texture(uScene, clamp(sharpUv, vec2(0.001), vec2(0.999)));
    col = mix(bg, sc.rgb, smoothstep(0.25, 0.85, sc.a)) + texture(uBloom, uv).rgb * uBloomStrength;
  }
  vec2 vig = vUv * 2.0 - 1.0;
  col *= clamp(1.0 - dot(vig, vig) * 0.14, 0.72, 1.0);
  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

  function compileShader(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error('Museum shader error:', gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.error('Museum link error:', gl.getProgramInfoLog(p));
      return null;
    }
    return p;
  }

  class MuseumRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.gl = null;
      this.ok = false;
      try {
        const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
        if (!gl) return;
        this.gl = gl;
        this.progLight = createProgram(gl, FULLSCREEN_VS, LIGHTING_FS);
        this.progBlur  = createProgram(gl, FULLSCREEN_VS, BLUR_FS);
        this.progComp  = createProgram(gl, FULLSCREEN_VS, COMPOSITE_FS);
        if (!this.progLight || !this.progBlur || !this.progComp) return;

        this.vao = gl.createVertexArray();
        this.texAlbedo   = this._tex2D(CANVAS_W, CANVAS_H, gl.RGBA8, gl.RGBA, gl.NEAREST);
        this.texNormal   = this._tex2D(CANVAS_W, CANVAS_H, gl.RGBA8, gl.RGBA, gl.NEAREST);
        this.texWorldPos = this._tex2D(CANVAS_W, CANVAS_H, gl.RGBA8, gl.RGBA, gl.NEAREST);
        this.texEmissive = this._tex2D(CANVAS_W, CANVAS_H, gl.RGBA8, gl.RGBA, gl.NEAREST);
        this.texVoxelOcc = this._tex3D(VOL_W, VOL_D, VOL_H, gl.R8, gl.RED, gl.NEAREST);
        this.texVoxelCol = this._tex3D(C_VOL_W, C_VOL_D, C_VOL_H, gl.RGBA8, gl.RGBA, gl.LINEAR);

        this.texScene  = this._tex2D(CANVAS_W, CANVAS_H, gl.RGBA8, gl.RGBA, gl.LINEAR);
        this.texBright = this._tex2D(CANVAS_W, CANVAS_H, gl.RGBA8, gl.RGBA, gl.LINEAR);
        this.fboLight = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboLight);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.texScene, 0);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, this.texBright, 0);
        gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);

        this.bloomW = 160;
        this.bloomH = 90;
        this.texBlurA = this._tex2D(this.bloomW, this.bloomH, gl.RGBA8, gl.RGBA, gl.LINEAR);
        this.texBlurB = this._tex2D(this.bloomW, this.bloomH, gl.RGBA8, gl.RGBA, gl.LINEAR);
        this.fboBlurA = this._singleFbo(this.texBlurA);
        this.fboBlurB = this._singleFbo(this.texBlurB);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);

        const get = (p, names) => {
          const m = {};
          for (const n of names) m[n] = gl.getUniformLocation(p, n);
          return m;
        };
        this.uLight = get(this.progLight, [
          'uAlbedo', 'uNormal', 'uWorldPos', 'uEmissive', 'uVoxelOcc', 'uVoxelCol',
          'uTime', 'uMood', 'uRain', 'uHoverObjId',
          'uSunDir', 'uSunColor', 'uSunIntensity', 'uBeamIntensity',
          'uAmbientColor', 'uShadowTint', 'uBgTop', 'uBgBot',
          'uLightCount', 'uLightPos', 'uLightColor', 'uLightFlags',
        ]);
        this.uBlur = get(this.progBlur, ['uTex', 'uDir']);
        this.uComp = get(this.progComp, ['uScene', 'uBloom', 'uViewport', 'uScale', 'uBloomStrength', 'uTime', 'uMood', 'uBgTop', 'uBgBot']);
        this.ok = true;
      } catch (err) {
        console.warn('Museum WebGL2 unavailable, falling back to 2D:', err);
      }
    }

    _tex2D(w, h, internalFmt, fmt, filter) {
      const gl = this.gl;
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, internalFmt, w, h, 0, fmt, gl.UNSIGNED_BYTE, null);
      return t;
    }

    _tex3D(w, d, h, internalFmt, fmt, filter) {
      const gl = this.gl;
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_3D, t);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage3D(gl.TEXTURE_3D, 0, internalFmt, w, d, h, 0, fmt, gl.UNSIGNED_BYTE, null);
      return t;
    }

    _singleFbo(tex) {
      const gl = this.gl;
      const f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return f;
    }

    uploadGBuffer(gb, uploadVoxels = false) {
      if (!this.ok) return;
      const gl = this.gl;
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.bindTexture(gl.TEXTURE_2D, this.texAlbedo);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, CANVAS_W, CANVAS_H, gl.RGBA, gl.UNSIGNED_BYTE, gb.albedo);
      gl.bindTexture(gl.TEXTURE_2D, this.texNormal);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, CANVAS_W, CANVAS_H, gl.RGBA, gl.UNSIGNED_BYTE, gb.normal);
      gl.bindTexture(gl.TEXTURE_2D, this.texWorldPos);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, CANVAS_W, CANVAS_H, gl.RGBA, gl.UNSIGNED_BYTE, gb.worldPos);
      gl.bindTexture(gl.TEXTURE_2D, this.texEmissive);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, CANVAS_W, CANVAS_H, gl.RGBA, gl.UNSIGNED_BYTE, gb.emissive);
      if (uploadVoxels) {
        gl.bindTexture(gl.TEXTURE_3D, this.texVoxelOcc);
        gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, VOL_W, VOL_D, VOL_H, gl.RED, gl.UNSIGNED_BYTE, gb.voxelOcc);
        gl.bindTexture(gl.TEXTURE_3D, this.texVoxelCol);
        gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, C_VOL_W, C_VOL_D, C_VOL_H, gl.RGBA, gl.UNSIGNED_BYTE, gb.voxelCol);
      }
    }

    render(params) {
      if (!this.ok) return;
      const gl = this.gl;
      const {
        time, moodIdx, rain, hoverObjId,
        sunDir, sunColor, sunIntensity, beamIntensity,
        ambientColor, shadowTint, bgTop, bgBot,
        lights, displayScale, bloomStrength,
      } = params;

      gl.bindVertexArray(this.vao);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboLight);
      gl.viewport(0, 0, CANVAS_W, CANVAS_H);
      gl.useProgram(this.progLight);

      const bind2D = (u, tex, loc) => {
        gl.activeTexture(gl.TEXTURE0 + u);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform1i(loc, u);
      };
      bind2D(0, this.texAlbedo,   this.uLight.uAlbedo);
      bind2D(1, this.texNormal,   this.uLight.uNormal);
      bind2D(2, this.texWorldPos, this.uLight.uWorldPos);
      bind2D(3, this.texEmissive, this.uLight.uEmissive);
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_3D, this.texVoxelOcc); gl.uniform1i(this.uLight.uVoxelOcc, 4);
      gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_3D, this.texVoxelCol); gl.uniform1i(this.uLight.uVoxelCol, 5);

      gl.uniform1f(this.uLight.uTime, time);
      gl.uniform1f(this.uLight.uMood, moodIdx);
      gl.uniform1f(this.uLight.uRain, rain);
      gl.uniform1f(this.uLight.uHoverObjId, hoverObjId);
      gl.uniform3fv(this.uLight.uSunDir, sunDir);
      gl.uniform3fv(this.uLight.uSunColor, sunColor);
      gl.uniform1f(this.uLight.uSunIntensity, sunIntensity);
      gl.uniform1f(this.uLight.uBeamIntensity, beamIntensity);
      gl.uniform3fv(this.uLight.uAmbientColor, ambientColor);
      gl.uniform3fv(this.uLight.uShadowTint, shadowTint);
      gl.uniform3fv(this.uLight.uBgTop, bgTop);
      gl.uniform3fv(this.uLight.uBgBot, bgBot);

      const count = Math.min(lights.length, MAX_LIGHTS);
      const posArr = new Float32Array(MAX_LIGHTS * 4);
      const colArr = new Float32Array(MAX_LIGHTS * 4);
      const flgArr = new Float32Array(MAX_LIGHTS * 4);
      for (let i = 0; i < count; i++) {
        const L = lights[i];
        posArr[i * 4]     = L.wx + VOL_OFFSET_X;
        posArr[i * 4 + 1] = L.wy + VOL_OFFSET_Y;
        posArr[i * 4 + 2] = L.wz + VOL_OFFSET_Z;
        posArr[i * 4 + 3] = L.radius;
        colArr[i * 4]     = L.color[0];
        colArr[i * 4 + 1] = L.color[1];
        colArr[i * 4 + 2] = L.color[2];
        colArr[i * 4 + 3] = L.intensity;
        flgArr[i * 4]     = L.castShadow ? 1.0 : 0.0;
        flgArr[i * 4 + 1] = L.spotBias || 0.0;
        flgArr[i * 4 + 2] = L.bounce ?? 1.0;
      }
      gl.uniform1i(this.uLight.uLightCount, count);
      gl.uniform4fv(this.uLight.uLightPos, posArr);
      gl.uniform4fv(this.uLight.uLightColor, colArr);
      gl.uniform4fv(this.uLight.uLightFlags, flgArr);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // Pass 2: Separable Bloom Blur (160x90)
      gl.useProgram(this.progBlur);
      gl.viewport(0, 0, this.bloomW, this.bloomH);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboBlurA);
      bind2D(0, this.texBright, this.uBlur.uTex);
      gl.uniform2f(this.uBlur.uDir, 1.0 / this.bloomW, 0.0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboBlurB);
      bind2D(0, this.texBlurA, this.uBlur.uTex);
      gl.uniform2f(this.uBlur.uDir, 0.0, 1.0 / this.bloomH);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboBlurA);
      bind2D(0, this.texBlurB, this.uBlur.uTex);
      gl.uniform2f(this.uBlur.uDir, 1.6 / this.bloomW, 0.0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboBlurB);
      bind2D(0, this.texBlurA, this.uBlur.uTex);
      gl.uniform2f(this.uBlur.uDir, 0.0, 1.6 / this.bloomH);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // Pass 3: Crisp Sharp-Bilinear Composite to Screen
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.useProgram(this.progComp);
      bind2D(0, this.texScene, this.uComp.uScene);
      bind2D(1, this.texBlurB, this.uComp.uBloom);
      gl.uniform2f(this.uComp.uViewport, this.canvas.width, this.canvas.height);
      gl.uniform1f(this.uComp.uScale, displayScale);
      gl.uniform1f(this.uComp.uBloomStrength, bloomStrength);
      gl.uniform1f(this.uComp.uTime, time);
      gl.uniform1f(this.uComp.uMood, moodIdx);
      gl.uniform3fv(this.uComp.uBgTop, bgTop);
      gl.uniform3fv(this.uComp.uBgBot, bgBot);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }

  global.MuseumEngine = {
    CANVAS_W, CANVAS_H, ROOM_W, ROOM_D, ROOM_H,
    ORIGIN_X, ORIGIN_Y, WINDOW_BOUNDS,
    MAT, NORM, MPAL,
    worldToScreen, isoDepth, mixRgb, hueShift, normalize3, hash2,
    MuseumGBuffer, MuseumRenderer,
  };
})(window);
