/**
 * Single source of truth for everything the site says about the two bags.
 * Rule: a value that has not been measured or confirmed stays `null`, and the
 * page then says so. Put the real number in here and the page updates itself.
 */
/** Folder the site is served from, e.g. "/ella-duo" on GitHub Pages. Empty on this computer. */
export const BASE = process.env.NEXT_PUBLIC_BASE ?? "";

export type BagId = "arch" | "peak";
export type Vec3 = [number, number, number];
export type Shot = { yaw: number; pitch: number; dist: number; focus?: Vec3 };

export type Feature = { id: string; name: string; what: string; where: string; how: string; why: string; point: Vec3; shot: Shot };
export type Addon = { name: string; line: string };
export type Material = { id: string; name: string; note: string; img: string; alt: string };
export type InteriorSpot = { id: string; name: string; purpose: string; x: number; y: number; zoom: number };
export type InteriorView = { id: string; label: string; img: string; alt: string; note: string; spots: InteriorSpot[] };
export type Dimension = { key: string; label: string; value: string | null };

export type Product = {
  id: BagId; name: string; line: string; sub: string; place: string; model: string; poster: string;
  modelNote: string; badge: string;
  featureTitle: string; featureStatus: string; features: Feature[];
  addonTitle: string; addonStatus: string; addonNote: string; addonImg: string; addonAlt: string; addons: Addon[];
  materials: Material[]; materialNote: string;
  interior: InteriorView[] | null;
  dims: Dimension[]; front: string; side: string;
};

export const BRAND = {
  company: "Ceylon Ella Co.", duo: "The Ella Duo", tagline: "The Duo for your double life.",
  instagram: "https://www.instagram.com/ceylonellaco/", handle: "@ceylonellaco", hashtag: "#DoubleLifeDuo",
};

/** Fill in measured values here, for example dims({ h: "44 cm", kg: "1.1 kg" }). */
const dims = (v: Partial<Record<"h" | "w" | "d" | "kg" | "l" | "lap", string>> = {}): Dimension[] =>
  ([["h", "Height"], ["w", "Width"], ["d", "Depth"], ["kg", "Weight"], ["l", "Capacity"], ["lap", "Laptop size"]] as const).map(([key, label]) => ({ key, label, value: v[key] ?? null }));

