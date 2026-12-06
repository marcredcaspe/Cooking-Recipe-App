/**
 * Used when WebGL is not available (old GPU, hardware acceleration off).
 * Shows the chapter's dish as a large emoji in the same spot the 3D dish
 * would float, so the layout and story stay the same.
 */
const DISHES = ['🍔', '🥗', '🍝', '🍗', '🎂', '🍕'];

export default function BurgerFallback({ align = 'left', index = 0 }) {
    const pos =
        align === 'left'
            ? 'md:left-[74%] md:top-1/2'
            : align === 'right'
              ? 'md:left-[26%] md:top-1/2'
              : 'md:left-1/2 md:top-[34%]';

    return (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0" style={{ zIndex: -1 }}>
            <div
                key={index}
                className={`absolute left-1/2 top-[24%] -translate-x-1/2 -translate-y-1/2 text-[7rem] leading-none drop-shadow-xl transition-all duration-700 md:text-[12rem] ${pos}`}
            >
                {DISHES[index]}
            </div>
        </div>
    );
}
