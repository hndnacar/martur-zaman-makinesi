/**
 * Martur Fompak | Gerçekçi 3D Fabrika Dijital İkizi (Three.js)
 *
 * Canlı fabrika bileşenleri:
 *  - 4 özgün istasyon makinesi (Kaynak, Sünger Kürleme Fırını, Kılıf Giydirme, Optik Kalite Kapısı)
 *  - Animasyonlu 3D fabrika operatörleri (reflektörlü yelekli operatörler + devriye gezen vardiya mühendisi)
 *  - Otonom AGV malzeme taşıma aracı (arka lojistik koridorunda canlı hareket)
 *  - Her istasyonda HMI kontrol terminalleri, güvenlik çitleri, zemin işaretleri
 *  - Aşamalı dönüşen 3D koltuklar (Metal İskelet -> Sarı Sünger -> Kılıflı Bitmiş Koltuk)
 *  - Canlı güncellenen 3D tavan Andon panosu
 */

window.MarturScene3D = (function () {
  let scene, camera, renderer, controls;
  let container, labelsLayer;
  let floorMat;
  let andonBoardCanvas, andonBoardCtx, andonBoardTexture;

  const stationPositions = [-10.8, -3.6, 3.6, 10.8];
  const stationBeacons = [];
  const stationRings = [];
  const robotArms = [];
  const operators = [];
  const stationAnchors = [];
  const labelEls = [];
  const pallets = [];

  let patrollingSupervisor = null;
  let agvUnit = null;
  let weldSparkLight = null;
  let weldSparkMesh = null;
  let qcLaserBeam = null;
  let curingGlowMat = null;

  let baseBeltSpeed = 0.036;
  let activeBottleneckIdx = -1;
  let activeReworkMode = false;
  let autoOrbit = false;
  let cameraTargetPos = null;
  let controlsTargetPos = null;
  let onStationClickCallback = null;

  const clock = new THREE.Clock();

  // ---------- Zemin İstasyon Plakası Dokusu ----------
  function createFloorBadgeTexture(code, subtitle) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "rgba(15, 23, 42, 0.08)";
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 240, 112);

    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 44px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(code, 128, 62);

    ctx.fillStyle = "#475569";
    ctx.font = "bold 20px 'Segoe UI', sans-serif";
    ctx.fillText(subtitle, 128, 98);

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  // ---------- Tavan Canlı 3D Andon Panosu ----------
  function createOverheadAndonBoard() {
    andonBoardCanvas = document.createElement("canvas");
    andonBoardCanvas.width = 1024;
    andonBoardCanvas.height = 192;
    andonBoardCtx = andonBoardCanvas.getContext("2d");
    andonBoardTexture = new THREE.CanvasTexture(andonBoardCanvas);
    andonBoardTexture.anisotropy = 4;

    const group = new THREE.Group();
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(11.8, 2.25, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.35 })
    );
    group.add(frame);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(11.3, 1.88),
      new THREE.MeshBasicMaterial({ map: andonBoardTexture })
    );
    screen.position.z = 0.19;
    group.add(screen);

    const rodMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7 });
    [-4.6, 4.6].forEach((x) => {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 10), rodMat);
      rod.position.set(x, 2.6, 0);
      group.add(rod);
    });

    group.position.set(0, 7.25, -5.8);
    scene.add(group);
    updateAndonBoard("HAT A-01 · BURSA ANA TESİS", 95.5, 99.6, 0, "NOMİNAL AKIŞ", false);
  }

  function updateAndonBoard(lineTitle, oee, sla, hour, statusLabel, isAlert) {
    if (!andonBoardCtx) return;
    const ctx = andonBoardCtx;
    ctx.fillStyle = "#0b1322";
    ctx.fillRect(0, 0, 1024, 192);

    ctx.strokeStyle = isAlert ? "#ef4444" : "#10b981";
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 1012, 180);

    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 26px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("MARTUR FOMPAK · SANAL İKİZ ANDON", 34, 52);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 36px 'Segoe UI', sans-serif";
    ctx.fillText(lineTitle, 34, 104);

    ctx.fillStyle = isAlert ? "#fca5a5" : "#6ee7b7";
    ctx.font = "bold 24px 'Segoe UI', sans-serif";
    ctx.fillText(`DURUM: ${statusLabel}   |   ZAMAN: T+${hour} SAAT`, 34, 152);

    ctx.textAlign = "right";
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 22px 'Segoe UI', sans-serif";
    ctx.fillText("HAT OEE", 785, 56);
    ctx.fillText("OEM JIS SLA", 986, 56);

    ctx.fillStyle = isAlert ? "#f87171" : "#34d399";
    ctx.font = "bold 54px 'Consolas', monospace";
    ctx.fillText(`%${oee}`, 785, 128);

    ctx.fillStyle = sla < 92 ? "#fbbf24" : "#38bdf8";
    ctx.fillText(`%${sla}`, 986, 128);

    andonBoardTexture.needsUpdate = true;
  }

  // ---------- 3D Fabrika Operatörü (İnsan Figürü) ----------
  function createFactoryOperator(helmetColor, vestColor, phaseOffset) {
    const person = new THREE.Group();

    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.7 });
    const vestMat = new THREE.MeshStandardMaterial({ color: vestColor, roughness: 0.55 });
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.7 });
    const helmetMat = new THREE.MeshStandardMaterial({ color: helmetColor, roughness: 0.35, metalness: 0.15 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });

    // Bacaklar & İş Botları
    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.12, 0.78, 0);
    const lLegMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.72, 10), pantsMat);
    lLegMesh.position.y = -0.34;
    lLegMesh.castShadow = true;
    const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.26), bootMat);
    lBoot.position.set(0, -0.73, 0.04);
    leftLeg.add(lLegMesh, lBoot);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.12, 0.78, 0);
    const rLegMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.72, 10), pantsMat);
    rLegMesh.position.y = -0.34;
    rLegMesh.castShadow = true;
    const rBoot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.26), bootMat);
    rBoot.position.set(0, -0.73, 0.04);
    rightLeg.add(rLegMesh, rBoot);

    person.add(leftLeg, rightLeg);

    // Gövde & Yüksek Görünürlüklü İş Güvenliği Yeleği
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.26), vestMat);
    torso.position.set(0, 1.12, 0);
    torso.castShadow = true;
    person.add(torso);

    const refStripe = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.07, 0.27), stripeMat);
    refStripe.position.set(0, 1.0, 0);
    person.add(refStripe);

    // Kafa & Baret
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.57, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), skinMat);
    head.castShadow = true;
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), helmetMat);
    helmet.position.y = 0.04;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.03, 14), helmetMat);
    brim.position.set(0, 0.05, 0.04);
    headGroup.add(head, helmet, brim);
    person.add(headGroup);

    // Kollar
    const leftArm = new THREE.Group();
    leftArm.position.set(-0.29, 1.36, 0);
    const lArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.52, 10), shirtMat);
    lArmMesh.position.y = -0.24;
    lArmMesh.castShadow = true;
    leftArm.add(lArmMesh);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.29, 1.36, 0);
    const rArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.52, 10), shirtMat);
    rArmMesh.position.y = -0.24;
    rArmMesh.castShadow = true;
    rightArm.add(rArmMesh);

    person.add(leftArm, rightArm);

    return { group: person, leftLeg, rightLeg, leftArm, rightArm, headGroup, phaseOffset };
  }

  // ---------- HMI Operatör Kontrol Konsolu ----------
  function createHmiConsole() {
    const g = new THREE.Group();
    const standMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.4 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.55), standMat);
    base.position.y = 0.04;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 0.16), standMat);
    post.position.y = 0.56;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.44, 0.08), standMat);
    panel.position.set(0, 1.18, 0.06);
    panel.rotation.x = -0.38;
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.52, 0.34),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    screen.position.set(0, 1.19, 0.11);
    screen.rotation.x = -0.38;
    g.add(base, post, panel, screen);
    return g;
  }

  // ---------- Otonom AGV Malzeme Aracı ----------
  function createAgvVehicle() {
    const agv = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.35, roughness: 0.4 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.45 });
    const binMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.38, 1.2), bodyMat);
    chassis.position.y = 0.28;
    chassis.castShadow = true;
    agv.add(chassis);

    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.14, 1.24), darkMat);
    bumper.position.y = 0.14;
    agv.add(bumper);

    // Üstündeki 2 Malzeme Kasası
    [-0.48, 0.48].forEach((bx) => {
      const bin = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.56, 0.96), binMat);
      bin.position.set(bx, 0.74, 0);
      bin.castShadow = true;
      agv.add(bin);
    });

    // Ön Mavi Güvenlik Işığı
    const safetyLight = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 0.65),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
    );
    safetyLight.rotation.x = -Math.PI / 2;
    safetyLight.position.set(1.65, 0.03, 0);
    agv.add(safetyLight);

    agv.position.set(-14, 0, -5.9);
    scene.add(agv);
    return agv;
  }

  // ---------- 6 Eksenli Eklemli Robot Kolu ----------
  function createArticulatedRobot(primaryHex, accentHex, idx) {
    const root = new THREE.Group();
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.35 });
    const bodyMat = new THREE.MeshStandardMaterial({ color: primaryHex, metalness: 0.35, roughness: 0.35 });
    const jointMat = new THREE.MeshStandardMaterial({ color: accentHex, metalness: 0.5, roughness: 0.3 });

    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.72, 0.65, 20), baseMat);
    pedestal.position.y = 0.32;
    pedestal.castShadow = true;
    root.add(pedestal);

    const turret = new THREE.Group();
    turret.position.y = 0.65;
    root.add(turret);

    const shoulderHub = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.55, 16), bodyMat);
    shoulderHub.position.y = 0.28;
    shoulderHub.castShadow = true;
    turret.add(shoulderHub);

    const lowerArmPivot = new THREE.Group();
    lowerArmPivot.position.set(0, 0.52, 0);
    turret.add(lowerArmPivot);

    const lowerArm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.75, 0.34), bodyMat);
    lowerArm.position.set(0, 0.85, 0.18);
    lowerArm.rotation.x = 0.25;
    lowerArm.castShadow = true;
    lowerArmPivot.add(lowerArm);

    const elbowJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.44, 14), jointMat);
    elbowJoint.rotation.z = Math.PI / 2;
    elbowJoint.position.set(0, 1.65, 0.45);
    lowerArmPivot.add(elbowJoint);

    const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.65, 0.26), jointMat);
    upperArm.position.set(0, 1.62, 1.28);
    upperArm.rotation.x = 1.48;
    upperArm.castShadow = true;
    lowerArmPivot.add(upperArm);

    const wristHead = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.42, 12), baseMat);
    wristHead.position.set(0, 1.5, 2.15);
    wristHead.rotation.x = Math.PI / 2;
    lowerArmPivot.add(wristHead);

    const toolTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.38, 10),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.7 })
    );
    toolTip.position.set(0, 1.32, 2.38);
    toolTip.rotation.x = Math.PI * 0.88;
    lowerArmPivot.add(toolTip);

    robotArms.push({ turret, lowerArmPivot, offset: idx * 1.65, speed: 1.0 });
    return root;
  }

  // ---------- Aşamalı Dönüşen 3D Araç Koltuğu Paleti ----------
  function createProgressiveSeatPallet() {
    const group = new THREE.Group();

    const palletMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.4 });
    const pallet = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.13, 1.42), palletMat);
    pallet.castShadow = true;
    pallet.receiveShadow = true;
    group.add(pallet);

    const ledMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.7 });
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.55), ledMat);
    led.position.set(0.68, 0.04, 0);
    group.add(led);

    // AŞAMA 1: Metal İskelet
    const frameGroup = new THREE.Group();
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.92), steelMat);
    railL.position.set(-0.38, 0.15, 0.04);
    const railR = railL.clone();
    railR.position.x = 0.38;
    const crossF = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 0.08), steelMat);
    crossF.position.set(0, 0.15, 0.44);
    const crossB = crossF.clone();
    crossB.position.z = -0.34;
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.02, 0.08), steelMat);
    postL.position.set(-0.36, 0.66, -0.36);
    postL.rotation.x = -0.16;
    const postR = postL.clone();
    postR.position.x = 0.36;
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.08), steelMat);
    topBar.position.set(0, 1.15, -0.44);
    frameGroup.add(railL, railR, crossF, crossB, postL, postR, topBar);
    group.add(frameGroup);

    // AŞAMA 2: Poliüretan Sünger
    const foamGroup = new THREE.Group();
    const foamMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.92, metalness: 0.0 });
    const foamBase = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.24, 0.88), foamMat);
    foamBase.position.set(0, 0.24, 0.05);
    foamBase.castShadow = true;
    const foamBack = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.06, 0.22), foamMat);
    foamBack.position.set(0, 0.76, -0.32);
    foamBack.rotation.x = -0.18;
    foamBack.castShadow = true;
    foamGroup.add(foamBase, foamBack);
    group.add(foamGroup);

    // AŞAMA 3: Kılıflı & Başlıklı Bitmiş Koltuk
    const trimGroup = new THREE.Group();
    const fabricMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.68 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.42, metalness: 0.15 });

    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.28, 0.92), fabricMat);
    cushion.position.set(0, 0.25, 0.05);
    cushion.castShadow = true;

    const bolsterL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.34, 0.9), accentMat);
    bolsterL.position.set(-0.47, 0.3, 0.05);
    const bolsterR = bolsterL.clone();
    bolsterR.position.x = 0.47;

    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.94, 1.14, 0.26), fabricMat);
    backrest.position.set(0, 0.8, -0.32);
    backrest.rotation.x = -0.18;
    backrest.castShadow = true;

    const stitchStripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.98, 0.28), accentMat);
    stitchStripe.position.set(0, 0.8, -0.32);
    stitchStripe.rotation.x = -0.18;

    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.3, 0.19), accentMat);
    headrest.position.set(0, 1.54, -0.44);
    headrest.castShadow = true;

    trimGroup.add(cushion, bolsterL, bolsterR, backrest, stitchStripe, headrest);
    group.add(trimGroup);

    return { group, frameGroup, foamGroup, trimGroup, ledMat };
  }

  // ---------- 4 Özgün İstasyon + Operatörler + HMI Konsolları ----------
  function buildStation(xPos, idx) {
    const stGroup = new THREE.Group();
    stGroup.position.set(xPos, 0, 0);

    const floorSubtitles = ["KAYNAK", "SÜNGER", "GİYDİRME", "KALİTE"];

    // Zemin İstasyon Plakası
    const badgePlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 1.55),
      new THREE.MeshBasicMaterial({
        map: createFloorBadgeTexture(`ST-0${idx + 1}`, floorSubtitles[idx]),
        transparent: true,
      })
    );
    badgePlane.rotation.x = -Math.PI / 2;
    badgePlane.position.set(0, 0.025, 3.25);
    stGroup.add(badgePlane);

    // Zemin Durum Halkası
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.85, 2.2, 36),
      new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0.25 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.03, 0);
    stGroup.add(ring);
    stationRings.push({ mesh: ring, status: "normal" });

    // Arka Makine Platformu
    const platform = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.36, 3.6),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.35, roughness: 0.55 })
    );
    platform.position.set(0, 0.18, -3.35);
    platform.receiveShadow = true;
    stGroup.add(platform);

    // Portal Kemer
    const archMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.55, roughness: 0.38 });
    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 3.85, 0.34), archMat);
    leftPillar.position.set(-1.7, 1.92, -1.6);
    leftPillar.castShadow = true;
    const rightPillar = leftPillar.clone();
    rightPillar.position.x = 1.7;
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.42, 0.5), archMat);
    topBeam.position.set(0, 3.85, -1.6);
    stGroup.add(leftPillar, rightPillar, topBeam);

    // Andon Işık Kulesi
    const towerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.45, 10), archMat);
    towerPole.position.set(0, 4.25, -1.6);
    stGroup.add(towerPole);

    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.65,
    });
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.92, 18), beaconMat);
    beacon.position.set(0, 4.9, -1.6);
    stGroup.add(beacon);
    stationBeacons.push(beacon);

    // Ön Tarafta HMI Kontrol Konsolu + Canlı Fabrika Operatörü (İnsan)
    const consoleUnit = createHmiConsole();
    consoleUnit.position.set(-1.75, 0, 2.05);
    consoleUnit.rotation.y = Math.PI * 0.85;
    stGroup.add(consoleUnit);

    const helmetColors = [0xf59e0b, 0x0284c7, 0x0284c7, 0x10b981];
    const vestColors = [0xfacc15, 0xf97316, 0xfacc15, 0x22c55e];
    const op = createFactoryOperator(helmetColors[idx], vestColors[idx], idx * 1.4);
    op.group.position.set(idx % 2 === 0 ? -1.45 : 1.55, 0, 2.45);
    op.group.rotation.y = idx % 2 === 0 ? Math.PI * 0.9 : -Math.PI * 0.85;
    stGroup.add(op.group);
    operators.push(op);

    // İstasyon Makineleri
    if (idx === 0) {
      const robot = createArticulatedRobot(0xf97316, 0x1e293b, idx);
      robot.position.set(0, 0.36, -3.15);
      stGroup.add(robot);

      weldSparkLight = new THREE.PointLight(0xffb703, 0, 5.5);
      weldSparkLight.position.set(0, 1.65, -0.2);
      stGroup.add(weldSparkLight);

      weldSparkMesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 0),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.9 })
      );
      weldSparkMesh.position.set(0, 1.55, -0.15);
      stGroup.add(weldSparkMesh);

      const postMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
      [-2.1, 2.1].forEach((bx) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.25, 10), postMat);
        post.position.set(bx, 0.62, -1.9);
        stGroup.add(post);
      });
    } else if (idx === 1) {
      const robot = createArticulatedRobot(0x0284c7, 0xf8fafc, idx);
      robot.position.set(-0.7, 0.36, -3.25);
      stGroup.add(robot);

      const ovenHood = new THREE.Mesh(
        new THREE.BoxGeometry(3.1, 1.85, 2.85),
        new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.45, roughness: 0.4, transparent: true, opacity: 0.72 })
      );
      ovenHood.position.set(0, 2.2, 0);
      ovenHood.castShadow = true;
      stGroup.add(ovenHood);

      curingGlowMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.55 });
      const heatStrip = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.14, 2.92), curingGlowMat);
      heatStrip.position.set(0, 2.95, 0);
      stGroup.add(heatStrip);
    } else if (idx === 2) {
      const robot = createArticulatedRobot(0x0284c7, 0x0ea5e9, idx);
      robot.position.set(0, 0.36, -3.15);
      stGroup.add(robot);

      const rollRack = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 1.5, 0.9),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 })
      );
      rollRack.position.set(1.65, 1.1, -3.3);
      stGroup.add(rollRack);

      const fabricRoll = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.95, 18),
        new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.85 })
      );
      fabricRoll.rotation.z = Math.PI / 2;
      fabricRoll.position.set(1.65, 1.75, -3.3);
      stGroup.add(fabricRoll);
    } else {
      const robot = createArticulatedRobot(0x059669, 0xf8fafc, idx);
      robot.position.set(0, 0.36, -3.2);
      stGroup.add(robot);

      const scanL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.6, 0.32), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6 }));
      scanL.position.set(0, 1.9, -1.45);
      const scanR = scanL.clone();
      scanR.position.z = 1.45;
      const scanTop = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 3.2), new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.5 }));
      scanTop.position.set(0, 3.2, 0);
      stGroup.add(scanL, scanR, scanTop);

      qcLaserBeam = new THREE.Mesh(
        new THREE.PlaneGeometry(0.08, 2.2),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
      );
      qcLaserBeam.rotation.y = Math.PI / 2;
      qcLaserBeam.position.set(0, 2.05, 0);
      stGroup.add(qcLaserBeam);
    }

    const anchor = new THREE.Object3D();
    anchor.position.set(xPos, 5.75, -1.6);
    scene.add(anchor);
    stationAnchors.push(anchor);

    const div = document.createElement("div");
    div.className = "floating-label";
    div.addEventListener("click", () => {
      focusStation(idx);
      if (onStationClickCallback) onStationClickCallback(idx);
    });
    labelsLayer.appendChild(div);
    labelEls.push(div);

    scene.add(stGroup);
  }

  // ---------- Sahne Başlatma ----------
  function init(canvasContainerId, labelsLayerId, onStationClick) {
    container = document.getElementById(canvasContainerId);
    labelsLayer = document.getElementById(labelsLayerId);
    onStationClickCallback = onStationClick;

    const initW = container.clientWidth || window.innerWidth;
    const initH = container.clientHeight || window.innerHeight;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe6edf5);
    scene.fog = new THREE.FogExp2(0xe6edf5, 0.009);

    camera = new THREE.PerspectiveCamera(40, initW / initH, 0.1, 1000);
    camera.position.set(0, 14.8, 28.5);

    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.target.set(0, 2.0, -1.2);
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.minDistance = 8;
    controls.maxDistance = 48;

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.0);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffffff, 0.92);
    sunLight.position.set(16, 30, 18);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.left = -24;
    sunLight.shadow.camera.right = 24;
    sunLight.shadow.camera.top = 20;
    sunLight.shadow.camera.bottom = -20;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.35);
    rimLight.position.set(-18, 12, -16);
    scene.add(rimLight);

    // Epoksi Fabrika Zemini
    floorMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 0.72, metalness: 0.05 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(92, 66), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const gridHelper = new THREE.GridHelper(68, 68, 0x94a3b8, 0xdbe4ee);
    gridHelper.position.y = 0.01;
    scene.add(gridHelper);

    // Yürüyüş Yolu & AGV Güvenlik Çizgileri
    const laneMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    [-6.9, -4.9, 4.35, 5.75].forEach((zPos) => {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(34, 0.12), laneMat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(0, 0.02, zPos);
      scene.add(strip);
    });

    // Yeşil Yaya Yürüyüş Yolu
    const walkLane = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 1.28),
      new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.14 })
    );
    walkLane.rotation.x = -Math.PI / 2;
    walkLane.position.set(0, 0.015, 5.05);
    scene.add(walkLane);

    // Arka Fabrika Kolonları
    const colMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 });
    [-16, -5.5, 5.5, 16].forEach((cx) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 9.5, 0.65), colMat);
      col.position.set(cx, 4.75, -7.8);
      col.castShadow = true;
      scene.add(col);
    });

    // Ana Konveyör Hattı
    const beltLength = 31;
    const belt = new THREE.Mesh(
      new THREE.BoxGeometry(beltLength, 0.24, 2.5),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.45, roughness: 0.55 })
    );
    belt.position.y = 0.9;
    belt.castShadow = true;
    belt.receiveShadow = true;
    scene.add(belt);

    [-1.3, 1.3].forEach((z) => {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(beltLength, 0.34, 0.13),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 })
      );
      rail.position.set(0, 0.93, z);
      scene.add(rail);
    });

    for (let x = -14; x <= 14; x += 3.5) {
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.9, 2.3),
        new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.35 })
      );
      leg.position.set(x, 0.45, 0);
      scene.add(leg);
    }

    // 4 İstasyon + Operatörler + Tavan Andon + AGV + Devriye Vardiya Mühendisi
    stationPositions.forEach((xPos, idx) => buildStation(xPos, idx));
    createOverheadAndonBoard();
    agvUnit = createAgvVehicle();

    patrollingSupervisor = createFactoryOperator(0xffffff, 0x0284c7, 0);
    patrollingSupervisor.group.position.set(-12, 0, 5.05);
    patrollingSupervisor.group.rotation.y = Math.PI / 2;
    scene.add(patrollingSupervisor.group);

    // 12 Aşamalı Araç Koltuğu Paleti
    for (let i = 0; i < 12; i++) {
      const p = createProgressiveSeatPallet();
      p.group.position.set(-14.5 + i * 2.55, 1.08, 0);
      scene.add(p.group);
      pallets.push(p);
    }

    window.addEventListener("resize", handleResize);
    animate();
  }

  function handleResize() {
    if (!container || !camera || !renderer) return;
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  function setTheme(theme) {
    if (!scene) return;
    const isDark = theme === "dark";
    const bgHex = isDark ? 0x0b1322 : 0xe6edf5;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.009);
    floorMat.color.setHex(isDark ? 0x111c30 : 0xf4f7fb);
  }

  function setCameraPreset(preset) {
    autoOrbit = false;
    if (preset === "overview") {
      cameraTargetPos = new THREE.Vector3(0, 14.8, 28.5);
      controlsTargetPos = new THREE.Vector3(0, 2.0, -1.2);
    } else if (preset === "top") {
      cameraTargetPos = new THREE.Vector3(0, 29, 4.5);
      controlsTargetPos = new THREE.Vector3(0, 0, -0.8);
    } else if (preset === "orbit") {
      autoOrbit = true;
      cameraTargetPos = null;
      controlsTargetPos = new THREE.Vector3(0, 1.8, -0.8);
    }
  }

  function focusStation(idx) {
    autoOrbit = false;
    const x = stationPositions[idx] || 0;
    cameraTargetPos = new THREE.Vector3(x + 3.4, 7.2, 10.6);
    controlsTargetPos = new THREE.Vector3(x, 1.8, -0.5);
  }

  function updateFromState(state) {
    const stations = state.stations || [];
    const sc = state.scenario || {};
    const isAlert = Boolean(state.risk_detected || state.applied_card === "speed_boost");

    activeReworkMode = state.applied_card === "speed_boost" && state.risk_horizon_active;
    activeBottleneckIdx = stations.findIndex((s) => s.status === "critical");
    baseBeltSpeed = isAlert ? 0.011 : 0.036;

    const statusLabel = state.risk_detected
      ? "DARBOĞAZ ALARMI"
      : activeReworkMode
      ? "KALİTE / REWORK ALARMI"
      : state.applied_card && state.risk_horizon_active
      ? "AI KORUMADA"
      : "NOMİNAL AKIŞ";

    updateAndonBoard(
      `${sc.line_code || "HAT A-01"} · ${(sc.plant || "BURSA").toUpperCase()}`,
      state.overall_oee,
      state.jis_sla_score,
      state.hour,
      statusLabel,
      isAlert
    );

    stations.forEach((st, idx) => {
      const beacon = stationBeacons[idx];
      const ringObj = stationRings[idx];
      if (!beacon || !ringObj) return;

      ringObj.status = st.status;
      if (st.status === "critical") {
        beacon.material.color.setHex(0xdc2626);
        beacon.material.emissive.setHex(0xdc2626);
        beacon.material.emissiveIntensity = 1.0;
        ringObj.mesh.material.color.setHex(0xdc2626);
        robotArms[idx].speed = 0.25;
      } else if (st.status === "warning") {
        beacon.material.color.setHex(0xd97706);
        beacon.material.emissive.setHex(0xd97706);
        beacon.material.emissiveIntensity = 0.78;
        ringObj.mesh.material.color.setHex(0xf59e0b);
        robotArms[idx].speed = 0.58;
      } else {
        beacon.material.color.setHex(0x10b981);
        beacon.material.emissive.setHex(0x059669);
        beacon.material.emissiveIntensity = 0.5;
        ringObj.mesh.material.color.setHex(0x10b981);
        robotArms[idx].speed = 1.0;
      }

      if (labelEls[idx]) {
        labelEls[idx].className = `floating-label ${st.status}`;
        labelEls[idx].innerHTML = `<strong>${st.code} · ${st.short_name}</strong><span>OEE %${st.oee} · ${st.cycle} · Kuyruk ${st.queue}</span>`;
      }
    });
  }

  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    // Konveyör Paletleri + Aşamalı Koltuk Dönüşümü
    const bottleneckX = activeBottleneckIdx >= 0 ? stationPositions[activeBottleneckIdx] : null;
    pallets.forEach((p, i) => {
      let stepSpeed = baseBeltSpeed;
      const x = p.group.position.x;
      if (bottleneckX !== null && x < bottleneckX + 0.6 && x > bottleneckX - 5.2) {
        stepSpeed = baseBeltSpeed * 0.45;
      }
      p.group.position.x += stepSpeed;
      if (p.group.position.x > 15.0) p.group.position.x = -15.0;

      const px = p.group.position.x;
      p.frameGroup.visible = px < 3.4;
      p.foamGroup.visible = px >= -3.4 && px < 3.4;
      p.trimGroup.visible = px >= 3.4;

      if (px > 10.6 && activeReworkMode && i % 3 === 0) {
        p.ledMat.color.setHex(0xdc2626);
        p.ledMat.emissive.setHex(0xdc2626);
      } else if (px > 10.6) {
        p.ledMat.color.setHex(0x10b981);
        p.ledMat.emissive.setHex(0x10b981);
      } else {
        p.ledMat.color.setHex(0x38bdf8);
        p.ledMat.emissive.setHex(0x0284c7);
      }
    });

    // Robot Kolları
    robotArms.forEach((r) => {
      r.turret.rotation.y = Math.sin(t * 2.1 * r.speed + r.offset) * 0.48;
      r.lowerArmPivot.rotation.x = Math.cos(t * 2.6 * r.speed + r.offset) * 0.16;
    });

    // İstasyon Operatörlerinin Canlı Çalışma Hareketi
    operators.forEach((op) => {
      op.headGroup.rotation.y = Math.sin(t * 1.3 + op.phaseOffset) * 0.28;
      op.rightArm.rotation.x = -0.55 + Math.sin(t * 2.5 + op.phaseOffset) * 0.22;
      op.leftArm.rotation.x = -0.35 + Math.cos(t * 2.1 + op.phaseOffset) * 0.16;
    });

    // Ön Yaya Yolunda Devriye Gezen Vardiya Mühendisi
    if (patrollingSupervisor) {
      const walkX = Math.sin(t * 0.22) * 13.5;
      const walkDir = Math.cos(t * 0.22) >= 0 ? 1 : -1;
      patrollingSupervisor.group.position.x = walkX;
      patrollingSupervisor.group.rotation.y = walkDir > 0 ? Math.PI / 2 : -Math.PI / 2;
      const stride = Math.sin(t * 5.2) * 0.42;
      patrollingSupervisor.leftLeg.rotation.x = stride;
      patrollingSupervisor.rightLeg.rotation.x = -stride;
      patrollingSupervisor.leftArm.rotation.x = -stride * 0.7;
      patrollingSupervisor.rightArm.rotation.x = stride * 0.7;
    }

    // Arka Lojistik Koridorundaki Otonom AGV
    if (agvUnit) {
      agvUnit.position.x += 0.045;
      if (agvUnit.position.x > 16.5) agvUnit.position.x = -16.5;
    }

    // Kaynak Kıvılcımı
    if (weldSparkLight && weldSparkMesh) {
      const sparkOn = Math.sin(t * 24) > 0.65 && robotArms[0].speed > 0.4;
      weldSparkLight.intensity = sparkOn ? 2.4 : 0;
      weldSparkMesh.visible = sparkOn;
      if (sparkOn) {
        weldSparkMesh.rotation.y += 0.35;
        weldSparkMesh.scale.setScalar(0.8 + Math.random() * 0.6);
      }
    }

    if (curingGlowMat) {
      curingGlowMat.opacity = 0.4 + Math.sin(t * 3.2) * 0.2;
    }

    if (qcLaserBeam) {
      qcLaserBeam.position.x = Math.sin(t * 3.5) * 0.6;
      qcLaserBeam.material.color.setHex(activeReworkMode ? 0xef4444 : 0x38bdf8);
    }

    stationRings.forEach((r) => {
      if (r.status === "critical") {
        const s = 1 + Math.sin(t * 5.2) * 0.18;
        r.mesh.scale.set(s, s, 1);
        r.mesh.material.opacity = 0.55 + Math.sin(t * 5.2) * 0.25;
      } else if (r.status === "warning") {
        const s = 1 + Math.sin(t * 3.0) * 0.08;
        r.mesh.scale.set(s, s, 1);
        r.mesh.material.opacity = 0.38;
      } else {
        r.mesh.scale.set(1, 1, 1);
        r.mesh.material.opacity = 0.16;
      }
    });

    if (autoOrbit) {
      camera.position.x = Math.sin(t * 0.2) * 27;
      camera.position.z = Math.cos(t * 0.2) * 27;
      camera.position.y = 14.5;
    } else if (cameraTargetPos) {
      camera.position.lerp(cameraTargetPos, 0.08);
      if (camera.position.distanceTo(cameraTargetPos) < 0.12) cameraTargetPos = null;
    }

    if (controlsTargetPos) {
      controls.target.lerp(controlsTargetPos, 0.08);
      if (controls.target.distanceTo(controlsTargetPos) < 0.08) controlsTargetPos = null;
    }

    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    stationAnchors.forEach((anchor, idx) => {
      const vec = anchor.position.clone().project(camera);
      const visible = vec.z < 1 && vec.x >= -1.1 && vec.x <= 1.1 && vec.y >= -1.1 && vec.y <= 1.1;
      labelEls[idx].style.display = visible ? "flex" : "none";
      if (visible) {
        labelEls[idx].style.left = `${(vec.x * 0.5 + 0.5) * w}px`;
        labelEls[idx].style.top = `${(-vec.y * 0.5 + 0.5) * h}px`;
      }
    });

    controls.update();
    renderer.render(scene, camera);
  }

  return {
    init,
    setTheme,
    setCameraPreset,
    focusStation,
    updateFromState,
    handleResize,
  };
})();