export const PRODUCTS: Record<BagId, Product> = {
  arch: {
    id: "arch", name: "ARCH", line: "Carry your weekdays.", sub: "Strong as an arch.", place: "Named after the Nine Arch Bridge, Ella",
    model: BASE + "/models/arch.glb", poster: BASE + "/images/studio/arch-front.webp", badge: "Built from photos of the real bag",
    modelNote: "3D model made from photos of the real ARCH. Depth, base and parts of the sides are our interpretation.",
    featureTitle: "Everything has a place.", featureStatus: "On the bag",
    features: [
      { id: "roll", name: "Roll-top", what: "A top that rolls down and folds forward.", where: "Top of the bag", how: "Unroll it when you carry more. Roll it down when you carry less.", why: "One bag fits a light Monday and a full Friday.", point: [0, .42, .17], shot: { yaw: -22, pitch: 22, dist: 1.75 } },
      { id: "quick", name: "Quick pocket", what: "A slim pocket behind one vertical zip.", where: "Left side of the front pocket", how: "Pull the long metal puller up. No need to open the main pocket.", why: "Your ID card is out before you reach the gate.", point: [-.2, -.2, .25], shot: { yaw: 24, pitch: 4, dist: 1.5 } },
      { id: "hidden", name: "Two hidden zips", what: "Two zip pockets tucked under the front band.", where: "Above and below the smooth band", how: "Lift the edge of the band and the zip is there.", why: "From the outside, nobody sees a pocket to open.", point: [0, .235, .2], shot: { yaw: -18, pitch: 16, dist: 1.5 } },
      { id: "covered", name: "Covered zips", what: "Coated zips that sit under a leather edge.", where: "Around the front pocket", how: "The dark coated tape closes over the teeth.", why: "A cleaner line, and less for long hair to catch on. We call it Hair-Safe.", point: [.17, .05, .24], shot: { yaw: -30, pitch: 12, dist: 1.5 } },
      { id: "side", name: "Side slip pockets", what: "An open pocket with a stitched hem.", where: "Both sides, lower half", how: "Slide things in from above, without taking the bag off.", why: "Your water bottle stays out of the main compartment.", point: [.38, 0, .02], shot: { yaw: -78, pitch: 6, dist: 1.75 } },
      { id: "rear", name: "Rear compartment", what: "A separate compartment with its own zip.", where: "Behind the back panel", how: "The zip runs around the top of the panel and opens wide.", why: "It rests against your back, so it is hard to reach on a crowded bus.", point: [0, .3, -.17], shot: { yaw: 162, pitch: 14, dist: 1.7 } },
      { id: "mesh", name: "Airflow back", what: "A black mesh back panel with padded straps.", where: "Where the bag meets your back", how: "The open mesh leaves small gaps for air to move.", why: "Made for the walk from the station in Colombo heat.", point: [0, .05, -.19], shot: { yaw: 196, pitch: 4, dist: 1.8 } },
      { id: "luggage", name: "Luggage strap", what: "A wide webbing band.", where: "Across the back panel", how: "Slide it over the handle of a suitcase.", why: "The bag rides on the trolley and your shoulders rest.", point: [0, -.13, -.19], shot: { yaw: 172, pitch: -4, dist: 1.5 } },
    ],
    addonTitle: "What we want to add.", addonStatus: "Concept",
    addonNote: "These are our ideas for ARCH. They are not on the bag in the photos yet. The picture is a concept image.",
    addonImg: BASE + "/images/concept/arch-kit.webp", addonAlt: "Concept image of four small leather pods: lunch, fresh, bottle with pouch, and tech",
    addons: [
      { name: "Daily Kit pods", line: "Four small pods for lunch, fresh-up, bottle and tech. Take the one you need today." },
      { name: "Monsoon dry zone", line: "A waterproof laptop section with a silica pack, for the rain on the way home." },
      { name: "GPS tracker", line: "Find the bag from your phone." },
      { name: "Solar panel", line: "A small panel and battery to top up a phone on the way." },
      { name: "RFID pocket", line: "A lined pocket that blocks card skimming." },
      { name: "Hidden back pocket", line: "A pocket against your back for a wallet and passport." },
      { name: "Cable pouch", line: "Charger and cables in one place." },
      { name: "Key leash", line: "Keys on a short cord, so they never sink to the bottom." },
      { name: "Reflective strips", line: "Seen by traffic after dark." },
      { name: "Your initials", line: "Two letters on the leather, and small Ella charms." },
      { name: "ARCH Talks", line: "A monthly meet-up with people from industry, free for ARCH owners." },
    ],
    materials: [
      { id: "leather", name: "PU leather", note: "Soft grain in a brown-grey taupe, with matching stitching.", img: BASE + "/images/macro/arch-leather.webp", alt: "Macro of brown-grey PU leather with a row of stitching" },
      { id: "puller", name: "Metal pullers", note: "A long open loop that is easy to find by touch.", img: BASE + "/images/macro/arch-puller.webp", alt: "Macro of a polished metal zip puller" },
      { id: "mesh", name: "Air mesh", note: "Open knit on the back panel, edged in leather.", img: BASE + "/images/macro/arch-mesh.webp", alt: "Macro of black air mesh beside stitched leather" },
      { id: "web", name: "Ribbed webbing", note: "Used for the handles and the luggage strap.", img: BASE + "/images/macro/arch-webbing.webp", alt: "Macro of black ribbed webbing" },
      { id: "lining", name: "Mauve lining", note: "A satin-look lining, so dark things are easy to spot.", img: BASE + "/images/macro/arch-lining.webp", alt: "Macro of mauve satin-look lining and a mesh pocket" },
      { id: "handle", name: "Snap handle", note: "Two handles held together by one leather wrap.", img: BASE + "/images/macro/arch-handle.webp", alt: "Macro of the handle wrap with a round metal snap" },
    ],
    materialNote: "Close-ups cropped from photos of the real bag.",
    interior: [
      { id: "main", label: "Main compartment", img: BASE + "/images/interior/arch-main.webp", alt: "Open main compartment of ARCH with mauve lining", note: "Photo of the real interior. Only the background was replaced.",
        spots: [
          { id: "sleeve", name: "Large divider sleeve", purpose: "A full-width sleeve with a piped edge. Keeps flat things apart from everything else.", x: 37, y: 34, zoom: 1.9 },
          { id: "slip", name: "Slip pocket", purpose: "A second, lower pocket on the sleeve for a notebook or phone.", x: 50, y: 46, zoom: 2.2 },
          { id: "zip", name: "Zipped mesh pocket", purpose: "Closes with its own zip, so small things stay put and you can see them.", x: 53, y: 60, zoom: 2.2 },
          { id: "lining", name: "Mauve lining", purpose: "Lighter than the outside, so you find what you are looking for.", x: 72, y: 66, zoom: 2 },
          { id: "mouth", name: "Full-length top zip", purpose: "Closes the bag under the roll-top.", x: 40, y: 10, zoom: 2 },
        ] },
      { id: "rear", label: "Rear compartment", img: BASE + "/images/interior/arch-rear.webp", alt: "Rear compartment of ARCH unzipped behind the mesh back panel", note: "Cropped from a photo of the real bag.",
        spots: [
          { id: "open", name: "Separate compartment", purpose: "Opens from the back. We planned it for a laptop. The size it takes is still to be measured.", x: 42, y: 14, zoom: 1.9 },
          { id: "panel", name: "Mesh back panel", purpose: "The compartment sits right behind this panel, against your back.", x: 45, y: 58, zoom: 1.7 },
          { id: "strap", name: "Luggage strap", purpose: "Slides over a suitcase handle.", x: 45, y: 89, zoom: 1.9 },
        ] },
    ],
    dims: dims({}), front: BASE + "/images/studio/arch-front.webp", side: BASE + "/images/studio/arch-side.webp",
  },
  peak: {
    id: "peak", name: "PEAK", line: "Climb further.", sub: "Reach the peak.", place: "Named after Little Adam’s Peak, Ella",
    model: BASE + "/models/peak.glb", poster: BASE + "/images/studio/peak-front.webp", badge: "Concept preview",
    modelNote: "Concept 3D model made from one reference photo. The real PEAK has not arrived, so the back, sides and base are our interpretation.",
    featureTitle: "Ready for the climb.", featureStatus: "Seen in the reference photo",
    features: [
      { id: "arched", name: "Arched front pocket", what: "A tall front pocket under a curved zip.", where: "Front panel", how: "The zip follows the arch and opens the whole panel.", why: "Your jacket comes out first when the rain starts.", point: [0, .2, .24], shot: { yaw: -16, pitch: 12, dist: 1.6 } },
      { id: "bottle", name: "Mesh bottle pockets", what: "Deep pockets with a gathered elastic top.", where: "Both sides, lower half", how: "The elastic holds the bottle while you move.", why: "Drink without stopping to unpack.", point: [.32, -.22, .05], shot: { yaw: -62, pitch: 2, dist: 1.65 } },
      { id: "compress", name: "Compression straps", what: "Webbing with quick-release buckles.", where: "Both sides, at the middle", how: "Pull to tighten the bag around a small load.", why: "Less swing on narrow trails.", point: [.27, .1, .1], shot: { yaw: -58, pitch: 8, dist: 1.5 } },
      { id: "bungee", name: "Bungee cords", what: "Elastic cord with a cord lock.", where: "Upper sides", how: "Loop a trekking pole or a wet towel through and lock it.", why: "Wet things dry outside, not inside.", point: [.25, .24, .12], shot: { yaw: -48, pitch: 12, dist: 1.5 } },
      { id: "straps", name: "Wide padded straps", what: "Broad shoulder straps with a mesh lining.", where: "Back of the bag", how: "The width spreads the weight over your shoulders.", why: "It matters on the last hundred steps.", point: [.15, .3, -.3], shot: { yaw: 206, pitch: 12, dist: 1.9 } },
      { id: "loops", name: "Base loops", what: "Two fabric loops.", where: "Bottom edge", how: "Tie on a mat or clip on small gear.", why: "Carry more without filling the bag.", point: [.12, -.47, .18], shot: { yaw: -12, pitch: -10, dist: 1.5 } },
    ],
    addonTitle: "Planned for the trail.", addonStatus: "Planned, not final",
    addonNote: "Ideas under review for PEAK. Nothing here is on a finished bag yet. The picture is a concept image.",
    addonImg: BASE + "/images/concept/peak-kit.webp", addonAlt: "Concept image of trail accessories: salt capsule, spray, hat, cooling towel and insulated pouch",
    addons: [
      { name: "Leech-Guard pocket", line: "A salt capsule and spray in one quick pocket for wet trails." },
      { name: "Trail hat", line: "Shade for you, with a rain cover for the bag." },
      { name: "Cooling towel", line: "Soak, wring, shake. Cool again." },
      { name: "Insulated pouch", line: "Cold water at the top." },
      { name: "GPS and solar", line: "Find the bag, and top up a phone on the way." },
      { name: "Ella Duo Club", line: "Monthly hikes and badges for owners." },
    ],
    materials: [
      { id: "rip", name: "Cream shell", note: "Smooth woven fabric with a light sheen.", img: BASE + "/images/macro/peak-ripstop.webp", alt: "Close view of cream fabric" },
      { id: "mesh", name: "Gathered mesh", note: "Dark grey stretch pockets.", img: BASE + "/images/macro/peak-mesh.webp", alt: "Close view of dark grey mesh pocket" },
      { id: "buckle", name: "Buckle and cord", note: "Black quick-release buckle on pink webbing.", img: BASE + "/images/macro/peak-buckle.webp", alt: "Close view of a black buckle on pink webbing" },
      { id: "loop", name: "Pink base", note: "Dusty pink base with fabric loops.", img: BASE + "/images/macro/peak-loops.webp", alt: "Close view of the pink base and a fabric loop" },
    ],
    materialNote: "Close-ups from the reference image. Fabric types will be confirmed when the real bag arrives.",
    interior: null,
    dims: dims({}), front: BASE + "/images/studio/peak-front.webp", side: BASE + "/images/studio/peak-side.webp",
  },
};
