"use client";

import { useEffect, useRef } from "react";

// Animated particle background with aurora effect
export default function AnimatedBackground() {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        let animationFrameId: number;
        let particles: Particle[] = [];
        let time = 0;

        const resizeCanvas = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        };

        class Particle {
            x: number;
            y: number;
            size: number;
            speedX: number;
            speedY: number;
            color: string;
            opacity: number;
            pulse: number;

            constructor() {
                this.x = Math.random() * canvas!.width;
                this.y = Math.random() * canvas!.height;
                this.size = Math.random() * 3 + 1;
                this.speedX = (Math.random() - 0.5) * 0.5;
                this.speedY = (Math.random() - 0.5) * 0.5;
                this.opacity = Math.random() * 0.5 + 0.2;
                this.pulse = Math.random() * Math.PI * 2;

                const colors = [
                    "139, 92, 246",   // Purple
                    "99, 102, 241",   // Indigo
                    "59, 130, 246",   // Blue
                    "236, 72, 153",   // Pink
                    "168, 85, 247",   // Violet
                ];
                this.color = colors[Math.floor(Math.random() * colors.length)];
            }

            update() {
                this.x += this.speedX;
                this.y += this.speedY;
                this.pulse += 0.02;

                // Wrap around screen
                if (this.x > canvas!.width + 10) this.x = -10;
                if (this.x < -10) this.x = canvas!.width + 10;
                if (this.y > canvas!.height + 10) this.y = -10;
                if (this.y < -10) this.y = canvas!.height + 10;
            }

            draw() {
                if (!ctx) return;
                const pulseOpacity = this.opacity * (0.5 + 0.5 * Math.sin(this.pulse));
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(${this.color}, ${pulseOpacity})`;
                ctx.fill();

                // Glow effect
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size * 3, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(${this.color}, ${pulseOpacity * 0.2})`;
                ctx.fill();
            }
        }

        // Initialize particles
        const initParticles = () => {
            particles = [];
            const particleCount = Math.floor((canvas.width * canvas.height) / 15000);
            for (let i = 0; i < particleCount; i++) {
                particles.push(new Particle());
            }
        };

        // Draw connections between nearby particles
        const drawConnections = () => {
            for (let i = 0; i < particles.length; i++) {
                for (let j = i + 1; j < particles.length; j++) {
                    const dx = particles[i].x - particles[j].x;
                    const dy = particles[i].y - particles[j].y;
                    const distance = Math.sqrt(dx * dx + dy * dy);

                    if (distance < 150) {
                        const opacity = (1 - distance / 150) * 0.15;
                        ctx!.beginPath();
                        ctx!.strokeStyle = `rgba(139, 92, 246, ${opacity})`;
                        ctx!.lineWidth = 1;
                        ctx!.moveTo(particles[i].x, particles[i].y);
                        ctx!.lineTo(particles[j].x, particles[j].y);
                        ctx!.stroke();
                    }
                }
            }
        };

        // Draw aurora waves
        const drawAurora = () => {
            const gradient1 = ctx!.createLinearGradient(0, 0, canvas.width, canvas.height);
            gradient1.addColorStop(0, `rgba(139, 92, 246, ${0.1 + 0.05 * Math.sin(time * 0.5)})`);
            gradient1.addColorStop(0.5, `rgba(59, 130, 246, ${0.08 + 0.04 * Math.sin(time * 0.3)})`);
            gradient1.addColorStop(1, `rgba(236, 72, 153, ${0.1 + 0.05 * Math.sin(time * 0.7)})`);

            ctx!.fillStyle = gradient1;
            ctx!.beginPath();
            ctx!.moveTo(0, canvas.height);

            for (let x = 0; x <= canvas.width; x += 10) {
                const y = canvas.height * 0.5 +
                    Math.sin(x * 0.003 + time) * 100 +
                    Math.sin(x * 0.007 + time * 1.5) * 50;
                ctx!.lineTo(x, y);
            }

            ctx!.lineTo(canvas.width, canvas.height);
            ctx!.closePath();
            ctx!.fill();

            // Second aurora layer
            const gradient2 = ctx!.createLinearGradient(0, 0, canvas.width, canvas.height);
            gradient2.addColorStop(0, `rgba(99, 102, 241, ${0.08 + 0.03 * Math.sin(time * 0.4)})`);
            gradient2.addColorStop(1, `rgba(168, 85, 247, ${0.05 + 0.03 * Math.sin(time * 0.6)})`);

            ctx!.fillStyle = gradient2;
            ctx!.beginPath();
            ctx!.moveTo(0, canvas.height);

            for (let x = 0; x <= canvas.width; x += 10) {
                const y = canvas.height * 0.6 +
                    Math.sin(x * 0.005 + time * 0.8) * 80 +
                    Math.cos(x * 0.003 + time * 1.2) * 40;
                ctx!.lineTo(x, y);
            }

            ctx!.lineTo(canvas.width, canvas.height);
            ctx!.closePath();
            ctx!.fill();
        };

        // Draw floating orbs
        const drawOrbs = () => {
            const orbs = [
                { x: canvas.width * 0.2, y: canvas.height * 0.3, size: 200, color: "139, 92, 246" },
                { x: canvas.width * 0.8, y: canvas.height * 0.7, size: 250, color: "59, 130, 246" },
                { x: canvas.width * 0.5, y: canvas.height * 0.5, size: 300, color: "236, 72, 153" },
            ];

            orbs.forEach((orb, i) => {
                const offsetX = Math.sin(time * 0.5 + i) * 30;
                const offsetY = Math.cos(time * 0.3 + i * 2) * 30;

                const gradient = ctx!.createRadialGradient(
                    orb.x + offsetX, orb.y + offsetY, 0,
                    orb.x + offsetX, orb.y + offsetY, orb.size
                );
                gradient.addColorStop(0, `rgba(${orb.color}, 0.3)`);
                gradient.addColorStop(0.5, `rgba(${orb.color}, 0.1)`);
                gradient.addColorStop(1, `rgba(${orb.color}, 0)`);

                ctx!.fillStyle = gradient;
                ctx!.beginPath();
                ctx!.arc(orb.x + offsetX, orb.y + offsetY, orb.size, 0, Math.PI * 2);
                ctx!.fill();
            });
        };

        const animate = () => {
            ctx!.fillStyle = "rgba(15, 23, 42, 1)";
            ctx!.fillRect(0, 0, canvas.width, canvas.height);

            time += 0.01;

            drawOrbs();
            drawAurora();
            drawConnections();

            particles.forEach((particle) => {
                particle.update();
                particle.draw();
            });

            animationFrameId = requestAnimationFrame(animate);
        };

        resizeCanvas();
        initParticles();
        animate();

        window.addEventListener("resize", () => {
            resizeCanvas();
            initParticles();
        });

        return () => {
            cancelAnimationFrame(animationFrameId);
            window.removeEventListener("resize", resizeCanvas);
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            className="fixed inset-0 z-0"
            style={{ background: "linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)" }}
        />
    );
}
