// Initialize Three.js scene
let scene, camera, renderer, mesh;

function initScene() {
    const container = document.getElementById('canvas-container');
    
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf8f9fa);
    
    camera = new THREE.PerspectiveCamera(
        75,
        container.clientWidth / container.clientHeight,
        0.1,
        1000
    );
    camera.position.z = 8;
    
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);
    
    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 5, 5);
    directionalLight.castShadow = true;
    scene.add(directionalLight);
    
    window.addEventListener('resize', onWindowResize);
    animate();
}

function animate() {
    requestAnimationFrame(animate);
    
    if (mesh) {
        mesh.rotation.x += 0.002;
        mesh.rotation.y += 0.003;
    }
    
    renderer.render(scene, camera);
}

function onWindowResize() {
    const container = document.getElementById('canvas-container');
    const width = container.clientWidth;
    const height = container.clientHeight;
    
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
}

function createGeometry(type, params) {
    // Clear previous mesh/group
    if (mesh) scene.remove(mesh);
    
    if (type === 'honeycomb') {
        const group = new THREE.Group();
        const cellGeometry = new THREE.CylinderGeometry(params.radius, params.radius, params.height, 6);
        const material = new THREE.MeshPhongMaterial({
            color: 0xffc759,
            emissive: 0x402600,
            shininess: 80,
            flatShading: true
        });
        
        const colSpacing = params.radius * 1.75;
        const rowSpacing = params.radius * Math.sqrt(3);
        
        for (let row = 0; row < params.rows; row++) {
            for (let col = 0; col < params.cols; col++) {
                const cell = new THREE.Mesh(cellGeometry, material);
                const xOffset = (col - (params.cols - 1) / 2) * colSpacing;
                const yOffset = (row - (params.rows - 1) / 2) * rowSpacing;
                const x = xOffset + (row % 2 === 0 ? 0 : params.radius * 0.875);
                cell.position.set(x, yOffset, 0);
                cell.rotation.x = Math.PI / 2;
                group.add(cell);
            }
        }
        
        mesh = group;
        scene.add(mesh);
        return;
    }
    
    const fallbackGeometry = new THREE.SphereGeometry(1, 16, 16);
    const material = new THREE.MeshPhongMaterial({
        color: 0x667eea,
        emissive: 0x111111,
        shininess: 100,
        wireframe: false
    });
    
    mesh = new THREE.Mesh(fallbackGeometry, material);
    scene.add(mesh);
}

// Event listeners
document.querySelectorAll('.solid-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        document.querySelectorAll('.solid-btn').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        document.querySelectorAll('.form-group').forEach(fg => fg.classList.remove('active'));
        document.getElementById('honeycomb-form').classList.add('active');
    });
});

document.getElementById('calculateBtn').addEventListener('click', calculateVolume);

function calculateVolume() {
    const activeBtn = document.querySelector('.solid-btn.active');
    const type = activeBtn.dataset.type;
    
    const startTime = performance.now();
    
    try {
        let volume = 0;
        let params = {};
        
        switch(type) {
            case 'honeycomb':
                const radius = parseFloat(document.getElementById('honeycomb-radius').value);
                const height = parseFloat(document.getElementById('honeycomb-height').value);
                const cols = parseInt(document.getElementById('honeycomb-cols').value, 10);
                const rows = parseInt(document.getElementById('honeycomb-rows').value, 10);
                
                if (!validateInputs(radius, height) || isNaN(cols) || isNaN(rows) || cols < 1 || rows < 1) {
                    throw new Error('Invalid honeycomb parameters');
                }
                
                const cellArea = (3 * Math.sqrt(3) / 2) * radius * radius;
                const count = cols * rows;
                volume = cellArea * height * count;
                params = { radius, height, cols, rows };
                break;
        }
        
        createGeometry(type, params);
        
        const endTime = performance.now();
        const duration = (endTime - startTime).toFixed(2);
        
        document.getElementById('resultValue').textContent = volume.toFixed(4) + ' units³';
        document.getElementById('calculationTime').textContent = `Calculated in ${duration}ms`;
        document.getElementById('error-message').style.display = 'none';
        
    } catch (error) {
        showError('Error: ' + error.message);
    }
}

function validateInputs(...inputs) {
    return inputs.every(val => {
        return !isNaN(val) && isFinite(val) && val > 0;
    });
}

function calculatePolyhedronVolume(vertices, faces) {
    let totalVolume = 0;
    const origin = [0, 0, 0];
    
    for (let face of faces) {
        if (face.length >= 3) {
            const v1 = vertices[face[0]];
            const v2 = vertices[face[1]];
            const v3 = vertices[face[2]];
            const tetVol = tetrahdreonVolume(origin, v1, v2, v3);
            totalVolume += tetVol;
        }
    }
    
    return Math.abs(totalVolume);
}

function tetrahdreonVolume(v0, v1, v2, v3) {
    const a = [v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]];
    const b = [v2[0] - v0[0], v2[1] - v0[1], v2[2] - v0[2]];
    const c = [v3[0] - v0[0], v3[1] - v0[1], v3[2] - v0[2]];
    
    const scalarTriple = a[0] * (b[1] * c[2] - b[2] * c[1]) -
                        a[1] * (b[0] * c[2] - b[2] * c[0]) +
                        a[2] * (b[0] * c[1] - b[1] * c[0]);
    
    return scalarTriple / 6.0;
}

function showError(message) {
    const errorDiv = document.getElementById('error-message');
    errorDiv.textContent = message;
    errorDiv.style.display = 'block';
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', initScene);
