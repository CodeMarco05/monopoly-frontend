// How each kind of field looks in the editor.
import type { IconName } from "@/three/ui/icon-models";

export const BLOCKS: Record<string, { icon: IconName; text: string }> = {
  plain: { icon: "flag", text: "Nothing happens here" },
  property: { icon: "house", text: "Can be bought, built on and charges rent" },
  tax: { icon: "coins", text: "Whoever stops here pays" },
  prison: { icon: "lock", text: "Where prisoners are held" },
  go_to_prison: { icon: "door", text: "Sends the player to prison" },
};

export const block = (type: string) => BLOCKS[type] ?? { icon: "star" as IconName, text: "A field of this map" };
