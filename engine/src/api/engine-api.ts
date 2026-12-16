import { createStarterProject } from "../core/engine";
import { addKeyframe } from "../core/timeline";
import type { AnimationProject } from "../core/types";

export type EngineCommand =
  | { action: "project.create"; name?: string }
  | { action: "timeline.keyframe.add"; project: AnimationProject; entityId: string; frame: number; value: { x: number; y: number; z: number } };

export function handleEngineCommand(command: EngineCommand): AnimationProject {
  if (command.action === "project.create") return createStarterProject(command.name);
  if (command.action === "timeline.keyframe.add") {
    return {
      ...command.project,
      timeline: addKeyframe(command.project.timeline, {
        entityId: command.entityId,
        frame: command.frame,
        property: "position",
        value: command.value
      })
    };
  }
  const exhaustive: never = command;
  throw new Error(`Perintah tidak didukung: ${String(exhaustive)}`);
}
