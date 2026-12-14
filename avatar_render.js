// avatar_render.js — modul gambar avatar bersama (Avatar Studio & Peta 3D Sekolah).
// Dipakai dua halaman supaya wajah, rambut, hijab, kepala, dan kacamata selalu sama.
// Pemakaian: import { buatTeksturWajah, pasangKepalaDanWajah, isHijab } from './avatar_render.js';
// THREE diteruskan dari halaman (tidak di-import di sini) agar versi three.js tidak bentrok.


/* Material gaya kartun (toon) untuk avatar: sama dengan karakter di denah.
   roughness/metalness dibuang karena tidak dipakai oleh MeshToonMaterial. */
let _toonSteps = null;
export function toonMat(THREE, o = {}) {
  if (!_toonSteps) {
    _toonSteps = new THREE.DataTexture(new Uint8Array([110, 190, 255]), 3, 1, THREE.RedFormat);
    _toonSteps.minFilter = THREE.NearestFilter;
    _toonSteps.magFilter = THREE.NearestFilter;
    _toonSteps.needsUpdate = true;
  }
  const { roughness, metalness, ...rest } = o;
  return new THREE.MeshToonMaterial({ gradientMap: _toonSteps, ...rest });
}

export function isHijab(hairId) {
  return hairId === 'hijab' || hairId === 'hijab_bergo' || hairId === 'hijab_syari';
}

