import * as THREE from 'three';

export class SkyboxBuilder {
    constructor(scene) {
        this.scene = scene;
        this.createSkybox();
        this.createCityscape();
    }

    createSkybox() {
        // Create a gradient sky using shader material
        const vertexShader = `
            varying vec3 vWorldPosition;
            void main() {
                vec4 worldPosition = modelMatrix * vec4(position, 1.0);
                vWorldPosition = worldPosition.xyz;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `;

        const fragmentShader = `
            uniform vec3 topColor;
            uniform vec3 bottomColor;
            varying vec3 vWorldPosition;
            
            void main() {
                float h = normalize(vWorldPosition).y;
                gl_FragColor = vec4(mix(bottomColor, topColor, max(h, 0.0)), 1.0);
            }
        `;

        const skyGeometry = new THREE.SphereGeometry(500, 32, 15);
        const skyMaterial = new THREE.ShaderMaterial({
            vertexShader: vertexShader,
            fragmentShader: fragmentShader,
            uniforms: {
                topColor: { value: new THREE.Color(0x101419) }, // Deep Blue (HSL 220, 20%, 8%)
                bottomColor: { value: new THREE.Color(0x05070a) } // Darker Deep Blue
            },
            side: THREE.BackSide
        });

        const sky = new THREE.Mesh(skyGeometry, skyMaterial);
        this.scene.add(sky);

        // Add stars
        this.createStars();
    }

    createStars() {
        const starGeometry = new THREE.BufferGeometry();
        const starCount = 1000;
        const positions = new Float32Array(starCount * 3);

        for (let i = 0; i < starCount; i++) {
            // Random positions in a sphere
            const radius = 400;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);

            positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
            positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
            positions[i * 3 + 2] = radius * Math.cos(phi);
        }

        starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const starMaterial = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.5,
            transparent: true,
            opacity: 0.8
        });

        const stars = new THREE.Points(starGeometry, starMaterial);
        this.scene.add(stars);
    }

    createCityscape() {
        // High-density metallic building materials
        const buildingMaterial = new THREE.MeshPhysicalMaterial({
            color: 0x050505,
            emissive: 0x0a101a,
            emissiveIntensity: 0.1,
            roughness: 0.1,
            metalness: 1.0,
            clearcoat: 1.0
        });

        // Store matrices for instanced lights
        this.lightMatrices = [];
        this.lightColors = []; // Optional: if we want multi-colored windows

        // Extend clusters along the entire track
        for (let trackZ = 0; trackZ > -1000; trackZ -= 100) {
            this.createBuildingCluster(-50, trackZ, buildingMaterial);
            this.createBuildingCluster(50, trackZ, buildingMaterial);
        }

        // Create InstancedMesh for lights
        this.createInstancedLights();

        // Add flying vehicles
        this.createFlyingVehicles();
    }

    createInstancedLights() {
        if (this.lightMatrices.length === 0) return;

        const geometry = new THREE.PlaneGeometry(0.8, 0.6); // Adjusted size
        const material = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.9,
            side: THREE.DoubleSide
        });

        const instancedMesh = new THREE.InstancedMesh(geometry, material, this.lightMatrices.length);
        const dummy = new THREE.Object3D();
        const color = new THREE.Color();

        for (let i = 0; i < this.lightMatrices.length; i++) {
            instancedMesh.setMatrixAt(i, this.lightMatrices[i]);

            // Random neon colors for windows
            const random = Math.random();
            if (random > 0.66) color.setHex(0x00ffff); // Cyan
            else if (random > 0.33) color.setHex(0xff00ff); // Magenta
            else color.setHex(0xffff00); // Yellow

            instancedMesh.setColorAt(i, color);
        }

        instancedMesh.instanceMatrix.needsUpdate = true;
        instancedMesh.instanceColor.needsUpdate = true;
        this.scene.add(instancedMesh);
    }

    createFlyingVehicles() {
        this.flyingVehicles = new THREE.Group();
        this.scene.add(this.flyingVehicles);

        const vehicleCount = 30;
        for (let i = 0; i < vehicleCount; i++) {
            const color = Math.random() > 0.5 ? 0x00ffff : 0xff00ff;
            const speed = 20 + Math.random() * 40;
            const radius = 100 + Math.random() * 300;
            const altitude = 40 + Math.random() * 80;

            const trailGeo = new THREE.BoxGeometry(0.5, 0.2, 8);
            const trailMat = new THREE.MeshBasicMaterial({
                color: color,
                transparent: true,
                opacity: 0.6
            });

            const vehicle = new THREE.Mesh(trailGeo, trailMat);
            vehicle.userData = {
                speed: speed,
                radius: radius,
                altitude: altitude,
                angle: Math.random() * Math.PI * 2,
                direction: Math.random() > 0.5 ? 1 : -1
            };

            this.flyingVehicles.add(vehicle);
        }
    }

    createBuildingCluster(xOffset, zStart, material) {
        const buildingCount = 10; // Restore density (optimized with instances)

        for (let i = 0; i < buildingCount; i++) {
            const width = Math.random() * 8 + 4;
            const height = Math.random() * 60 + 20;
            const depth = Math.random() * 8 + 4;

            const geometry = new THREE.BoxGeometry(width, height, depth);
            const building = new THREE.Mesh(geometry, material);

            building.position.x = xOffset + (Math.random() - 0.5) * 40;
            building.position.y = height / 2;
            building.position.z = zStart - Math.random() * 100;

            // Ensure matrices update for world position calculation
            building.updateMatrix();
            building.updateMatrixWorld();

            this.scene.add(building);

            // Collect light positions for InstancedMesh
            this.collectBuildingLights(building);

            // Randomly add holographic billboards (Keep as reduced objects for now)
            if (Math.random() > 0.8) {
                this.addBillboard(building);
            }
        }
    }

    addBillboard(building) {
        const color = Math.random() > 0.5 ? 0x00ffff : 0xff00ff;
        const bWidth = building.geometry.parameters.width;
        const bHeight = building.geometry.parameters.height;

        const billboardGeo = new THREE.PlaneGeometry(bWidth * 1.5, bWidth * 1.2);
        const billboardMat = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.7,
            side: THREE.DoubleSide
        });

        const billboard = new THREE.Mesh(billboardGeo, billboardMat);
        billboard.position.set(0, (Math.random() - 0.5) * bHeight * 0.5, bWidth / 2 + 0.1);
        building.add(billboard);

        // Add glow frame around billboard
        const frameGeo = new THREE.EdgesGeometry(billboardGeo);
        const frameMat = new THREE.LineBasicMaterial({ color: color });
        const frame = new THREE.LineSegments(frameGeo, frameMat);
        billboard.add(frame);
    }

    collectBuildingLights(building) {
        const height = building.geometry.parameters.height;
        const width = building.geometry.parameters.width;

        // Calculate world position of the building
        const buildingPos = building.position;

        const rows = Math.min(Math.floor(height / 4), 12);
        const windowsPerRow = 2;

        const dummy = new THREE.Object3D();

        for (let r = 0; r < rows; r++) {
            if (Math.random() > 0.4) {
                for (let w = 0; w < windowsPerRow; w++) {
                    // Calculate local position relative to building center
                    const localX = (w - 0.5) * (width * 0.6);
                    const localY = (r - rows / 2) * 5;
                    const localZ = width / 2 + 0.1; // Slightly protruding

                    // Apply to dummy object
                    dummy.position.set(localX, localY, localZ);

                    // Rotate to match building (if building rotated) - currently identities

                    // Translate to World Space manually since building is axis aligned
                    dummy.position.x += buildingPos.x;
                    dummy.position.y += buildingPos.y;
                    dummy.position.z += buildingPos.z;

                    dummy.updateMatrix();
                    this.lightMatrices.push(dummy.matrix.clone());
                }
            }
        }
    }
}
