import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

export class TrackBuilder {
    constructor(scene) {
        this.scene = scene;
        this.buildTrack();
    }

    buildTrack() {
        const roadGeometry = new THREE.PlaneGeometry(24, 1000);

        // Setup a procedural grid texture
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const context = canvas.getContext('2d');
        context.fillStyle = '#050505';
        context.fillRect(0, 0, 64, 64);

        // Circuitry patterns
        context.strokeStyle = '#00ffff';
        context.lineWidth = 0.5;
        context.beginPath();
        context.moveTo(0, 32); context.lineTo(32, 32); context.lineTo(32, 64);
        context.stroke();

        context.strokeStyle = '#ff00ff';
        context.beginPath();
        context.moveTo(32, 0); context.lineTo(32, 16); context.lineTo(64, 16);
        context.stroke();

        context.fillStyle = '#00ffff';
        context.fillRect(30, 30, 4, 4); // Nodes

        const roadTexture = new THREE.CanvasTexture(canvas);
        roadTexture.wrapS = roadTexture.wrapT = THREE.RepeatWrapping;
        roadTexture.repeat.set(8, 300);

        // CREATE REFLECTOR FOR "WET" LOOK
        this.reflector = new Reflector(roadGeometry, {
            clipBias: 0.003,
            textureWidth: window.innerWidth * window.devicePixelRatio * 0.25, // Aggressive optimization
            textureHeight: window.innerHeight * window.devicePixelRatio * 0.25,
            color: 0x888888
        });
        this.reflector.rotation.x = -Math.PI / 2;
        this.reflector.position.y = 0;
        this.reflector.position.z = -500;
        this.scene.add(this.reflector);

        // ROAD SURFACE (TRANSPARENT TOP LAYER FOR CIRCUITRY)
        const roadMaterial = new THREE.MeshPhysicalMaterial({
            color: 0x050505,
            map: roadTexture,
            roughness: 0.1,
            metalness: 0.9,
            clearcoat: 1.0,
            clearcoatRoughness: 0.1,
            reflectivity: 1.0,
            transparent: true,
            opacity: 0.7 // Let reflections show through
        });

        const road = new THREE.Mesh(roadGeometry, roadMaterial);
        road.rotation.x = -Math.PI / 2;
        road.position.y = 0.01; // Slightly above reflector to avoid z-fighting
        road.position.z = -500;
        road.receiveShadow = true;
        this.scene.add(road);

        this.createLaneMarkers();
        this.createBarriers();
        this.createNeonArches();
    }

    createNeonArches() {
        // Switch to circular "Tunnel" rings
        const archRadius = 22;
        const archTube = 0.6;
        const archGeo = new THREE.TorusGeometry(archRadius, archTube, 8, 32);

        // Shared materials
        const cyanMat = new THREE.MeshStandardMaterial({
            color: 0x00ffff,
            emissive: 0x00ffff,
            emissiveIntensity: 3.0,
            roughness: 0.2,
            metalness: 0.8
        });

        const magentaMat = new THREE.MeshStandardMaterial({
            color: 0xff00ff,
            emissive: 0xff00ff,
            emissiveIntensity: 3.0,
            roughness: 0.2,
            metalness: 0.8
        });

        // Frame/Tech detail material
        const techMat = new THREE.MeshPhysicalMaterial({
            color: 0x050505,
            metalness: 1.0,
            roughness: 0.3
        });

        const frameGeo = new THREE.TorusGeometry(archRadius + 0.5, 0.4, 8, 32);

        // Density: Closer together for tunnel feeling
        for (let z = -50; z > -1000; z -= 60) {
            const archGroup = new THREE.Group();

            // Alternate colors
            const isCyan = (Math.abs(z) / 60) % 2 === 0;
            const mainMat = isCyan ? cyanMat : magentaMat;

            // Main glowing ring
            const ring = new THREE.Mesh(archGeo, mainMat);
            archGroup.add(ring);

            // Tech frame (outer ring for detail)
            const frame = new THREE.Mesh(frameGeo, techMat);
            archGroup.add(frame);

            // Positioning
            archGroup.position.set(0, 10, z); // Center the ring slightly above ground
            archGroup.rotation.y = Math.PI; // Face camera? Torus is built in XY plane
            // Torus is in XY, so no rotation needed if we want it to be a gate z-wise? 
            // Torus default is typically laying flat or facing Z?
            // "Geometry is created centered at the origin, with the torus main axis aligned with the Z axis." -> No, usually it's around Z axis, so it's a ring in XY plane.
            // So we just place it.

            // Add some geometric details (Power Nodes)
            const nodeGeo = new THREE.BoxGeometry(2, 2, 2);
            const leftNode = new THREE.Mesh(nodeGeo, mainMat);
            leftNode.position.set(-archRadius, 0, 0);
            archGroup.add(leftNode);

            const rightNode = new THREE.Mesh(nodeGeo, mainMat);
            rightNode.position.set(archRadius, 0, 0);
            archGroup.add(rightNode);

            // Top keystone
            const keyNode = new THREE.Mesh(nodeGeo, techMat);
            keyNode.position.set(0, archRadius, 0);
            archGroup.add(keyNode);

            this.scene.add(archGroup);
        }
    }

