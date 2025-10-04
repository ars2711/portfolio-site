(() => {
	const container = document.getElementById("three-widget");
	if (!container || !window.THREE) return;

	const {
		Scene,
		PerspectiveCamera,
		WebGLRenderer,
		AmbientLight,
		PointLight,
		IcosahedronGeometry,
		MeshStandardMaterial,
		Mesh,
		Clock,
	} = window.THREE;

	const scene = new Scene();
	const camera = new PerspectiveCamera(
		45,
		container.clientWidth / container.clientHeight,
		0.1,
		100
	);
	camera.position.set(0, 0, 4);

	const renderer = new WebGLRenderer({ antialias: true, alpha: true });
	renderer.setPixelRatio(window.devicePixelRatio);
	renderer.setSize(container.clientWidth, container.clientHeight);
	renderer.outputColorSpace =
		window.THREE.SRGBColorSpace || renderer.outputColorSpace;
	container.appendChild(renderer.domElement);

	const ambient = new AmbientLight(0x14b8a6, 0.6);
	const point = new PointLight(0xffffff, 1.1);
	point.position.set(3, 4, 5);
	scene.add(ambient, point);

	const geometry = new IcosahedronGeometry(1.2, 1);
	const material = new MeshStandardMaterial({
		color: 0x14b8a6,
		roughness: 0.3,
		metalness: 0.6,
		wireframe: false,
	});
	const mesh = new Mesh(geometry, material);
	scene.add(mesh);

	const clock = new Clock();

	const animate = () => {
		const elapsed = clock.getElapsedTime();
		mesh.rotation.x = elapsed * 0.4;
		mesh.rotation.y = elapsed * 0.25;
		mesh.position.y = Math.sin(elapsed * 0.8) * 0.15;
		renderer.render(scene, camera);
		requestAnimationFrame(animate);
	};

	const handleResize = () => {
		const width = container.clientWidth;
		const height = container.clientHeight;
		renderer.setSize(width, height);
		camera.aspect = width / height;
		camera.updateProjectionMatrix();
	};

	window.addEventListener("resize", handleResize);
	animate();
})();
