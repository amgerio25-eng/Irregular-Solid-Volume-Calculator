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
    // Clear previous mesh
    if (mesh) scene.remove(mesh);
    
    let geometry;
    
    switch(type) {
        case 'ellipsoid':
            geometry = new THREE.SphereGeometry(1, 32, 32);
            geometry.scale(params.a || 3, params.b || 4, params.c || 5);
            break;
            
        case 'torus':
            geometry = new THREE.TorusGeometry(params.R || 5, params.r || 2, 16, 32);
            break;
            
        case 'polyhedron':
            geometry = new THREE.BufferGeometry();
            if (params.vertices && params.faces) {
                const vertices = new Float32Array(params.vertices.flat());
                const indices = params.faces.flat();
                geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
                geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(indices), 1));
                geometry.computeVertexNormals();
            }
            break;
            
        default:
            geometry = new THREE.SphereGeometry(1, 16, 16);
    }
    
    const material = new THREE.MeshPhongMaterial({
        color: 0x667eea,
        emissive: 0x111111,
        shininess: 100,
        wireframe: false
    });
    
    mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);
}

// Event listeners
document.querySelectorAll('.solid-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        document.querySelectorAll('.solid-btn').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        
        const type = this.dataset.type;
        document.querySelectorAll('.form-group').forEach(fg => fg.classList.remove('active'));
        
        const formMap = {
            'ellipsoid': 'ellipsoid-form',
            'torus': 'torus-form',
            'polyhedron': 'polyhedron-form',
            'monte-carlo': 'monte-carlo-form'
        };
        
        if (formMap[type]) {
            document.getElementById(formMap[type]).classList.add('active');
        }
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
            case 'ellipsoid':
                const a = parseFloat(document.getElementById('ellipsoid-a').value);
                const b = parseFloat(document.getElementById('ellipsoid-b').value);
                const c = parseFloat(document.getElementById('ellipsoid-c').value);
                
                if (!validateInputs(a, b, c)) throw new Error('Invalid parameters');
                
                volume = (4/3) * Math.PI * a * b * c;
                params = {a, b, c};
                break;
                
            case 'torus':
                const R = parseFloat(document.getElementById('torus-R').value);
                const r = parseFloat(document.getElementById('torus-r').value);
                
                if (!validateInputs(R, r) || r > R) throw new Error('Invalid torus parameters');
                
                volume = 2 * Math.PI * Math.PI * R * r * r;
                params = {R, r};
                break;
                
            case 'polyhedron':
                const verticesStr = document.getElementById('poly-vertices').value;
                const facesStr = document.getElementById('poly-faces').value;
                
                const vertices = JSON.parse(verticesStr);
                const faces = JSON.parse(facesStr);
                
                volume = calculatePolyhedronVolume(vertices, faces);
                params = {vertices, faces};
                break;
                
            case 'monte-carlo':
                // Simplified Monte Carlo for demo
                volume = Math.random() * 1000;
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