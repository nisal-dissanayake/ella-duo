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
/** `mock` marks an idea that only exists as a display piece, so the page never says it works. */
export type Addon = { name: string; line: string; mock?: boolean };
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
  interior: InteriorView[]; interiorLead: string;
  price: number; dims: Dimension[]; front: string; side: string;
};

export const BRAND = {
  company: "Ceylon Ella Co.", duo: "The Ella Duo", tagline: "The Duo for your double life.",
  instagram: "https://www.instagram.com/ceylonellaco/", handle: "@ceylonellaco", hashtag: "#DoubleLifeDuo",
};

/** Prices set by the team, in Sri Lankan rupees. */
export const DUO_PRICE = 18500;
export const rs = (n: number) => "Rs " + n.toLocaleString("en-US");

/** Shared by ARCH and PEAK. */
export const BOTH: Addon[] = [
  { name: "Modular pouches", line: "Take the pouches you need today. Leave the rest at home." },
  { name: "Medicine pouch", line: "An insulated pouch that helps protect medicine from heat." },
  { name: "Upgradeable design", line: "Start simple. Add parts when you need them." },
  { name: "Replaceable parts", line: "Change the worn part, not the whole bag." },
  { name: "Emergency QR tag", line: "A tag that is meant to show who to call if you need help.", mock: true },
  { name: "GPS tracker", line: "Made to help you find a lost bag.", mock: true },
  { name: "Solar panel", line: "A panel that clips on outside, for topping up a phone.", mock: true },
];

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
      { id: "roll", name: "Expandable roll-top", what: "A top that rolls down and folds forward.", where: "Top of the bag", how: "Unroll it when you carry more. Roll it down when you carry less.", why: "One bag fits a light Monday and a full Friday.", point: [0, .42, .17], shot: { yaw: -22, pitch: 22, dist: 1.75 } },
      { id: "quick", name: "ID card pocket", what: "A slim pocket behind one vertical zip.", where: "Left side of the front pocket", how: "Pull the long metal puller up. No need to open the main pocket.", why: "Your ID card is out before you reach the gate.", point: [-.2, -.2, .25], shot: { yaw: 24, pitch: 4, dist: 1.5 } },
      { id: "hidden", name: "Two hidden zips", what: "Two zip pockets tucked under the front band.", where: "Above and below the smooth band", how: "Lift the edge of the band and the zip is there.", why: "From the outside, nobody sees a pocket to open.", point: [0, .235, .2], shot: { yaw: -18, pitch: 16, dist: 1.5 } },
      { id: "covered", name: "Hair-Safe zips", what: "Coated zips that sit under a leather edge.", where: "Around the front pocket", how: "The dark coated tape closes over the teeth.", why: "A cleaner line, and less for long hair to catch on.", point: [.17, .05, .24], shot: { yaw: -30, pitch: 12, dist: 1.5 } },
      { id: "side", name: "Side slip pockets", what: "An open pocket with a stitched hem.", where: "Both sides, lower half", how: "Slide things in from above, without taking the bag off.", why: "Your water bottle stays out of the main compartment.", point: [.38, 0, .02], shot: { yaw: -78, pitch: 6, dist: 1.75 } },
      { id: "rear", name: "Rear compartment", what: "A separate compartment with its own zip.", where: "Behind the back panel", how: "The zip runs around the top of the panel and opens wide.", why: "It rests against your back, so it is hard to reach on a crowded bus.", point: [0, .3, -.17], shot: { yaw: 162, pitch: 14, dist: 1.7 } },
      { id: "mesh", name: "Airflow back", what: "A black mesh back panel with padded straps.", where: "Where the bag meets your back", how: "The open mesh leaves small gaps for air to move.", why: "Made for the walk from the station in Colombo heat.", point: [0, .05, -.19], shot: { yaw: 196, pitch: 4, dist: 1.8 } },
      { id: "luggage", name: "Trolley strap", what: "A wide webbing band.", where: "Across the back panel", how: "Slide it over the handle of a suitcase.", why: "The bag rides on the trolley and your shoulders rest.", point: [0, -.13, -.19], shot: { yaw: 172, pitch: -4, dist: 1.5 } },
    ],
    addonTitle: "Planned for the weekday.", addonStatus: "Concept image",
    addonNote: "Planned for ARCH. These are not on the bag in the photos yet, and the picture is a concept image.",
    addonImg: BASE + "/images/concept/arch-kit.webp", addonAlt: "Concept image of four small leather pods: lunch, fresh, bottle with pouch, and tech",
    addons: [
      { name: "Laptop sleeve", line: "Padded, inside a waterproof pocket." },
      { name: "File sleeve", line: "Documents stay flat until the meeting." },
      { name: "Tablet pocket", line: "Room for a tablet and a notebook." },
      { name: "Pen organizer", line: "Pens and small gadgets, each in its own place." },
      { name: "Desk mode", line: "A stand, so the bag stays upright beside your desk." },
      { name: "Hidden back pocket", line: "It sits against your back, where a thief can’t reach." },
      { name: "Cash and key pocket", line: "Small, hidden, and only you know where it is." },
      { name: "RFID pocket", line: "A lined pocket for your bank cards." },
      { name: "Grooming pouch", line: "Makeup or grooming things for a quick fresh-up." },
      { name: "Cable pouch", line: "Charger and cables in one place." },
      { name: "Lunch pod", line: "Lunch and a bottle bag, away from your laptop." },
      { name: "ARCH Talks", line: "A monthly meet-up with people from industry, for ARCH owners." },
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
    interiorLead: "Two compartments, seen in photos of the real bag.",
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
    price: 13990, dims: dims({}), front: BASE + "/images/studio/arch-front.webp", side: BASE + "/images/studio/arch-side.webp",
  },
  peak: {
    id: "peak", name: "PEAK", line: "Climb further.", sub: "Reach the peak.", place: "Named after Little Adam’s Peak, Ella",
    model: BASE + "/models/peak.glb", poster: BASE + "/images/studio/peak-front.webp", badge: "A real bag, customised by us",
    modelNote: "3D model made from photos of the real PEAK. Depth, base and parts of the sides are our interpretation.",
    featureTitle: "Ready for the climb.", featureStatus: "On the bag",
    features: [
      { id: "front", name: "Long front pocket", what: "A tall pocket behind one straight zip.", where: "Middle of the front", how: "Pull the cord loop down. It is easy to grip with wet hands.", why: "Your rain cover comes out first when the rain starts.", point: [0, .14, .2], shot: { yaw: -16, pitch: 8, dist: 1.7 } },
      { id: "main", name: "Wide main zip", what: "One long zip that opens the whole bag.", where: "Over the top, down both sides", how: "Unzip it to the pockets and the front folds down.", why: "You see everything, right to the bottom.", point: [.31, .2, .03], shot: { yaw: -52, pitch: 12, dist: 1.7 } },
      { id: "side", name: "Drawstring pockets", what: "Side pockets with a cord and a lock.", where: "Both sides, lower half", how: "Press the lock, pull the cord, let go.", why: "A big bottle or a small one, both stay in.", point: [.37, -.05, .03], shot: { yaw: -66, pitch: 4, dist: 1.6 } },
      { id: "hidden", name: "Hidden back pocket", what: "A slim zip pocket.", where: "On the back, beside the strap", how: "Your back covers it while you walk.", why: "Phone and wallet stay out of sight.", point: [-.25, -.03, -.18], shot: { yaw: 156, pitch: 4, dist: 1.6 } },
      { id: "straps", name: "Padded straps", what: "Two wide, soft shoulder straps.", where: "Back of the bag", how: "They spread the weight over your shoulders.", why: "It matters on the last hundred steps.", point: [-.09, .24, -.22], shot: { yaw: 194, pitch: 12, dist: 1.9 } },
      { id: "adjust", name: "Strap adjusters", what: "Black buckles on strong webbing.", where: "Lower end of both straps", how: "Pull the webbing to bring the bag closer.", why: "A close bag swings less on a narrow trail.", point: [.2, -.5, -.23], shot: { yaw: 170, pitch: 0, dist: 1.6 } },
      { id: "handle", name: "Top handle", what: "A loop of thick webbing.", where: "Top of the bag", how: "Grab it, or hang the bag on a hook.", why: "Quick to lift off the bus rack.", point: [0, .6, -.02], shot: { yaw: -26, pitch: 12, dist: 1.8 } },
    ],
    addonTitle: "Planned for the trail.", addonStatus: "Concept image",
    addonNote: "Being added to PEAK. These are not on the bag in the photos yet, and the picture is a concept image.",
    addonImg: BASE + "/images/concept/peak-kit.webp", addonAlt: "Concept image of trail accessories: salt capsule, spray, hat, cooling towel and insulated pouch",
    addons: [
      { name: "Leech-Guard pouch", line: "Salt and spray in one quick pouch for wet trails." },
      { name: "Rain cover", line: "Pull it over the bag when the sky turns grey." },
      { name: "Hiking hat", line: "Shade for the open part of the climb." },
      { name: "Cooling towel", line: "Soak, wring, shake. Cool again." },
      { name: "Glasses compartment", line: "A protective place for your sunglasses." },
      { name: "Hip belt", line: "Moves some of the weight from shoulders to hips." },
      { name: "Key finder clip", line: "Clip your keys on, so they never sink to the bottom." },
      { name: "Convertible carry", line: "On your back for the trail. In your hand, like a tote, in town." },
      { name: "Ella Duo Club", line: "Monthly hikes and badges for owners." },
    ],
    materials: [
      { id: "zip", name: "Cord pullers", note: "A soft loop you can find by touch.", img: BASE + "/images/macro/peak-zip.webp", alt: "Close view of the front zip of PEAK with a cord loop puller" },
      { id: "webbing", name: "Webbing handle", note: "Thick woven webbing, stitched into the top seam.", img: BASE + "/images/macro/peak-webbing.webp", alt: "Close view of the woven top handle" },
      { id: "cord", name: "Cord lock", note: "Black elastic cord with a push lock.", img: BASE + "/images/macro/peak-cordlock.webp", alt: "Close view of a black cord lock on a gathered side pocket" },
      { id: "fabric", name: "Cream shell", note: "Light, water-resistant fabric with a soft crinkle.", img: BASE + "/images/macro/peak-fabric.webp", alt: "Close view of the cream fabric" },
      { id: "backzip", name: "Hidden zip", note: "The pocket on the back, in the same cream.", img: BASE + "/images/macro/peak-backzip.webp", alt: "Close view of the zip pocket on the back of PEAK" },
      { id: "buckle", name: "Strap buckles", note: "Black adjusters on cream webbing.", img: BASE + "/images/macro/peak-buckle.webp", alt: "Close view of two black strap adjusters" },
    ],
    materialNote: "Close-ups cropped from photos of the real bag.",
    interiorLead: "One wide main compartment and a long front pocket, seen in photos of the real bag.",
    interior: [
      { id: "main", label: "Main compartment", img: BASE + "/images/interior/peak-main.webp", alt: "PEAK unzipped and folded open, showing cream lining and three inner pockets", note: "Photo of the real interior. We cleaned up the lining and the background.",
        spots: [
          { id: "back", name: "Open back pocket", purpose: "A wide pocket with a bound edge. Good for a folded jacket.", x: 45.5, y: 43, zoom: 1.9 },
          { id: "room", name: "Main space", purpose: "One deep space, open from top to bottom.", x: 46, y: 54, zoom: 1.8 },
          { id: "front", name: "Open front pocket", purpose: "A second open pocket on the front side.", x: 46, y: 72, zoom: 2 },
          { id: "zip", name: "Hidden cash pocket", purpose: "A small zip pocket under the front pocket.", x: 47, y: 86, zoom: 2.2 },
          { id: "side", name: "Drawstring pocket", purpose: "The outside pocket, with its cord pulled tight.", x: 61, y: 41.5, zoom: 2.2 },
        ] },
      { id: "front", label: "Front pocket", img: BASE + "/images/interior/peak-front.webp", alt: "Long front pocket of PEAK unzipped", note: "Photo of the real bag. We cleaned up the lining.",
        spots: [
          { id: "open", name: "Long front pocket", purpose: "Opens almost the full height of the bag.", x: 53, y: 52, zoom: 1.7 },
          { id: "zip", name: "Straight zip", purpose: "Runs from top to bottom in one pull.", x: 42, y: 40, zoom: 2 },
        ] },
    ],
    price: 6500, dims: dims({}), front: BASE + "/images/studio/peak-front.webp", side: BASE + "/images/studio/peak-side.webp",
  },
};
