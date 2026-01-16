import * as THREE from 'three';

export class CameraManager {
    constructor(scene) {
        this.scene = scene;

        // Create perspective camera (third-person view)
        this.camera = new THREE.PerspectiveCamera(
            75,  // FOV
            window.innerWidth / window.innerHeight,  // Aspect ratio
            0.1,  // Near plane
            1000  // Far plane
        );

        // Camera position (behind and above player)
        this.offset = new THREE.Vector3(0, 8, 15);
        this.lookAtOffset = new THREE.Vector3(0, 2, -10);

        // Smoothing factor for camera follow
        this.lerpFactor = 0.1;

        // Initial position
        this.camera.position.copy(this.offset);
        this.camera.lookAt(0, 0, 0);

        // Shake effect
        this.shakeIntensity = 0;
    }

    shake(amount) {
        this.shakeIntensity = Math.min(this.shakeIntensity + amount, 2.0);
    }

    update(targetPosition) {
        // Calculate desired camera position
        const desiredPosition = new THREE.Vector3(
            targetPosition.x + this.offset.x,
            targetPosition.y + this.offset.y,
            targetPosition.z + this.offset.z
        );

        // Smooth camera movement (lerp)
        this.camera.position.lerp(desiredPosition, this.lerpFactor);

        // Apply shake
        if (this.shakeIntensity > 0.01) {
            const rx = (Math.random() - 0.5) * this.shakeIntensity;
            const ry = (Math.random() - 0.5) * this.shakeIntensity;
            const rz = (Math.random() - 0.5) * this.shakeIntensity;

            this.camera.position.add(new THREE.Vector3(rx, ry, rz));

            // Decay shake
            this.shakeIntensity *= 0.9;
        } else {
            this.shakeIntensity = 0;
        }

        // Look at point ahead of target
        const lookAtPoint = new THREE.Vector3(
            targetPosition.x + this.lookAtOffset.x,
            targetPosition.y + this.lookAtOffset.y,
            targetPosition.z + this.lookAtOffset.z
        );

        this.camera.lookAt(lookAtPoint);
    }
}
