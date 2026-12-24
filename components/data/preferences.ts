// Indeksy tapet są zapisywane w localStorage.
export const wallpapers = [
  {
    name: "Góry",
    image: "var(--night)",
    preview: "bg-[image:var(--night)] filter-(--filter)",
  },
  {
    name: "Jedwab",
    image: "var(--silk)",
    preview: "bg-[image:var(--silk)]",
    filter: "brightness(.67)",
  },
  {
    name: "Blask",
    image:
      "radial-gradient(ellipse at 2% 5%,var(--accent),transparent 48%),linear-gradient(var(--base),var(--base))",
    preview:
      "bg-[radial-gradient(ellipse_at_0%_0%,var(--accent),transparent_75%),linear-gradient(var(--base),var(--base))]",
    filter: "none",
  },
  {
    name: "Własna",
    image: "var(--custom)",
    preview: "bg-[image:var(--custom)]",
    filter: "none",
  },
];
export const customWall = 3;

export const palettes = [
  ["Granat", "#afceff", "#0c1937", "none", "#154484"],
  [
    "Jadeit",
    "#a0f1d8",
    "#071e21",
    "hue-rotate(-64deg) saturate(.88)",
    "#005748",
  ],
  [
    "Wiśnia",
    "#ffbed2",
    "#280f1d",
    "hue-rotate(114deg) saturate(.83)",
    "#872449",
  ],
  [
    "Bursztyn",
    "#ffd19b",
    "#271a11",
    "hue-rotate(170deg) saturate(.84)",
    "#794007",
  ],
  ["Srebro", "#e7edf4", "#151b22", "grayscale(.95)", "#354458"],
];
export const defaults = {
  light: false,
  wide: false,
  color: 1,
  wall: 0,
  opacity: 65,
  photo: "",
};
