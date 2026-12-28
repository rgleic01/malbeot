// Every walkable map (plan 04): the forest, the village, the station and the rooms. Each is a folder in /content with a
// layout.txt and a map.json; the painted pack is in public/assets/<id>/.
import { ForestMap, type MapData } from "./forest";

const layouts = import.meta.glob("../../content/*/layout.txt", { eager: true, query: "?raw", import: "default" }) as Record<string, string>;
const datas = import.meta.glob("../../content/*/map.json", { eager: true, import: "default" }) as Record<string, MapData>;
const idOf = (path: string) => path.split("/").at(-2)!;

/** The ids of every map, from the folders that have a layout. */
export const PLACES: string[] = Object.keys(layouts).map(idOf).sort();
const cache = new Map<string, ForestMap>();

export function placeMap(id: string): ForestMap {
  let m = cache.get(id);
  if (!m) {
    const text = layouts[`../../content/${id}/layout.txt`];
    const data = datas[`../../content/${id}/map.json`];
    if (!text || !data) throw new Error(`no map called ${id}`);
    m = new ForestMap(text, data);
    cache.set(id, m);
  }
  return m;
}
