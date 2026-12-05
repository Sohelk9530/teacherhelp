/* ==========================================================================
   TeacherPulse 3D — Master JavaScript Controller
   3D WebGL (Three.js), Interactive AI Engines, Realtime Utilities & Audio
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // -------------------------------------------------------------------------
  // 1. STATE & GLOBAL CONFIG
  // -------------------------------------------------------------------------
  const state = {
    soundEnabled: true,
    theme: localStorage.getItem('tp_theme') || 'dark',
    current3DModelIndex: 0,
    lightingMode: 0,
    timer: {
      totalSeconds: 300,
      remainingSeconds: 300,
      intervalId: null,
      isRunning: false
    },
    students: [
      'Maya Lin', 'Liam Chen', 'Sophia Martinez', 'Elijah Jackson', 
      'Aria Patel', 'Noah Kim', 'Zoe Robinson', 'Lucas Silva'
    ],
    attendance: {
      'Maya Lin': 'present',
      'Liam Chen': 'present',
      'Sophia Martinez': 'present',
      'Elijah Jackson': 'present',
      'Aria Patel': 'present',
      'Noah Kim': 'present',
      'Zoe Robinson': 'present',
      'Lucas Silva': 'present'
    }
  };

  // -------------------------------------------------------------------------
  // 2. SYNTHETIC WEB AUDIO ENGINE (No External Assets Required)
  // -------------------------------------------------------------------------
  const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

  function playTone(freq, type = 'sine', duration = 0.15, gainVal = 0.08) {
    if (!state.soundEnabled) return;
    try {
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (e) {
      console.warn('Audio not allowed yet:', e);
    }
  }

  function playSchoolChime() {
    if (!state.soundEnabled) return;
    // Harmonic pleasant two-tone school chime (Westminster cadence chord)
    const tones = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    tones.forEach((tone, idx) => {
      setTimeout(() => {
        playTone(tone, 'sine', 0.8, 0.12);
      }, idx * 180);
    });
  }

  function playSuccessDing() {
    if (!state.soundEnabled) return;
    playTone(587.33, 'triangle', 0.15, 0.09); // D5
    setTimeout(() => playTone(880, 'sine', 0.4, 0.1), 120); // A5
  }

  // Sound toggle button handler
  const soundToggleBtn = document.getElementById('sound-toggle-btn');
  if (soundToggleBtn) {
    soundToggleBtn.addEventListener('click', () => {
      state.soundEnabled = !state.soundEnabled;
      const icon = soundToggleBtn.querySelector('i');
      if (state.soundEnabled) {
        icon.className = 'fa-solid fa-volume-high';
        showToast('Sound effects enabled');
        playSuccessDing();
      } else {
        icon.className = 'fa-solid fa-volume-xmark';
        showToast('Sound effects muted');
      }
    });
  }

  // -------------------------------------------------------------------------
  // 3. TOAST NOTIFICATION UTILITY
  // -------------------------------------------------------------------------
  function showToast(message, iconClass = 'fa-circle-check text-cyan') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<i class="fa-solid ${iconClass}"></i> <span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(15px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }

  // -------------------------------------------------------------------------
  // 4. THREE.JS 3D SPATIAL SCENE ENGINE
  // -------------------------------------------------------------------------
  let scene, camera, renderer, mainMeshGroup, particleSystem;
  let pointLight1, pointLight2, ambientLight;
  let targetRotationX = 0, targetRotationY = 0;
  let currentMeshShape = null;

  function initThreeScene() {
    const canvas = document.getElementById('webgl-canvas');
    if (!canvas) return;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 24;

    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Lights
    ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    pointLight1 = new THREE.PointLight(0x06b6d4, 2.5, 50);
    pointLight1.position.set(10, 10, 10);
    scene.add(pointLight1);

    pointLight2 = new THREE.PointLight(0x8b5cf6, 2.5, 50);
    pointLight2.position.set(-10, -10, 10);
    scene.add(pointLight2);

    // Group for primary educational 3D objects
    mainMeshGroup = new THREE.Group();
    scene.add(mainMeshGroup);

    // Construct primary 3D visual: Knowledge Polyhedron & Orbital Rings
    buildEducational3DModel(0);

    // Ambient floating star/particle grid
    createParticleConstellation();

    // Mouse parallax tracking
    window.addEventListener('mousemove', onMouseMoveParallax);
    window.addEventListener('resize', onWindowResize);

    // Start 60fps render loop
    animateThree();
  }

  function buildEducational3DModel(typeIndex) {
    // Clear existing children
    while (mainMeshGroup.children.length > 0) {
      const obj = mainMeshGroup.children[0];
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
        else obj.material.dispose();
      }
      mainMeshGroup.remove(obj);
    }

    if (typeIndex === 0) {
      // 0: Atomic / Polyhedron of Knowledge (Icosahedron + Rings)
      const coreGeo = new THREE.IcosahedronGeometry(4.2, 1);
      const coreMat = new THREE.MeshStandardMaterial({
        color: 0x06b6d4,
        roughness: 0.2,
        metalness: 0.85,
        wireframe: true
      });
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      mainMeshGroup.add(coreMesh);

      // Inner glowing core
      const innerGeo = new THREE.SphereGeometry(2.3, 24, 24);
      const innerMat = new THREE.MeshStandardMaterial({
        color: 0x8b5cf6,
        roughness: 0.1,
        metalness: 0.3,
        emissive: 0x4f46e5,
        emissiveIntensity: 0.35
      });
      const innerMesh = new THREE.Mesh(innerGeo, innerMat);
      mainMeshGroup.add(innerMesh);

      // Orbital Rings (Representation of Curriculum orbits)
      const ringGeo = new THREE.TorusGeometry(6.4, 0.08, 16, 100);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const ring1 = new THREE.Mesh(ringGeo, ringMat);
      ring1.rotation.x = Math.PI / 3;
      mainMeshGroup.add(ring1);

      const ring2 = new THREE.Mesh(ringGeo, ringMat);
      ring2.rotation.y = Math.PI / 4;
      mainMeshGroup.add(ring2);

    } else if (typeIndex === 1) {
      // 1: Torus Knot of STEM & Mathematical Infinity
      const knotGeo = new THREE.TorusKnotGeometry(3.6, 1.1, 120, 16);
      const knotMat = new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        roughness: 0.18,
        metalness: 0.8,
        wireframe: false
      });
      const knotMesh = new THREE.Mesh(knotGeo, knotMat);
      mainMeshGroup.add(knotMesh);

      const wireGeo = new THREE.TorusKnotGeometry(3.65, 1.12, 64, 8);
      const wireMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4, wireframe: true });
      const wireMesh = new THREE.Mesh(wireGeo, wireMat);
      mainMeshGroup.add(wireMesh);

    } else if (typeIndex === 2) {
      // 2: Cyber-Tesseract Cube of Digital Pedagogy
      const cubeGeo = new THREE.BoxGeometry(5.2, 5.2, 5.2);
      const cubeMat = new THREE.MeshStandardMaterial({
        color: 0x3b82f6,
        roughness: 0.25,
        metalness: 0.75,
        wireframe: true
      });
      const cubeMesh = new THREE.Mesh(cubeGeo, cubeMat);
      mainMeshGroup.add(cubeMesh);

      const smallBoxGeo = new THREE.BoxGeometry(2.6, 2.6, 2.6);
      const smallBoxMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.4
      });
      const smallBox = new THREE.Mesh(smallBoxGeo, smallBoxMat);
      mainMeshGroup.add(smallBox);
    }

    // Offset position to balance page layout
    mainMeshGroup.position.set(7, 0, -2);
    if (window.innerWidth < 1024) {
      mainMeshGroup.position.set(0, 0, -8);
    }
  }

  function createParticleConstellation() {
    const particleCount = 280;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    const color1 = new THREE.Color(0x06b6d4);
    const color2 = new THREE.Color(0x8b5cf6);

    for (let i = 0; i < particleCount * 3; i += 3) {
      positions[i] = (Math.random() - 0.5) * 80;
      positions[i + 1] = (Math.random() - 0.5) * 60;
      positions[i + 2] = (Math.random() - 0.5) * 50;

      const mixed = color1.clone().lerp(color2, Math.random());
      colors[i] = mixed.r;
      colors[i + 1] = mixed.g;
      colors[i + 2] = mixed.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.35,
      vertexColors: true,
      transparent: true,
      opacity: 0.65
    });

    particleSystem = new THREE.Points(geometry, material);
    scene.add(particleSystem);
  }

  function onMouseMoveParallax(e) {
    const normX = (e.clientX / window.innerWidth) * 2 - 1;
    const normY = -(e.clientY / window.innerHeight) * 2 + 1;

    targetRotationY = normX * 0.4;
    targetRotationX = -normY * 0.4;

    // Direct lighting dynamic follow
    if (pointLight1) {
      pointLight1.position.x = 10 + normX * 6;
      pointLight1.position.y = 10 + normY * 6;
    }
  }

  function onWindowResize() {
    if (!camera || !renderer) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);

    if (mainMeshGroup) {
      if (window.innerWidth < 1024) {
        mainMeshGroup.position.set(0, 0, -8);
      } else {
        mainMeshGroup.position.set(7, 0, -2);
      }
    }
  }

  function animateThree() {
    requestAnimationFrame(animateThree);

    const time = performance.now() * 0.001;

    if (mainMeshGroup) {
      // Smooth interpolation for mouse follow
      mainMeshGroup.rotation.y += (targetRotationY - mainMeshGroup.rotation.y) * 0.05 + 0.003;
      mainMeshGroup.rotation.x += (targetRotationX - mainMeshGroup.rotation.x) * 0.05 + 0.002;
      mainMeshGroup.position.y = Math.sin(time * 0.9) * 0.4;
    }

    if (particleSystem) {
      particleSystem.rotation.y += 0.0006;
      particleSystem.rotation.x = Math.sin(time * 0.3) * 0.04;
    }

    renderer.render(scene, camera);
  }

  // Hook 3D Stage Buttons
  const rotateObjectBtn = document.getElementById('rotate-object-btn');
  if (rotateObjectBtn) {
    rotateObjectBtn.addEventListener('click', () => {
      state.current3DModelIndex = (state.current3DModelIndex + 1) % 3;
      buildEducational3DModel(state.current3DModelIndex);
      playTone(660, 'sine', 0.15);
      showToast(`Switched 3D Model: ${['Polyhedron Orb', 'Torus Knot', 'Cyber Tesseract'][state.current3DModelIndex]}`);
    });
  }

  const lightToggleBtn = document.getElementById('light-toggle-btn');
  if (lightToggleBtn) {
    lightToggleBtn.addEventListener('click', () => {
      state.lightingMode = (state.lightingMode + 1) % 3;
      playTone(520, 'sine', 0.12);
      if (state.lightingMode === 0) {
        pointLight1.color.setHex(0x06b6d4);
        pointLight2.color.setHex(0x8b5cf6);
        showToast('Lighting Mode: Cyber Cyan & Violet');
      } else if (state.lightingMode === 1) {
        pointLight1.color.setHex(0xf59e0b);
        pointLight2.color.setHex(0xef4444);
        showToast('Lighting Mode: Golden Ember');
      } else {
        pointLight1.color.setHex(0x10b981);
        pointLight2.color.setHex(0x3b82f6);
        showToast('Lighting Mode: Emerald Aurora');
      }
    });
  }

  initThreeScene();

  // -------------------------------------------------------------------------
  // 5. 3D CARD TILT EFFECT (Vanilla CSS Matrix Transform)
  // -------------------------------------------------------------------------
  const tiltCards = document.querySelectorAll('[data-tilt], .hero-3d-card');
  tiltCards.forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      const deltaX = (x - centerX) / centerX;
      const deltaY = (y - centerY) / centerY;

      const rotateX = -deltaY * 8;
      const rotateY = deltaX * 8;

      card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    });
  });

  // -------------------------------------------------------------------------
  // 6. SCROLL PROGRESS & NUMBER METRICS COUNTER
  // -------------------------------------------------------------------------
  window.addEventListener('scroll', () => {
    const winScroll = document.documentElement.scrollTop;
    const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const scrolled = (winScroll / height) * 100;
    const progressBar = document.getElementById('scroll-progress');
    if (progressBar) {
      progressBar.style.width = scrolled + '%';
    }
  });

  // Animate numbers in hero metrics
  let metricsAnimated = false;
  function triggerMetricCounters() {
    if (metricsAnimated) return;
    const metricElements = document.querySelectorAll('.metric-number');
    metricElements.forEach(el => {
      const target = parseFloat(el.getAttribute('data-target'));
      const isDecimal = target % 1 !== 0;
      let start = 0;
      const duration = 1400;
      const startTime = performance.now();

      function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const easeOut = 1 - Math.pow(1 - progress, 3);
        const current = start + (target - start) * easeOut;

        el.textContent = isDecimal ? current.toFixed(1) : Math.floor(current);

        if (progress < 1) {
          requestAnimationFrame(update);
        } else {
          el.textContent = isDecimal ? target.toFixed(1) : target;
        }
      }
      requestAnimationFrame(update);
    });
    metricsAnimated = true;
  }
  triggerMetricCounters();

  // -------------------------------------------------------------------------
  // 7. THEME TOGGLE (Dark / Light Mode)
  // -------------------------------------------------------------------------
  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  if (state.theme === 'light') {
    document.body.classList.remove('theme-dark');
    document.body.classList.add('theme-light');
    if (themeToggleBtn) themeToggleBtn.querySelector('i').className = 'fa-solid fa-sun';
  }

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      playTone(480, 'sine', 0.1);
      if (document.body.classList.contains('theme-dark')) {
        document.body.classList.remove('theme-dark');
        document.body.classList.add('theme-light');
        themeToggleBtn.querySelector('i').className = 'fa-solid fa-sun';
        localStorage.setItem('tp_theme', 'light');
        showToast('Switched to Crisp Daylight Mode');
      } else {
        document.body.classList.remove('theme-light');
        document.body.classList.add('theme-dark');
        themeToggleBtn.querySelector('i').className = 'fa-solid fa-moon';
        localStorage.setItem('tp_theme', 'dark');
        showToast('Switched to Deep Focus Dark Mode');
      }
    });
  }

  // -------------------------------------------------------------------------
  // 8. MOBILE DRAWER NAVIGATION
  // -------------------------------------------------------------------------
  const mobileToggle = document.getElementById('mobile-menu-toggle');
  const drawer = document.getElementById('mobile-drawer');
  const drawerClose = document.getElementById('drawer-close-btn');
  const drawerLinks = document.querySelectorAll('.drawer-link');

  if (mobileToggle && drawer) {
    mobileToggle.addEventListener('click', () => {
      drawer.classList.add('open');
      playTone(500, 'sine', 0.08);
    });
  }
  if (drawerClose && drawer) {
    drawerClose.addEventListener('click', () => {
      drawer.classList.remove('open');
    });
  }
  drawerLinks.forEach(link => {
    link.addEventListener('click', () => {
      if (drawer) drawer.classList.remove('open');
    });
  });

  // -------------------------------------------------------------------------
  // 9. AI STUDIO: TAB SWITCHING & CONTENT GENERATORS
  // -------------------------------------------------------------------------
  const studioTabs = document.querySelectorAll('.studio-tab');
  const studioPanes = document.querySelectorAll('.studio-pane');

  studioTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const targetPane = tab.getAttribute('data-tab');
      studioTabs.forEach(t => t.classList.remove('active'));
      studioPanes.forEach(p => p.classList.remove('active'));

      tab.classList.add('active');
      const pane = document.getElementById(targetPane);
      if (pane) pane.classList.add('active');

      playTone(600, 'sine', 0.06);
    });
  });

  // Generator 1: 5E Lesson Plan
  const btnGenerateLesson = document.getElementById('btn-generate-lesson');
  const lessonOutput = document.getElementById('lesson-output-container');
  const lessonStatusPill = document.getElementById('lesson-status-pill');

  if (btnGenerateLesson && lessonOutput) {
    btnGenerateLesson.addEventListener('click', () => {
      playTone(700, 'sine', 0.1);
      btnGenerateLesson.disabled = true;
      btnGenerateLesson.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> <span>Synthesizing Pedagogical Schema...</span>`;
      if (lessonStatusPill) {
        lessonStatusPill.textContent = 'Synthesizing...';
        lessonStatusPill.style.color = 'var(--accent-amber)';
      }

      const grade = document.getElementById('lesson-grade').value;
      const subject = document.getElementById('lesson-subject').value;
      const topic = document.getElementById('lesson-topic').value || 'Pythagorean Theorem & Real-World Distance';
      const duration = document.getElementById('lesson-duration').value;
      const pedagogy = document.getElementById('lesson-pedagogy').value;

      setTimeout(() => {
        btnGenerateLesson.disabled = false;
        btnGenerateLesson.innerHTML = `<i class="fa-solid fa-sparkles"></i> <span>Generate Structured Lesson</span>`;
        if (lessonStatusPill) {
          lessonStatusPill.textContent = 'Generated & Ready';
          lessonStatusPill.style.color = 'var(--accent-green)';
        }

        lessonOutput.innerHTML = `
          <div class="plan-header">
            <h3>${topic}</h3>
            <div class="plan-meta">
              <span><i class="fa-solid fa-graduation-cap"></i> ${grade}</span>
              <span><i class="fa-solid fa-book"></i> ${subject}</span>
              <span><i class="fa-solid fa-clock"></i> ${duration}</span>
              <span><i class="fa-solid fa-diagram-project"></i> ${pedagogy}</span>
            </div>
          </div>

          <div class="plan-section">
            <h4><i class="fa-solid fa-bullseye"></i> Learning Objectives (Bloom's Taxonomy)</h4>
            <ul>
              <li>Students will be able to <strong>formulate</strong> the relationship a² + b² = c² in right-angled triangles with 90% accuracy.</li>
              <li>Students will <strong>calculate</strong> shortest-path diagonal GPS coordinates in pairs using coordinate plane grid maps.</li>
            </ul>
          </div>

          <div class="plan-section">
            <h4><i class="fa-solid fa-fire"></i> 1. Engage / Hook (10 Mins)</h4>
            <p>Teacher projects a Google Maps navigation paradox: "Walking 4 blocks East and 3 blocks North vs. walking directly diagonally through a park. Which route uses less battery and steps?" Solicit student estimations via whiteboard check-in.</p>
          </div>

          <div class="plan-section">
            <h4><i class="fa-solid fa-compass"></i> 2. Explore & Explain (20 Mins)</h4>
            <p>Hand out geometric grid tiles. Students physically assemble square grids of 3x3 (area 9) and 4x4 (area 16) adjacent to hypotenuse, verifying the sum forms a 5x5 square (area 25). Teacher formalizes algebraic notation: a² + b² = c².</p>
          </div>

          <div class="plan-section">
            <h4><i class="fa-solid fa-people-arrows"></i> 3. Elaborate & Guided Practice (20 Mins)</h4>
            <p>Collaborative challenge: "Cell Phone Tower Emergency Coverage". Given coordinate locations of two ranger towers, determine if an injured hiker at (8, 6) is within a 10-mile radio radius.</p>
          </div>

          <div class="plan-section">
            <h4><i class="fa-solid fa-universal-access"></i> Universal Design (UDL) Accommodations</h4>
            <p><strong>ELL Support:</strong> Provide visual formula triangles with color-coded hypotenuse in cyan. <br/>
            <strong>Enrichment:</strong> Extend to 3D Pythagorean Theorem: d = √(x² + y² + z²).</p>
          </div>

          <div class="plan-section">
            <h4><i class="fa-solid fa-ticket"></i> Formative Exit Ticket (10 Mins)</h4>
            <p>A 13-foot ladder is placed 5 feet away from a classroom wall. How high up does the ladder reach? Show equation setup and final answer.</p>
          </div>
        `;

        playSuccessDing();
        confettiCelebration();
        showToast('5E Lesson Plan synthesized successfully!');
      }, 1100);
    });
  }

  // Generator 2: Analytic Rubric
  const btnGenerateRubric = document.getElementById('btn-generate-rubric');
  const rubricOutput = document.getElementById('rubric-output-container');

  if (btnGenerateRubric && rubricOutput) {
    btnGenerateRubric.addEventListener('click', () => {
      playTone(700, 'sine', 0.1);
      btnGenerateRubric.disabled = true;
      btnGenerateRubric.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> <span>Building Analytic Matrix...</span>`;

      const title = document.getElementById('rubric-assignment').value || 'Inquiry Project';

      setTimeout(() => {
        btnGenerateRubric.disabled = false;
        btnGenerateRubric.innerHTML = `<i class="fa-solid fa-table-cells-large"></i> <span>Generate Analytic Rubric</span>`;

        rubricOutput.innerHTML = `
          <div class="plan-header">
            <h3>Rubric: ${title}</h3>
            <span class="plan-meta"><span>Standards: CCSS/NGSS Exemplar</span> <span>Scale: 4-Level Performance Matrix</span></span>
          </div>

          <table class="rubric-table">
            <thead>
              <tr>
                <th>Criterion</th>
                <th>Exemplary (4)</th>
                <th>Proficient (3)</th>
                <th>Developing (2)</th>
                <th>Beginning (1)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Content Accuracy</strong></td>
                <td>Flawless scientific data, correct formulas, all hypotheses rigorously tested.</td>
                <td>Accurate concepts with minor numerical discrepancies that do not affect core thesis.</td>
                <td>Contains conceptual misunderstandings or partial omission of required scientific steps.</td>
                <td>Significant inaccuracies; fails to apply core disciplinary principles.</td>
              </tr>
              <tr>
                <td><strong>Critical Thinking</strong></td>
                <td>Synthesizes multi-variable evidence; anticipates counter-arguments and limitations.</td>
                <td>Explains cause-and-effect relationships clearly with supported observations.</td>
                <td>Identifies basic correlations but lacks mechanistic scientific reasoning.</td>
                <td>Restates observations with zero analytical interpretation.</td>
              </tr>
              <tr>
                <td><strong>Presentation & Clarity</strong></td>
                <td>Compelling visual layouts, precise nomenclature, effortless smartboard delivery.</td>
                <td>Organized logically, diagrams clearly labeled, easy for peers to follow.</td>
                <td>Slightly disorganized; font readability or inconsistent labels cause minor confusion.</td>
                <td>Unstructured slides; illegible graphics and disjointed progression.</td>
              </tr>
            </tbody>
          </table>
        `;
        playSuccessDing();
        showToast('Analytic Rubric matrix generated!');
      }, 950);
    });
  }

  // Generator 3: Parent Email Composer
  const btnGenerateParent = document.getElementById('btn-generate-parent');
  const parentOutput = document.getElementById('parent-output-container');

  if (btnGenerateParent && parentOutput) {
    btnGenerateParent.addEventListener('click', () => {
      playTone(650, 'sine', 0.1);
      const student = document.getElementById('parent-student-name').value || 'Your Student';
      const reason = document.getElementById('parent-reason').value;
      const tone = document.getElementById('parent-tone').value;
      const notes = document.getElementById('parent-notes').value;

      parentOutput.innerHTML = `
        <div style="background: rgba(255,255,255,0.03); padding: 1.25rem; border-radius: 8px; border-left: 3px solid var(--accent-cyan);">
          <p><strong>Subject:</strong> Update regarding ${student} in our Classroom — ${reason.split('&')[0].trim()}</p>
          <hr style="border: none; border-top: 1px solid var(--border-glass); margin: 0.8rem 0;" />
          <p>Dear Family of ${student},</p>
          <p style="margin-top: 0.6rem;">I hope your week is off to a wonderful start. I am reaching out to share a quick update regarding ${student}'s engagement and progress in our class.</p>
          <p style="margin-top: 0.6rem;">Specifically: <em>"${notes}"</em></p>
          <p style="margin-top: 0.6rem;">${student} brings wonderful energy to our classroom community. Please let me know if you would like to arrange a brief follow-up call, or if there is anything I can provide to continue supporting their growth from home.</p>
          <p style="margin-top: 0.8rem;">Warm regards,<br/><strong>Teacher & Grade Team</strong><br/><em>TeacherPulse Verified Communications</em></p>
        </div>
      `;
      playSuccessDing();
      showToast('Parent email template composed!');
    });
  }

  // Generator 4: Instant Formative Quiz
  const btnGenerateQuiz = document.getElementById('btn-generate-quiz');
  const quizOutput = document.getElementById('quiz-output-container');

  if (btnGenerateQuiz && quizOutput) {
    btnGenerateQuiz.addEventListener('click', () => {
      playTone(650, 'sine', 0.1);
      const topic = document.getElementById('quiz-topic').value || 'Science Mastery';

      quizOutput.innerHTML = `
        <div class="plan-header">
          <h3>Formative Assessment: ${topic}</h3>
          <span class="plan-meta"><span>Format: Multiple Choice + Justification Key</span> <span>Points: 10 Total</span></span>
        </div>

        <div class="plan-section">
          <p><strong>Q1. Which organelle serves as the primary site of ATP synthesis during cellular respiration?</strong></p>
          <div style="margin: 0.4rem 0 0.8rem 1rem;">
            A) Chloroplast<br/>
            B) Mitochondria (Correct)<br/>
            C) Endoplasmic Reticulum<br/>
            D) Golgi Apparatus
          </div>
          <p style="font-size: 0.82rem; color: var(--accent-green);"><i class="fa-solid fa-check"></i> <em>Key Justification: Mitochondria carry out the Krebs Cycle and oxidative phosphorylation across their inner cristae membranes.</em></p>
        </div>

        <div class="plan-section">
          <p><strong>Q2. What are the key chemical outputs of the light-dependent reactions utilized in the Calvin Cycle?</strong></p>
          <div style="margin: 0.4rem 0 0.8rem 1rem;">
            A) Glucose and H2O<br/>
            B) NADPH and ATP (Correct)<br/>
            C) Carbon dioxide and Rubisco<br/>
            D) Lactic acid and NAD+
          </div>
          <p style="font-size: 0.82rem; color: var(--accent-green);"><i class="fa-solid fa-check"></i> <em>Key Justification: High-energy chemical energy carriers ATP and NADPH fuel carbohydrate synthesis in the stroma.</em></p>
        </div>

        <div class="plan-section">
          <p><strong>Q3. (Higher Order) Predict what would occur to intracellular ATP concentrations if an enzyme inhibitor blocked Oxygen reception at Complex IV.</strong></p>
          <p style="font-size: 0.82rem; color: var(--accent-cyan);"><i class="fa-solid fa-key"></i> <em>Model Answer: Without oxygen as the terminal electron acceptor, the electron transport chain backs up, proton pumping halts, and ATP synthesis drops drastically to anaerobic glycolysis yield (2 ATP).</em></p>
        </div>
      `;
      playSuccessDing();
      showToast('Formative Quiz with Answer Key prepared!');
    });
  }

  // Copy Buttons for Studio
  const copyLessonBtn = document.getElementById('copy-lesson-btn');
  if (copyLessonBtn && lessonOutput) {
    copyLessonBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(lessonOutput.innerText);
      showToast('Lesson Plan copied to clipboard!');
      playTone(800, 'sine', 0.1);
    });
  }

  const copyRubricBtn = document.getElementById('copy-rubric-btn');
  if (copyRubricBtn && rubricOutput) {
    copyRubricBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(rubricOutput.innerText);
      showToast('Rubric copied to clipboard!');
      playTone(800, 'sine', 0.1);
    });
  }

  const copyParentBtn = document.getElementById('copy-parent-btn');
  if (copyParentBtn && parentOutput) {
    copyParentBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(parentOutput.innerText);
      showToast('Parent draft copied to clipboard!');
      playTone(800, 'sine', 0.1);
    });
  }

  const copyQuizBtn = document.getElementById('copy-quiz-btn');
  if (copyQuizBtn && quizOutput) {
    copyQuizBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(quizOutput.innerText);
      showToast('Quiz & Key copied to clipboard!');
      playTone(800, 'sine', 0.1);
    });
  }

  const printLessonBtn = document.getElementById('print-lesson-btn');
  if (printLessonBtn) {
    printLessonBtn.addEventListener('click', () => {
      window.print();
    });
  }

  // -------------------------------------------------------------------------
  // 10. CLASSROOM UTILITY: FOCUS TIMER & CHIME
  // -------------------------------------------------------------------------
  const timerDigits = document.getElementById('main-timer-digits');
  const timerCaption = document.getElementById('timer-status-caption');
  const timerProgressBar = document.getElementById('timer-progress-bar');
  const heroTimerDisplay = document.getElementById('hero-timer-display');
  const timerStartBtn = document.getElementById('timer-start-btn');
  const timerPauseBtn = document.getElementById('timer-pause-btn');
  const timerResetBtn = document.getElementById('timer-reset-btn');
  const timerChimeTest = document.getElementById('timer-chime-test');
  const timerModePills = document.querySelectorAll('.timer-mode-pill');

  const circumference = 2 * Math.PI * 95; // 596.90
  if (timerProgressBar) {
    timerProgressBar.style.strokeDasharray = `${circumference} ${circumference}`;
    timerProgressBar.style.strokeDashoffset = '0';
  }

  function formatTime(totalSecs) {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }

  function updateTimerUI() {
    const formatted = formatTime(state.timer.remainingSeconds);
    if (timerDigits) timerDigits.textContent = formatted;
    if (heroTimerDisplay) heroTimerDisplay.textContent = formatted;

    if (timerProgressBar) {
      const progressFraction = (state.timer.totalSeconds - state.timer.remainingSeconds) / state.timer.totalSeconds;
      const offset = circumference * progressFraction;
      timerProgressBar.style.strokeDashoffset = offset;
    }
  }

  function startTimer() {
    if (state.timer.isRunning) return;
    state.timer.isRunning = true;
    if (timerCaption) timerCaption.textContent = 'Focus in Progress...';
    playTone(500, 'sine', 0.1);

    state.timer.intervalId = setInterval(() => {
      if (state.timer.remainingSeconds > 0) {
        state.timer.remainingSeconds--;
        updateTimerUI();
      } else {
        clearInterval(state.timer.intervalId);
        state.timer.isRunning = false;
        if (timerCaption) timerCaption.textContent = 'Session Complete!';
        playSchoolChime();
        confettiCelebration();
        showToast('Classroom Focus Bell Rang! Session Complete.', 'fa-bell text-gold');
      }
    }, 1000);
  }

  function pauseTimer() {
    if (!state.timer.isRunning) return;
    clearInterval(state.timer.intervalId);
    state.timer.isRunning = false;
    if (timerCaption) timerCaption.textContent = 'Paused';
    playTone(400, 'sine', 0.08);
  }

  function resetTimer() {
    pauseTimer();
    state.timer.remainingSeconds = state.timer.totalSeconds;
    if (timerCaption) timerCaption.textContent = 'Ready for Work';
    updateTimerUI();
    playTone(350, 'sine', 0.08);
  }

  if (timerStartBtn) timerStartBtn.addEventListener('click', startTimer);
  if (timerPauseBtn) timerPauseBtn.addEventListener('click', pauseTimer);
  if (timerResetBtn) timerResetBtn.addEventListener('click', resetTimer);
  if (timerChimeTest) timerChimeTest.addEventListener('click', () => {
    playSchoolChime();
    showToast('School bell chime tested!');
  });

  timerModePills.forEach(pill => {
    pill.addEventListener('click', () => {
      timerModePills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      const timeInSecs = parseInt(pill.getAttribute('data-time'), 10);
      state.timer.totalSeconds = timeInSecs;
      state.timer.remainingSeconds = timeInSecs;
      resetTimer();
    });
  });

  // -------------------------------------------------------------------------
  // 11. CLASSROOM UTILITY: FAIR RANDOMIZER & GROUPS
  // -------------------------------------------------------------------------
  const rosterChipsContainer = document.getElementById('roster-chips');
  const rosterCountBadge = document.getElementById('roster-count-badge');
  const newStudentInput = document.getElementById('new-student-input');
  const addStudentBtn = document.getElementById('add-student-btn');
  const pickStudentBtn = document.getElementById('pick-student-btn');
  const makeGroupsBtn = document.getElementById('make-groups-btn');
  const winnerSpotlight = document.getElementById('chosen-student-name');

  function renderRosterChips() {
    if (!rosterChipsContainer) return;
    rosterChipsContainer.innerHTML = '';
    state.students.forEach((name, idx) => {
      const chip = document.createElement('div');
      chip.className = 'roster-chip';
      chip.innerHTML = `<span>${name}</span> <i class="fa-solid fa-xmark" data-index="${idx}"></i>`;
      rosterChipsContainer.appendChild(chip);
    });

    if (rosterCountBadge) {
      rosterCountBadge.textContent = `${state.students.length} Students`;
    }
    renderSeatingMatrix();
  }

  if (rosterChipsContainer) {
    rosterChipsContainer.addEventListener('click', (e) => {
      if (e.target.tagName === 'I') {
        const index = parseInt(e.target.getAttribute('data-index'), 10);
        const removed = state.students.splice(index, 1);
        delete state.attendance[removed[0]];
        renderRosterChips();
        playTone(320, 'sine', 0.08);
      }
    });
  }

  function addStudentFromInput() {
    const val = newStudentInput.value.trim();
    if (val && !state.students.includes(val)) {
      state.students.push(val);
      state.attendance[val] = 'present';
      newStudentInput.value = '';
      renderRosterChips();
      playTone(550, 'sine', 0.1);
      showToast(`Added ${val} to class roster`);
    }
  }

  if (addStudentBtn) addStudentBtn.addEventListener('click', addStudentFromInput);
  if (newStudentInput) {
    newStudentInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') addStudentFromInput();
    });
  }

  if (pickStudentBtn && winnerSpotlight) {
    pickStudentBtn.addEventListener('click', () => {
      if (state.students.length === 0) {
        showToast('Please add students first!', 'fa-circle-exclamation text-amber');
        return;
      }

      pickStudentBtn.disabled = true;
      let counter = 0;
      const spinSpeed = 60;
      const totalCycles = 16;

      const spinInterval = setInterval(() => {
        const randName = state.students[Math.floor(Math.random() * state.students.length)];
        winnerSpotlight.textContent = randName;
        playTone(400 + counter * 20, 'sine', 0.04, 0.03);
        counter++;

        if (counter >= totalCycles) {
          clearInterval(spinInterval);
          const chosen = state.students[Math.floor(Math.random() * state.students.length)];
          winnerSpotlight.textContent = `★ ${chosen} ★`;
          winnerSpotlight.style.color = 'var(--accent-cyan)';
          pickStudentBtn.disabled = false;
          playSuccessDing();
          confettiCelebration();
          showToast(`Selected student: ${chosen}!`, 'fa-star text-gold');
        }
      }, spinSpeed);
    });
  }

  if (makeGroupsBtn) {
    makeGroupsBtn.addEventListener('click', () => {
      if (state.students.length < 2) {
        showToast('Need at least 2 students to form groups', 'fa-circle-exclamation text-amber');
        return;
      }
      const shuffled = [...state.students].sort(() => Math.random() - 0.5);
      const pairs = [];
      for (let i = 0; i < shuffled.length; i += 2) {
        if (i + 1 < shuffled.length) {
          pairs.push(`<strong>Team ${Math.floor(i / 2) + 1}:</strong> ${shuffled[i]} & ${shuffled[i + 1]}`);
        } else {
          pairs.push(`<strong>Team ${Math.floor(i / 2) + 1} (Trio):</strong> ${shuffled[i]} (joined prior team)`);
        }
      }

      const modal = document.getElementById('resource-modal');
      const modalTitle = document.getElementById('modal-res-title');
      const modalBody = document.getElementById('modal-res-body');

      if (modal && modalTitle && modalBody) {
        modalTitle.innerHTML = `<i class="fa-solid fa-people-group text-cyan"></i> Randomized Student Pairs`;
        modalBody.innerHTML = `
          <p style="margin-bottom: 1rem;">Fair peer grouping generated without bias:</p>
          <div style="display: flex; flex-direction: column; gap: 0.6rem; background: rgba(255,255,255,0.03); padding: 1.2rem; border-radius: 8px;">
            ${pairs.map(p => `<div>${p}</div>`).join('')}
          </div>
        `;
        modal.classList.remove('hidden');
        playSuccessDing();
      }
    });
  }

  renderRosterChips();

  // -------------------------------------------------------------------------
  // 12. CLASSROOM UTILITY: 3D SEATING MATRIX & ATTENDANCE
  // -------------------------------------------------------------------------
  const seatingMatrix = document.getElementById('seating-matrix');
  const presentCountEl = document.getElementById('present-count');
  const absentCountEl = document.getElementById('absent-count');
  const shuffleSeatsBtn = document.getElementById('shuffle-seats-btn');

  function renderSeatingMatrix() {
    if (!seatingMatrix) return;
    seatingMatrix.innerHTML = '';

    let presentTotal = 0;
    let absentTotal = 0;

    state.students.forEach((name, index) => {
      const status = state.attendance[name] || 'present';
      if (status === 'present') presentTotal++;
      else absentTotal++;

      const desk = document.createElement('div');
      desk.className = `desk-card-3d ${status}`;
      desk.setAttribute('data-name', name);

      const seatNum = `Seat ${index + 1}`;
      desk.innerHTML = `
        <div class="desk-avatar"><i class="fa-solid fa-user-graduate"></i></div>
        <div class="desk-student-name">${name}</div>
        <div class="desk-seat-number">${seatNum}</div>
        <span class="desk-status-badge">${status === 'present' ? 'Present' : 'Absent'}</span>
      `;

      desk.addEventListener('click', () => {
        playTone(status === 'present' ? 360 : 580, 'sine', 0.08);
        state.attendance[name] = state.attendance[name] === 'present' ? 'absent' : 'present';
        renderSeatingMatrix();
      });

      seatingMatrix.appendChild(desk);
    });

    if (presentCountEl) presentCountEl.textContent = presentTotal;
    if (absentCountEl) absentCountEl.textContent = absentTotal;
  }

  if (shuffleSeatsBtn) {
    shuffleSeatsBtn.addEventListener('click', () => {
      state.students.sort(() => Math.random() - 0.5);
      renderRosterChips();
      playTone(600, 'sine', 0.1);
      showToast('Seating chart shuffled!');
    });
  }

  // -------------------------------------------------------------------------
  // 13. RESOURCE VAULT REPOSITORY
  // -------------------------------------------------------------------------
  const vaultResources = [
    {
      id: 'res-1',
      title: '5E Inquiry Science Framework & Lab Packet',
      category: 'stem',
      downloads: '14,820',
      description: 'Comprehensive 12-page laboratory protocol complete with hypothesis scaffolds, safety pledge, and variable tables.',
      badge: 'STEM'
    },
    {
      id: 'res-2',
      title: 'Socratic Seminar Fishbowl Protocol & Scoring',
      category: 'humanities',
      downloads: '19,410',
      description: 'Turn difficult discussions into civilized, student-led academic dialogue with partner tracking grids.',
      badge: 'ELA / Soc'
    },
    {
      id: 'res-3',
      title: 'Positive Behavior Intervention System (PBIS) Tracker',
      category: 'management',
      downloads: '28,150',
      description: 'Gamified token economy cards, printable weekly goal sheets, and self-reflection restitution sheets.',
      badge: 'Management'
    },
    {
      id: 'res-4',
      title: 'Tier 2 & 3 Multi-Sensory Accommodation Toolkit',
      category: 'special-ed',
      downloads: '9,340',
      description: 'Chunked graphic organizers, visual transition timers, sensory break passes, and dyslexia-friendly text matrices.',
      badge: 'Special Ed'
    },
    {
      id: 'res-5',
      title: 'Universal High School Syllabus & Grading Policy',
      category: 'management',
      downloads: '11,200',
      description: 'Clear, modern classroom contract outlining late work policies, smart device boundaries, and grade weights.',
      badge: 'Management'
    },
    {
      id: 'res-6',
      title: 'Quadratic & Exponential Modeling Project Sheet',
      category: 'stem',
      downloads: '16,700',
      description: 'Real-world viral epidemic and skateboard halfpipe trajectory investigation with step-by-step math scaffolds.',
      badge: 'STEM'
    }
  ];

  const resourcesGrid = document.getElementById('resources-grid');
  const vaultFilterBtns = document.querySelectorAll('.vault-filter-btn');

  function renderVault(filter = 'all') {
    if (!resourcesGrid) return;
    resourcesGrid.innerHTML = '';

    const filtered = filter === 'all' 
      ? vaultResources 
      : vaultResources.filter(r => r.category === filter);

    filtered.forEach(res => {
      const card = document.createElement('div');
      card.className = 'resource-card glass-card';
      card.innerHTML = `
        <div class="res-header">
          <div class="res-icon"><i class="fa-solid fa-file-invoice"></i></div>
          <span class="res-tag">${res.badge}</span>
        </div>
        <h3 class="res-title">${res.title}</h3>
        <p class="res-desc">${res.description}</p>
        <div class="res-footer">
          <span class="res-downloads"><i class="fa-solid fa-arrow-down-to-bracket"></i> ${res.downloads} downloads</span>
          <button class="res-action-btn" data-id="${res.id}">
            <span>Preview & Get</span> <i class="fa-solid fa-chevron-right"></i>
          </button>
        </div>
      `;
      resourcesGrid.appendChild(card);
    });

    // Attach click listeners to Preview buttons
    const previewBtns = resourcesGrid.querySelectorAll('.res-action-btn');
    previewBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const resId = btn.getAttribute('data-id');
        const found = vaultResources.find(r => r.id === resId);
        if (found) openResourceModal(found);
      });
    });
  }

  vaultFilterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      vaultFilterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.getAttribute('data-filter');
      renderVault(filter);
      playTone(520, 'sine', 0.08);
    });
  });

  renderVault('all');

  // Resource Modal
  const resModal = document.getElementById('resource-modal');
  const modalResClose = document.getElementById('modal-res-close');
  const modalPreviewClose = document.getElementById('modal-preview-close-btn');
  const modalDownloadBtn = document.getElementById('modal-download-btn');

  function openResourceModal(res) {
    if (!resModal) return;
    document.getElementById('modal-res-title').innerHTML = `<i class="fa-solid fa-file-lines text-cyan"></i> ${res.title}`;
    document.getElementById('modal-res-body').innerHTML = `
      <div style="background: rgba(99, 102, 241, 0.1); padding: 1rem; border-radius: 8px; margin-bottom: 1rem;">
        <strong>Category:</strong> ${res.badge} &nbsp;|&nbsp; <strong>Verified Downloads:</strong> ${res.downloads}
      </div>
      <p style="margin-bottom: 0.8rem;">${res.description}</p>
      <div style="background: rgba(255,255,255,0.02); border: 1px solid var(--border-glass); padding: 1rem; border-radius: 8px;">
        <h5 style="margin-bottom: 0.5rem; color: var(--accent-cyan);"><i class="fa-solid fa-circle-info"></i> Package Contents:</h5>
        <ul style="margin-left: 1.25rem; font-size: 0.88rem;">
          <li>Ready-to-print PDF file with fillable student fields</li>
          <li>Google Docs & Slides editable template link</li>
          <li>Accommodated Large-Print and Spanish translation format</li>
          <li>Standard alignment guide and teacher facilitation notes</li>
        </ul>
      </div>
    `;
    resModal.classList.remove('hidden');
    playTone(600, 'sine', 0.1);
  }

  if (modalResClose) modalResClose.addEventListener('click', () => resModal.classList.add('hidden'));
  if (modalPreviewClose) modalPreviewClose.addEventListener('click', () => resModal.classList.add('hidden'));
  if (modalDownloadBtn) {
    modalDownloadBtn.addEventListener('click', () => {
      showToast('Downloading verified educator packet (.zip)...');
      playSuccessDing();
      confettiCelebration();
      setTimeout(() => resModal.classList.add('hidden'), 500);
    });
  }

  // -------------------------------------------------------------------------
  // 14. COMMAND PALETTE (CTRL/CMD + K) SPOTLIGHT SEARCH
  // -------------------------------------------------------------------------
  const commandModal = document.getElementById('command-modal');
  const commandInput = document.getElementById('command-input');
  const commandResults = document.getElementById('command-results');
  const searchTriggerBtn = document.getElementById('search-trigger-btn');

  const commandItems = [
    { name: 'Launch 5E Lesson Plan Studio', target: '#ai-suite', category: 'AI Tools', icon: 'fa-wand-magic-sparkles' },
    { name: 'Analytic Rubric Matrix Generator', target: '#ai-suite', category: 'AI Tools', icon: 'fa-table-cells' },
    { name: 'Parent Communication Composer', target: '#ai-suite', category: 'AI Tools', icon: 'fa-envelope-open-text' },
    { name: 'Classroom Focus Timer & Bell', target: '#classroom-tools', category: 'Live Utilities', icon: 'fa-stopwatch' },
    { name: 'Fair Student Randomizer', target: '#classroom-tools', category: 'Live Utilities', icon: 'fa-dice' },
    { name: 'Interactive Seating Matrix & Attendance', target: '#classroom-tools', category: 'Live Utilities', icon: 'fa-chair' },
    { name: 'Download STEM Lab Frameworks', target: '#vault', category: 'Resource Vault', icon: 'fa-folder-open' },
    { name: 'Educator Pro Membership & Pricing', target: '#pricing', category: 'Pro Suite', icon: 'fa-crown' },
    { name: 'Frequently Asked Questions (FERPA / Offline)', target: '#faq-accordion', category: 'Help & Docs', icon: 'fa-circle-question' }
  ];

  function openCommandPalette() {
    if (!commandModal) return;
    commandModal.classList.remove('hidden');
    commandInput.value = '';
    renderCommandResults(commandItems);
    commandInput.focus();
    playTone(550, 'sine', 0.08);
  }

  function closeCommandPalette() {
    if (!commandModal) return;
    commandModal.classList.add('hidden');
  }

  function renderCommandResults(items) {
    if (!commandResults) return;
    commandResults.innerHTML = '';
    if (items.length === 0) {
      commandResults.innerHTML = `<div style="padding: 1.5rem; text-align: center; color: var(--text-muted);">No matching teacher tools found.</div>`;
      return;
    }

    items.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = `command-item ${idx === 0 ? 'selected' : ''}`;
      row.innerHTML = `
        <div class="command-item-left">
          <i class="fa-solid ${item.icon} text-cyan"></i>
          <span>${item.name}</span>
        </div>
        <span class="command-item-badge">${item.category}</span>
      `;
      row.addEventListener('click', () => {
        closeCommandPalette();
        const targetEl = document.querySelector(item.target);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth' });
        }
      });
      commandResults.appendChild(row);
    });
  }

  if (searchTriggerBtn) searchTriggerBtn.addEventListener('click', openCommandPalette);

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openCommandPalette();
    }
    if (e.key === 'Escape' && commandModal && !commandModal.classList.contains('hidden')) {
      closeCommandPalette();
    }
  });

  if (commandModal) {
    commandModal.addEventListener('click', (e) => {
      if (e.target === commandModal) closeCommandPalette();
    });
  }

  if (commandInput) {
    commandInput.addEventListener('input', (e) => {
      const term = e.target.value.toLowerCase();
      const filtered = commandItems.filter(item => 
        item.name.toLowerCase().includes(term) || item.category.toLowerCase().includes(term)
      );
      renderCommandResults(filtered);
    });
  }

  // -------------------------------------------------------------------------
  // 15. FAQ ACCORDION HANDLER
  // -------------------------------------------------------------------------
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach(item => {
    const btn = item.querySelector('.faq-question');
    if (btn) {
      btn.addEventListener('click', () => {
        const isActive = item.classList.contains('active');
        faqItems.forEach(i => i.classList.remove('active'));
        if (!isActive) {
          item.classList.add('active');
          playTone(450, 'sine', 0.06);
        }
      });
    }
  });

  // -------------------------------------------------------------------------
  // 16. CELEBRATION CONFETTI (Using Canvas Confetti)
  // -------------------------------------------------------------------------
  function confettiCelebration() {
    if (typeof confetti === 'function') {
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.7 },
        colors: ['#06b6d4', '#6366f1', '#a855f7', '#10b981', '#f59e0b']
      });
    }
  }

  // Pro checkout trial button
  const btnProCheckout = document.getElementById('btn-pro-checkout');
  if (btnProCheckout) {
    btnProCheckout.addEventListener('click', () => {
      playSuccessDing();
      confettiCelebration();
      showToast('Welcome to Master Teacher 30-Day Pro Trial!', 'fa-crown text-gold');
    });
  }

  // Update current footer year
  const currentYearEl = document.getElementById('current-year');
  if (currentYearEl) {
    currentYearEl.textContent = new Date().getFullYear();
  }
});
