// What engine/stage.html and engine/backdrops.js put in their page. Only for `pnpm lint`.
interface Window {
  /** Loads what a timeline needs and builds its scenes. */
  texts?(t: number): any[];
  blank?(on: boolean): void;
  setup(timeline: any, folders: {engine: string; frames: string}): Promise<void>;
  /** Draws second t of the video. */
  render(t: number): Promise<void>;
  BACKDROPS: Record<string, (ctx: CanvasRenderingContext2D, s: any) => void>;
}
