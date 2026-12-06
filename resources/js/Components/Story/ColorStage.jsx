import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

/**
 * Full-screen colour layer behind the story. When the chapter changes, the
 * new colour "takes over" the page with a circle that grows from where the
 * burger is, on top of the previous colour. With reduced motion the colour
 * simply swaps. Decorative only: hidden from assistive tech, never clickable.
 */
export default function ColorStage({ color, origin, reducedMotion, hidden }) {
    const nextId = useRef(1);
    const [layers, setLayers] = useState([{ id: 0, color, origin, instant: true }]);

    useEffect(() => {
        setLayers((prev) => {
            if (prev[prev.length - 1].color === color) return prev;
            const layer = { id: nextId.current++, color, origin, instant: reducedMotion };
            // Keep at most the previous colour underneath the new one.
            return [...prev.slice(-1), layer];
        });
    }, [color, origin, reducedMotion]);

    const settle = (id) => setLayers((prev) => (prev.length > 1 && prev[prev.length - 1].id === id ? prev.slice(-1) : prev));

    return (
        <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 transition-opacity duration-500"
            style={{ zIndex: -2, opacity: hidden ? 0 : 1 }}
        >
            {layers.map((layer) => (
                <motion.div
                    key={layer.id}
                    className="absolute inset-0"
                    style={{ backgroundColor: layer.color }}
                    initial={layer.instant ? false : { clipPath: `circle(0% at ${layer.origin})` }}
                    animate={{ clipPath: `circle(150% at ${layer.origin})` }}
                    transition={{ duration: layer.instant ? 0 : 0.95, ease: [0.65, 0, 0.35, 1] }}
                    onAnimationComplete={() => settle(layer.id)}
                />
            ))}
        </div>
    );
}