export function buatTeksturWajah(THREE, av) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = av.kulit;
  ctx.fillRect(0, 0, 256, 256);

  const eyeColor = av.warnaMata || '#0f172a';
  const blushColor = av.warnaPipi || '#fb7185';

  // Pipi merona
  if (av.pipi) {
    ctx.save();
    ctx.globalAlpha = 0.48;
    ctx.fillStyle = blushColor;
    ctx.beginPath(); ctx.ellipse(64, 152, 26, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(192, 152, 26, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Freckles / Tahi lalat / Plester pipi (di bawah mata)
  if (av.detailWajah === 'freckles') {
    ctx.fillStyle = '#9a3412';
    for (const side of [-1, 1]) {
      const bx = 128 + side * 62;
      for (const [dx, dy] of [[-8, 0], [0, 4], [8, -2], [-4, 9], [6, 8]]) {
        ctx.beginPath(); ctx.arc(bx + dx, 146 + dy, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (av.detailWajah === 'tahi_lalat') {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.arc(176, 148, 4.2, 0, Math.PI * 2); ctx.fill();
  } else if (av.detailWajah === 'plester_pipi') {
    ctx.save();
    ctx.translate(184, 150);
    ctx.rotate(-0.25);
    ctx.fillStyle = '#fde68a';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-22, -10, 44, 20, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fcd34d';
    ctx.fillRect(-8, -8, 16, 16);
    ctx.restore();
  }

  // Alis
  ctx.strokeStyle = '#1e293b';
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const cx = 128 + side * 44;
    ctx.beginPath();
    if (av.alis === 'tebal') {
      ctx.lineWidth = 11;
      ctx.moveTo(cx - 19, 75); ctx.lineTo(cx + 19, 75);
    } else if (av.alis === 'serius') {
      ctx.lineWidth = 7;
      ctx.moveTo(cx - 18, side === -1 ? 70 : 82);
      ctx.lineTo(cx + 18, side === -1 ? 82 : 70);
    } else if (av.alis === 'ramah') {
      ctx.lineWidth = 6;
      ctx.moveTo(cx - 18, 78);
      ctx.quadraticCurveTo(cx, 63, cx + 18, 78);
    } else if (av.alis === 'naik') {
      ctx.lineWidth = 6;
      if (side === 1) {
        ctx.moveTo(cx - 18, 70); ctx.quadraticCurveTo(cx, 56, cx + 18, 70);
      } else {
        ctx.moveTo(cx - 16, 78); ctx.lineTo(cx + 16, 78);
      }
    } else if (av.alis === 'sedih') {
      ctx.lineWidth = 6;
      ctx.moveTo(cx - 18, side === -1 ? 82 : 70);
      ctx.lineTo(cx + 18, side === -1 ? 70 : 82);
    } else if (av.alis === 'tipis') {
      ctx.lineWidth = 3.5;
      ctx.moveTo(cx - 17, 76); ctx.quadraticCurveTo(cx, 68, cx + 17, 76);
    } else {
      ctx.lineWidth = 6;
      ctx.moveTo(cx - 16, 76); ctx.lineTo(cx + 16, 76);
    }
    ctx.stroke();
  }

  // Mata
  for (const side of [-1, 1]) {
    const cx = 128 + side * 44;
    const cy = 114;

    if (av.mata === 'senang') {
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(cx, cy + 8, 17, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    } else if (av.mata === 'kedip' && side === 1) {
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(cx, cy + 6, 16, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    } else if (av.mata === 'santai') {
      ctx.fillStyle = eyeColor;
      ctx.beginPath(); ctx.ellipse(cx, cy + 4, 17, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(cx - 21, cy - 4); ctx.lineTo(cx + 21, cy - 4); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cx - 5, cy + 1, 4.5, 0, Math.PI * 2); ctx.fill();
    } else if (av.mata === 'binar') {
      ctx.fillStyle = eyeColor;
      ctx.beginPath(); ctx.ellipse(cx, cy, 17, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cx - 6, cy - 8, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 6, cy + 8, 3.5, 0, Math.PI * 2); ctx.fill();
    } else if (av.mata === 'imut') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(cx, cy, 19, 21, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = eyeColor;
      ctx.beginPath(); ctx.ellipse(cx, cy + 1, 14, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cx - 5, cy - 6, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 5, cy + 7, 3, 0, Math.PI * 2); ctx.fill();
      // Bulu mata lentik
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx + side * 14, cy - 12); ctx.lineTo(cx + side * 24, cy - 19); ctx.stroke();
    } else if (av.mata === 'tekun') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(cx, cy, 18, 17, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = eyeColor;
      ctx.beginPath(); ctx.arc(cx, cy, 9.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cx - 3, cy - 3, 3, 0, Math.PI * 2); ctx.fill();
    } else if (av.mata === 'bintang') {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(cx, cy, 20, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#facc15';
      drawStar(ctx, cx, cy, 5, 13, 5.5);
    } else if (av.mata === 'hati') {
      ctx.fillStyle = '#e11d48';
      drawHeart(ctx, cx, cy + 4, 18);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cx - 6, cy - 4, 4, 0, Math.PI * 2); ctx.fill();
    } else if (av.mata === 'ngantuk') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(cx, cy + 4, 17, 10, 0, 0, Math.PI); ctx.fill();
      ctx.fillStyle = eyeColor;
      ctx.beginPath(); ctx.arc(cx, cy + 6, 7, 0, Math.PI); ctx.fill();
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(cx - 20, cy + 3); ctx.lineTo(cx + 20, cy + 3); ctx.stroke();
    } else if (av.mata === 'kaget') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cx, cy, 21, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = eyeColor;
      ctx.beginPath(); ctx.arc(cx, cy, 6.5, 0, Math.PI * 2); ctx.fill();
    } else if (av.mata === 'semangat') {
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(cx, cy + 2, 18, 0, Math.PI);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cx - 5, cy + 7, 4.5, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = eyeColor;
      ctx.beginPath(); ctx.arc(cx, cy, 20, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cx - 6, cy - 7, 7, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Hidung
  if (av.hidung === 'titik') {
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath(); ctx.arc(128, 144, 4, 0, Math.PI * 2); ctx.fill();
  } else if (av.hidung === 'kecil') {
    ctx.strokeStyle = 'rgba(0,0,0,0.42)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(128, 132); ctx.lineTo(124, 146); ctx.lineTo(132, 146); ctx.stroke();
  } else if (av.hidung === 'bulat') {
    ctx.fillStyle = '#fb7185';
    ctx.beginPath(); ctx.arc(128, 143, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath(); ctx.arc(125, 140, 2.5, 0, Math.PI * 2); ctx.fill();
  }

  // Plester hidung
  if (av.detailWajah === 'plester_hidung') {
    ctx.fillStyle = '#fde68a';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(102, 126, 52, 17, 6); ctx.fill(); ctx.stroke();
  }

  // Mulut
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const my = 176;

  if (av.mulut === 'ketawa') {
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.arc(128, my - 6, 28, 0, Math.PI);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(106, my - 6, 44, 8);
  } else if (av.mulut === 'nyengir') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(98, my - 10, 60, 22, 10);
    ctx.fill(); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(100, my + 1); ctx.lineTo(156, my + 1); ctx.stroke();
  } else if (av.mulut === 'behel') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(98, my - 10, 60, 22, 10);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(100, my + 1); ctx.lineTo(156, my + 1); ctx.stroke();
    ctx.fillStyle = '#2563eb';
    for (const bx of [108, 118, 128, 138, 148]) {
      ctx.fillRect(bx - 2.5, my - 2, 5, 6);
    }
  } else if (av.mulut === 'melet') {
    ctx.beginPath();
    ctx.arc(128, my - 6, 22, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(134, my + 12, 11, 0, Math.PI);
    ctx.fill(); ctx.stroke();
  } else if (av.mulut === 'kucing') {
    ctx.beginPath();
    ctx.arc(116, my - 2, 12, 0.05 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(140, my - 2, 12, 0.1 * Math.PI, 0.95 * Math.PI);
    ctx.stroke();
  } else if (av.mulut === 'datar') {
    ctx.beginPath(); ctx.moveTo(106, my + 2); ctx.lineTo(150, my + 2); ctx.stroke();
  } else if (av.mulut === 'o_kaget') {
    ctx.fillStyle = '#991b1b';
    ctx.beginPath(); ctx.ellipse(128, my + 4, 13, 17, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (av.mulut === 'siul') {
    ctx.fillStyle = '#991b1b';
    ctx.beginPath(); ctx.arc(134, my + 3, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (av.mulut === 'cemberut') {
    ctx.beginPath(); ctx.arc(128, my + 18, 22, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
  } else if (av.mulut === 'malu') {
    ctx.beginPath(); ctx.arc(128, my - 2, 11, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  } else if (av.mulut === 'menguap') {
    ctx.fillStyle = '#991b1b';
    ctx.beginPath(); ctx.ellipse(128, my + 5, 18, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath(); ctx.ellipse(128, my + 16, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
  } else if (av.mulut === 'kumis' || av.mulut === 'jenggot') {
    if (av.mulut === 'jenggot') {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(128, my + 8, 42, 0, Math.PI);
      ctx.fill();
    }
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(112, my - 5, 18, 8, -0.2, 0, Math.PI * 2);
    ctx.ellipse(144, my - 5, 18, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = av.mulut === 'jenggot' ? '#f8fafc' : '#0f172a';
    ctx.beginPath(); ctx.arc(128, my + 4, 15, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(128, my - 8, 22, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }

  // Masker menutupi area bawah wajah
  if (av.detailWajah === 'masker_putih' || av.detailWajah === 'masker_hijau') {
    const mColor = av.detailWajah === 'masker_hijau' ? '#22c55e' : '#f8fafc';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(10, 148); ctx.lineTo(64, 165); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(246, 148); ctx.lineTo(192, 165); ctx.stroke();
    ctx.fillStyle = mColor;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(62, 146, 132, 74, 16);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(76, 168); ctx.lineTo(180, 168); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(76, 188); ctx.lineTo(180, 188); ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Memasang rambut/hijab, aksesoris kepala, dan kacamata ke headGroup.
// av: objek avatar. opt: { headGroup, upperBody, texList, hasBackpack, aksColorDefault }
export function pasangKepalaDanWajah(THREE, av, opt) {
  const { headGroup, upperBody, texList = [], hasBackpack = false, aksColorDefault = '#dc2626' } = opt;
  // Rambut / Hijab
  const hairMat = toonMat(THREE, { color: av.warnaRambut, roughness: 0.75 });
  const gayaRambut = av.rambut === 'topi' ? 'pendek' : av.rambut;
  const pakaiHijab = isHijab(gayaRambut);

  if (pakaiHijab) {
    const kAtas = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.6), hairMat);
    kAtas.position.set(0, 0.28, 0);
    const kKiri = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.63, 0.56), hairMat);
    kKiri.position.set(-0.29, 0.015, 0);
    const kKanan = kKiri.clone(); kKanan.position.x = 0.29;
    const kBelakang = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.63, 0.06), hairMat);
    kBelakang.position.set(0, 0.015, -0.28);
    const kLeherDepan = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.1), hairMat);
    kLeherDepan.position.set(0, -0.28, 0.24);
    const kLeherBelakang = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.1), hairMat);
    kLeherBelakang.position.set(0, -0.28, -0.24);
    headGroup.add(kAtas, kKiri, kKanan, kBelakang, kLeherDepan, kLeherBelakang);

    if (gayaRambut === 'hijab_bergo') {
      const pet = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.05, 0.12), hairMat);
      pet.position.set(0, 0.27, 0.30);
      pet.rotation.x = 0.2;
      headGroup.add(pet);
    }

    const dropLen = gayaRambut === 'hijab_syari' ? -0.52 : -0.34;
    const bentukBib = new THREE.Shape();
    bentukBib.moveTo(-0.29, 0); bentukBib.lineTo(0.29, 0); bentukBib.lineTo(0, dropLen); bentukBib.closePath();
    const bibGeo = new THREE.ExtrudeGeometry(bentukBib, { depth: 0.025, bevelEnabled: false });
    const bibDepan = new THREE.Mesh(bibGeo, hairMat);
    bibDepan.position.set(0, 0.66, 0.2);
    const bibBelakang = new THREE.Mesh(bibGeo, hairMat);
    bibBelakang.position.set(0, 0.66, hasBackpack ? -0.395 : -0.215);
    upperBody.add(bibDepan, bibBelakang);
  } else {
    const rAtas = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.6), hairMat);
    rAtas.position.set(0, 0.28, 0);
    const rKiri = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.56), hairMat);
    rKiri.position.set(-0.29, 0.05, 0);
    const rKanan = rKiri.clone(); rKanan.position.x = 0.29;
    const rBelakang = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.55, 0.06), hairMat);
    rBelakang.position.set(0, 0, -0.28);
    headGroup.add(rAtas, rKiri, rKanan, rBelakang);

    if (gayaRambut === 'jabrik') {
      for (const [sx, sz, h] of [[-0.14, 0.06, 0.16], [0, 0.02, 0.2], [0.14, 0.06, 0.16], [-0.08, -0.1, 0.15], [0.08, -0.1, 0.15]]) {
        const duri = new THREE.Mesh(new THREE.BoxGeometry(0.09, h, 0.09), hairMat);
        duri.position.set(sx, 0.34 + h * 0.45, sz);
        duri.rotation.x = 0.15;
        headGroup.add(duri);
      }
    } else if (gayaRambut === 'ikal') {
      for (let ix = -0.22; ix <= 0.22; ix += 0.14) {
        for (let iz = -0.22; iz <= 0.22; iz += 0.14) {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), hairMat);
          puff.position.set(ix, 0.34, iz);
          headGroup.add(puff);
        }
      }
      for (const side of [-1, 1]) {
        const sidePuff = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), hairMat);
        sidePuff.position.set(side * 0.31, 0.12, 0.05);
        headGroup.add(sidePuff);
      }
    } else if (gayaRambut === 'kuncir') {
      for (const side of [-1, 1]) {
        const ikat = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), toonMat(THREE, { color: av.warnaKepala || '#ef4444' }));
        ikat.position.set(side * 0.33, 0.16, -0.12);
        const ekor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.38, 0.12), hairMat);
        ekor.position.set(side * 0.36, -0.02, -0.14);
        ekor.rotation.z = side * -0.14;
        headGroup.add(ikat, ekor);
      }
    } else if (gayaRambut === 'kuncir_satu') {
      const ekor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.14), hairMat);
      ekor.position.set(0, -0.04, -0.37);
      ekor.rotation.x = 0.18;
      headGroup.add(ekor);
    } else if (gayaRambut === 'cepol') {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 14), hairMat);
      bun.position.set(0, 0.43, -0.08);
      headGroup.add(bun);
    } else if (gayaRambut === 'bob') {
      const bKiri = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 0.56), hairMat);
      bKiri.position.set(-0.29, -0.05, -0.02);
      const bKanan = bKiri.clone(); bKanan.position.x = 0.29;
      const bBlkg = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.62, 0.08), hairMat);
      bBlkg.position.set(0, -0.05, -0.29);
      headGroup.add(bKiri, bKanan, bBlkg);
    } else if (gayaRambut === 'panjang') {
      const pBelakang = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.85, 0.09), hairMat);
      pBelakang.position.set(0, -0.22, -0.29);
      const pKiri = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.72, 0.25), hairMat);
      pKiri.position.set(-0.29, -0.14, 0.08);
      const pKanan = pKiri.clone(); pKanan.position.x = 0.29;
      headGroup.add(pBelakang, pKiri, pKanan);
    }

    // Poni depan sesuai gaya
    if (gayaRambut === 'belah_tengah') {
      for (const side of [-1, 1]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.07), hairMat);
        p.position.set(side * 0.13, 0.19, 0.26);
        p.rotation.z = side * -0.18;
        headGroup.add(p);
      }
    } else if (gayaRambut === 'poni_mangkok') {
      const poni = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.12, 0.08), hairMat);
      poni.position.set(0, 0.19, 0.26);
      headGroup.add(poni);
    } else if (gayaRambut !== 'ikal') {
      const poni = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.06), hairMat);
      poni.position.set(gayaRambut === 'belah' ? -0.04 : 0, 0.2, 0.26);
      poni.rotation.z = gayaRambut === 'belah' ? -0.12 : 0;
      headGroup.add(poni);
    }
  }

  // Aksesoris Kepala (Support juga untuk hijab!)
  const kepalaAks = av.kepala || 'none';
  const hatYOff = pakaiHijab ? 0.02 : 0;
  const aksColor = av.warnaKepala || '#dc2626';
  const aksMat = toonMat(THREE, { color: aksColor, roughness: 0.6 });

  if (kepalaAks === 'topi') {
    const kubah = new THREE.Mesh(new THREE.BoxGeometry(0.63, 0.15, 0.63), aksMat);
    kubah.position.set(0, 0.37 + hatYOff, 0);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.035, 0.24), aksMat);
    visor.position.set(0, 0.31 + hatYOff, 0.38);
    headGroup.add(kubah, visor);
  } else if (kepalaAks === 'peci' || kepalaAks === 'peci_putih') {
    const peciColor = kepalaAks === 'peci_putih' ? 0xf8fafc : 0x111827;
    const peci = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.32, 0.15, 16), toonMat(THREE, { color: peciColor, roughness: 0.8 }));
    peci.position.set(0, 0.37 + hatYOff, 0);
    headGroup.add(peci);
  } else if (kepalaAks === 'blangkon') {
    const blMat = toonMat(THREE, { color: 0x7c2d12 });
    const pita = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.12, 0.64), blMat);
    pita.position.set(0, 0.32 + hatYOff, 0);
    const garis = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.03, 0.66), toonMat(THREE, { color: 0xfacc15 }));
    garis.position.set(0, 0.39 + hatYOff, 0);
    const simpul = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.12), blMat);
    simpul.position.set(0, 0.32 + hatYOff, -0.36);
    headGroup.add(pita, garis, simpul);
  } else if (kepalaAks === 'baret') {
    const baretMat = toonMat(THREE, { color: aksColor, roughness: 0.7 });
    const baret = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.29, 0.12, 18), baretMat);
    baret.position.set(0.05, 0.38 + hatYOff, 0);
    baret.rotation.z = -0.14;
    const emblem = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.03), toonMat(THREE, { color: 0xfacc15 }));
    emblem.position.set(-0.14, 0.37 + hatYOff, 0.31);
    headGroup.add(baret, emblem);
  } else if (kepalaAks === 'bando') {
    const bando = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.07, 0.12), aksMat);
    bando.position.set(0, 0.35 + hatYOff, 0.08);
    const bL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.32, 0.12), aksMat);
    bL.position.set(-0.31, 0.21 + hatYOff, 0.08);
    const bR = bL.clone(); bR.position.x = 0.31;
    headGroup.add(bando, bL, bR);
  } else if (kepalaAks === 'telinga_kucing') {
    const earGeo = new THREE.ConeGeometry(0.11, 0.22, 4);
    const innerMat = toonMat(THREE, { color: 0xfda4af });
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(earGeo, aksMat);
      ear.position.set(side * 0.2, 0.43 + hatYOff, 0.04);
      ear.rotation.y = Math.PI / 4;
      ear.rotation.z = side * -0.18;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.13, 4), innerMat);
      inner.position.set(side * 0.2, 0.42 + hatYOff, 0.07);
      inner.rotation.y = Math.PI / 4;
      inner.rotation.z = side * -0.18;
      headGroup.add(ear, inner);
    }
  } else if (kepalaAks === 'pita') {
    const lWing = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.11, 0.06), aksMat);
    lWing.position.set(0.14, 0.37 + hatYOff, 0.18);
    lWing.rotation.z = 0.25;
    const rWing = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.11, 0.06), aksMat);
    rWing.position.set(0.28, 0.37 + hatYOff, 0.18);
    rWing.rotation.z = -0.25;
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), aksMat);
    knot.position.set(0.21, 0.37 + hatYOff, 0.19);
    headGroup.add(lWing, rWing, knot);
  } else if (kepalaAks === 'headset') {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.06, 0.12), aksMat);
    band.position.set(0, 0.36 + hatYOff, 0);
    for (const side of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 14), aksMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(side * 0.35, 0.04, 0);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 14), toonMat(THREE, { color: 0x0f172a }));
      pad.rotation.z = Math.PI / 2;
      pad.position.set(side * 0.31, 0.04, 0);
      headGroup.add(cup, pad);
    }
    headGroup.add(band);
  } else if (kepalaAks === 'mahkota') {
    const goldMat = toonMat(THREE, { color: 0xfacc15, metalness: 0.55, roughness: 0.25 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.23, 0.08, 12), goldMat);
    base.position.set(0, 0.37 + hatYOff, 0);
    headGroup.add(base);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.13, 4), goldMat);
      sp.position.set(Math.cos(ang) * 0.2, 0.45 + hatYOff, Math.sin(ang) * 0.2);
      headGroup.add(sp);
    }
  } else if (kepalaAks === 'helm') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.37, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), aksMat);
    dome.position.set(0, 0.2 + hatYOff, 0);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.66), toonMat(THREE, { color: 0xffffff }));
    stripe.position.set(0, 0.42 + hatYOff, 0);
    headGroup.add(dome, stripe);
  }

  // Kacamata
  if (av.kacamata !== 'none') {
    const frameMat = toonMat(THREE, { color: 0x0f172a, roughness: 0.3 });
    if (av.kacamata === 'bulat') {
      const lRim = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.015, 8, 16), frameMat);
      lRim.position.set(-0.095, 0.02, 0.262);
      const rRim = lRim.clone(); rRim.position.x = 0.095;
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.015, 0.015), frameMat);
      bridge.position.set(0, 0.02, 0.262);
      headGroup.add(lRim, rRim, bridge);
    } else if (av.kacamata === 'setengah') {
      for (const sx of [-0.095, 0.095]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.025), frameMat);
        bar.position.set(sx, 0.055, 0.262);
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.06, 0.015), toonMat(THREE, { color: 0xe0f2fe, transparent: true, opacity: 0.35 }));
        lens.position.set(sx, 0.02, 0.26);
        headGroup.add(bar, lens);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.015, 0.02), frameMat);
      bridge.position.set(0, 0.055, 0.262);
      headGroup.add(bridge);
    } else if (av.kacamata === 'bintang') {
      const starMat = toonMat(THREE, { color: 0xfacc15, roughness: 0.25, metalness: 0.3 });
      for (const sx of [-0.095, 0.095]) {
        const star = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.02, 5), starMat);
        star.rotation.x = Math.PI / 2;
        star.position.set(sx, 0.025, 0.262);
        headGroup.add(star);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.018, 0.02), starMat);
      bridge.position.set(0, 0.03, 0.262);
      headGroup.add(bridge);
    } else if (av.kacamata === 'goggles') {
      const gMat = toonMat(THREE, { color: 0x0284c7, roughness: 0.2 });
      const gLens = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.13, 0.04), gMat);
      gLens.position.set(0, 0.03, 0.265);
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.54), toonMat(THREE, { color: 0x1e293b }));
      strap.position.set(0, 0.03, 0);
      headGroup.add(gLens, strap);
    } else {
      const isDark = av.kacamata === 'hitam';
      const lensMat = toonMat(THREE, {
        color: isDark ? 0x09090b : 0xbae6fd,
        transparent: !isDark,
        opacity: isDark ? 0.95 : 0.35
      });
      for (const sx of [-0.095, 0.095]) {
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.095, 0.025), isDark ? frameMat : lensMat);
        box.position.set(sx, 0.02, 0.262);
        headGroup.add(box);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.018, 0.02), frameMat);
      bridge.position.set(0, 0.04, 0.262);
      headGroup.add(bridge);
    }
  }

}
