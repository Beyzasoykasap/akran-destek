import { SCENES, SCENE_ALT, type SceneId } from "@akran/shared";

/** Hikâye illüstrasyonu (web). Veri packages/shared/scenes.ts */
export function Scene({ id, className }: { id: SceneId; className?: string }) {
  const shapes = SCENES[id];
  return (
    <svg viewBox="0 0 390 176" className={className} role="img" aria-label={SCENE_ALT[id]} preserveAspectRatio="xMidYMid slice">
      {shapes.map((s, i) => {
        if (s.t === "rect") return <rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.r ?? 0} fill={s.fill} opacity={s.o ?? 1} />;
        if (s.t === "circle") return <circle key={i} cx={s.cx} cy={s.cy} r={s.r} fill={s.fill} opacity={s.o ?? 1} />;
        return <path key={i} d={s.d} fill={s.fill ?? "none"} stroke={s.stroke} strokeWidth={s.sw} strokeLinecap="round" opacity={s.o ?? 1} />;
      })}
    </svg>
  );
}
