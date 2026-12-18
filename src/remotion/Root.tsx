import { Composition } from "remotion";
import { PromoStory } from "./promo/PromoStory";
import { PromoWide } from "./promo/PromoWide";
import { FPS, TOTAL_FRAMES } from "./promo/script";

export const RemotionRoot = () => {
  return (
    <>
      {/* Web hero (public/videos/promo.mp4). */}
      <Composition
        id="PromoWide"
        component={PromoWide}
        durationInFrames={TOTAL_FRAMES}
        fps={FPS}
        width={1920}
        height={1080}
      />

      {/* Instagram Stories and public/videos/promo-vertical.mp4. */}
      <Composition
        id="PromoStory"
        component={PromoStory}
        durationInFrames={TOTAL_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
    </>
  );
};
