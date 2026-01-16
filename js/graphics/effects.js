import * as THREE from 'three';

export class ParticleSystem {
    constructor(scene) {
        this.scene = scene;
        this.particles = [];

        // Cache materials for performance
        const matOptions = { size: 0.5, transparent: true, opacity: 1.0, blending: THREE.AdditiveBlending, depthWrite: false };
        this.materials = {
            cyan: new THREE.PointsMaterial({ ...matOptions, color: 0x00ffff }),
            magenta: new THREE.PointsMaterial({ ...matOptions, color: 0xff00ff }),
            yellow: new THREE.PointsMaterial({ ...matOptions, color: 0xffff00 }),
            white: new THREE.PointsMaterial({ ...matOptions, color: 0xffffff })
        };
    }

    // Create speed trail streaks behind a car
    createSpeedTrail(carPosition, color = 0x00ffff) {
        const particleCount = 15;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const velocities = [];

        for (let i = 0; i < particleCount; i++) {
            // Spawn particles in a narrow line behind the car
            positions[i * 3] = carPosition.x + (Math.random() - 0.5) * 0.8;
            positions[i * 3 + 1] = carPosition.y + 0.2;
            positions[i * 3 + 2] = carPosition.z + 1;

            velocities.push({
                x: 0,
                y: 0,
                z: 15 + Math.random() * 5 // Fast backward movement for streak look
            });
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        // Use new material for trails as color is dynamic (or we could cache these too if needed)
        const material = new THREE.PointsMaterial({
            color: color,
            size: 0.6,
            transparent: true,
            opacity: 0.6,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        const points = new THREE.Points(geometry, material);
        this.scene.add(points);

        this.particles.push({
            points: points,
            velocities: velocities,
            life: 0.4 // Short life for fast trails
        });
    }

    // Create Roman Candle fireworks
    createRomanCandle(position) {
        const particleCount = 15; // Reduced slightly for performance
        const colorKeys = ['cyan', 'magenta', 'yellow', 'white'];

        colorKeys.forEach((key, index) => {
            const geometry = new THREE.BufferGeometry();
            const positions = new Float32Array(particleCount * 3);
            const velocities = [];

            for (let j = 0; j < particleCount; j++) {
                positions[j * 3] = position.x;
                positions[j * 3 + 1] = position.y;
                positions[j * 3 + 2] = position.z;

                // Upward burst with slight spread
                const angle = Math.random() * Math.PI * 2;
                const spread = Math.random() * 3; // Tight spread
                const upSpeed = 30 + Math.random() * 20; // High vertical velocity

                velocities.push({
                    x: Math.cos(angle) * spread,
                    y: upSpeed,
                    z: Math.sin(angle) * spread
                });
            }

            geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

            // Use cached material
            const points = new THREE.Points(geometry, this.materials[key]);
            this.scene.add(points);

            this.particles.push({
                points: points,
                velocities: velocities,
                life: 2.0 + (index * 0.2), // Staggered fade
                isConfetti: true, // Reuse gravity logic
                gravity: -30 // Strong gravity for arc
            });
        });
    }

    update(deltaTime) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];
            const positions = particle.points.geometry.attributes.position.array;

            // Update each particle position
            for (let j = 0; j < particle.velocities.length; j++) {
                positions[j * 3] += particle.velocities[j].x * deltaTime;
                positions[j * 3 + 1] += particle.velocities[j].y * deltaTime;
                positions[j * 3 + 2] += particle.velocities[j].z * deltaTime;

                // Apply gravity for confetti
                if (particle.isConfetti) {
                    particle.velocities[j].y += particle.gravity * deltaTime;
                }
            }

            particle.points.geometry.attributes.position.needsUpdate = true;

            // Fade out
            particle.life -= deltaTime;
            particle.points.material.opacity = Math.max(0, particle.life);

            // Remove dead particles
            if (particle.life <= 0) {
                this.scene.remove(particle.points);
                particle.points.geometry.dispose();
                particle.points.material.dispose();
                this.particles.splice(i, 1);
            }
        }
    }

    // Generate continuous trail behind car
    addTrailParticle(carPosition, color) {
        if (Math.random() > 0.5) { // Spawn more frequently
            this.createSpeedTrail(carPosition, color);
        }
    }
}
