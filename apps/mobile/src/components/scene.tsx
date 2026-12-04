import Svg, { Circle, Path, Rect } from "react-native-svg";
import { SCENES, SCENE_ALT, type SceneId } from "@akran/shared";

/** Hikâye illüstrasyonu (mobil). Veri packages/shared/scenes.ts */
export function Scene({ id, height = 176 }: { id: SceneId; height?: number }) {
  const shapes = SCENES[id];
  return (
    <Svg width="100%" height={height} viewBox="0 0 390 176" preserveAspectRatio="xMidYMid slice" accessibilityLabel={SCENE_ALT[id]}>
      {shapes.map((s, i) => {
        if (s.t === "rect") return <Rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.r ?? 0} fill={s.fill} opacity={s.o ?? 1} />;
        if (s.t === "circle") return <Circle key={i} cx={s.cx} cy={s.cy} r={s.r} fill={s.fill} opacity={s.o ?? 1} />;
        return <Path key={i} d={s.d} fill={s.fill ?? "none"} stroke={s.stroke} strokeWidth={s.sw} strokeLinecap="round" opacity={s.o ?? 1} />;
      })}
    </Svg>
  );
}