    createLaneMarkers() {
        const markerMaterial = new THREE.MeshStandardMaterial({
            color: 0x00ffff,
            emissive: 0x00ffff,
            emissiveIntensity: 2.0
        });

        // Center dashed line
        for (let z = 0; z > -500; z -= 10) {
            const markerGeometry = new THREE.BoxGeometry(0.3, 0.1, 5);
            const marker = new THREE.Mesh(markerGeometry, markerMaterial);
            marker.position.set(0, 0.05, z);
            this.scene.add(marker);
        }

        // Side lines (solid)
        const sideLineGeometry = new THREE.BoxGeometry(0.3, 0.1, 500);

        const leftLine = new THREE.Mesh(sideLineGeometry, markerMaterial);
        leftLine.position.set(-9, 0.05, -250);
        this.scene.add(leftLine);

        const rightLine = new THREE.Mesh(sideLineGeometry, markerMaterial);
        rightLine.position.set(9, 0.05, -250);
        this.scene.add(rightLine);
    }

    createBarriers() {
        const barrierMaterial = new THREE.MeshPhysicalMaterial({
            color: 0x222222,
            roughness: 0.1,
            metalness: 1.0,
            clearcoat: 1.0
        });

        const barrierGeometry = new THREE.BoxGeometry(1, 2, 500);

        // Left barrier
        const leftBarrier = new THREE.Mesh(barrierGeometry, barrierMaterial);
        leftBarrier.position.set(-11, 1, -250);
        leftBarrier.castShadow = true;
        this.scene.add(leftBarrier);

        // Right barrier
        const rightBarrier = new THREE.Mesh(barrierGeometry, barrierMaterial);
        rightBarrier.position.set(11, 1, -250);
        rightBarrier.castShadow = true;
        this.scene.add(rightBarrier);

        // Add neon accent strips on barriers
        this.addBarrierAccents();
        this.addCircuitPatterns();
    }

    addCircuitPatterns() {
        const patternCount = 20;
        const circuitMat = new THREE.MeshStandardMaterial({
            color: 0x00ffff,
            emissive: 0x00ffff,
            emissiveIntensity: 1.0,
            transparent: true,
            opacity: 0.5
        });

        for (let i = 0; i < patternCount; i++) {
            const z = -Math.random() * 500;
            const side = Math.random() > 0.5 ? 1 : -1;

            const patternGeo = new THREE.PlaneGeometry(0.8, 0.8);
            const pattern = new THREE.Mesh(patternGeo, circuitMat);
            pattern.position.set(side * 10.45, 1 + (Math.random() - 0.5) * 1.5, z);
            pattern.rotation.y = side * Math.PI / 2;
            this.scene.add(pattern);
        }
    }

