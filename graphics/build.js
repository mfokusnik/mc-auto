import { build } from "esbuild";
import { writeFile, readFile, mkdir } from "node:fs/promises";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import {
  AnimationClip,
  QuaternionKeyframeTrack,
  VectorKeyframeTrack,
} from "three";
import { createBadge } from "./model.js";

globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const { root, pose } = createBadge();
const tracks = [];
root.traverse((node) => {
  if (!/^(Gear|Piston|Rod)/.test(node.name)) return;
  const times = [],
    rotations = [],
    positions = [];
  for (let i = 0; i <= 72; i++) {
    pose((Math.PI * 2 * i) / 72);
    times.push((6 * i) / 72);
    rotations.push(...node.quaternion.toArray());
    positions.push(...node.position.toArray());
  }
  tracks.push(
    new QuaternionKeyframeTrack(node.name + ".quaternion", times, rotations),
    new VectorKeyframeTrack(node.name + ".position", times, positions),
  );
});
pose(0);
const file = await new GLTFExporter().parseAsync(root, {
  binary: true,
  animations: [new AnimationClip("Motion", 6, tracks)],
});
await mkdir("../static", { recursive: true });
await writeFile("../static/emblem.glb", new Uint8Array(file));
const license = await readFile("node_modules/three/LICENSE", "utf8");
await build({
  entryPoints: ["viewer.js"],
  outfile: "../static/viewer.js",
  format: "esm",
  minify: true,
  bundle: true,
  banner: { js: "/*! Three.js\n" + license + " */" },
});
for (const [library, file] of [
  ["@fontsource/oswald", "oswald"],
  ["@fontsource-variable/manrope", "manrope"],
  ["react", "react"],
  ["react-dom", "react-dom"],
  ["lucide-react", "lucide"],
  ["motion", "motion"],
]) {
  await writeFile(
    "../static/dist/" + file + "-LICENSE.txt",
    await readFile(
      "node_modules/" +
        library +
        (library === "motion" ? "/LICENSE.md" : "/LICENSE"),
    ),
  );
}
