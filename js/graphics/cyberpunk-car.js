import * as THREE from 'three';

export class CyberpunkCar {
    constructor() {
        this.mesh = this.createCar();
    }

    createCar() {
        const carGroup = new THREE.Group();

        // --- MATERIALS ---
        const bodyMaterial = new THREE.MeshPhysicalMaterial({
            color: 0x050505, // Matte black
            metalness: 0.9,
            roughness: 0.2,
            clearcoat: 1.0,
            clearcoatRoughness: 0.05,
            sheen: 1.0,
            sheenColor: 0x00ffff
        });

        const glowingMaterial = new THREE.MeshBasicMaterial({
            color: 0x00ffff,
            toneMapped: false // Super bright with Bloom
        });

        const darkMetalMaterial = new THREE.MeshStandardMaterial({
            color: 0x111111,
            metalness: 0.8,
            roughness: 0.5
        });

        // --- 1. AERODYNAMIC CHASSIS (Extruded Profile) ---
        const shape = new THREE.Shape();
        shape.moveTo(0, 0);
        shape.lineTo(1.2, 0);   // Rear bottom
        shape.lineTo(1.4, 0.4); // Rear diffuser angled up
        shape.lineTo(1.2, 0.8); // Rear deck
        shape.lineTo(0.5, 0.9); // Cockpit rear
        shape.lineTo(-0.2, 0.85); // Cockpit top (slight curve)
        shape.lineTo(-1.0, 0.5); // Hood slopes down
        shape.lineTo(-1.8, 0.2); // Nose cone
        shape.lineTo(-1.9, 0.05); // Front splitter lip
        shape.lineTo(-1.9, 0);    // Front bottom
        shape.lineTo(0, 0);

        const extrudeSettings = {
            steps: 2,
            depth: 1.6, // Width of the car body (centered later)
            bevelEnabled: true,
            bevelThickness: 0.05,
            bevelSize: 0.05,
            bevelSegments: 3
        };

        const chassisGeo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
        chassisGeo.center(); // Center to simplify rotation/positioning

        const chassis = new THREE.Mesh(chassisGeo, bodyMaterial);
        chassis.castShadow = true;
        chassis.scale.set(1.2, 1.2, 1.2); // Make it slightly beefier
        chassis.scale.set(1.2, 1.2, 1.2); // Make it slightly beefier
        // chassis.rotation.y = -Math.PI / 2; // REMOVED: Align with wheels (X-axis) 
        // Our shape was drawn in XY plane. Extrusion is Z.
        // If we rotate Y 90, the side profile becomes front profile. Wait.
        // Shape is the SIDE view facing Left (-X). 
        // Extrusion depth becomes Width (Z).
        // Car Length is X. Car Height is Y. Car Width is Z.
        chassis.position.y = 0.5;
        carGroup.add(chassis);

        // --- 2. SIDE INTAKES (Pontoon Style) ---
        const intakeGeo = new THREE.BoxGeometry(1.5, 0.5, 0.6);
        const leftIntake = new THREE.Mesh(intakeGeo, bodyMaterial);
        leftIntake.position.set(0.2, 0.4, 0.9);
        carGroup.add(leftIntake);

        const rightIntake = new THREE.Mesh(intakeGeo, bodyMaterial);
        rightIntake.position.set(0.2, 0.4, -0.9);
        carGroup.add(rightIntake);

        // Neon strips on intakes
        const stripGeo = new THREE.BoxGeometry(1.4, 0.02, 0.02);
        const leftStrip = new THREE.Mesh(stripGeo, glowingMaterial);
        leftStrip.position.set(0.2, 0.66, 1.15); // Top edge of intake
        carGroup.add(leftStrip);

        const rightStrip = new THREE.Mesh(stripGeo, glowingMaterial);
        rightStrip.position.set(0.2, 0.66, -1.15);
        carGroup.add(rightStrip);

        // --- 3. REAR SPOILER ---
        const wingGeo = new THREE.BoxGeometry(0.8, 0.05, 3.2);
        const wing = new THREE.Mesh(wingGeo, bodyMaterial);
        wing.position.set(1.4, 1.2, 0); // Rear, High
        carGroup.add(wing);

        // Wing Struts
        const strutGeo = new THREE.BoxGeometry(0.4, 0.6, 0.1);
        const leftStrut = new THREE.Mesh(strutGeo, darkMetalMaterial);
        leftStrut.position.set(1.3, 0.9, 0.8);
        leftStrut.skew = 0.5; // Pseudo-skew logic via geometry manipulation if needed, mostly box is fine
        carGroup.add(leftStrut);

        const rightStrut = new THREE.Mesh(strutGeo, darkMetalMaterial);
        rightStrut.position.set(1.3, 0.9, -0.8);
        carGroup.add(rightStrut);

        // --- 4. ENERGY CORE (Rotating Cube) ---
        const coreGeo = new THREE.BoxGeometry(0.3, 0.3, 0.3);
        const coreMesh = new THREE.Mesh(coreGeo, glowingMaterial);
        coreMesh.position.set(1.2, 0.6, 0);
        coreMesh.rotation.set(Math.PI / 4, Math.PI / 4, 0); // Diamond accent
        carGroup.add(coreMesh);
        // We can animate this in SceneManager update if we expose it, sticking to static for now

        // --- 5. WHEELS (Hubless Neon) ---
        const wheelGeo = new THREE.TorusGeometry(0.35, 0.12, 16, 48); // Rim
        const tireGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.4, 32); // Tire tread

        const wheelPositions = [
            { x: 1.0, y: 0.35, z: 1.3 },   // Rear Left
            { x: 1.0, y: 0.35, z: -1.3 },  // Rear Right
            { x: -1.5, y: 0.35, z: 1.2 },  // Front Left
            { x: -1.5, y: 0.35, z: -1.2 }  // Front Right
        ];

        wheelPositions.forEach(pos => {
            const wGroup = new THREE.Group();

            // Neon Rim
            const rim = new THREE.Mesh(wheelGeo, glowingMaterial);
            // rim.rotation.y = Math.PI / 2; // REMOVED: Default XY plane is correct for side-facing rims
            wGroup.add(rim);

            // Black Tire
            const tire = new THREE.Mesh(tireGeo, darkMetalMaterial);
            tire.rotation.x = Math.PI / 2; // Cylinder upright -> Sideways
            wGroup.add(tire);

            // Axle connector (floating visual)
            const axleGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.1, 8);
            const axle = new THREE.Mesh(axleGeo, darkMetalMaterial);
            axle.rotation.x = Math.PI / 2;
            wGroup.add(axle);

            wGroup.position.set(pos.x, pos.y, pos.z);
            carGroup.add(wGroup);
        });

        // --- 6. FRONT HEADLIGHTS ---
        const headLightGeo = new THREE.BoxGeometry(0.1, 0.05, 0.4);
        const lLight = new THREE.Mesh(headLightGeo, glowingMaterial);
        lLight.position.set(-2.2, 0.2, 0.6);
        carGroup.add(lLight);

        const rLight = new THREE.Mesh(headLightGeo, glowingMaterial);
        rLight.position.set(-2.2, 0.2, -0.6);
        carGroup.add(rLight);

        // Chassis rotation removed - aligned with wheels now
        // chassis.rotation.y = -Math.PI / 2; 

        // Apply Global Rotation to the Group to align X-axis car with Z-axis track
        carGroup.rotation.y = -Math.PI / 2; // Face -Z (Forward)

        return carGroup;
    }

    getModel() {
        return this.mesh;
    }
}
