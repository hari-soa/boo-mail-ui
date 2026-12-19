const delays = ["", "[animation-delay:1s]", "[animation-delay:2s]", "[animation-delay:3s]"];

const random = (seed: number): number => {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
};

const stars = Array.from({ length: 140 }, (_, index) => ({
  x: random(index + 1) * 100,
  y: random(index + 201) * 100,
  radius: 0.4 + random(index + 401) * 0.9,
  opacity: 0.25 + random(index + 601) * 0.6,
  twinkle: index % 3 === 0 ? `animate-twinkle ${delays[index % 4]}` : "",
}));

export const Stars = () => (
  <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
    <svg className="absolute inset-0 h-full w-full">
      {stars.map((star, index) => (
        <g key={index} opacity={star.opacity}>
          <circle cx={`${star.x}%`} cy={`${star.y}%`} r={star.radius} fill="white" className={star.twinkle} />
        </g>
      ))}
    </svg>
    <div className="cloud cloud-high" />
    <div className="cloud cloud-middle" />
    <div className="cloud cloud-low" />
    <img src="/icons/icon-192.png" alt="" className="ghost-flyby animate-flyby absolute top-[55%] left-0 h-14 w-14 opacity-[0.09] mix-blend-screen" />
    <span className="meteor meteor-first" />
    <span className="meteor meteor-second" />
    <span className="meteor meteor-third" />
  </div>
);
