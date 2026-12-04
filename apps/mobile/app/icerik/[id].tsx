import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Skeleton, WarnPanel } from "@/components/ds";
import { FlowScreen } from "@/components/shell";
import { useContent, useContentList } from "@/lib/content";
import { GamePlayer } from "@/players/game";
import { ScenarioPlayer } from "@/players/scenario";
import { StoryPlayer } from "@/players/story";
import { radius, space } from "@/lib/theme";

export default function ContentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { item, error } = useContent(id);
  const { items } = useContentList("story");

  if (error)
    return (
      <FlowScreen>
        <WarnPanel title="İçerik yüklenemedi" sub={error} />
      </FlowScreen>
    );
  if (!item)
    return (
      <FlowScreen>
        <View style={{ gap: space[4] }}>
          <Skeleton height={8} style={{ borderRadius: radius.pill }} />
          <Skeleton height={176} style={{ borderRadius: radius.md }} />
          <Skeleton height={96} style={{ borderRadius: radius.md }} />
        </View>
      </FlowScreen>
    );

  const nextId = item.kind === "story" ? items?.find((s) => s.id !== item.id && !s.completed)?.id : undefined;

  if (item.kind === "story") return <StoryPlayer key={item.id} item={item} nextId={nextId} />;
  if (item.kind === "scenario") return <ScenarioPlayer key={item.id} item={item} />;
  if (item.kind === "game") return <GamePlayer key={item.id} item={item} />;
  return (
    <FlowScreen>
      <WarnPanel title="Bu içerik türü desteklenmiyor" />
    </FlowScreen>
  );
}