    addBarrierAccents() {
        const accentMaterial = new THREE.MeshStandardMaterial({
            color: 0xff00ff,
            emissive: 0xff00ff,
            emissiveIntensity: 1.5
        });

        const accentGeometry = new THREE.BoxGeometry(0.2, 0.5, 500);

        const leftAccent = new THREE.Mesh(accentGeometry, accentMaterial);
        leftAccent.position.set(-11, 2.5, -250);
        this.scene.add(leftAccent);

        const rightAccent = new THREE.Mesh(accentGeometry, accentMaterial);
        rightAccent.position.set(11, 2.5, -250);
        this.scene.add(rightAccent);

        // Add periodic neon poles
        for (let z = 0; z > -500; z -= 25) {
            const poleGeo = new THREE.CylinderGeometry(0.1, 0.1, 8, 8);
            const poleMat = new THREE.MeshStandardMaterial({
                color: z % 50 === 0 ? 0x00ffff : 0xff00ff,
                emissive: z % 50 === 0 ? 0x00ffff : 0xff00ff,
                emissiveIntensity: 2.0
            });
            const leftPole = new THREE.Mesh(poleGeo, poleMat);
            leftPole.position.set(-11.5, 4, z);
            this.scene.add(leftPole);

            const rightPole = new THREE.Mesh(poleGeo, poleMat);
            rightPole.position.set(11.5, 4, z);
            this.scene.add(rightPole);
        }

        // Add finish line
        this.createFinishLine();
    }

    createFinishLine() {
        // Checkered pattern finish line
        const finishMaterial = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: 0xffffff,
            emissiveIntensity: 1.0
        });

        const finishLine = new THREE.BoxGeometry(20, 0.2, 3);
        const finish = new THREE.Mesh(finishLine, finishMaterial);
        finish.rotation.x = -Math.PI / 2;
        finish.position.set(0, 0.1, -490);
        this.scene.add(finish);

        // Add "FINISH" text markers
        const textMaterial = new THREE.MeshStandardMaterial({
            color: 0x00ff00,
            emissive: 0x00ff00,
            emissiveIntensity: 2.0
        });

        const leftMarker = new THREE.BoxGeometry(1, 3, 1);
        const leftFinishMarker = new THREE.Mesh(leftMarker, textMaterial);
        leftFinishMarker.position.set(-10, 1.5, -490);
        this.scene.add(leftFinishMarker);

        const rightMarker = new THREE.BoxGeometry(1, 3, 1);
        const rightFinishMarker = new THREE.Mesh(rightMarker, textMaterial);
        rightFinishMarker.position.set(10, 1.5, -490);
        this.scene.add(rightFinishMarker);
    }

    spawnDigitalBarrier(x, z) {
        // Create a digital glitch barrier (semi-transparent red wall)
        const geometry = new THREE.PlaneGeometry(6, 4);
        const material = new THREE.MeshBasicMaterial({
            color: 0xff0000,
            transparent: true,
            opacity: 0.6,
            side: THREE.DoubleSide
        });

        const barrier = new THREE.Mesh(geometry, material);
        barrier.position.set(x, 2, z - 5); // Spawn slightly ahead of car
        this.scene.add(barrier);

        // Animation: Pulse and fade out
        let scale = 1.0;
        let opacity = 0.6;

        const animate = () => {
            scale += 0.05;
            opacity -= 0.02;
            barrier.scale.set(scale, scale, 1);
            barrier.material.opacity = opacity;

            if (opacity > 0) {
                requestAnimationFrame(animate);
            } else {
                this.scene.remove(barrier);
                geometry.dispose();
                material.dispose();
            }
        };

        animate();
    }

    onResize(width, height) {
        if (this.reflector) {
            this.reflector.getRenderTarget().setSize(
                width * window.devicePixelRatio * 0.25, // 25% size
                height * window.devicePixelRatio * 0.25
            );
        }
    }
}
