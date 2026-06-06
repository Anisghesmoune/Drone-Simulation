import { useEffect, useRef, useState } from "react";
import Phaser from "phaser";
import { FarmScene, farmSceneSize } from "./FarmScene";

export function PhaserGame() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const [loadProgress, setLoadProgress] = useState(0);
  const [isSceneReady, setIsSceneReady] = useState(false);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

    setLoadProgress(0);
    setIsSceneReady(false);

    gameRef.current = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current,
      width: farmSceneSize.width,
      height: farmSceneSize.height,
      scene: [
        new FarmScene({
          onLoadProgress: (progress) => setLoadProgress(progress),
          onReady: () => setIsSceneReady(true),
        }),
      ],
      backgroundColor: "#eef2d7",
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_HORIZONTALLY,
      },
    });

    return () => {
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, []);

  return (
    <div
      className="relative min-h-[560px] w-full overflow-hidden border border-stone-300 bg-[#ecebd7]"
      style={{
        aspectRatio: `${farmSceneSize.width} / ${farmSceneSize.height}`,
      }}
    >
      <div
        ref={containerRef}
        className="absolute inset-0 flex items-start justify-center"
      />
      {!isSceneReady ? (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-[#eef2d7]/80 backdrop-blur-[1px]">
          <div className="flex min-w-[220px] flex-col items-center gap-3 rounded-[22px] border border-stone-300/70 bg-[#fffef6]/70 px-5 py-4 text-center shadow-[0_20px_45px_rgba(68,64,60,0.12)]">
            <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-emerald-900/15 border-t-emerald-800" />
            <div>
              <div className="text-xs font-black uppercase tracking-[0.18em] text-stone-500">
                Loading scene
              </div>
              <div className="mt-1 text-sm font-bold text-stone-800">
                Preparing farm assets
              </div>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200/70">
              <div
                className="h-full rounded-full bg-emerald-700 transition-[width] duration-200"
                style={{ width: `${Math.max(loadProgress * 100, 8)}%` }}
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
