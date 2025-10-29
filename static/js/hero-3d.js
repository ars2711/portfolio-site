/**
 * Three.js 3D Hero Background
 * Creates an interactive particle network and geometric shapes
 */

(function () {
	"use strict";

	// Check if Three.js is available
	if (typeof THREE === "undefined") {
		console.warn("Three.js not loaded. 3D hero disabled.");
		return;
	}

	const prefersReducedMotion =
		window.matchMedia &&
		window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	const isSmallViewport = window.matchMedia
		? window.matchMedia("(max-width: 767px)").matches
		: window.innerWidth < 768;

	if (prefersReducedMotion || isSmallViewport) {
		console.info("Skipping Three.js hero for reduced motion or small screens.");
		return;
	}

	class ThreeHero {
		constructor(containerId = "three-hero") {
			this.container = document.getElementById(containerId);
			if (!this.container) {
				console.warn(`Container #${containerId} not found. 3D hero disabled.`);
				return;
			}

			this.scene = null;
			this.camera = null;
			this.renderer = null;
			this.particles = null;
			this.geometricShapes = [];
			this.mouse = { x: 0, y: 0 };
			this.targetRotation = { x: 0, y: 0 };
			this.currentRotation = { x: 0, y: 0 };

			this.config = {
				particleCount: 1400,
				particleSize: 2,
				particleColor: 0x14b8a6, // Brand teal
				connectionDistance: 150,
				mouseInfluence: 0.03,
				rotationSpeed: 0.0005,
				cameraZ: 1000,
				shapeCount: 5,
			};

			this.init();
		}

		init() {
			this.setupScene();
			this.setupCamera();
			this.setupRenderer();
			this.createParticles();
			this.createGeometricShapes();
			this.setupLights();
			this.setupEventListeners();
			this.animate();
		}

		setupScene() {
			this.scene = new THREE.Scene();
			this.scene.fog = new THREE.FogExp2(0x0b1120, 0.0008);
		}

		setupCamera() {
			const aspect = this.container.clientWidth / this.container.clientHeight;
			this.camera = new THREE.PerspectiveCamera(75, aspect, 1, 3000);
			this.camera.position.z = this.config.cameraZ;
		}

		setupRenderer() {
			this.renderer = new THREE.WebGLRenderer({
				alpha: true,
				antialias: true,
			});
			this.renderer.setSize(
				this.container.clientWidth,
				this.container.clientHeight
			);
			this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
			this.renderer.setClearColor(0x000000, 0); // Transparent background
			this.container.appendChild(this.renderer.domElement);
		}

		createParticles() {
			const geometry = new THREE.BufferGeometry();
			const positions = new Float32Array(this.config.particleCount * 3);
			const velocities = new Float32Array(this.config.particleCount * 3);

			for (let i = 0; i < this.config.particleCount * 3; i += 3) {
				// Random position within a sphere
				const radius = Math.random() * 800 + 200;
				const theta = Math.random() * Math.PI * 2;
				const phi = Math.random() * Math.PI;

				positions[i] = radius * Math.sin(phi) * Math.cos(theta);
				positions[i + 1] = radius * Math.sin(phi) * Math.sin(theta);
				positions[i + 2] = radius * Math.cos(phi);

				// Random velocities
				velocities[i] = (Math.random() - 0.5) * 0.5;
				velocities[i + 1] = (Math.random() - 0.5) * 0.5;
				velocities[i + 2] = (Math.random() - 0.5) * 0.5;
			}

			geometry.setAttribute(
				"position",
				new THREE.BufferAttribute(positions, 3)
			);
			geometry.setAttribute(
				"velocity",
				new THREE.BufferAttribute(velocities, 3)
			);

			const material = new THREE.PointsMaterial({
				color: this.config.particleColor,
				size: this.config.particleSize,
				transparent: true,
				opacity: 0.8,
				blending: THREE.AdditiveBlending,
				sizeAttenuation: true,
			});

			this.particles = new THREE.Points(geometry, material);
			this.scene.add(this.particles);

			// Store reference for animation
			this.particlePositions = positions;
			this.particleVelocities = velocities;
		}

		createGeometricShapes() {
			const geometries = [
				new THREE.IcosahedronGeometry(40, 0),
				new THREE.OctahedronGeometry(45, 0),
				new THREE.TetrahedronGeometry(50, 0),
				new THREE.BoxGeometry(60, 60, 60),
				new THREE.TorusGeometry(35, 15, 16, 100),
			];

			const material = new THREE.MeshPhongMaterial({
				color: this.config.particleColor,
				wireframe: true,
				transparent: true,
				opacity: 0.3,
				shininess: 100,
			});

			for (let i = 0; i < this.config.shapeCount; i++) {
				const geometry = geometries[i % geometries.length];
				const mesh = new THREE.Mesh(geometry, material.clone());

				// Random position
				const angle = (i / this.config.shapeCount) * Math.PI * 2;
				const radius = 400;
				mesh.position.x = Math.cos(angle) * radius;
				mesh.position.y = Math.sin(angle) * radius * 0.5;
				mesh.position.z = (Math.random() - 0.5) * 500;

				// Random rotation
				mesh.rotation.x = Math.random() * Math.PI;
				mesh.rotation.y = Math.random() * Math.PI;
				mesh.rotation.z = Math.random() * Math.PI;

				// Store rotation speed
				mesh.userData.rotationSpeed = {
					x: (Math.random() - 0.5) * 0.01,
					y: (Math.random() - 0.5) * 0.01,
					z: (Math.random() - 0.5) * 0.01,
				};

				this.geometricShapes.push(mesh);
				this.scene.add(mesh);
			}
		}

		setupLights() {
			// Ambient light
			const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
			this.scene.add(ambientLight);

			// Directional light
			const directionalLight = new THREE.DirectionalLight(0x14b8a6, 0.8);
			directionalLight.position.set(100, 100, 50);
			this.scene.add(directionalLight);

			// Point light following mouse
			this.mouseLight = new THREE.PointLight(0x14b8a6, 1, 500);
			this.mouseLight.position.set(0, 0, 250);
			this.scene.add(this.mouseLight);
		}

		setupEventListeners() {
			// Mouse move
			window.addEventListener("mousemove", (e) => {
				this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
				this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;

				this.targetRotation.x = this.mouse.y * 0.5;
				this.targetRotation.y = this.mouse.x * 0.5;

				// Update mouse light position
				if (this.mouseLight) {
					this.mouseLight.position.x = this.mouse.x * 300;
					this.mouseLight.position.y = this.mouse.y * 300;
				}
			});

			// Window resize
			window.addEventListener("resize", () => this.onWindowResize());

			// Scroll effect
			window.addEventListener("scroll", () => {
				const scrollY = window.scrollY;
				if (this.camera) {
					this.camera.position.y = scrollY * 0.3;
				}
			});
		}

		onWindowResize() {
			if (!this.container || !this.camera || !this.renderer) return;

			const width = this.container.clientWidth;
			const height = this.container.clientHeight;

			this.camera.aspect = width / height;
			this.camera.updateProjectionMatrix();
			this.renderer.setSize(width, height);
		}

		updateParticles() {
			if (!this.particles) return;

			const positions = this.particles.geometry.attributes.position.array;
			const velocities = this.particleVelocities;

			for (let i = 0; i < positions.length; i += 3) {
				// Update positions based on velocities
				positions[i] += velocities[i];
				positions[i + 1] += velocities[i + 1];
				positions[i + 2] += velocities[i + 2];

				// Boundary check - wrap around
				const radius = 1000;
				const distance = Math.sqrt(
					positions[i] ** 2 + positions[i + 1] ** 2 + positions[i + 2] ** 2
				);

				if (distance > radius) {
					positions[i] *= 0.5;
					positions[i + 1] *= 0.5;
					positions[i + 2] *= 0.5;
				}
			}

			this.particles.geometry.attributes.position.needsUpdate = true;

			// Rotate particle system slightly
			this.particles.rotation.y += this.config.rotationSpeed;
		}

		updateGeometricShapes() {
			this.geometricShapes.forEach((shape) => {
				// Rotate based on stored rotation speeds
				shape.rotation.x += shape.userData.rotationSpeed.x;
				shape.rotation.y += shape.userData.rotationSpeed.y;
				shape.rotation.z += shape.userData.rotationSpeed.z;

				// Subtle floating animation
				shape.position.y +=
					Math.sin(Date.now() * 0.001 + shape.position.x) * 0.1;
			});
		}

		updateCameraRotation() {
			// Smooth camera rotation following mouse
			this.currentRotation.x +=
				(this.targetRotation.x - this.currentRotation.x) * 0.05;
			this.currentRotation.y +=
				(this.targetRotation.y - this.currentRotation.y) * 0.05;

			this.camera.position.x =
				Math.sin(this.currentRotation.y) * this.config.cameraZ;
			this.camera.position.z =
				Math.cos(this.currentRotation.y) * this.config.cameraZ;
			this.camera.position.y = this.currentRotation.x * 200;

			this.camera.lookAt(this.scene.position);
		}

		animate = () => {
			requestAnimationFrame(this.animate);

			this.updateParticles();
			this.updateGeometricShapes();
			this.updateCameraRotation();

			this.renderer.render(this.scene, this.camera);
		};

		destroy() {
			if (this.renderer) {
				this.renderer.dispose();
				if (this.container && this.renderer.domElement) {
					this.container.removeChild(this.renderer.domElement);
				}
			}

			this.scene = null;
			this.camera = null;
			this.renderer = null;
			this.particles = null;
			this.geometricShapes = [];
		}
	}

	// Initialize on DOM load
	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", () => {
			window.ThreeHero = new ThreeHero();
		});
	} else {
		window.ThreeHero = new ThreeHero();
	}
})();
