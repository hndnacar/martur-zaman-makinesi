/**
 * Martur Fompak | 3D Dijital İkiz Sahne Motoru (Three.js)
 * 4 istasyonlu otomotiv koltuk üretim hattı, 6 eksenli robot kolları,
 * Andon ikaz kuleleri, kritik nabız halkaları, kamera ön ayarları ve
 * etkileşimli 3D istasyon etiketlerini yönetir.
 */

window.MarturScene3D = (function () {
  let scene, camera, renderer, controls;
  let container, labelsLayer;
  let floorMat, gridHelper;

  const stationPositions = [-10.5, -3.5, 3.5, 10.5];
  const stationBeacons = [];
  const stationRings = [];
  const robotArms = [];
  const stationAnchors = [];
  const labelEls = [];
  const seats = [];

  let beltSpeed = 0.036;
  let autoOrbit = false;
  let cameraTargetPos = null;
  let controlsTargetPos = null;
  let onStationClickCallback = null;

  const clock = new THREE.Clock();

  function createCarSeatMesh() {
    const seatGroup = new THREE.Group();
    const fabricMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.2 });
    const palletMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.3 });

    const pallet = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.12, 1.32), palletMat);
    pallet.castShadow = true;
    seatGroup.add(pallet);

    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.25, 0.92), fabricMat);
    cushion.position.set(0, 0.22, 0.05);
    cushion.castShadow = true;
    seatGroup.add(cushion);

    const sideBolsterL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.3, 0.9), trimMat);
    sideBolsterL.position.set(-0.46, 0.28, 0.05);
    const sideBolsterR = sideBolsterL.clone();
    sideBolsterR.position.x = 0.46;
    seatGroup.add(sideBolsterL, sideBolsterR);

    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.12, 0.24), fabricMat);
    backrest.position.set(0, 0.78, -0.32);
    backrest.rotation.x = -0.18;
    backrest.castShadow = true;
    seatGroup.add(backrest);

    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.18), trimMat);
    headrest.position.set(0, 1.5, -0.43);
    seatGroup.add(headrest);

    return seatGroup;
  }

  function init(canvasContainerId, labelsLayerId, onStationClick) {
    container = document.getElementById(canvasContainerId);
    labelsLayer = document.getElementById(labelsLayerId);
    onStationClickCallback = onStationClick;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe2e8f0);
    scene.fog = new THREE.FogExp2(0xe2e8f0, 0.011);

    camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 1000);
    camera.position.set(0, 14, 23);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI / 2.1;
    controls.minDistance = 8;
    controls.maxDistance = 42;

    // Aydınlatma
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.95);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffffff, 0.9);
    sunLight.position.set(16, 28, 18);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.left = -22;
    sunLight.shadow.camera.right = 22;
    sunLight.shadow.camera.top = 18;
    sunLight.shadow.camera.bottom = -18;
    scene.add(sunLight);

    // Epoksi Fabrika Zemini
    floorMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 56), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    gridHelper = new THREE.GridHelper(64, 64, 0x94a3b8, 0xcbd5e1);
    gridHelper.position.y = 0.01;
    scene.add(gridHelper);

    // Güvenlik Yürüyüş Yolu Çizgileri
    const laneMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    [-5.8, 3.2].forEach((zPos) => {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(31, 0.14), laneMat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(0, 0.02, zPos);
      scene.add(strip);
    });

    // Ana Konveyör Hattı
    const beltLength = 29;
    const belt = new THREE.Mesh(
      new THREE.BoxGeometry(beltLength, 0.25, 2.45),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.45, roughness: 0.5 })
    );
    belt.position.y = 0.9;
    belt.castShadow = true;
    belt.receiveShadow = true;
    scene.add(belt);

    [-1.28, 1.28].forEach((z) => {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(beltLength, 0.34, 0.12),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 })
      );
      rail.position.set(0, 0.93, z);
      scene.add(rail);
    });

    for (let x = -12; x <= 12; x += 4) {
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.9, 2.2),
        new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.3 })
      );
      leg.position.set(x, 0.45, 0);
      scene.add(leg);
    }

    // 4 İstasyon + Robot Kollar + Andon Kuleleri + Zemin Durum Halkaları
    stationPositions.forEach((xPos, idx) => {
      const stGroup = new THREE.Group();
      stGroup.position.set(xPos, 0, 0);

      const platform = new THREE.Mesh(
        new THREE.BoxGeometry(4.0, 0.38, 3.4),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.32, roughness: 0.5 })
      );
      platform.position.set(0, 0.19, -3.2);
      platform.receiveShadow = true;
      stGroup.add(platform);

      // Zemin Nabız Halkası (Uyarı/Kritik vurgusu için)
      const ringGeo = new THREE.RingGeometry(1.75, 2.1, 32);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x10b981,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.22,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(0, 0.03, 0);
      stGroup.add(ring);
      stationRings.push({ mesh: ring, status: "normal" });

      const archMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.55, roughness: 0.38 });
      const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.7, 0.35), archMat);
      leftPillar.position.set(-1.55, 1.85, -1.55);
      leftPillar.castShadow = true;

      const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.7, 0.35), archMat);
      rightPillar.position.set(1.55, 1.85, -1.55);
      rightPillar.castShadow = true;

      const topBeam = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.42, 0.52), archMat);
      topBeam.position.set(0, 3.7, -1.55);
      stGroup.add(leftPillar, rightPillar, topBeam);

      // Andon Işık Kulesi
      const beaconMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.55,
      });
      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.92, 18), beaconMat);
      beacon.position.set(0, 4.38, -1.55);
      stGroup.add(beacon);
      stationBeacons.push(beacon);

      // 6 Eksenli Kurumsal Robot Kol
      const robotBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.56, 0.72, 0.82, 18),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.42, roughness: 0.35 })
      );
      robotBase.position.set(0, 0.8, -3.0);
      robotBase.castShadow = true;
      stGroup.add(robotBase);

      const armPivot = new THREE.Group();
      armPivot.position.set(0, 1.22, -3.0);

      const lowerArm = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 1.85, 0.34),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.22 })
      );
      lowerArm.position.set(0, 0.82, 0.3);
      lowerArm.rotation.x = 0.35;
      lowerArm.castShadow = true;

      const upperArm = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 1.65, 0.26),
        new THREE.MeshStandardMaterial({ color: 0x0369a1, metalness: 0.45 })
      );
      upperArm.position.set(0, 1.44, 1.2);
      upperArm.rotation.x = 1.12;
      upperArm.castShadow = true;

      armPivot.add(lowerArm, upperArm);
      stGroup.add(armPivot);
      robotArms.push({ pivot: armPivot, offset: idx * 1.5, speed: 1.0 });

      const anchor = new THREE.Object3D();
      anchor.position.set(xPos, 5.25, -1.55);
      scene.add(anchor);
      stationAnchors.push(anchor);

      // Tıklanabilir Yüzen Etiket
      const div = document.createElement("div");
      div.className = "floating-label";
      div.addEventListener("click", () => {
        focusStation(idx);
        if (onStationClickCallback) onStationClickCallback(idx);
      });
      labelsLayer.appendChild(div);
      labelEls.push(div);

      scene.add(stGroup);
    });

    // Konveyör Üzerindeki Koltuklar
    for (let i = 0; i < 11; i++) {
      const s = createCarSeatMesh();
      s.position.set(-13 + i * 2.5, 1.08, 0);
      scene.add(s);
      seats.push(s);
    }

    window.addEventListener("resize", handleResize);
    animate();
  }

  function handleResize() {
    if (!container || !camera || !renderer) return;
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  function setTheme(theme) {
    if (!scene) return;
    const isDark = theme === "dark";
    const bgHex = isDark ? 0x0b1322 : 0xe2e8f0;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.011);
    floorMat.color.setHex(isDark ? 0x111c30 : 0xf1f5f9);
  }

  function setCameraPreset(preset) {
    autoOrbit = false;
    if (preset === "overview") {
      cameraTargetPos = new THREE.Vector3(0, 14, 23);
      controlsTargetPos = new THREE.Vector3(0, 1.2, -0.5);
    } else if (preset === "top") {
      cameraTargetPos = new THREE.Vector3(0, 27, 4);
      controlsTargetPos = new THREE.Vector3(0, 0, -0.5);
    } else if (preset === "orbit") {
      autoOrbit = true;
      cameraTargetPos = null;
      controlsTargetPos = new THREE.Vector3(0, 1.2, -0.5);
    }
  }

  function focusStation(idx) {
    autoOrbit = false;
    const x = stationPositions[idx] || 0;
    cameraTargetPos = new THREE.Vector3(x + 3.2, 8.2, 11.2);
    controlsTargetPos = new THREE.Vector3(x, 1.8, -1.2);
  }

  function updateStations(stations, riskDetected) {
    beltSpeed = riskDetected ? 0.008 : 0.036;

    stations.forEach((st, idx) => {
      const beacon = stationBeacons[idx];
      const ringObj = stationRings[idx];
      if (!beacon || !ringObj) return;

      ringObj.status = st.status;
      if (st.status === "critical") {
        beacon.material.color.setHex(0xdc2626);
        beacon.material.emissive.setHex(0xdc2626);
        beacon.material.emissiveIntensity = 0.95;
        ringObj.mesh.material.color.setHex(0xdc2626);
        robotArms[idx].speed = 0.25;
      } else if (st.status === "warning") {
        beacon.material.color.setHex(0xd97706);
        beacon.material.emissive.setHex(0xd97706);
        beacon.material.emissiveIntensity = 0.75;
        ringObj.mesh.material.color.setHex(0xf59e0b);
        robotArms[idx].speed = 0.58;
      } else {
        beacon.material.color.setHex(0x10b981);
        beacon.material.emissive.setHex(0x059669);
        beacon.material.emissiveIntensity = 0.45;
        ringObj.mesh.material.color.setHex(0x10b981);
        robotArms[idx].speed = 1.0;
      }

      if (labelEls[idx]) {
        labelEls[idx].className = `floating-label ${st.status}`;
        labelEls[idx].innerHTML = `<strong>${st.code} · ${st.short_name}</strong><br>OEE %${st.oee} · ${st.cycle} · Kuyruk ${st.queue}`;
      }
    });
  }

  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    seats.forEach((seat) => {
      seat.position.x += beltSpeed;
      if (seat.position.x > 13.8) seat.position.x = -13.8;
    });

    robotArms.forEach((r) => {
      r.pivot.rotation.y = Math.sin(t * 2.2 * r.speed + r.offset) * 0.45;
      r.pivot.rotation.x = Math.cos(t * 2.8 * r.speed + r.offset) * 0.15;
    });

    stationRings.forEach((r) => {
      if (r.status === "critical") {
        const s = 1 + Math.sin(t * 5.2) * 0.16;
        r.mesh.scale.set(s, s, 1);
        r.mesh.material.opacity = 0.5 + Math.sin(t * 5.2) * 0.25;
      } else if (r.status === "warning") {
        const s = 1 + Math.sin(t * 3.0) * 0.08;
        r.mesh.scale.set(s, s, 1);
        r.mesh.material.opacity = 0.35;
      } else {
        r.mesh.scale.set(1, 1, 1);
        r.mesh.material.opacity = 0.15;
      }
    });

    if (autoOrbit) {
      camera.position.x = Math.sin(t * 0.22) * 24;
      camera.position.z = Math.cos(t * 0.22) * 24;
      camera.position.y = 13.5;
    } else if (cameraTargetPos) {
      camera.position.lerp(cameraTargetPos, 0.08);
      if (camera.position.distanceTo(cameraTargetPos) < 0.12) {
        cameraTargetPos = null;
      }
    }

    if (controlsTargetPos) {
      controls.target.lerp(controlsTargetPos, 0.08);
      if (controls.target.distanceTo(controlsTargetPos) < 0.08) {
        controlsTargetPos = null;
      }
    }

    // 3D -> 2D etiket projeksiyonu
    stationAnchors.forEach((anchor, idx) => {
      const vec = anchor.position.clone().project(camera);
      const visible = vec.z < 1;
      labelEls[idx].style.display = visible ? "block" : "none";
      if (visible) {
        const x = (vec.x * 0.5 + 0.5) * container.clientWidth;
        const y = (-vec.y * 0.5 + 0.5) * container.clientHeight;
        labelEls[idx].style.left = `${x}px`;
        labelEls[idx].style.top = `${y}px`;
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
    updateStations,
    handleResize,
  };
})();
